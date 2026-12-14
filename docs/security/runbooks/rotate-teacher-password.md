# Runbook: rotate the teacher password

**Owner:** the repository owner · **Last drill:** never · **Time to run:** ~5 min

## Use when

- Someone else may know the password (a pupil saw it typed, it was written down, shared by chat).
- It may have leaked (it was committed, sent by email, used on another site).
- A teacher stops using the app.

## Who can run it

The maintainer, with access to the `.env` file and `docker compose`.

## Steps

Run from the repository root.

1. Choose a new password: at least 15 characters, or 4+ random words (the server refuses fewer than 8). Never reuse an old one or the `.env.example` value.
2. Edit `.env`: set `TEACHER_PASSWORD=<new password>`. Save as UTF-8 without BOM.
3. Load the new environment:
   ```
   docker compose up -d
   ```
   Not `docker compose restart api`: a restart keeps the old environment (CLAUDE.md §4).
4. Check that the API started: `docker compose logs --tail 20 api` shows the start-up line, not "Mungojnë ose janë gabim variablat e mjedisit".
5. [Revoke all sessions](revoke-all-sessions.md): sessions logged in with the old password are still valid until you do.
6. Give the teacher the new password in person or through a password manager, never by email or chat.

## Verify

- Logging in with the old password → "Fjalëkalim i gabuar" (401 `wrong_password`).
- Logging in with the new password works.
- `SELECT count(*) FROM sessions;` showed `0` right after step 5.

## Undo

Put the previous value back in `.env` and run `docker compose up -d`. Only if the new password
was lost; never if the old one leaked.

## Inform

The teacher · the repository owner · the school if pupil data may have been seen (doc 10 §7, 72 h).
Record the rotation date in doc 09 §1.
