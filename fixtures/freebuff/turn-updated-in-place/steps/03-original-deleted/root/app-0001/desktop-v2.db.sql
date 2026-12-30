DELETE FROM messages WHERE thread_id = 't-1';
DELETE FROM threads WHERE id = 't-1';
INSERT INTO messages VALUES(4,'t-3','assistant','[{"kind":"text","text":"PRIVATE_TEXT"}]','[]','{"context": {"usedTokens": 999999}, "usage": {"inputTokens": 3000, "cachedInputTokens": 0, "outputTokens": 100, "totalTokens": 3100}, "costUsd": 0, "usageIncomplete": 1}',NULL,1796122800000);
