import { nanoid } from 'nanoid';
import { BASE_URL } from '../config.js';
import {
  loadIndex,
  saveIndex,
  loadCalendar,
  saveCalendar,
  deleteCalendar as storeDelete,
  calendarExists,
} from '../store/fileStore.js';
import { generateAndSave } from './icsService.js';
import type {
  CalendarRecord,
  CalendarIndexEntry,
  CreateCalendarDto,
  UpdateCalendarDto,
} from '../types/index.js';
import { AppError } from '../types/index.js';

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

async function uniqueSlug(base: string, excludeId?: string): Promise<string> {
  const index = await loadIndex();
  const existing = index
    .filter((e) => e.id !== excludeId)
    .map((e) => e.slug);
  let slug = base;
  let i = 2;
  while (existing.includes(slug)) {
    slug = `${base}-${i++}`;
  }
  return slug;
}

function indexEntry(cal: CalendarRecord): CalendarIndexEntry {
  return {
    id: cal.id,
    name: cal.name,
    slug: cal.slug,
    timezone: cal.timezone,
    createdAt: cal.createdAt,
    updatedAt: cal.updatedAt,
    eventCount: cal.events.length,
    icsUrl: `${BASE_URL}/ical/${cal.slug}.ics`,
  };
}

export async function listAll(): Promise<CalendarIndexEntry[]> {
  return loadIndex();
}

export async function create(dto: CreateCalendarDto): Promise<CalendarRecord> {
  const baseSlug = dto.slug ? toSlug(dto.slug) : toSlug(dto.name);
  const slug = await uniqueSlug(baseSlug);
  const now = new Date().toISOString();
  const cal: CalendarRecord = {
    id: nanoid(8),
    name: dto.name,
    slug,
    description: dto.description,
    timezone: dto.timezone ?? 'UTC',
    createdAt: now,
    updatedAt: now,
    events: [],
  };
  await saveCalendar(cal);
  await generateAndSave(cal);
  const index = await loadIndex();
  index.push(indexEntry(cal));
  await saveIndex(index);
  return cal;
}

export async function getById(id: string): Promise<CalendarRecord> {
  return loadCalendar(id);
}

export async function update(
  id: string,
  dto: UpdateCalendarDto
): Promise<CalendarRecord> {
  const cal = await loadCalendar(id);
  if (dto.name !== undefined) cal.name = dto.name;
  if (dto.description !== undefined) cal.description = dto.description;
  if (dto.timezone !== undefined) cal.timezone = dto.timezone;
  cal.updatedAt = new Date().toISOString();
  await saveCalendar(cal);
  await generateAndSave(cal);
  const index = await loadIndex();
  const i = index.findIndex((e) => e.id === id);
  if (i >= 0) index[i] = indexEntry(cal);
  await saveIndex(index);
  return cal;
}

export async function deleteById(id: string): Promise<void> {
  if (!(await calendarExists(id))) {
    throw new AppError('CALENDAR_NOT_FOUND', `Calendar '${id}' not found`, 404);
  }
  await storeDelete(id);
  const index = await loadIndex();
  await saveIndex(index.filter((e) => e.id !== id));
}
