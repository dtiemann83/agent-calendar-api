# Agent Guide: Calendar Server

This document describes how to interact with the calendar server. You have two interfaces available: **MCP tools** (preferred, no HTTP required) and a **REST API** (HTTP, use when MCP is unavailable).

---

## Choosing an Interface

- **MCP tools** — use these when the `calendar` MCP server is connected. Tools return structured JSON text directly. No HTTP calls needed.
- **REST API** — use these when calling via HTTP (e.g., from a script, another agent, or when MCP is not connected). Base URL: `http://localhost:3000/api/v1`.

Both interfaces share the same data and behavior. A change made via one is immediately visible in the other.

---

## Data Model

### Calendar

```json
{
  "id": "qaLGG2b_",
  "name": "Work",
  "slug": "work",
  "description": "optional",
  "timezone": "America/New_York",
  "createdAt": "2026-04-08T00:00:00.000Z",
  "updatedAt": "2026-04-08T00:00:00.000Z",
  "events": [ /* EventRecord[] */ ]
}
```

- `id` — 8-character nanoid. Use this for all API/tool calls.
- `slug` — URL-safe name used in the `.ics` subscription URL. Auto-generated from `name` if not provided. Immutable after creation.
- `timezone` — IANA timezone string (e.g. `America/New_York`, `Europe/London`, `UTC`). Affects how naive datetimes are interpreted in the `.ics` output.

### Event

```json
{
  "id": "o3_YfWVj",
  "summary": "Team standup",
  "description": "optional",
  "location": "optional",
  "start": "2026-04-08T10:00:00Z",
  "end": "2026-04-08T10:30:00Z",
  "allDay": false,
  "rrule": "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR",
  "url": "optional",
  "status": "CONFIRMED",
  "organizer": { "name": "Alice", "email": "alice@example.com" },
  "attendees": [{ "name": "Bob", "email": "bob@example.com", "rsvp": true }],
  "createdAt": "2026-04-08T00:00:00.000Z",
  "updatedAt": "2026-04-08T00:00:00.000Z"
}
```

- `start` / `end` — ISO 8601 with timezone offset (e.g. `2026-04-08T10:00:00Z` or `2026-04-08T10:00:00-05:00`). Always include the offset.
- `rrule` — RFC 5545 RRULE string without the `RRULE:` prefix. Examples: `FREQ=DAILY`, `FREQ=WEEKLY;BYDAY=MO,WE,FR`, `FREQ=MONTHLY;BYDAY=1MO`.
- `status` — one of `CONFIRMED`, `TENTATIVE`, `CANCELLED`. Omit for no status.
- `allDay` — when `true`, `start`/`end` should be date-only strings (`2026-04-08`), not datetimes.

---

## MCP Tools

### Calendar Operations

#### `list_calendars`
Returns all calendars (summary only, no events).

```
list_calendars()
```

Returns: array of `{ id, name, slug, timezone, createdAt, updatedAt, eventCount, icsUrl }`.

---

#### `create_calendar`
Creates a new calendar. The `.ics` subscription URL is available immediately.

```
create_calendar(
  name: string,           // required
  slug?: string,          // auto-generated from name if omitted
  description?: string,
  timezone?: string       // IANA tz, default "UTC"
)
```

Returns: full `CalendarRecord` (with empty `events` array).

---

#### `get_calendar`
Fetches a calendar and all its events.

```
get_calendar(id: string)
```

Returns: full `CalendarRecord` including `events[]`.

---

#### `update_calendar`
Updates calendar metadata. Slug and ID are immutable.

```
update_calendar(
  id: string,
  name?: string,
  description?: string,
  timezone?: string
)
```

Returns: updated `CalendarRecord`.

---

#### `delete_calendar`
Permanently deletes the calendar, all its events, and the `.ics` file.

```
delete_calendar(id: string)
```

Returns: confirmation string.

---

#### `get_ics_url`
Returns the live `.ics` subscription URL for a calendar.

```
get_ics_url(id: string)
```

Returns: URL string, e.g. `http://localhost:3000/ical/work.ics`.

---

### Event Operations

#### `list_events`
Lists events in a calendar. Supports optional filtering.

```
list_events(
  calendarId: string,
  from?: string,    // ISO date — events starting on or after (e.g. "2026-04-01")
  to?: string,      // ISO date — events starting before (e.g. "2026-04-30")
  q?: string        // case-insensitive substring match on summary
)
```

Returns: `EventRecord[]`.

---

#### `create_event`
Creates an event in a calendar. The `.ics` file is regenerated automatically.

```
create_event(
  calendarId: string,
  summary: string,          // required — event title
  start: string,            // required — ISO 8601 datetime
  end: string,              // required — ISO 8601 datetime
  description?: string,
  location?: string,
  allDay?: boolean,
  rrule?: string,           // RFC 5545 RRULE (e.g. "FREQ=WEEKLY;BYDAY=MO")
  url?: string,
  status?: "CONFIRMED" | "TENTATIVE" | "CANCELLED"
)
```

Returns: created `EventRecord`.

---

#### `get_event`
Fetches a single event by ID.

```
get_event(calendarId: string, eventId: string)
```

Returns: `EventRecord`.

---

#### `update_event`
Updates fields on an existing event. Omitted fields are unchanged.

```
update_event(
  calendarId: string,
  eventId: string,
  summary?: string,
  start?: string,
  end?: string,
  description?: string,
  location?: string,
  allDay?: boolean,
  rrule?: string,
  url?: string,
  status?: "CONFIRMED" | "TENTATIVE" | "CANCELLED"
)
```

Returns: updated `EventRecord`.

---

#### `delete_event`
Deletes an event from a calendar.

```
delete_event(calendarId: string, eventId: string)
```

Returns: confirmation string.

---

## REST API

Base URL: `http://localhost:3000/api/v1`  
Content-Type: `application/json` on all POST/PUT requests.

### Calendars

```
GET    /calendars
POST   /calendars              body: { name, slug?, description?, timezone? }
GET    /calendars/:id
PUT    /calendars/:id          body: { name?, description?, timezone? }
DELETE /calendars/:id
```

### Events

```
GET    /calendars/:id/events              query: from?, to?, q?
POST   /calendars/:id/events              body: { summary, start, end, ...optional }
GET    /calendars/:id/events/:eventId
PUT    /calendars/:id/events/:eventId     body: { any event fields }
DELETE /calendars/:id/events/:eventId
```

### iCal

```
GET    /ical/:slug.ics         returns text/calendar
```

### Error Shape

All errors return HTTP 4xx/5xx with:

```json
{
  "error": {
    "code": "CALENDAR_NOT_FOUND",
    "message": "Calendar 'abc' not found",
    "status": 404
  }
}
```

**Error codes:** `CALENDAR_NOT_FOUND`, `EVENT_NOT_FOUND`, `VALIDATION_ERROR`, `INTERNAL_ERROR`

---

## Common Workflows

### Create a calendar and add a recurring event

1. `create_calendar` with `name` and `timezone`
2. Note the returned `id`
3. `create_event` with `calendarId`, `summary`, `start`, `end`, and `rrule`
4. `get_ics_url` to retrieve the subscription URL

### Find and reschedule an event

1. `list_events` with `calendarId` and `q` to search by title
2. Note the `id` of the matching event
3. `update_event` with new `start` and `end`

### Check what's on a calendar for a date range

1. `list_events` with `calendarId`, `from`, and `to`

### Delete all events matching a keyword

1. `list_events` with `calendarId` and `q`
2. Call `delete_event` for each returned event's `id`

---

## Notes

- IDs are 8-character nanoids. Always use the `id` field returned by create/list operations — never construct or guess IDs.
- All times in API responses are ISO 8601 UTC. Store and pass them back as-is unless intentionally modifying.
- The `.ics` file is always up to date after any write — no refresh or sync step needed.
- Slugs are set at creation and cannot be changed. They determine the `.ics` URL.
- The server is local-only with no authentication. Do not expose it to untrusted networks.
