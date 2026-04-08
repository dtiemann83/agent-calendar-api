# Calendar Server

Local iCal calendar management server. Exposes a REST API and an MCP tool server for AI agent use. Calendars are persisted as JSON files and served as live `.ics` URLs that any calendar app can subscribe to.

## Requirements

- Node.js 20+
- Yarn

## Setup

```bash
cp .env.example .env   # defaults: PORT=3000, DATA_DIR=./data, BASE_URL=http://localhost:3000
yarn install
```

## Running

| Command | What it does |
|---------|-------------|
| `yarn start` | HTTP server on port 3000 |
| `yarn dev` | HTTP server with auto-restart on file changes |
| `yarn mcp` | MCP stdio server (for Claude Desktop / `claude mcp add`) |

## Running with pm2 (background / persistent)

```bash
yarn pm2:start    # start daemonized
yarn pm2:stop     # stop
yarn pm2:restart  # restart
yarn pm2:logs     # tail logs
yarn pm2:status   # show all pm2 processes
```

**Auto-start on system boot:**

```bash
yarn pm2:start
npx pm2 save
npx pm2 startup   # follow the printed instructions
```

## MCP Setup

**Claude Code:**

```bash
claude mcp add calendar -- node --import=tsx/esm /Users/dtiemann/calendar-server/src/mcp.ts
```

**Claude Desktop** — add to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "calendar": {
      "command": "yarn",
      "args": ["--cwd", "/Users/dtiemann/calendar-server", "mcp"]
    }
  }
}
```

## REST API

Base URL: `http://localhost:3000/api/v1`

All request bodies are JSON. All responses are JSON. Errors return `{ "error": { "code", "message", "status" } }`.

### Calendars

| Method | Path | Description |
|--------|------|-------------|
| GET | `/calendars` | List all calendars |
| POST | `/calendars` | Create a calendar |
| GET | `/calendars/:id` | Get calendar + all events |
| PUT | `/calendars/:id` | Update calendar metadata |
| DELETE | `/calendars/:id` | Delete calendar and its `.ics` file |

**Create body:** `name` (required), `slug`, `description`, `timezone` (IANA, default `UTC`)

### Events

| Method | Path | Description |
|--------|------|-------------|
| GET | `/calendars/:id/events` | List events |
| POST | `/calendars/:id/events` | Create an event |
| GET | `/calendars/:id/events/:eventId` | Get single event |
| PUT | `/calendars/:id/events/:eventId` | Update event |
| DELETE | `/calendars/:id/events/:eventId` | Delete event |

**List query params:** `?from=2026-01-01`, `?to=2026-12-31`, `?q=standup`

**Create/update body:** `summary` (required), `start` (ISO 8601, required), `end` (ISO 8601, required), `description`, `location`, `allDay`, `rrule` (RFC 5545), `url`, `status` (`CONFIRMED` | `TENTATIVE` | `CANCELLED`), `organizer` `{ name, email }`, `attendees` `[{ name?, email, rsvp? }]`

### iCal Subscription

```
GET /ical/<slug>.ics
```

Returns a live `.ics` file. Subscribe this URL in Apple Calendar, Thunderbird, or any calendar app — it reflects all changes immediately.

## MCP Tools

See [AGENT.md](./AGENT.md) for the full agent-facing reference.

| Tool | Description |
|------|-------------|
| `list_calendars` | List all calendars |
| `create_calendar` | Create a calendar |
| `get_calendar` | Get calendar + all events |
| `update_calendar` | Update calendar metadata |
| `delete_calendar` | Delete a calendar |
| `list_events` | List events (filterable by date range / keyword) |
| `create_event` | Create an event |
| `get_event` | Get a single event |
| `update_event` | Update an event |
| `delete_event` | Delete an event |
| `get_ics_url` | Get the subscribable `.ics` URL for a calendar |

## Data Storage

All data lives in `./data/` (gitignored):

```
data/
├── calendars.index.json     # registry of all calendars
├── cal_<id>.json            # full calendar record + events
└── cal_<id>.ics             # generated iCal file (auto-updated on every write)
```

The JSON files are the source of truth. `.ics` files are derived and regenerated on every write — never edit them directly.
