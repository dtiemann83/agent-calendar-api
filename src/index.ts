import { PORT } from './config.js';
import { ensureDataDir } from './store/fileStore.js';
import app from './app.js';

await ensureDataDir();

app.listen(PORT, () => {
  console.log(`Calendar server running at http://localhost:${PORT}`);
  console.log(`  REST API: http://localhost:${PORT}/api/v1/calendars`);
  console.log(`  iCal:     http://localhost:${PORT}/ical/<slug>.ics`);
});
