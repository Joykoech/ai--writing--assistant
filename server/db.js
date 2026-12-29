// server/db.js
const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'writing-assistant.db'));

// Enable WAL mode and foreign key constraints
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS drafts (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    content_type TEXT NOT NULL,
    tone TEXT NOT NULL,
    length TEXT DEFAULT 'medium',
    topic TEXT NOT NULL,
    provider TEXT,
    model TEXT,
    tokens_used INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS conversations (
    id TEXT PRIMARY KEY,
    draft_id TEXT,
    content_type TEXT DEFAULT 'blog',
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (draft_id) REFERENCES drafts(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    conversation_id TEXT NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS usage_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    provider TEXT NOT NULL,
    model TEXT NOT NULL,
    content_type TEXT,
    action TEXT NOT NULL,
    input_tokens INTEGER DEFAULT 0,
    output_tokens INTEGER DEFAULT 0,
    total_tokens INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );
`);

// Prepared statements for drafts
const insertDraft = db.prepare(`
  INSERT INTO drafts (id, title, content, content_type, tone, length, topic, provider, model, tokens_used)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const getDrafts = db.prepare(`
  SELECT * FROM drafts ORDER BY updated_at DESC
`);

const getDraftById = db.prepare(`
  SELECT * FROM drafts WHERE id = ?
`);

const updateDraft = db.prepare(`
  UPDATE drafts SET content = ?, title = ?, updated_at = datetime('now') WHERE id = ?
`);

const deleteDraft = db.prepare(`
  DELETE FROM drafts WHERE id = ?
`);

// Prepared statements for conversations and messages
const insertConversation = db.prepare(`
  INSERT INTO conversations (id, draft_id, content_type)
  VALUES (?, ?, ?)
`);

const linkConversationToDraft = db.prepare(`
  UPDATE conversations SET draft_id = ? WHERE id = ?
`);

const getConversationById = db.prepare(`
  SELECT * FROM conversations WHERE id = ?
`);

const insertMessage = db.prepare(`
  INSERT INTO messages (conversation_id, role, content)
  VALUES (?, ?, ?)
`);

const getConversationMessages = db.prepare(`
  SELECT role, content, created_at FROM messages WHERE conversation_id = ? ORDER BY id ASC
`);

// Prepared statements for usage tracking
const insertUsageLog = db.prepare(`
  INSERT INTO usage_logs (provider, model, content_type, action, input_tokens, output_tokens, total_tokens)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);

const getUsageTotalsStmt = db.prepare(`
  SELECT
    COUNT(*) AS total_requests,
    COALESCE(SUM(input_tokens), 0) AS input_tokens,
    COALESCE(SUM(output_tokens), 0) AS output_tokens,
    COALESCE(SUM(total_tokens), 0) AS total_tokens
  FROM usage_logs
`);

const getUsageByProviderStmt = db.prepare(`
  SELECT
    provider,
    model,
    COUNT(*) AS requests,
    COALESCE(SUM(input_tokens), 0) AS input_tokens,
    COALESCE(SUM(output_tokens), 0) AS output_tokens,
    COALESCE(SUM(total_tokens), 0) AS total_tokens
  FROM usage_logs
  GROUP BY provider, model
  ORDER BY total_tokens DESC
`);

const getUsageByContentTypeStmt = db.prepare(`
  SELECT
    COALESCE(content_type, 'other') AS content_type,
    COUNT(*) AS requests,
    COALESCE(SUM(total_tokens), 0) AS total_tokens
  FROM usage_logs
  GROUP BY content_type
  ORDER BY total_tokens DESC
`);

const getRecentUsageLogsStmt = db.prepare(`
  SELECT id, provider, model, content_type, action, input_tokens, output_tokens, total_tokens, created_at
  FROM usage_logs
  ORDER BY id DESC
  LIMIT 20
`);

function getUsageSummary() {
  return {
    totals: getUsageTotalsStmt.get(),
    byProvider: getUsageByProviderStmt.all(),
    byContentType: getUsageByContentTypeStmt.all(),
    recent: getRecentUsageLogsStmt.all(),
  };
}

module.exports = {
  db,
  insertDraft,
  getDrafts,
  getDraftById,
  updateDraft,
  deleteDraft,
  insertConversation,
  linkConversationToDraft,
  getConversationById,
  insertMessage,
  getConversationMessages,
  insertUsageLog,
  getUsageSummary,
};
