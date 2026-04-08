import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { ensureDataDir } from './store/fileStore.js';
import * as calendarService from './services/calendarService.js';
import * as eventService from './services/eventService.js';
import { BASE_URL } from './config.js';

await ensureDataDir();

const server = new McpServer({
  name: 'calendar-server',
  version: '1.0.0',
});

// ── Calendars ──────────────────────────────────────────────────────────────

server.tool('list_calendars', 'List all calendars', {}, async () => {
  const calendars = await calendarService.listAll();
  return { content: [{ type: 'text', text: JSON.stringify(calendars, null, 2) }] };
});

server.tool(
  'create_calendar',
  'Create a new calendar',
  {
    name: z.string().describe('Calendar display name'),
    slug: z.string().optional().describe('URL-safe slug (auto-generated if omitted)'),
    description: z.string().optional(),
    timezone: z.string().optional().describe('IANA timezone, e.g. America/New_York (default UTC)'),
  },
  async (args) => {
    const cal = await calendarService.create(args);
    return { content: [{ type: 'text', text: JSON.stringify(cal, null, 2) }] };
  }
);

server.tool(
  'get_calendar',
  'Get a calendar and all its events by ID',
  { id: z.string().describe('Calendar ID') },
  async ({ id }) => {
    const cal = await calendarService.getById(id);
    return { content: [{ type: 'text', text: JSON.stringify(cal, null, 2) }] };
  }
);

server.tool(
  'update_calendar',
  'Update calendar metadata',
  {
    id: z.string().describe('Calendar ID'),
    name: z.string().optional(),
    description: z.string().optional(),
    timezone: z.string().optional(),
  },
  async ({ id, ...dto }) => {
    const cal = await calendarService.update(id, dto);
    return { content: [{ type: 'text', text: JSON.stringify(cal, null, 2) }] };
  }
);

server.tool(
  'delete_calendar',
  'Delete a calendar and its .ics file',
  { id: z.string().describe('Calendar ID') },
  async ({ id }) => {
    await calendarService.deleteById(id);
    return { content: [{ type: 'text', text: `Calendar '${id}' deleted.` }] };
  }
);

// ── Events ─────────────────────────────────────────────────────────────────

server.tool(
  'list_events',
  'List events in a calendar, with optional filters',
  {
    calendarId: z.string().describe('Calendar ID'),
    from: z.string().optional().describe('ISO date — only events starting on or after'),
    to: z.string().optional().describe('ISO date — only events starting before'),
    q: z.string().optional().describe('Search substring in event summary'),
  },
  async ({ calendarId, ...filters }) => {
    const events = await eventService.list(calendarId, filters);
    return { content: [{ type: 'text', text: JSON.stringify(events, null, 2) }] };
  }
);

server.tool(
  'create_event',
  'Create an event in a calendar',
  {
    calendarId: z.string().describe('Calendar ID'),
    summary: z.string().describe('Event title'),
    start: z.string().describe('ISO 8601 datetime, e.g. 2025-06-01T09:00:00Z'),
    end: z.string().describe('ISO 8601 datetime'),
    description: z.string().optional(),
    location: z.string().optional(),
    allDay: z.boolean().optional(),
    rrule: z.string().optional().describe('RFC 5545 RRULE string, e.g. FREQ=WEEKLY;BYDAY=MO'),
    url: z.string().optional(),
    status: z.enum(['CONFIRMED', 'TENTATIVE', 'CANCELLED']).optional(),
  },
  async ({ calendarId, ...dto }) => {
    const event = await eventService.create(calendarId, dto);
    return { content: [{ type: 'text', text: JSON.stringify(event, null, 2) }] };
  }
);

server.tool(
  'get_event',
  'Get a single event by ID',
  {
    calendarId: z.string().describe('Calendar ID'),
    eventId: z.string().describe('Event ID'),
  },
  async ({ calendarId, eventId }) => {
    const event = await eventService.getById(calendarId, eventId);
    return { content: [{ type: 'text', text: JSON.stringify(event, null, 2) }] };
  }
);

server.tool(
  'update_event',
  'Update an event',
  {
    calendarId: z.string().describe('Calendar ID'),
    eventId: z.string().describe('Event ID'),
    summary: z.string().optional(),
    start: z.string().optional(),
    end: z.string().optional(),
    description: z.string().optional(),
    location: z.string().optional(),
    allDay: z.boolean().optional(),
    rrule: z.string().optional(),
    url: z.string().optional(),
    status: z.enum(['CONFIRMED', 'TENTATIVE', 'CANCELLED']).optional(),
  },
  async ({ calendarId, eventId, ...dto }) => {
    const event = await eventService.update(calendarId, eventId, dto);
    return { content: [{ type: 'text', text: JSON.stringify(event, null, 2) }] };
  }
);

server.tool(
  'delete_event',
  'Delete an event from a calendar',
  {
    calendarId: z.string().describe('Calendar ID'),
    eventId: z.string().describe('Event ID'),
  },
  async ({ calendarId, eventId }) => {
    await eventService.deleteById(calendarId, eventId);
    return { content: [{ type: 'text', text: `Event '${eventId}' deleted.` }] };
  }
);

server.tool(
  'get_ics_url',
  'Get the subscribable .ics URL for a calendar',
  { id: z.string().describe('Calendar ID') },
  async ({ id }) => {
    const cal = await calendarService.getById(id);
    const url = `${BASE_URL}/ical/${cal.slug}.ics`;
    return { content: [{ type: 'text', text: url }] };
  }
);

// ── Start ──────────────────────────────────────────────────────────────────

const transport = new StdioServerTransport();
await server.connect(transport);
