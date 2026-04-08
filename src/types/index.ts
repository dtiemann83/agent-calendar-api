export interface CalendarRecord {
  id: string;
  name: string;
  slug: string;
  description?: string;
  timezone: string;
  createdAt: string;
  updatedAt: string;
  events: EventRecord[];
}

export interface EventRecord {
  id: string;
  summary: string;
  description?: string;
  location?: string;
  start: string;
  end: string;
  allDay: boolean;
  rrule?: string;
  url?: string;
  status?: 'CONFIRMED' | 'TENTATIVE' | 'CANCELLED';
  organizer?: { name: string; email: string };
  attendees?: Array<{ name?: string; email: string; rsvp?: boolean }>;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarIndexEntry {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  createdAt: string;
  updatedAt: string;
  eventCount: number;
  icsUrl: string;
}

export type CalendarIndex = CalendarIndexEntry[];

export interface CreateCalendarDto {
  name: string;
  slug?: string;
  description?: string;
  timezone?: string;
}

export interface UpdateCalendarDto {
  name?: string;
  description?: string;
  timezone?: string;
}

export interface CreateEventDto {
  summary: string;
  start: string;
  end: string;
  description?: string;
  location?: string;
  allDay?: boolean;
  rrule?: string;
  url?: string;
  status?: 'CONFIRMED' | 'TENTATIVE' | 'CANCELLED';
  organizer?: { name: string; email: string };
  attendees?: Array<{ name?: string; email: string; rsvp?: boolean }>;
}

export type UpdateEventDto = Partial<CreateEventDto>;

export interface EventFilters {
  from?: string;
  to?: string;
  q?: string;
}

export class AppError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = 'AppError';
  }
}
