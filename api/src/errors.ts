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
export const idExists = (what: string) => new HttpError(409, 'id_exists', `${what} me këtë id ekziston tashmë`);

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
  // Unique violations that slipped past the service checks (two requests at the same moment).
  if (err?.code === '23505') {
    const e = err.constraint === 'books_title_key_unique' ? titleExists() : idExists('Një rekord');
    res.status(e.status).json({ error: e.code, message: e.message });
    return;
  }
  if (err?.code === '23503') {
    res.status(404).json({ error: 'not_found', message: 'Nxënësi ose libri nuk u gjet' });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'internal', message: 'Gabim në server' });
};
