# Runbook: revoke all sessions

**Owner:** the repository owner · **Last drill:** never · **Time to run:** ~2 min

## Use when

- The tablet (or any device) was lost or stolen while logged in.
- A session cookie may have been copied (shared screen, malware, someone used the open tablet).
- After [rotating the teacher password](rotate-teacher-password.md): sessions survive a restart, because they are stored in the database.

## Who can run it

The maintainer, with shell access to the machine that runs `docker compose`.

## Steps

Run from the repository root. `<POSTGRES_USER>` and `<POSTGRES_DB>` are the values in `.env`.

1. Count the open sessions, for the incident notes:
   ```
   docker compose exec db psql -U <POSTGRES_USER> -d <POSTGRES_DB> -c "SELECT count(*) FROM sessions;"
   ```
2. Delete all of them:
   ```
   docker compose exec db psql -U <POSTGRES_USER> -d <POSTGRES_DB> -c "DELETE FROM sessions;"
   ```
3. Write down the time and the count (doc 12 §6).

## Verify

- Step 1 again shows `0`.
- On the teacher's device, refresh the app (really reload, F5): the login screen appears. An old cookie now gets 401 `unauthorized` on `GET /api/auth/me`.

## Undo

Not possible and not needed: the teacher logs in again.

## Inform

The teacher (they must log in again on every device) · the repository owner · the school at once
if pupil data may have been seen (doc 10 §7, 72 h).
