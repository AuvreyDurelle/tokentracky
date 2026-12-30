//! Freebuff Desktop: `~/.config/freebuff-desktop/projects/<project>/desktop-v2.db`, one database per project, opened
//! read-only. Its store code is not public; the layout is what AgentsView (MIT, `kenn-io/agentsview`,
//! `docs/internal/session-format-sources.md`) and FreeTokens (MIT, `ZerroDevs/FreeTokens`, `internal/freebuff/desktop.go`)
//! found in the shipped app. Only usage, model and project fields leave SQLite, never message content.
//!
//! - An assistant row of `messages` is one turn; `metrics_json.usage` sums its requests as Freebuff's own
//!   `CloudTurnMetrics` does (`CodebuffAI/freebuff` `common/src/desktop-cloud/turn-metrics.ts`): input includes the
//!   cached prompt, output includes reasoning and the total is input plus output. It has no cache write. A turn marked
//!   `usageIncomplete` lacks some requests' usage; what it reports was used, so it counts. Turns are updated in place, so
//!   the database is read whole.
//! - Freebuff also runs Claude Code and Codex in tabs, which log the same usage themselves: only threads of its own agent
//!   (`harness_id` `codebuff`) count. Turns that ran in Freebuff's cloud (`request_id` `cloud:…`) are the account's, not
//!   this computer's, and every signed-in computer may hold them, so they are left out.
//! - A fork may hold copies of the thread it came from (`fork_source_thread_id`), so a turn is keyed by the first thread
//!   of its chain and its time.
//! - A thread keeps one model: its own, else the one selected in `world_snapshot`, else the user's own connection's. The
//!   app stores most of Freebuff's models under opaque keys, named here where Freebuff's public source says what they are.
//!
//! The Freebuff CLI (`~/.config/manicode`) records no usage, only the size of its latest request, so it is not read.
use super::adapters::{Adapter, SourceKind};
use super::opencode::has;
use super::parser::{Counted, EventMap, Invalid, Object, counter, epoch, file_name, keep, optional, text, usage_event};
use super::zed::{open, record};
use rusqlite::Connection;
use serde_json::Value;
use std::collections::HashMap;
use std::path::Path;
use tokentracky_core::{ParseResult, SourceCapabilities, TokenCounts, ToolId, UsageEvent};

const TURNS: &str = "WITH m AS (
    SELECT seq, thread_id, ts, CASE WHEN json_valid(metrics_json) THEN metrics_json END AS metrics
    FROM messages WHERE role = 'assistant' AND {local})
  SELECT thread_id, ts,
    json_extract(metrics, '$.usage.inputTokens') AS input,
    json_extract(metrics, '$.usage.cachedInputTokens') AS cached,
    json_extract(metrics, '$.usage.outputTokens') AS output,
    json_extract(metrics, '$.usage.reasoningOutputTokens') AS reasoning,
    json_extract(metrics, '$.usage.totalTokens') AS total
  FROM m WHERE json_type(metrics, '$.usage') = 'object' ORDER BY seq";
/// 9 November 2026, when Freebuff moved the key `m-61c26317cc` from MiMo v2.6 Flash to DeepSeek V4.1 Flash.
const SLOW_KEY_MOVED: i64 = 1_794_182_400_000;

/// A thread of Freebuff's own agent.
struct Thread {
    parent: Option<String>,
    project: Option<String>,
    model: Option<String>,
}
fn threads(db: &Connection) -> rusqlite::Result<HashMap<String, Thread>> {
    // Columns later versions added.
    let column =
        |name: &'static str| Ok::<_, rusqlite::Error>(if has(db, "threads", &[name])? { name } else { "NULL" });
    let (parent, snapshot, state) = (
        column("fork_source_thread_id")?,
        column("world_snapshot")?,
        column("harness_state")?,
    );
    let mut statement = db.prepare(&format!(
        "SELECT id, {parent}, project_path, coalesce(nullif(model, ''),
           CASE WHEN json_valid({snapshot}) THEN nullif(json_extract({snapshot}, '$.model'), '') END,
           CASE WHEN json_valid({state}) THEN CASE WHEN json_extract({state}, '$.inference.source') = 'byok'
             THEN json_extract({state}, '$.inference.model') END END)
         FROM threads WHERE harness_id = 'codebuff'"
    ))?;
    let rows = statement.query_map([], |row| {
        let thread = Thread {
            parent: row.get(1)?,
            project: row.get(2)?,
            model: row.get(3)?,
        };
        Ok((row.get::<_, String>(0)?, thread))
    })?;
    rows.collect()
}
/// The first thread of a fork's chain.
fn origin<'a>(threads: &'a HashMap<String, Thread>, mut thread: &'a str) -> &'a str {
    for _ in 0..threads.len() {
        match threads.get(thread).and_then(|thread| thread.parent.as_deref()) {
            Some(parent) if !parent.is_empty() => thread = parent,
            _ => break,
        }
    }
    thread
}

/// The model a turn at `at` used. Freebuff's keys are named in its `freebuff-model-presets.ts`,
/// `freebuff-picker-sections.ts` and `freebuff-desktop-sessions.ts`; one they do not name is kept as written. An
/// `fbm1.…` handle is a credential-like token that names nothing.
fn model_name(id: Option<&str>, at: i64) -> &str {
    match id {
        Some("m-61c26317cc") if at < SLOW_KEY_MOVED => "mimo-v2.6-flash",
        Some("m-61c26317cc" | "m-8db1ccbba6") => "deepseek-v4.1-flash",
        Some("m-79293c5b7d" | "m-5b6a604eb6") => "claude-haiku-5-5",
        Some("m-9877f4d3ee") => "beam-1.0",
        Some("m-ddc687c50f") => "nemotron-3.5-lightning",
        Some("m-916b95b337") => "ling-3.1-flash",
        Some("m-02244092cb") => "glyph-cluster",
        Some("m-a273b5e513") => "laguna-s-2.1",
        Some(id) if !id.starts_with("fbm1.") => id,
        _ => "unknown",
    }
}

/// Our kinds from a turn's usage: input includes the cached prompt; a total, when there is one, is input plus output.
fn counts(row: &Object) -> Counted<TokenCounts> {
    let (input, output) = (counter(row.get("input"), false)?, counter(row.get("output"), false)?);
    let cached = optional(row.get("cached"))?;
    let total = row.get("total").filter(|total| !total.is_null());
    if total.is_some() && counter(total, false)? != input.checked_add(output).ok_or(Invalid)? {
        return Err(Invalid);
    }
    Ok(TokenCounts {
        input: input.checked_sub(cached).ok_or(Invalid)?,
        output,
        cache_read: cached,
        cache_write: 0,
        reasoning: match row.get("reasoning") {
            None | Some(Value::Null) => None,
            reasoning => Some(counter(reasoning, false)?),
        },
        cache_write_1h: None,
    })
}
fn turn(row: &Object, threads: &HashMap<String, Thread>) -> Counted<Option<UsageEvent>> {
    let (Some(id), Some(at)) = (text(row.get("thread_id"), 512), row.get("ts").and_then(Value::as_i64)) else {
        return Ok(None);
    };
    let Some(thread) = threads.get(id) else {
        return Ok(None);
    };
    let model = Value::from(model_name(thread.model.as_deref(), at));
    let project = thread.project.as_deref().map(Value::from);
    usage_event(
        ToolId::Freebuff,
        &format!("{}|{at}", origin(threads, id)),
        id,
        text(project.as_ref(), super::parser::TEXT_LIMIT),
        text(Some(&model), 256).unwrap_or("unknown"),
        epoch(row.get("ts")),
        counts(row)?,
    )
}

fn read(path: &Path, known: &[UsageEvent]) -> rusqlite::Result<ParseResult> {
    let db = open(path)?;
    let (mut events, mut diagnostics) = (EventMap::default(), Vec::new());
    // The app creates the file before its tables.
    if has(&db, "threads", &["id", "project_path", "model", "harness_id"])?
        && has(&db, "messages", &["seq", "thread_id", "role", "metrics_json", "ts"])?
    {
        let threads = threads(&db)?;
        // The thread each turn was counted under: a copy never replaces the turn it was made from, even once that is gone.
        let mut counted: HashMap<String, String> = known
            .iter()
            .map(|event| (event.event_id.clone(), event.session_id.clone()))
            .collect();
        let local = if has(&db, "messages", &["request_id"])? {
            "coalesce(request_id, '') NOT LIKE 'cloud:%'"
        } else {
            "1"
        };
        let mut statement = db.prepare(&TURNS.replace("{local}", local))?;
        let mut rows = statement.query([])?;
        while let Some(row) = rows.next()? {
            let mut kept = Vec::new();
            let row = record(row)?;
            keep(turn(&row, &threads), &mut kept, &mut diagnostics);
            for event in kept {
                let first = counted
                    .entry(event.event_id.clone())
                    .or_insert_with(|| event.session_id.clone());
                if *first == event.session_id {
                    events.insert(event);
                }
            }
        }
    }
    Ok(ParseResult {
        events: events.into_events(),
        diagnostics,
        withdrawn: None,
    })
}

static FREEBUFF: Adapter = Adapter {
    capabilities: SourceCapabilities {
        tokens: true,
        models: true,
        projects: true,
        costs: false,
        quotas: false,
    },
    kind: |path| (file_name(path) == "desktop-v2.db").then_some(SourceKind::Sqlite),
    ledger: true,
    document: None,
    sidecars: None,
    database: Some(read),
    // Read whole every time (a watermark of 0): turns are updated in place.
    incremental: Some(|path, known, _| read(path, known).map(|result| (result, 0))),
    line: None,
    text: None,
    database_supersedes_documents: false,
};

/// The tool's adapter.
pub(crate) fn adapter(_tool: ToolId) -> Option<&'static Adapter> {
    Some(&FREEBUFF)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn names_published_keys_by_date_and_never_a_handle() {
        let slow = Some("m-61c26317cc");
        assert_eq!(model_name(slow, SLOW_KEY_MOVED - 1), "mimo-v2.6-flash");
        assert_eq!(model_name(slow, SLOW_KEY_MOVED), "deepseek-v4.1-flash");
        assert_eq!(model_name(Some("m-0000000000"), 0), "m-0000000000");
        assert_eq!(
            model_name(Some("deepseek/deepseek-v4-flash"), 0),
            "deepseek/deepseek-v4-flash"
        );
        assert_eq!(model_name(Some("fbm1.secret"), 0), "unknown");
        assert_eq!(model_name(None, 0), "unknown");
    }
    #[test]
    fn follows_forks_to_the_first_thread_even_in_a_loop() {
        let thread = |parent: Option<&str>| Thread {
            parent: parent.map(Into::into),
            project: None,
            model: None,
        };
        let threads = HashMap::from([
            ("a".to_owned(), thread(None)),
            ("b".to_owned(), thread(Some("a"))),
            ("c".to_owned(), thread(Some("b"))),
            ("orphan".to_owned(), thread(Some("gone"))),
            ("loop".to_owned(), thread(Some("loop"))),
        ]);
        assert_eq!(origin(&threads, "c"), "a");
        assert_eq!(origin(&threads, "orphan"), "gone");
        assert_eq!(origin(&threads, "loop"), "loop");
    }
}
