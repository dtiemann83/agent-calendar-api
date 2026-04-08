import type { Request, Response, NextFunction } from 'express';
import * as calendarService from '../services/calendarService.js';

export async function listCalendars(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await calendarService.listAll());
  } catch (e) { next(e); }
}

export async function createCalendar(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json(await calendarService.create(req.body));
  } catch (e) { next(e); }
}

export async function getCalendar(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await calendarService.getById(String(req.params['id'])));
  } catch (e) { next(e); }
}

export async function updateCalendar(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await calendarService.update(String(req.params['id']), req.body));
  } catch (e) { next(e); }
}

export async function deleteCalendar(req: Request, res: Response, next: NextFunction) {
  try {
    await calendarService.deleteById(String(req.params['id']));
    res.sendStatus(204);
  } catch (e) { next(e); }
}
