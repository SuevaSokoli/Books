import { createApp } from './app.js';
import { config } from './config.js';
import { createPool } from './db.js';

const db = createPool(config.DATABASE_URL);
const app = createApp(db, {
  corsOrigin: config.CORS_ORIGIN,
  webDir: config.WEB_DIR,
  auth: { password: config.TEACHER_PASSWORD, cookieSecure: config.COOKIE_SECURE },
});

const server = app.listen(config.PORT, () => {
  console.log(`Lexojmë! API: http://localhost:${config.PORT} (frontend from ${config.WEB_DIR})`);
});

// Docker sends SIGTERM on `docker compose down`: close cleanly.
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => {
    server.close(() => db.end().finally(() => process.exit(0)));
  });
}
