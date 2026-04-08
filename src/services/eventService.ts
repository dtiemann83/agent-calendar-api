import { nanoid } from 'nanoid';
import { loadCalendar, saveCalendar, loadIndex, saveIndex } from '../store/fileStore.js';
import { generateAndSave } from './icsService.js';
import type { EventRecord, CreateEventDto, UpdateEventDto, EventFilters } from '../types/index.js';
import { AppError } from '../types/index.js';

function indexEntry(cal: { id: string; name: string; slug: string; timezone: string; createdAt: string; updatedAt: string; events: EventRecord[] }, icsUrl: (slug: string) => string) {
  return {
    id: cal.id,
    name: cal.name,
    slug: cal.slug,
    timezone: cal.timezone,
    createdAt: cal.createdAt,
    updatedAt: cal.updatedAt,
    eventCount: cal.events.length,
    icsUrl: icsUrl(cal.slug),
  };
}

async function syncIndex(calId: string): Promise<void> {
  const { BASE_URL } = await import('../config.js');
  const cal = await loadCalendar(calId);
  const index = await loadIndex();
  const i = index.findIndex((e) => e.id === calId);
  if (i >= 0) {
    index[i] = {
      ...index[i],
      eventCount: cal.events.length,
      updatedAt: cal.updatedAt,
    };
    await saveIndex(index);
  }
}

export async function list(calId: string, filters: EventFilters): Promise<EventRecord[]> {
  const cal = await loadCalendar(calId);
  let events = cal.events;
  if (filters.from) {
    const from = new Date(filters.from).getTime();
    events = events.filter((e) => new Date(e.start).getTime() >= from);
  }
  if (filters.to) {
    const to = new Date(filters.to).getTime();
    events = events.filter((e) => new Date(e.start).getTime() <= to);
  }
  if (filters.q) {
    const q = filters.q.toLowerCase();
    events = events.filter((e) => e.summary.toLowerCase().includes(q));
  }
  return events;
}

export async function create(calId: string, dto: CreateEventDto): Promise<EventRecord> {
  const cal = await loadCalendar(calId);
  const now = new Date().toISOString();
  const event: EventRecord = {
    id: nanoid(8),
    summary: dto.summary,
    start: dto.start,
    end: dto.end,
    allDay: dto.allDay ?? false,
    description: dto.description,
    location: dto.location,
    rrule: dto.rrule,
    url: dto.url,
    status: dto.status,
    organizer: dto.organizer,
    attendees: dto.attendees,
    createdAt: now,
    updatedAt: now,
  };
  cal.events.push(event);
  cal.updatedAt = now;
  await saveCalendar(cal);
  await generateAndSave(cal);
  await syncIndex(calId);
  return event;
}

export async function getById(calId: string, eventId: string): Promise<EventRecord> {
  const cal = await loadCalendar(calId);
  const event = cal.events.find((e) => e.id === eventId);
  if (!event) {
    throw new AppError('EVENT_NOT_FOUND', `Event '${eventId}' not found`, 404);
  }
  return event;
}

export async function update(calId: string, eventId: string, dto: UpdateEventDto): Promise<EventRecord> {
  const cal = await loadCalendar(calId);
  const i = cal.events.findIndex((e) => e.id === eventId);
  if (i < 0) {
    throw new AppError('EVENT_NOT_FOUND', `Event '${eventId}' not found`, 404);
  }
  const event = cal.events[i];
  if (dto.summary !== undefined) event.summary = dto.summary;
  if (dto.start !== undefined) event.start = dto.start;
  if (dto.end !== undefined) event.end = dto.end;
  if (dto.allDay !== undefined) event.allDay = dto.allDay;
  if (dto.description !== undefined) event.description = dto.description;
  if (dto.location !== undefined) event.location = dto.location;
  if (dto.rrule !== undefined) event.rrule = dto.rrule;
  if (dto.url !== undefined) event.url = dto.url;
  if (dto.status !== undefined) event.status = dto.status;
  if (dto.organizer !== undefined) event.organizer = dto.organizer;
  if (dto.attendees !== undefined) event.attendees = dto.attendees;
  event.updatedAt = new Date().toISOString();
  cal.updatedAt = event.updatedAt;
  await saveCalendar(cal);
  await generateAndSave(cal);
  await syncIndex(calId);
  return event;
}

export async function deleteById(calId: string, eventId: string): Promise<void> {
  const cal = await loadCalendar(calId);
  const i = cal.events.findIndex((e) => e.id === eventId);
  if (i < 0) {
    throw new AppError('EVENT_NOT_FOUND', `Event '${eventId}' not found`, 404);
  }
  cal.events.splice(i, 1);
  cal.updatedAt = new Date().toISOString();
  await saveCalendar(cal);
  await generateAndSave(cal);
  await syncIndex(calId);
}
