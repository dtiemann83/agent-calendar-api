import fs from 'node:fs/promises';
import path from 'node:path';
import { DATA_DIR } from '../config.js';
import type { CalendarRecord, CalendarIndex } from '../types/index.js';
import { AppError } from '../types/index.js';

const calPath = (id: string) => path.join(DATA_DIR, `cal_${id}.json`);
const icsPath = (id: string) => path.join(DATA_DIR, `cal_${id}.ics`);
const indexPath = () => path.join(DATA_DIR, 'calendars.index.json');

// Per-calendar write mutex: serialize writes to avoid races
const writeLocks = new Map<string, Promise<void>>();

async function withLock<T>(id: string, fn: () => Promise<T>): Promise<T> {
  const prev = writeLocks.get(id) ?? Promise.resolve();
  let resolve!: () => void;
  const next = new Promise<void>((r) => (resolve = r));
  writeLocks.set(id, next);
  await prev;
  try {
    return await fn();
  } finally {
    resolve();
    if (writeLocks.get(id) === next) writeLocks.delete(id);
  }
}

async function atomicWrite(filePath: string, content: string): Promise<void> {
  const tmp = filePath + '.tmp';
  await fs.writeFile(tmp, content, 'utf8');
  await fs.rename(tmp, filePath);
}

export async function ensureDataDir(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(indexPath());
  } catch {
    await atomicWrite(indexPath(), JSON.stringify([]));
  }
}

export async function loadIndex(): Promise<CalendarIndex> {
  const raw = await fs.readFile(indexPath(), 'utf8');
  return JSON.parse(raw) as CalendarIndex;
}

export async function saveIndex(index: CalendarIndex): Promise<void> {
  await atomicWrite(indexPath(), JSON.stringify(index, null, 2));
}

export async function calendarExists(id: string): Promise<boolean> {
  try {
    await fs.access(calPath(id));
    return true;
  } catch {
    return false;
  }
}

export async function loadCalendar(id: string): Promise<CalendarRecord> {
  try {
    const raw = await fs.readFile(calPath(id), 'utf8');
    return JSON.parse(raw) as CalendarRecord;
  } catch {
    throw new AppError('CALENDAR_NOT_FOUND', `Calendar '${id}' not found`, 404);
  }
}

export async function saveCalendar(cal: CalendarRecord): Promise<void> {
  await withLock(cal.id, async () => {
    await atomicWrite(calPath(cal.id), JSON.stringify(cal, null, 2));
  });
}

export async function saveIcs(id: string, content: string): Promise<void> {
  await atomicWrite(icsPath(id), content);
}

export async function deleteCalendar(id: string): Promise<void> {
  await withLock(id, async () => {
    await fs.unlink(calPath(id)).catch(() => {});
    await fs.unlink(icsPath(id)).catch(() => {});
  });
}

export async function loadIcs(id: string): Promise<string> {
  try {
    return await fs.readFile(icsPath(id), 'utf8');
  } catch {
    throw new AppError('CALENDAR_NOT_FOUND', `Calendar '${id}' not found`, 404);
  }
}
