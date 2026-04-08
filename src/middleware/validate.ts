import { z } from 'zod';
import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../types/index.js';

const attendee = z.object({
  name: z.string().optional(),
  email: z.string().email(),
  rsvp: z.boolean().optional(),
});

const organizer = z.object({
  name: z.string(),
  email: z.string().email(),
});

export const createCalendarSchema = z.object({
  name: z.string().min(1),
  slug: z.string().optional(),
  description: z.string().optional(),
  timezone: z.string().optional(),
});

export const updateCalendarSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  timezone: z.string().optional(),
});

export const createEventSchema = z.object({
  summary: z.string().min(1),
  start: z.string().datetime({ offset: true }),
  end: z.string().datetime({ offset: true }),
  description: z.string().optional(),
  location: z.string().optional(),
  allDay: z.boolean().optional(),
  rrule: z.string().optional(),
  url: z.string().url().optional(),
  status: z.enum(['CONFIRMED', 'TENTATIVE', 'CANCELLED']).optional(),
  organizer: organizer.optional(),
  attendees: z.array(attendee).optional(),
});

export const updateEventSchema = createEventSchema.partial();

export function validate(schema: z.ZodTypeAny) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const message = result.error.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join('; ');
      return next(new AppError('VALIDATION_ERROR', message, 400));
    }
    req.body = result.data;
    next();
  };
}
