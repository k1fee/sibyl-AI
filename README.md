# Sibyl

A clean, lightweight AI chat interface that runs in the browser. Sibyl gives you a ChatGPT-style chat window with saved history, a light and dark theme, and a simple way to connect any AI backend.

No frameworks, no build step, no dependencies. Just HTML, CSS and JavaScript.

## Features

- Chat interface with markdown rendering (code blocks, lists, headings, bold, inline code)
- Chat history saved locally in your browser, with search and grouping (Today / This week / Earlier)
- Light and dark theme (remembered between visits)
- Copy any reply or code block, and regenerate the last answer
- Stop a reply while it is loading
- Export a conversation as a Markdown file
- Quick-start suggestion cards and prompt chips
- Responsive layout with a slide-in sidebar on mobile

## Project structure

```
sibyl/
├── index.html          Page markup
├── css/
│   └── style.css       All styling and themes
├── js/
│   ├── config.js       Backend settings (set your endpoint here)
│   ├── markdown.js     Small markdown-to-HTML renderer
│   └── app.js          Chat logic, rendering and events
├── assets/
│   └── favicon.svg     Logo / browser tab icon
├── LICENSE
└── README.md
```

## Getting started

1. Download or clone this repository.
2. Open `index.html` in a modern browser.

That's it. Out of the box Sibyl runs in **demo mode**, which shows a placeholder reply so you can try the interface.

## Connecting your own AI

Open `js/config.js` and set `endpoint` to the URL of your backend:

```js
const CONFIG = {
  endpoint: 'https://your-server.example.com/chat'
};
```

Sibyl sends a `POST` request with a JSON body:

```json
{
  "messages": [
    { "role": "user", "content": "Hello!" }
  ]
}
```

Your backend must respond with:

```json
{ "reply": "Hi! How can I help?" }
```

Keep any API keys on your server, never inside this front-end code. Your backend also needs to allow requests from wherever Sibyl is hosted (CORS).

## Run online with GitHub Pages

1. Go to your repository **Settings -> Pages**.
2. Under **Branch**, choose `main` and `/ (root)`, then click **Save**.
3. After a minute, Sibyl will be live at `https://<your-username>.github.io/<repo-name>/`.

## Privacy

Chats are stored only in your browser's local storage. Nothing is sent anywhere unless you configure an endpoint, and then messages go only to that endpoint. Use **Clear all** in the sidebar to wipe the history.

## License

This project is **free to use and test**, but you may **not copy, modify, or redistribute it without permission**. See the [LICENSE](LICENSE) file for the full terms.

If you would like permission to use it beyond what the license allows, please get in touch through my GitHub profile.
