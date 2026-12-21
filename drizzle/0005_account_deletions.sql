CREATE TABLE IF NOT EXISTS account_deletions (
 account_key TEXT PRIMARY KEY NOT NULL,
 completed INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1))
);
