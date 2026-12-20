/*
 * Sibyl – tiny Markdown renderer
 *
 * Supports: fenced code blocks, inline code, bold, headings (# to ###),
 * bullet lists, numbered lists and paragraphs. All input is HTML-escaped first.
 */

function escapeHtml(text) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };
  return text.replace(/[&<>]/g, (ch) => entities[ch]);
}

function renderMarkdown(text) {
  const codeBlocks = [];

  // 1. Escape the text, then swap fenced code blocks for placeholders
  //    so the other rules below don't touch their contents.
  let html = escapeHtml(text).replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) => {
    codeBlocks.push(
      '<div class="code">' +
        '<div class="ch"><span>' + (lang || 'code') + '</span><button data-copy>Copy</button></div>' +
        '<pre><code>' + code + '</code></pre>' +
      '</div>'
    );
    return '\u0000' + (codeBlocks.length - 1) + '\u0000';
  });

  // 2. Inline formatting and headings
  html = html
    .replace(/`([^`\n]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
    .replace(/^#{1,3} (.+)$/gm, '<h4>$1</h4>');

  // 3. Bullet lists
  html = html.replace(/(^|\n)((?:[-*] .+(?:\n|$))+)/g, (_, lead, list) => {
    const items = list.trim().split('\n').map((line) => '<li>' + line.slice(2) + '</li>');
    return lead + '<ul>' + items.join('') + '</ul>\n';
  });

  // 4. Numbered lists
  html = html.replace(/(^|\n)((?:\d+\. .+(?:\n|$))+)/g, (_, lead, list) => {
    const items = list.trim().split('\n').map((line) => '<li>' + line.replace(/^\d+\. /, '') + '</li>');
    return lead + '<ol>' + items.join('') + '</ol>\n';
  });

  // 5. Everything else becomes paragraphs
  html = html
    .split(/\n{2,}/)
    .map((block) => {
      const isBlockElement = /^(<(ul|ol|h4)|\u0000)/.test(block.trim());
      return isBlockElement ? block : '<p>' + block.replace(/\n/g, '<br>') + '</p>';
    })
    .join('');

  // 6. Put the code blocks back
  return html.replace(/\u0000(\d+)\u0000/g, (_, index) => codeBlocks[index]);
}
