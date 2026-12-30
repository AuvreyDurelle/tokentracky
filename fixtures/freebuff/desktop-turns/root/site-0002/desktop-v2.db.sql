PRAGMA journal_mode=WAL;
BEGIN TRANSACTION;
CREATE TABLE threads (id TEXT PRIMARY KEY, project_path TEXT NOT NULL, harness_id TEXT NOT NULL, model TEXT);
CREATE TABLE messages (seq INTEGER PRIMARY KEY AUTOINCREMENT, thread_id TEXT NOT NULL, role TEXT NOT NULL, parts_json TEXT NOT NULL DEFAULT '[]', metrics_json TEXT NOT NULL DEFAULT '{}', ts INTEGER NOT NULL);
INSERT INTO threads VALUES('t-other','/work/site','codebuff','deepseek/deepseek-v4-flash');
INSERT INTO messages VALUES(2,'t-other','assistant','[{"kind":"text","text":"PRIVATE_TEXT"}]','{"context": {"usedTokens": 999999}, "usage": {"inputTokens": 500, "cachedInputTokens": 100, "outputTokens": 25}, "costUsd": 0, "usageIncomplete": 0}',1795165210000);
COMMIT;
