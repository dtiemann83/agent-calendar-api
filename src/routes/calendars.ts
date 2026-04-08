import { Router } from 'express';
import { validate, createCalendarSchema, updateCalendarSchema } from '../middleware/validate.js';
import * as c from '../controllers/calendarController.js';

const router = Router();

router.get('/', c.listCalendars);
router.post('/', validate(createCalendarSchema), c.createCalendar);
router.get('/:id', c.getCalendar);
router.put('/:id', validate(updateCalendarSchema), c.updateCalendar);
router.delete('/:id', c.deleteCalendar);

export default router;
