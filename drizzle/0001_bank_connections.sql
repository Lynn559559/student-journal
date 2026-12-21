CREATE TABLE bank_connections (
 user_id TEXT PRIMARY KEY NOT NULL,
 state TEXT NOT NULL DEFAULT '{}',
 lock_id TEXT,
 lock_until INTEGER NOT NULL DEFAULT 0
);
