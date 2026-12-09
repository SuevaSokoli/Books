import express, { type Express } from 'express';
import { corsFor } from './cors.js';
import type { Db } from './db.js';
import { errorHandler, HttpError } from './errors.js';
import { bookRoutes } from './routes/books.js';
import { healthRoutes } from './routes/health.js';
import { loanRoutes } from './routes/loans.js';
import { pupilRoutes } from './routes/pupils.js';
import { readRoutes } from './routes/reads.js';
import { settingsRoutes } from './routes/settings.js';
import { stateRoutes } from './routes/state.js';

export interface AppOptions {
  corsOrigin?: string;
  webDir?: string; // folder with the frontend; omitted in tests
}

// Builds the app without starting a server, so tests can call it with Supertest.
// Deliberately doesn't import config.ts (it exits the process on missing env vars).
export function createApp(db: Db, opts: AppOptions = {}): Express {
  const app = express();
  app.disable('x-powered-by');

  app.use('/api', corsFor(opts.corsOrigin ?? 'http://localhost:3000'));
  app.use('/api', express.json({ limit: '2mb' })); // a whole-class backup is well under 100 KB
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.use('/api/health', healthRoutes(db));
  app.use('/api/books', bookRoutes(db));
  app.use('/api/pupils', pupilRoutes(db));
  app.use('/api/reads', readRoutes(db));
  app.use('/api/loans', loanRoutes(db));
  app.use('/api/settings', settingsRoutes(db));
  app.use('/api/state', stateRoutes(db));

  app.use('/api', (_req, _res, next) => next(new HttpError(404, 'not_found', 'Kjo adresë nuk ekziston')));
  app.use('/api', errorHandler);

  if (opts.webDir) app.use(express.static(opts.webDir));

  return app;
}
