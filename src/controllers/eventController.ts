import type { Request, Response, NextFunction } from 'express';
import * as eventService from '../services/eventService.js';

export async function listEvents(req: Request, res: Response, next: NextFunction) {
  try {
    const { from, to, q } = req.query as Record<string, string | undefined>;
    res.json(await eventService.list(String(req.params['id']), { from, to, q }));
  } catch (e) { next(e); }
}

export async function createEvent(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json(await eventService.create(String(req.params['id']), req.body));
  } catch (e) { next(e); }
}

export async function getEvent(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await eventService.getById(String(req.params['id']), String(req.params['eventId'])));
  } catch (e) { next(e); }
}

export async function updateEvent(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await eventService.update(String(req.params['id']), String(req.params['eventId']), req.body));
  } catch (e) { next(e); }
}

export async function deleteEvent(req: Request, res: Response, next: NextFunction) {
  try {
    await eventService.deleteById(String(req.params['id']), String(req.params['eventId']));
    res.sendStatus(204);
  } catch (e) { next(e); }
}
