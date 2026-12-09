import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export const notFound = (what: string) => new HttpError(404, 'not_found', `${what} nuk u gjet`);
export const titleExists = () => new HttpError(409, 'title_exists', 'Një libër me këtë titull ekziston tashmë');

// Lets async route handlers throw; Express 4 would otherwise miss rejected promises.
export const route =
  (fn: (...args: Parameters<RequestHandler>) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({ error: 'validation', message: 'Të dhëna të pavlefshme', details: err.flatten() });
    return;
  }
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.code, message: err.message, details: err.details });
    return;
  }
  // Malformed JSON body.
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'invalid_json', message: 'JSON i pavlefshëm' });
    return;
  }
  // Postgres constraint errors that slipped past validation.
  if (err?.code === '23505' && err?.constraint === 'books_title_key_unique') {
    res.status(409).json({ error: 'title_exists', message: 'Një libër me këtë titull ekziston tashmë' });
    return;
  }
  if (err?.code === '23503') {
    res.status(404).json({ error: 'not_found', message: 'Nxënësi ose libri nuk u gjet' });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'internal', message: 'Gabim në server' });
};
