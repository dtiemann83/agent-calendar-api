import { Router } from 'express';
import { validate, createEventSchema, updateEventSchema } from '../middleware/validate.js';
import * as c from '../controllers/eventController.js';

const router = Router({ mergeParams: true });

router.get('/', c.listEvents);
router.post('/', validate(createEventSchema), c.createEvent);
router.get('/:eventId', c.getEvent);
router.put('/:eventId', validate(updateEventSchema), c.updateEvent);
router.delete('/:eventId', c.deleteEvent);

export default router;
