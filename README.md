# AI Writing Assistant

A full-stack AI Writing Assistant built with **React (Vite)**, **Express**, **SQLite (`better-sqlite3`)**, and a provider-agnostic LLM wrapper supporting **Anthropic (Claude)** and **OpenAI (GPT)**.

## Features

### Core Features
- **Content Generation**: Create blog posts, emails, and social media posts from a topic or brief
- **Tone Selection**: Choose between `formal`, `casual`, and `persuasive`
- **Length Control**: Pick `short` (150–250 words), `medium` (400–600 words), or `long` (800–1200 words)
- **Edit & Regenerate**: Edit generated content inline or regenerate with the same or updated settings
- **Multi-Turn Refinement**: Chat panel preserves full conversation history for iterative editing
- **Saved Drafts**: Persist drafts to SQLite with search, filtering, inline editing, and deletion

### Bonus Features Included
- **Provider Toggle**: Switch between Claude and GPT directly from the UI (with API key status indicators)
- **Prompt Templates Library**: Pre-built briefs for product launches, job postings, event invitations, and social posts
- **Export to Markdown**: Download generated content or saved drafts as `.md` files
- **Usage Tracking Dashboard**: Track total requests, input/output tokens, provider breakdown, and recent activity
- **Dark Mode**: Light/dark theme toggle persisted in `localStorage`

## Project Structure

```text
ai-writing-assistant/
├── server/
│   ├── server.js          # Express API routes and validation
│   ├── llm.js             # Provider-agnostic Anthropic/OpenAI wrapper
│   ├── prompts.js         # Prompt templates, tone & length configs
│   ├── db.js              # SQLite schema and prepared statements
│   ├── .env.example       # Environment variable template
│   └── package.json
├── client/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── main.jsx
│   │   └── components/
│   │       ├── GenerateForm.jsx
│   │       ├── ContentDisplay.jsx
│   │       ├── ChatPanel.jsx
│   │       ├── DraftList.jsx
│   │       ├── TemplateLibrary.jsx
│   │       └── UsageDashboard.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── samples/
│   └── sample-generations.md
└── README.md
```

## Setup Instructions

### Prerequisites
- Node.js 18+ (tested with Node.js 24)
- At least one API key from [Anthropic](https://console.anthropic.com/) or [OpenAI](https://platform.openai.com/)

### 1. Backend Setup

```bash
cd server
npm install
```

Configure `server/.env` (copy from `server/.env.example` if needed):

```env
ANTHROPIC_API_KEY=sk-ant-api03-your-key-here
OPENAI_API_KEY=sk-proj-your-key-here
DEFAULT_LLM_PROVIDER=anthropic
PORT=3001
```

> **Security:** Keep API keys strictly in `server/.env`. Never expose them in `client/` or commit `.env` to Git.

Start the backend:

```bash
npm run dev
```

The API runs on `http://localhost:3001`.

### 2. Frontend Setup

In a separate terminal:

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

> **Note (Windows PowerShell):** If `npm` fails with a script execution policy error, run `npm.cmd` instead (e.g., `npm.cmd run dev`).

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Health check and provider configuration status |
| `GET` | `/api/templates` | Fetch pre-built prompt templates |
| `GET` | `/api/usage` | Token usage summary and recent activity logs |
| `POST` | `/api/generate` | Generate new content and start a conversation |
| `POST` | `/api/chat` | Send a follow-up refinement message |
| `GET` | `/api/conversations/:id` | Retrieve messages in a conversation |
| `POST` | `/api/drafts` | Save a draft to SQLite |
| `GET` | `/api/drafts` | List all saved drafts |
| `GET` | `/api/drafts/:id` | Get a single draft |
| `PATCH` | `/api/drafts/:id` | Update a draft's title or content |
| `DELETE` | `/api/drafts/:id` | Delete a draft |

## Quick API Smoke Tests

```bash
# Health check
curl http://localhost:3001/api/health

# Generate content (requires a valid API key in server/.env)
curl -X POST http://localhost:3001/api/generate \
  -H "Content-Type: application/json" \
  -d '{"topic":"Benefits of SACCOs for young Kenyans","contentType":"blog","tone":"casual","length":"short"}'

# Save a draft
curl -X POST http://localhost:3001/api/drafts \
  -H "Content-Type: application/json" \
  -d '{"title":"SACCO Benefits","content":"Test content here...","contentType":"blog","tone":"casual","topic":"SACCOs"}'

# Fetch all drafts
curl http://localhost:3001/api/drafts

# Delete a draft
curl -X DELETE http://localhost:3001/api/drafts/<draft-id>
```

## Sample Generations

See [samples/sample-generations.md](samples/sample-generations.md) for examples covering different content types and tones.
