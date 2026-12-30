UPDATE messages SET metrics_json = '{"context": {"usedTokens": 999999}, "usage": {"inputTokens": 8000, "cachedInputTokens": 5000, "outputTokens": 250, "totalTokens": 8250}, "costUsd": 0, "usageIncomplete": 0}' WHERE seq = 1;
DELETE FROM messages WHERE thread_id = 't-2';
DELETE FROM threads WHERE id = 't-2';
