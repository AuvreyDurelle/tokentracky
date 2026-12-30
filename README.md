<div align="center">

<img src="apps/mac/icons/icon.png" alt="Tokentracky icon" width="96" />

# Tokentracky

**Waste tokens, not time.**

The public leaderboard for AI coding tokens. Tokentracky reads the usage records that **30 AI coding tools** already keep, shows you your numbers privately in a menu-bar app, and ranks you on [tokentracky.com](https://tokentracky.com) once you join.<br/>Token counts only: never prompts, code or project names.

[![Latest release](https://img.shields.io/github/v/release/AuvreyDurelle/tokentracky?color=4f56b8&label=release)](https://github.com/AuvreyDurelle/tokentracky/releases/latest)
[![npm](https://img.shields.io/npm/v/tokentracky?color=4f56b8&logo=npm&logoColor=white)](https://www.npmjs.com/package/tokentracky)
[![Homebrew](https://img.shields.io/github/v/release/AuvreyDurelle/tokentracky?label=brew&color=F8B73E&logo=homebrew&logoColor=white)](https://github.com/AuvreyDurelle/homebrew-tokentracky)
[![macOS · Windows · Linux](https://img.shields.io/badge/macOS%20%C2%B7%20Windows%20%C2%B7%20Linux-lightgrey)](https://github.com/AuvreyDurelle/tokentracky/releases/latest)
[![CI](https://github.com/AuvreyDurelle/tokentracky/actions/workflows/ci.yml/badge.svg)](https://github.com/AuvreyDurelle/tokentracky/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

<a href="https://github.com/AuvreyDurelle/tokentracky/releases/latest/download/Tokentracky.dmg"><img src="https://img.shields.io/badge/Download_for_Mac-000000?style=for-the-badge&logo=apple&logoColor=white" alt="Download for Mac" /></a>
<a href="https://github.com/AuvreyDurelle/tokentracky/releases/latest/download/Tokentracky-setup.exe"><img src="https://img.shields.io/badge/Download_for_Windows-0067b8?style=for-the-badge" alt="Download for Windows" /></a>
<a href="#install"><img src="https://img.shields.io/badge/Get_it_for_Linux-333333?style=for-the-badge&logo=linux&logoColor=white" alt="Get it for Linux" /></a>

**[Leaderboard](https://tokentracky.com)** · **[How it works](https://tokentracky.com/join)** · **[CLI guide](crates/cli/README.md)**

<br/>

<img src="docs/screenshots/app-hero.png" alt="The Tokentracky dashboard's Tokens page charting a month of usage by tool, with the menu-bar popover open over it showing today's tokens, cost, tool mix and streak" width="880" />

<sub>The dashboard and the menu-bar popover, showing synthetic usage.</sub>

</div>

<br/>

## Highlights

<table>
<tr>
<td width="33%" valign="top">

**Private by default**<br/>
Logs are read where they are, databases read-only. Your usage stays on your computer until you join, and then only aggregated usage and sync metadata leave it: never prompts, code or project names.

</td>
<td width="33%" valign="top">

**30 tools**<br/>
Claude Code, Codex, Gemini CLI, GitHub Copilot, OpenCode, Cline, Grok Build and 23 more. History you already have counts the moment you join.

</td>
<td width="33%" valign="top">

**A public leaderboard**<br/>
The community's totals for the week, month or all time, a podium, per-tool filters and the ranked list. Reading it needs no account. Rankings are client-reported usage, not verified spending or productivity.

</td>
</tr>
<tr>
<td valign="top">

**Your numbers at a glance**<br/>
The popover has today, your week, month and all time, tool mix and streak. The dashboard charts tokens by tool, model, project and token type.

</td>
<td valign="top">

**Honest cost estimates**<br/>
A bundled [LiteLLM](https://github.com/BerriAI/litellm) price table and a short [curated list](crates/pricing/data/curated-prices.json), both refreshed daily. An unknown price shows as unknown, never $0.

</td>
<td valign="top">

**Profiles worth sharing**<br/>
`/u/<name>` with streaks, a 52-week calendar, tool mix and top models. Achievements from bronze to diamond, clubs, share cards and README badges.

</td>
</tr>
</table>

## Install

**Ask your AI.** Tell a coding agent that can run commands on your computer, such as Claude Code, Codex or Cursor:

```text
install tokentracky from tokentracky.com
```

It picks the install that suits your computer, and you approve the sign-in in your browser.

**Or install the app yourself.** It sits in the menu bar on macOS and in the tray on Windows and Linux, and keeps uploading once you join.

| Platform | Download | Then |
| --- | --- | --- |
| **macOS** 13+, Apple Silicon | [`Tokentracky.dmg`](https://github.com/AuvreyDurelle/tokentracky/releases/latest/download/Tokentracky.dmg) | Drag Tokentracky to Applications, or `brew install --cask auvreydurelle/tokentracky/tokentracky` |
| **Windows** x64 | [`Tokentracky-setup.exe`](https://github.com/AuvreyDurelle/tokentracky/releases/latest/download/Tokentracky-setup.exe) | Run it. It installs for your user, without admin rights |
| **Linux** x64, Debian or Ubuntu | [`Tokentracky.deb`](https://github.com/AuvreyDurelle/tokentracky/releases/latest/download/Tokentracky.deb) | `sudo apt install ./Tokentracky.deb` |
| **Linux** x64, other distributions | [`Tokentracky.AppImage`](https://github.com/AuvreyDurelle/tokentracky/releases/latest/download/Tokentracky.AppImage) | `chmod +x` it and open it |

The Mac app, the Windows app and the AppImage update themselves; a .deb is updated by installing the next one.

<details>
<summary><b>First launch: "Tokentracky Not Opened" on macOS, SmartScreen on Windows</b></summary>

<br/>

The apps are not signed by Apple or Microsoft yet, so each system warns the first time. You only do this once.

**macOS 15 and later.** Tokentracky is ad-hoc signed, not notarized.

1. Open Tokentracky and click **Done** when macOS refuses.
2. Open **System Settings → Privacy & Security** and scroll to **Security**. It says *"Tokentracky" was blocked to protect your Mac.*
3. Click **Open Anyway**, then confirm with your password or Touch ID.

**macOS 13 and 14.** Control-click Tokentracky in Applications, choose **Open**, then **Open** again. The steps above also work.

**Windows.** If SmartScreen says Windows protected your PC, choose **More info → Run anyway**.

</details>

### The CLI

For the terminal, Linux, Windows or a Mac without the app. One command joins the leaderboard:

```sh
npx tokentracky login
```

It reads the tools it finds while you approve this computer in the browser, so your history counts straight away. Then it opens the Tokentracky app if it is installed, which keeps uploading. On a Mac without the app it offers to install it first; say no and the CLI keeps uploading for as long as its terminal stays open. On Linux and Windows without the app it keeps uploading in the background: a systemd user service on Linux, a sign-in item on Windows ([background job](crates/cli/README.md#background-job)).

Or install it. The npm package is a small Node 18+ launcher that downloads the verified native binary; the Homebrew formula needs no Node.

```sh
npm i -g tokentracky                                # or: brew install auvreydurelle/tokentracky/tokentracky-cli

tokentracky serve     # private dashboard on a loopback port; reads the tools it finds
tokentracky status    # totals, tracked tools, leaderboard link, last refresh
tokentracky login     # join the leaderboard in the browser, then keep uploading
tokentracky open      # the dashboard of the Tokentracky running on this computer
tokentracky doctor    # health check
```

Both the app and the CLI read the usual folders of the tools they find as soon as they open, and any other folders you choose. Your usage data stays on your computer until you connect it to the leaderboard. Every command is in the [CLI guide](crates/cli/README.md).

<details>
<summary><b>Linux and Windows without Node</b></summary>

<br/>

Download the CLI for your system from the [latest release](https://github.com/AuvreyDurelle/tokentracky/releases/latest) and compare it with `SHA256SUMS`:

- **Linux:** `tokentracky-<version>-linux-x86_64` or `tokentracky-<version>-linux-aarch64`, one static binary that runs on every distribution. Run `chmod +x` on it and put it on your `PATH` as `tokentracky`.
- **Windows:** `tokentracky-<version>-windows-x86_64.exe`. It is not signed yet, so SmartScreen may say Windows protected your PC: choose **More info → Run anyway**. The npm install shows no warning.

</details>

## A closer look

<table>
<tr>
<td width="50%" valign="top">

**Leaderboard.** The public board's community totals, tool split and rankings, inside the app.

<img src="docs/screenshots/app-leaderboard.png" alt="The app's Leaderboard page: community total tokens, builders on the board, tool split, a cumulative chart and the rankings" />

</td>
<td width="50%" valign="top">

**Achievements.** Token Titan, Big Day, Streak and more, each in bronze, silver, gold and diamond.

<img src="docs/screenshots/app-achievements.png" alt="The app's Achievements page: tiers earned, the best badges so far and progress to the next tier" />

</td>
</tr>
<tr>
<td width="50%" valign="top">

**Profiles.** Every member's page on tokentracky.com: totals, streaks, best day, favourite model and charts.

<img src="docs/screenshots/profile.png" alt="A member profile on tokentracky.com with totals, streak, best day, favourite model and a daily token chart" />

</td>
<td width="50%" valign="top">

**How it works.** Code as usual, watch the menu bar count, climb the board. The numbers in this one are made up.

<img src="docs/screenshots/how.png" alt="Diagram: a coding session, the menu-bar popover counting today's tokens, and the weekly leaderboard" />

</td>
</tr>
</table>

## How it works

```mermaid
flowchart LR
    A["Your AI coding tools<br/>Claude Code · Codex · Gemini CLI · Copilot<br/>OpenCode · Cline · Grok Build · 23 more"] -->|"their own usage logs,<br/>read in place"| B["Tokentracky<br/>app or CLI"]
    B --> C[("~/.tokentracky<br/>on your computer")]
    C --> D["Menu bar and dashboard<br/>(private)"]
    C -.->|"after you join:<br/>daily totals"| E[("tokentracky.com")]
    E --> F["Leaderboard · profiles<br/>badges · cards"]
```

1. Your AI coding tools log their own token usage as you work.
2. Tokentracky reads those records where they are (databases are opened read-only) and keeps the usage metadata: day, tool, model, token counts. Logs may contain conversation text; prompts, responses and code are not retained or uploaded.
3. Your history stays in `~/.tokentracky`. The menu bar, dashboard and CLI all read it there.
4. Once you join, usage is refreshed and pushed every 5 minutes. A cycle with no new usage uploads nothing, and failed uploads back off from 1 to 30 minutes.

**Good to know**

- **One file it changes.** Collection is passive, with one exception: when Gemini CLI's `~/.gemini` folder exists, Tokentracky adds a `SessionEnd` hook to its `settings.json` (backing the file up first, and leaving a file it cannot read as plain JSON alone), so a finished session shows up within seconds rather than at the next five-minute refresh. `tokentracky uninstall` removes it.
- **Every computer, one account.** Up to 10 active computers add to one account, and the same usage seen on two of them counts once.
- **Fair play.** Uploads are checked against other members' totals as they arrive. A day far above everyone else's is hidden from public pages until a person reviews it; the member sees which days on their profile page. Only a person can ban an account.
- **Updates itself.** Release builds check for updates shortly after launch and every six hours. **Update now** downloads, verifies and installs (on Windows the app closes to install it); on macOS and Linux, **Restart now** when ready; **Later** waits 24 hours for that version, across relaunches too. Development builds have updating disabled.

## Privacy

| Published once you join | Never leaves your computer |
| --- | --- |
| UTC day, tool and model id (where the tool logs one) | Prompts, responses and code |
| Token total and its split by type: input, output, cache read, cache write and reasoning | Project names and repository paths |
| Estimated cost (empty when the price is unknown) | Session identifiers |
| Operational revision/generation, collector UUID and sync-receipt fields | Usage-limit readings |
| Token totals by tool for the last 24 whole UTC hours and the hour under way | The one-hour cache-write split and service tier |

No project or session identities are included in the operational fields. Account creation alone publishes nothing; connecting a computer publishes all eligible history, with tool split, model mix and estimated cost, and deleting your account removes it all.

The price table and the curated list refresh once a day from GitHub, so a curated price merged to `main` reaches the app without a release; set `TOKENTRACKY_PRICING_REFRESH=off` to keep the bundled copies and make no download.

<details>
<summary><b>Usage limits, for a coming Limits page</b></summary>

<br/>

While Claude Code is turned on, Tokentracky also reads Claude Code's own record of its latest usage-limit reading in `~/.claude.json` (`$CLAUDE_CONFIG_DIR/.claude.json` when that is set). It keeps only the limit figures (how much of the 5-hour, 7-day and 7-day Opus limits is used, when each resets, and when Claude Code took the reading), only when the reading belongs to the account signed in there, and nothing else from that file. For Codex it keeps the latest rate-limit figures from the logs it already reads. No credential is used or kept, and nothing is fetched. The figures stay on this computer and are never uploaded; the Rust local API serves them at `GET /api/local/limits`. The Quotas column stays No until the Limits page is available.

</details>

## Supported tools

Claude Code · Codex · Gemini CLI · Cline · Roo Code · Kilo Code · OpenCode · Every Code · Mimo Code · DuMate · pi · oh-my-pi · OmO · Prime Agent · MiniMax Code · CodeBuddy · Kimi Code · Command Code · DeepSeek Harness · LM Studio · GitHub Copilot · Unsloth Studio · ZCode · Zed Agent · OpenClaw · Hermes Agent · Goose · Grok Build · Antigravity · Freebuff Desktop

Cursor (no verified local usage format) and Reasonix are not read yet, nor is the Freebuff CLI, which records no token usage. Claude.ai and ChatGPT website conversations are not included. Missing a tool? [Open an issue](https://github.com/AuvreyDurelle/tokentracky/issues/new).

<details>
<summary><b>Where each tool's records are read, and what they contain</b></summary>

<br/>

The columns match `SourceStatus.capabilities`; a test keeps them in step.

| Tool | Local records read | Tokens | Models | Projects | Reported cost | Quotas |
| --- | --- | --- | --- | --- | --- | --- |
| Claude Code | `~/.claude/projects` JSONL transcripts, and T3 Code's `~/t3-routing/.runtime/profiles/claude/projects` | Yes | Yes | Yes | No | No |
| Codex | `~/.codex/sessions` and `~/.codex/archived_sessions` JSONL rollouts, including compressed `rollout-*.jsonl.zst` archives, and the same folders in T3 Code's `~/t3-routing/.runtime/profiles/codex` | Yes | Yes | Yes | No | No |
| Cursor | Not supported: no verified local usage format | No | No | No | No | No |
| Gemini CLI | `~/.gemini/tmp/*/chats` session JSONL and legacy JSON | Yes | Yes | No | No | No |
| Cline | `~/.cline/data/sessions` transcripts; classic extension tasks in each editor's `globalStorage/saoudrizwan.claude-dev/tasks` | Yes | Yes | Yes | No | No |
| Roo Code | Extension tasks in each editor's `globalStorage/rooveterinaryinc.roo-cline/tasks` | Yes | Yes | Yes | No | No |
| Kilo Code | Version 7 `~/.local/share/kilo/kilo.db` (opened read-only); version 5 tasks in each editor's `globalStorage/kilocode.kilo-code/tasks` retained alongside the database by the Rust collector | Yes | Yes | Yes | No | No |
| OpenCode | `~/.local/share/opencode/opencode.db` (opened read-only) and pre-1.2 `storage/message` files | Yes | Yes | Yes | No | No |
| Every Code | `~/.code/sessions` JSONL rollouts; older rollouts often name no model, which stays unknown | Yes | Yes | Yes | No | No |
| Mimo Code | `~/.local/share/mimocode/mimocode.db` (opened read-only), only Mimo's own `mimo` and `xiaomi` providers, not the Claude Code, Codex and OpenCode history it mirrors | Yes | Yes | Yes | No | No |
| DuMate | `opencode.db` in each install's `qianfan_desk_xdg/<install-id>/data/opencode` folder on Windows (opened read-only; on macOS choose the folder), only its `QianfanPersonalQuota` provider, not the history it imports | Yes | Yes | Yes | No | No |
| pi | `~/.pi/agent/sessions` and `~/.multica/pi-sessions` session JSONL, forked sessions counted once | Yes | Yes | Yes | No | No |
| oh-my-pi | `~/.omp/agent/sessions` session JSONL, with the subagent sessions nested in each session's folder | Yes | Yes | Yes | No | No |
| OmO | `~/.omo/agent/sessions` session JSONL. Anthropic-subscription turns mirrored in Claude Code logs count once under OmO when their provider message IDs match | Yes | Yes | Yes | No | No |
| Prime Agent | `~/.prime/agent/sessions` session JSONL, not the child usage a parent session repeats | Yes | Yes | Yes | No | No |
| MiniMax Code | `~/.minimax/v2/sessions/<date>/<session>/messages.jsonl` histories; no working folder is recorded | Yes | Yes | No | No | No |
| CodeBuddy | `~/.codebuddy/projects` session JSONL, not the IDE extension's logs; no working folder is recorded | Yes | Yes | No | No | No |
| Kimi Code | `~/.kimi-code/sessions` agent `wire.jsonl` logs, and legacy kimi-cli `~/.kimi/sessions` logs, which record no model or working folder | Yes | Yes | Yes | No | No |
| Command Code | `~/.commandcode/projects` session JSONL; usage stays counted when a log is rewritten, and forked copies count once | Yes | Yes | Yes | No | No |
| DeepSeek Harness | `~/.dsh/sessions` (or `$DSH_HOME/sessions`) session logs `session[.vN].jsonl`, including compressed `.jsonl.zstd` logs | Yes | Yes | Yes | No | No |
| LM Studio | `~/.lmstudio/server-logs` text logs: only the id, model, time and token usage of each logged response | Yes | Yes | No | No | No |
| GitHub Copilot | `~/.copilot/session-store.db` usage table (opened read-only); Copilot Chat's OpenTelemetry `*.jsonl` exports in `~/.copilot/otel` and `~/.copilot-otel`, which exist only if you turned on Copilot's file exporter (Tokentracky never does); CLI spans there are left to the session store, which holds the same requests | Yes | Yes | No | No | No |
| Unsloth Studio | `~/.unsloth/studio/studio.db` (opened read-only): the usage Studio records on each chat reply, a forked chat's copied replies counted once, and the receipts of requests made to its API with a key. Models running in Studio are named `local/<model>`; an API receipt does not say whether a local model answered, so its model is kept as written | Yes | Yes | No | No | No |
| ZCode | `~/.zcode/cli/db/db.sqlite` (opened read-only): its `model_usage` table, and older messages from before that table; not the bundled Claude Code, Codex and Gemini CLI sub-agents, which those tools log themselves | Yes | Yes | Yes | No | No |
| Zed Agent | `~/Library/Application Support/Zed/threads/threads.db` (opened read-only; each thread decoded in memory for its running token total and model only). Each scan counts the growth of a thread's total, dated when the thread was last saved, so its hour and day are coarse | Yes | Yes | No | No | No |
| OpenClaw | `~/.openclaw/agents/*/agent/openclaw-agent.sqlite` (opened read-only) and `agents/*/sessions` session JSONL with its reset and deletion archives; a message in several of them counts once. Compaction checkpoints and cold archives are not read | Yes | Yes | No | No | No |
| Reasonix | Not read yet | No | No | No | No | No |
| Hermes Agent | `~/.hermes/state.db` and `profiles/*/state.db` (opened read-only), not the copies in `state-snapshots` and `backups`. Each scan counts the growth of a session's running total, dated at its latest activity, so its hour and day are coarse | Yes | Yes | No | No | No |
| Goose | `~/.local/share/goose/sessions/sessions.db` (opened read-only): one record per model request, and for sessions from before Goose kept those, the growth of their running totals, dated when the session was last updated (coarse) | Yes | Yes | No | No | No |
| Grok Build | `~/.grok/sessions/<project>/<session>/updates.jsonl`: each completed prompt's usage by model, with the cost xAI billed for it; prompts Grok recorded no usage for (most were cancelled) are not counted, and the session's conversation files are never opened | Yes | Yes | Yes | Yes | No |
| Antigravity | `~/.gemini/antigravity`, `antigravity-ide`, `antigravity-insiders` and `antigravity-cli`, and T3 Code's `~/.t3/userdata/providers/antigravity`: each conversation's `brain/<id>/.system_generated/logs/transcript.jsonl`, with the usage Antigravity recorded in `conversations/<id>.db` (opened read-only) where it did. Turns it recorded none for are estimated from the transcript's text, a token per CJK character or per four others, as TokenTracker does; the text is counted and dropped. Encrypted `conversations/*.pb` files are never opened | Yes | Yes | No | No | No |
| Freebuff Desktop | `~/.config/freebuff-desktop/projects/<project>/desktop-v2.db` (opened read-only): the usage of each turn of Freebuff's own agent, a forked chat's copied turns counted once. Its Claude Code and Codex tabs are left to those tools' own logs, and turns run in Freebuff's cloud are not counted. Some installs keep the database in the project's `.freebuff` folder; choose that folder to read it | Yes | Yes | Yes | No | No |

**Projects** is the folder a session ran in; it stays on this computer and is never uploaded. Gemini CLI records only a hash of the project folder, so its usage has no project; classic Cline extension tasks do not record one either. **Reported cost** is No for every tool but Grok Build: costs a tool writes into its logs are ignored, and estimated cost comes from the price table whenever the model is known. Grok Build records what xAI billed for each prompt, every long-context rate included; that cost is kept, and the table (xAI's Grok API rates) prices only prompts Grok marks partial or incomplete.

</details>

## Join the leaderboard

The hosted site's home page is the public leaderboard. Reading it needs no account.

1. In the app, open **Settings** and click **Join…** under Leaderboard (the leaderboard's **Join the leaderboard** button leads there), or run `tokentracky login`. It shows a short code and opens [tokentracky.com](https://tokentracky.com) in your browser.
2. **Sign in** with GitHub, Google, or email and password (GitHub and Google appear only after provider activation). Account creation alone publishes nothing.
3. **Name and connect.** One screen has your leaderboard name (prefilled from your GitHub username and checked against names already on the board), the code to match and the computer's name. Check that the code matches and click **Connect**. Connecting publishes all eligible history, with tool split, model mix and estimated cost, and the page says so; deleting your account removes it all. The app collects its device credential by itself, so no token is copied.
4. **Done.** The last screen shows your board row once the first upload lands, and your README badge. Your profile page (`/u/<name>`) has a share card for this week, this month or all time, with **Post on X**.

The app and CLI default to `https://tokentracky.com`; saved links keep their origin, and `TOKENTRACKY_CLOUD_URL` is an explicit override.

<details>
<summary><b>How connecting works</b></summary>

<br/>

The collector calls `POST /api/device-auth` (anonymous, rate-limited to 10 per minute per client) with its name and, on a Mac, its machine id, and receives a poll secret plus a user code valid for ten minutes. The signed-in browser reads and approves the code (`GET /api/device-auth/:code`, `POST /api/device-auth/:code/approve`). The collector then calls `POST /api/device-auth/poll` with the poll secret, and the device token is minted once, at pickup. Only hashes of the poll secret and device token are stored. Locally these steps are `POST /api/local/connect` and `POST /api/local/connect/poll`.

</details>

<details>
<summary><b>Several computers, reconnecting and leaving</b></summary>

<br/>

Every connected computer adds to one account, up to 10 active computers. Identical day, tool, model, token total and token-type breakdown across computers counts once; different buckets add together. Connecting the same Mac again replaces its earlier connection and totals, using a salted hash of its hardware UUID (the UUID stays local). Rename or disconnect computers on the account page; disconnecting retains published history.

Every upload checks the current publication. A publication saved before sharing was fixed, with a history cutoff or something switched off, was widened once by the hosted migration; its app stops syncing until you click **Reconnect**. Disconnecting it, or **Unlink this Mac** in the app's Settings, stops that computer's uploads, and what it already published stays until you delete your account.

</details>

## README badges and cards

Show your standing on GitHub. Your profile and account pages give you the markdown:

```markdown
[![Tokentracky](https://tokentracky.com/badge/YOUR_NAME.svg)](https://tokentracky.com/u/YOUR_NAME?ref=readme)
[![Tokentracky](https://tokentracky.com/card/YOUR_NAME.svg)](https://tokentracky.com/u/YOUR_NAME?ref=readme)
```

<p align="center">
  <a href="https://tokentracky.com/u/auvreydurelly?ref=readme"><img src="https://tokentracky.com/badge/auvreydurelly.svg?label=author%20tokens" alt="The author's Tokentracky badge: all-time tokens" /></a>
  <br/><br/>
  <a href="https://tokentracky.com/u/auvreydurelly?ref=readme">
    <picture>
      <source media="(prefers-color-scheme: light)" srcset="https://tokentracky.com/card/auvreydurelly.svg?theme=light" />
      <img src="https://tokentracky.com/card/auvreydurelly.svg" alt="The author's Tokentracky README card: rank, all-time tokens, estimated cost and top three tools" width="600" />
    </picture>
  </a>
</p>

| Parameter | Values | Default |
| --- | --- | --- |
| `metric` (badge) | `tokens`, `cost` or `rank` | `tokens` |
| `period` | `week`, `month` or `all` | `all` |
| `style` (badge) | `flat` or `flat-square` | `flat` |
| `label` (badge) | 1–30 characters | `tokentracky` |
| `color` (badge) | six hex digits, no `#` | `4f56b8` |
| `theme` (card) | `dark` or `light` | `dark` |

Badges and cards show "private" until the name is published, so an embed never breaks. The account page also offers a 600×180 README card.

## Release status

The Mac app targets Apple Silicon on macOS 13+. It is ad-hoc signed, not notarized, until a Developer ID certificate exists; see [Mac releases](docs/MAC_RELEASE.md) and [release prerequisites](docs/RELEASE_PREREQUISITES.md). The app is also released for Windows (x86_64) and Linux (x86_64), and the CLI for Linux (static x86_64 and aarch64) and Windows (x86_64), unsigned with SHA-256 checksums. The collector, local API, CLI and app shell run in Rust; the website and its hosted API are developed in a separate, private repository.

Later work: a Linux app on Arm, widgets, Cursor and the Limits page.

## Development

Requires the pinned Rust toolchain, Node 22.18 or later, and npm. Build the shared React interface, then start the Rust local server:

```sh
npm ci
npm run build
npm run dev
```

Open the one-use private launch URL printed by the server. Tracking stays private until you join the leaderboard. Data and device credentials live under `~/.tokentracky` by default; see [the Rust CLI](crates/cli/README.md) for overrides and commands.

- `npm run desktop` starts the native app on macOS; `npm run cli -- status --json` runs a CLI command. Both use the Rust implementation.
- `npm run dev:web` in another terminal rebuilds the interface as it changes; refresh the authenticated local page to see it.
- Native builds use `npm run build --workspace=@tokentracky/web`, then `cargo build --release -p tokentracky-mac -p tokentracky-cli --features tokentracky-cli/embed-web`. Installed Rust executables include the dashboard and do not require Node. These commands produce unsigned development binaries.

### Verification

```sh
npm test
npm run typecheck
npm run lint
npm run build
npm audit
cargo test --workspace
```

`npm test` runs the TypeScript tests of the app's interface and the shared core; `cargo test --workspace` runs the native implementation tests, the local API's included. Fixtures are synthetic; tests do not inspect personal tool logs.

See [the API contract](docs/IMPLEMENTATION_CONTRACT.md), [accounting limitations](docs/ACCOUNTING_PUBLICATION_SCOPE.md), [distribution](docs/DISTRIBUTION.md), and [release prerequisites](docs/RELEASE_PREREQUISITES.md). Release availability is determined by the published artifacts; local builds and CI do not establish that a public installer is available.

## License

[MIT](LICENSE). Third-party data and code are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

---

<div align="center">

**Tokentracky**: waste tokens, not time.

<a href="https://tokentracky.com">tokentracky.com</a> · <a href="https://www.npmjs.com/package/tokentracky">npm</a> · <a href="https://github.com/AuvreyDurelle/homebrew-tokentracky">Homebrew</a> · <a href="https://github.com/AuvreyDurelle/tokentracky/releases/latest">Releases</a>

</div>
