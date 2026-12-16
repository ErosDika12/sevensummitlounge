# Backups

Every day at 03:00 UTC Vercel calls `/api/cron/daily`. It saves the whole database as one JSON file in
the private Blob store (`backups/<date>.json`), reads it back to check it, and keeps the newest 30.

Vercel runs this job only on the live website, not on previews.

**Not in the backup file:** photos and videos. They stay in the Blob stores. The backup holds only their
addresses, so never empty the stores.

The file contains password hashes and contact details. Keep it private.

## Settings for the commands

Run these in the project folder. They need `SITE_DATABASE_URL`, `BLOB_READ_WRITE_TOKEN` and
`PRIVATE_BLOB_READ_WRITE_TOKEN` in the window. Copy them from Vercel > Project > Settings >
Environment Variables:

    $env:SITE_DATABASE_URL="..."
    $env:BLOB_READ_WRITE_TOKEN="..."
    $env:PRIVATE_BLOB_READ_WRITE_TOKEN="..."

## Make a backup now

    npm --prefix backend run backup

## See the backups

    npm --prefix backend run restore

This only lists them. It changes nothing.

## Restore

1. Make a backup of the current state first.
2. Try it on a test database: set `SITE_DATABASE_URL` to an empty one (for example a new Neon branch).
3. Run it with a name from the list:

       npm --prefix backend run restore -- backups/2026-12-16T03-00-00-000Z.json

4. Check the database address it shows, then type `RESTORE`.

Everything in that database is replaced, in one step: if anything fails, nothing changes. Afterwards all
admins sign in again, with the passwords they had when the backup was made.

A backup file on this computer works too: `... run restore -- C:\path\file.json`.
