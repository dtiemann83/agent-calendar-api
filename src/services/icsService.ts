import ICalCalendar from 'ical-generator';
import type { CalendarRecord } from '../types/index.js';
import { saveIcs } from '../store/fileStore.js';

export async function generateAndSave(cal: CalendarRecord): Promise<void> {
  const ical = ICalCalendar({
    name: cal.name,
    description: cal.description,
    timezone: cal.timezone,
  });

  for (const ev of cal.events) {
    const event = ical.createEvent({
      id: ev.id,
      summary: ev.summary,
      description: ev.description,
      location: ev.location,
      start: new Date(ev.start),
      end: new Date(ev.end),
      allDay: ev.allDay,
      url: ev.url,
    });

    if (ev.status) {
      event.status(ev.status as Parameters<typeof event.status>[0]);
    }

    if (ev.rrule) {
      event.repeating(ev.rrule);
    }

    if (ev.organizer) {
      event.organizer({ name: ev.organizer.name, email: ev.organizer.email });
    }

    if (ev.attendees) {
      for (const att of ev.attendees) {
        event.createAttendee({
          name: att.name,
          email: att.email,
          rsvp: att.rsvp,
        });
      }
    }
  }

  await saveIcs(cal.id, ical.toString());
}
