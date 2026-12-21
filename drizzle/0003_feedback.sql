CREATE TABLE IF NOT EXISTS feedback (
 id TEXT PRIMARY KEY NOT NULL,
 stage TEXT NOT NULL,
 import_type TEXT NOT NULL,
 error_text TEXT NOT NULL,
 message TEXT NOT NULL,
 attachment TEXT NOT NULL,
 created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS feedback_created_at ON feedback(created_at DESC);
