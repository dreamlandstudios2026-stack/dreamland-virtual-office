# Dreamland Virtual Office

`dreamland-virtual-office.html` is a single self-contained file. It is built from `src/*` with:

    cat src/01-head.html src/02-body.html src/03-config.js src/04-art.js src/05-engine.js src/06-ui.js src/07-panels.js src/08-command.js src/09-boot.js > dreamland-virtual-office.html

Tests: `cd tools && node test.js` (uses /usr/bin/google-chrome via playwright-core). `shots.js` takes screenshots at a fixed daytime clock (Mon Dec 7 2026, 11:07 AM PT).



## All-bots desks (v9.7)

- Adds four desks so every official bot has a place on the office page.
- Side Ventures, after Trading Intelligence Officer and before Joe: Chart Coach (title: Personal Trading Analyst & Journal Coach, reports to Jamel), Clipper Grok (title: Clipping Side-Hustle Assistant, reports to Bot Manager), Side Hustle Grok (title: Side Hustle Scout & Ledger, reports to Bot Manager). These three are private desks: the page shows only name, title, one generic role line and department. No tasks, deliverables or catchphrases.
- Marketing, right after Content Strategist (007), in the same room as Audience Growth (003): Social Media (title: Social Media Manager, reports to Jamel). Kept generic: no platform names or account links.
- A v9.6→9.7 migration adds these desks to saved offices in the same spots. Mailbox behavior is unchanged from v9.4 (real items only; no seeded alerts).
- There is no current-task or headline field on desks, so no status headlines were added.

## Side Ventures — Trading Intelligence Officer (v9.6)

- Adds one desk in Side Ventures, in the bots array right after Strategy Lab, so it sits with Day Trader Bot, Trader Scout and Strategy Lab (before Joe). Name and title: Trading Intelligence Officer. The engine has no code field, so the desk is shown by name (same as Trader Scout and Strategy Lab); code TIO is not printed on the name tag. Reports to Day Trader Bot. Chat link uses teammate id `c30fe57e-cace-445a-b1a4-3d02ce7e0088`.
- Desk props only: candlestick chart, data terminal, bar chart. No task details, strategy, figures, performance or ranking data on the public page.
- A v9.5→9.6 migration adds this desk to saved offices if it was missing, inserting it after Strategy Lab when that desk exists. Mailbox behavior is unchanged from v9.4 (real items only; no seeded alerts).

## Research & Development (v9.5)

- Adds a Research & Development lab/workshop room at the end of the floor (after Legal & Rights; on a 3- or 4-column desktop it shares the last row with IT and Legal).
- Desks: Employee 020 R&D Director (Head of Research & Development, reports to Jamel), Employee 021 AI Tools Scout (reports to 020), Employee 022 Automation Engineer (reports to 020). Chat links use each bot's teammate id, same as the other official bots.
- A v9.4→9.5 migration adds the department and these three desks to saved offices if they were missing. Mailbox behavior is unchanged from v9.4 (real items only; no seeded alerts).

## Mailbox, replies and real delivery (v9.4)

- The Executive HQ mailbox shows **only real items**: GitHub `office-report` / `office-instruction` issues (and their comments), optional `./data/real-mail.json`, and items created by a user action or `officeAPI.report`. The office no longer generates seeded Problem, Blocker, Approval, Report or Progress memos. A v9.3→9.4 migration clears already-saved synthetic Problem/Blocker (and other `m|…` seeded) mailbox state from `localStorage`.
- Floor activity (bots walking, working, meetings) stays a cosmetic simulation, labeled **Simulated** in the activity feed. It is not a source of mailbox alerts.
- Every folder is interactive: reply, Approve / Deny / Request changes (approvals and problems), assign to another bot, mark resolved or done, archive, mark unread, star, and bulk actions. State is saved in `localStorage` inside the config (`mailbox`) and travels with Export / Import.
- Simulated reactions: when you act on a message, bots may acknowledge in the thread after a short delay, labeled **Simulated**. That is a local preview, not a real bot reply.
- Real delivery: on **Real** mailbox items (and in direct chat), "Send to real bot" opens a pre-filled GitHub new-issue page (label `office-instruction`). Press "Submit new issue" there. Page Organizer relays it to the bot. The repo is public, so keep replies free of private info.
- Real replies: the page reads the public GitHub API (`office-report` and `office-instruction` issues, plus comments) on load and every 5 minutes, and shows those items with a **Real** badge. `./data/real-mail.json` is an optional extra source, also polled every 5 minutes. Schema and the GitHub flow are in `data/README.md`.
- Chat: open any bot to direct them from the side panel (“Chat with <name>”). Send uses the same GitHub `office-instruction` issue flow, with action `direct` and an optional `priority`.
- Tests: `node tools/test.js` (needs playwright-core and Chrome). Screenshots: `node tools/shots-v7.js` after a test run.
