CREATE TABLE IF NOT EXISTS newsletters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  issue_label TEXT DEFAULT '',
  template TEXT DEFAULT 't1',
  status TEXT DEFAULT 'draft',
  publish_at TEXT,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_newsletters_status_pub ON newsletters(status, publish_at);
