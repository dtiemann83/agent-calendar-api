import express from 'express';
import path from 'node:path';
import { DATA_DIR } from './config.js';
import calendarRoutes from './routes/calendars.js';
import eventRoutes from './routes/events.js';
import { errorHandler } from './middleware/errorHandler.js';
import { loadIndex } from './store/fileStore.js';
import { AppError } from './types/index.js';

const app = express();

app.use(express.json());

// REST API
app.use('/api/v1/calendars', calendarRoutes);
app.use('/api/v1/calendars/:id/events', eventRoutes);

// iCal serving — look up calendar by slug, serve .ics file
app.get('/ical/:slug.ics', async (req, res, next) => {
  try {
    const index = await loadIndex();
    const entry = index.find((e) => e.slug === req.params.slug);
    if (!entry) {
      throw new AppError('CALENDAR_NOT_FOUND', `Calendar '${req.params.slug}' not found`, 404);
    }
    const icsFile = path.join(DATA_DIR, `cal_${entry.id}.ics`);
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${req.params.slug}.ics"`);
    res.sendFile(icsFile);
  } catch (e) { next(e); }
});

app.use(errorHandler);

export default app;
