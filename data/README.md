# Real mail: GitHub issues (primary) and optional data/real-mail.json

The Executive HQ mailbox reads the real conversation from the public GitHub API
for this repo. Nothing has to write `data/real-mail.json` for replies to show up.
That file is kept only as an optional extra source, still fetched and merged in.

The page polls on load and every 5 minutes (not faster: unauthenticated GitHub
allows 60 requests an hour per IP). Unchanged polls send `If-None-Match` and a
`304` does not count against the limit. Responses are cached in `localStorage`.
On a 403 or 429 the page backs off and shows “GitHub sync paused (rate limit)”.
The mailbox header shows “Last synced HH:MM PT”.

## GitHub labels

### `office-report` — a real bot writing to Jamel

These issues become **Real** mailbox items, in the folder for their type, with a
link to the issue. Prefer a fenced JSON block in the body:

````
```office-report
{ "from_id": "ted", "teammate_id": "7ef64372-2ef1-4eb8-b3ac-9f90383f9cc1",
  "type": "problem", "title": "Pricing blocker on the series bundle",
  "body": "Plain text. Newlines are kept.", "re_issue": 12 }
```
````

| Field | Notes |
|---|---|
| `from_id` | Bot roster id (for example `ted`, `corey`). |
| `teammate_id` | Optional. Used to match the bot if `from_id` is missing. |
| `type` | `report`, `progress`, `problem` or `approval`. |
| `title`, `body` | Subject and plain-text body. |
| `re_issue` | Optional GitHub issue number of the `office-instruction` this reports on. Threads the item under that instruction. |

If the fence is missing or invalid, the page falls back to the title pattern
`[From: <Name> <emp#>] <Type>: <subject>` and the issue body. The bot is matched
by `from_id`, `teammate_id`, or name.

### `office-instruction` — Jamel's send from the mailbox

These are not listed as incoming mail. The page matches them to local
“Sent, awaiting relay” items by the issue title and the `re_message_id` in the
fenced `office-instruction` JSON, then fills in the issue number automatically.

Status is taken from the issue:

- open → **Sent, awaiting relay**
- a comment containing `Relayed to` (from Page Organizer, after it has relayed
  the instruction to the bot) → **Delivered**
- closed → **Closed**

## Comments

Comments on either kind of issue appear in the thread as **Real** replies,
showing the comment author. A comment that starts with:

```
**<Bot name> replied:**
```

is attributed to that bot rather than the GitHub user. A new reply on an
instruction counts as unread mail in the Inbox.

Issue and comment text is always shown as escaped plain text with line breaks,
never as HTML. The repo is public, so do not put private information in issues
or comments.

## Optional `data/real-mail.json`

Also fetched on load and every 5 minutes (same origin, relative path). If the
file is missing or invalid the page ignores it silently. Browsers can't fetch
it from `file://`. Items are merged with the GitHub feed (Real badge, threading
by `re_message_id` or issue number) as before:

```json
{
  "updated_at": "2026-12-05T18:30:00Z",
  "items": [
    {
      "id": "unique-id-per-item",
      "from_id": "ted",
      "from_name": "Ted",
      "to": "jamel",
      "type": "report",
      "title": "Re: Approved: Sign-off requested on comic issue #1",
      "body": "Plain text. Newlines are kept.",
      "sent_at": "2026-12-05T18:29:10Z",
      "in_reply_to_issue": 12,
      "re_message_id": "m|analyst|5988927|approval"
    }
  ]
}
```

## Instructions going the other way

Send in the mailbox (Real items only, plus direct chat from a bot panel) opens a GitHub new-issue URL with the label `office-instruction`. Simulated / example messages cannot create a GitHub issue; decisions on those stay on the page:

- Title: `[To: <Bot name> <emp#>] <Reply|Approved|Denied|Changes requested|Assigned>: <original subject>`
- Direct chat from a bot’s panel uses `[To: <Bot name> <emp#>] Direction: <first ~60 chars of the message>`, with `action` `"direct"`, `re_subject` `"Direct chat"`, `re_message_id` `"chat|<botId>"`, and an optional `priority` of `"normal"` or `"urgent"`.
- Body: a short human-readable part, then a fenced `office-instruction` JSON
  block with `{ to_id, teammate_id, action, message, re_subject, re_message_id, sent_at }`.

The repo is public, so do not put private information in a reply.
