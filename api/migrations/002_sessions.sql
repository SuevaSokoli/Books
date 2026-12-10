-- Lexojmë! — sesionet e hyrjes.
-- One row per logged-in browser. Only the SHA-256 of the session token is stored,
-- so a copy of the database can't be used to log in.

CREATE TABLE sessions (
  token_hash text PRIMARY KEY CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  CHECK (expires_at > created_at)
);

CREATE INDEX sessions_expires_at_idx ON sessions (expires_at);
