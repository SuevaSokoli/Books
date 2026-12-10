import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { z } from 'zod';

const here = path.dirname(fileURLToPath(import.meta.url));
const apiRoot = path.resolve(here, '..');

// Outside Docker (e.g. running scripts from a terminal) read the repo's .env.
// Inside Docker, Compose already passes the variables in.
for (const file of [path.join(apiRoot, '.env'), path.join(apiRoot, '..', '.env')]) {
  if (existsSync(file)) {
    process.loadEnvFile(file);
    break;
  }
}

const MIN_PASSWORD_LENGTH = 8;

const Env = z.object({
  DATABASE_URL: z.string().url(),
  TEST_DATABASE_URL: z.string().url().optional(),
  PORT: z.coerce.number().int().positive().default(3000),
  CORS_ORIGIN: z.string().url().default('http://localhost:3000'),
  WEB_DIR: z.string().default(path.resolve(apiRoot, '..', 'web')),
  // The one teacher password (SPEC-API §4 rule 8). Required: the API never runs without login.
  TEACHER_PASSWORD: z.string().min(MIN_PASSWORD_LENGTH, `të paktën ${MIN_PASSWORD_LENGTH} shkronja`),
  // true only behind HTTPS; plain http://localhost needs false.
  COOKIE_SECURE: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
});

const parsed = Env.safeParse(process.env);
if (!parsed.success) {
  console.error('Mungojnë ose janë gabim variablat e mjedisit (kopjo .env.example në .env):');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const config = {
  ...parsed.data,
  migrationsDir: path.join(apiRoot, 'migrations'),
};
