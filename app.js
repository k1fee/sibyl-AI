/*
 * Sibyl – app logic
 *
 * Depends on config.js (CONFIG) and markdown.js (escapeHtml, renderMarkdown).
 */

const $ = (selector) => document.querySelector(selector);

const STORAGE_KEY = 'sibyl.chats.v2';
const THEME_KEY = 'sibyl.theme';

// Suggestion cards on the welcome screen: [title, prompt]
const STARTERS = [
  ['Write an email', 'Draft a clear, friendly email for me'],
  ['Plan my day', 'Turn my to-do list into a realistic schedule'],
  ['Summarize text', 'Pull out the key points from anything I paste'],
  ['Debug my code', 'Find the bug and explain the fix']
];

// Quick-start chips above the input box: [label, text inserted into the input]
const CHIPS = [
  ['✍ Write', 'Write a '],
  ['≡ Summarize', 'Summarize this:\n'],
  ['▦ Plan', 'Make a step-by-step plan for '],
  ['</> Code', 'Write code that '],
  ['文 Translate', 'Translate to English:\n'],
  ['✓ Proofread', 'Proofread and improve this:\n']
];

const DEMO_REPLY =
  "I'm running in **demo mode**, so I can't answer for real yet.\n\n" +
  'To connect me, set `CONFIG.endpoint` in `config.js` to your backend URL. ' +
  'It should accept `{messages:[{role,content}]}` and return `{reply:"..."}`.';

const ERROR_REPLY =
  "I couldn't get a response. Check your connection or endpoint, then press **Regenerate**.";


/* ---------- State ---------- */

let chats = [];
let currentId = null;
let busy = false;
let controller = null; // AbortController for the request in flight

function loadChats() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved)) {
      chats = saved.filter((chat) => chat && chat.id && Array.isArray(chat.msgs));
    }
  } catch {
    // corrupted or unavailable storage: start with an empty history
  }
}

function saveChats() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
  } catch {
    showToast('Storage full – history not saved');
  }
}

function getCurrentChat() {
  return chats.find((chat) => chat.id === currentId);
}


/* ---------- Small helpers ---------- */

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 1600);
}

function copyText(text) {
  navigator.clipboard.writeText(text).then(
    () => showToast('Copied'),
    () => showToast('Copy failed')
  );
}

function autoResizeInput() {
  const input = $('#in');
  input.style.height = 'auto';
  input.style.height = Math.min(input.scrollHeight, 200) + 'px';
}

function updateComposer() {
  const sendButton = $('#send');
  sendButton.disabled = !busy && !$('#in').value.trim();
  sendButton.textContent = busy ? '■' : '➤';
  sendButton.setAttribute('aria-label', busy ? 'Stop' : 'Send');
}


/* ---------- Rendering ---------- */

function renderHistory() {
  const query = $('#q').value.toLowerCase();
  const list = $('#hist');
  list.innerHTML = '';

  const matches = chats
    .filter((chat) => chat.title.toLowerCase().includes(query))
    .sort((a, b) => b.t - a.t);

  if (!matches.length) {
    list.innerHTML = `<li class="empty">${query ? 'No chats match.' : 'Your chats will appear here.'}</li>`;
    return;
  }

  const DAY = 24 * 60 * 60 * 1000;
  const now = Date.now();
  let lastGroup = '';

  matches.forEach((chat) => {
    const age = now - chat.t;
    const group = age < DAY ? 'Today' : age < 7 * DAY ? 'This week' : 'Earlier';

    if (group !== lastGroup) {
      list.insertAdjacentHTML('beforeend', `<li class="grp">${group}</li>`);
      lastGroup = group;
    }

    const item = document.createElement('li');
    item.className = 'item' + (chat.id === currentId ? ' on' : '');
    item.innerHTML = '<button class="t"></button><button class="x" aria-label="Delete chat">✕</button>';

    const openButton = item.firstChild;
    const deleteButton = item.lastChild;

    openButton.textContent = chat.title;
    openButton.onclick = () => {
      openChat(chat.id);
      $('#side').classList.remove('open');
    };

    deleteButton.onclick = () => {
      chats = chats.filter((c) => c.id !== chat.id);
      saveChats();
      if (currentId === chat.id) currentId = null;
      renderAll();
    };

    list.append(item);
  });
}

function renderWelcome() {
  const cards = STARTERS.map(
    ([title, description], i) =>
      `<button class="card" data-starter="${i}"><b>${title}</b><span>${description}</span></button>`
  ).join('');

  $('#col').innerHTML = `
    <div class="hello">
      <svg class="logo logo-lg"><use href="#logo"/></svg>
      <h1>What can I help you get done?</h1>
      <p>Writing, planning, summarizing, coding – just ask.</p>
      <div class="cards">${cards}</div>
    </div>`;
}

function renderMessages(chat) {
  const column = $('#col');
  column.innerHTML = '';

  chat.msgs.forEach((msg, i) => {
    const row = document.createElement('div');
    row.className = 'msg ' + (msg.role === 'user' ? 'user' : 'ai');

    if (msg.role === 'user') {
      row.innerHTML = '<div class="bub"></div>';
      row.firstChild.textContent = msg.content;
    } else {
      const isLast = i === chat.msgs.length - 1;
      row.innerHTML = `
        <svg class="av"><use href="#logo"/></svg>
        <div class="bub">
          <div class="${msg.err ? 'err' : ''}">${renderMarkdown(msg.content)}</div>
          <div class="acts">
            <button data-act="copy" data-i="${i}">Copy</button>
            ${isLast ? '<button data-act="redo">Regenerate</button>' : ''}
          </div>
        </div>`;
    }

    column.append(row);
  });

  // "typing" dots while waiting for a reply
  if (busy) {
    column.insertAdjacentHTML('beforeend', `
      <div class="msg ai">
        <svg class="av"><use href="#logo"/></svg>
        <div class="bub"><div class="dots"><i></i><i></i><i></i></div></div>
      </div>`);
  }

  $('#scroll').scrollTop = column.scrollHeight;
}

function renderChat() {
  const chat = getCurrentChat();
  $('#title').textContent = chat ? chat.title : 'New chat';

  if (!chat || !chat.msgs.length) {
    renderWelcome();
  } else {
    renderMessages(chat);
  }
}

function renderAll() {
  renderHistory();
  renderChat();
  updateComposer();
}

function openChat(id) {
  currentId = id;
  renderAll();
}


/* ---------- Talking to the backend ---------- */

async function getReply(messages, signal) {
  // Demo mode: no backend configured yet
  if (!CONFIG.endpoint) {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(resolve, 900);
      signal.addEventListener('abort', () => {
        clearTimeout(timer);
        reject(new DOMException('', 'AbortError'));
      });
    });
    return DEMO_REPLY;
  }

  const response = await fetch(CONFIG.endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: messages.map(({ role, content }) => ({ role, content }))
    }),
    signal
  });

  if (!response.ok) throw new Error(response.status);

  const data = await response.json();
  return data.reply || data.message || data.content || '(empty reply)';
}

async function requestReply(chat) {
  busy = true;
  controller = new AbortController();
  renderAll();

  try {
    // error messages are shown in the UI but never sent back to the backend
    const history = chat.msgs.filter((msg) => !msg.err);
    const reply = await getReply(history, controller.signal);
    chat.msgs.push({ role: 'assistant', content: reply });
  } catch (error) {
    // an aborted request means the user pressed Stop, which is not an error
    if (error.name !== 'AbortError') {
      chat.msgs.push({ role: 'assistant', content: ERROR_REPLY, err: true });
    }
  }

  busy = false;
  chat.t = Date.now();
  saveChats();
  renderAll();
}

function sendMessage(text) {
  text = text.trim();
  if (!text || busy) return;

  let chat = getCurrentChat();

  // first message of a new chat: create it, using the text as the title
  if (!chat) {
    chat = {
      id: Date.now().toString(36),
      title: text.replace(/\s+/g, ' ').slice(0, 42),
      t: Date.now(),
      msgs: []
    };
    chats.push(chat);
    currentId = chat.id;
  }

  chat.msgs.push({ role: 'user', content: text });
  chat.t = Date.now();
  saveChats();

  $('#in').value = '';
  autoResizeInput();
  requestReply(chat);
}

function exportChat() {
  const chat = getCurrentChat();
  if (!chat) return showToast('Nothing to export yet');

  const body = chat.msgs
    .map((msg) => `**${msg.role === 'user' ? 'You' : 'Sibyl'}:**\n${msg.content}`)
    .join('\n\n');

  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([`# ${chat.title}\n\n${body}`], { type: 'text/markdown' }));
  link.download = 'sibyl-chat.md';
  link.click();
}

function toggleTheme() {
  const root = document.documentElement;
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  root.dataset.theme = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // theme just won't be remembered
  }
}


/* ---------- Event listeners ---------- */

// input box
$('#in').addEventListener('input', () => {
  autoResizeInput();
  updateComposer();
});

$('#in').addEventListener('keydown', (e) => {
  // Enter sends, Shift+Enter adds a new line
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    sendMessage(e.target.value);
  }
});

// the send button doubles as a stop button while a reply is loading
$('#send').onclick = () => (busy ? controller.abort() : sendMessage($('#in').value));

// sidebar
$('#newBtn').onclick = () => {
  if (busy) controller.abort();
  currentId = null;
  renderAll();
  $('#side').classList.remove('open');
  $('#in').focus();
};

$('#q').oninput = renderHistory;
$('#menu').onclick = () => $('#side').classList.toggle('open');

$('#clear').onclick = () => {
  if (chats.length && confirm('Delete all chats on this device?')) {
    chats = [];
    currentId = null;
    saveChats();
    renderAll();
  }
};

// header buttons
$('#exp').onclick = exportChat;
$('#theme').onclick = toggleTheme;

// clicks inside the conversation (starter cards, copy buttons, regenerate)
$('#col').addEventListener('click', (e) => {
  const starter = e.target.closest('[data-starter]');
  if (starter) {
    const [title, description] = STARTERS[starter.dataset.starter];
    return sendMessage(`${title}: ${description}`);
  }

  const codeCopy = e.target.closest('[data-copy]');
  if (codeCopy) {
    return copyText(codeCopy.closest('.code').querySelector('code').textContent);
  }

  const action = e.target.closest('[data-act]');
  if (!action) return;

  const chat = getCurrentChat();
  if (action.dataset.act === 'copy') {
    copyText(chat.msgs[action.dataset.i].content);
  }
  if (action.dataset.act === 'redo' && !busy) {
    chat.msgs.pop();
    requestReply(chat);
  }
});

// quick-start chips
$('#chips').innerHTML = CHIPS.map(
  ([label], i) => `<button class="chip" data-chip="${i}">${label}</button>`
).join('');

$('#chips').onclick = (e) => {
  const chip = e.target.closest('[data-chip]');
  if (!chip) return;

  const input = $('#in');
  input.value = CHIPS[chip.dataset.chip][1];
  input.focus();
  autoResizeInput();
  updateComposer();
};


/* ---------- Start up ---------- */

loadChats();

let savedTheme;
try {
  savedTheme = localStorage.getItem(THEME_KEY);
} catch {
  // ignore
}
document.documentElement.dataset.theme = savedTheme || 'dark';

renderAll();
