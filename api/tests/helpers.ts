import { createPool, type Db } from '../src/db.js';

// Tests only ever use the separate test database (never DATABASE_URL).
export function testDbUrl(): string {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error('TEST_DATABASE_URL is not set: copy .env.example to .env and run the tests in Docker');
  return url;
}

export const testDb = (): Db => createPool(testDbUrl());
