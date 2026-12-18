# Incident note: leaked database file

**Date:** 6 Nov 2026
**Status:** Resolved

## What happened

`backend/help_alarm.db` was committed to the public repo. It contained a VAPID private key, a real phone number, and push subscriptions.

## Why it happened

- The `.db` file was committed to make deployment easier.
- `.gitignore` listed `*.db`, but that only ignores untracked files. Once a file is tracked, Git keeps tracking it.

## Impact

Anyone could clone the repo and read the secrets. The data was public from the commit "Add pre-configured emergency contacts".

## Fix

1. Created `chore/remove-secrets` and ran `git rm --cached` to stop tracking the file.
2. Ran `git filter-repo --path backend/help_alarm.db --invert-paths` on a fresh clone to remove it from history.
3. Force-pushed the cleaned history.
4. Checked with `git log --all -- backend/help_alarm.db`, which returned nothing.
5. Treated the VAPID keys and the phone number as compromised.

## Follow-up

- [x] Generate new VAPID keys (Step 4).
- [x] Keep secrets only in `.env`, with an `.env.example` template committed.
- [x] Use PostgreSQL, so no data file ever needs committing.
- [x] Add secret scanning (gitleaks) in CI (Step 5).
- [ ] Turn on GitHub secret scanning and push protection (Step 5, repository settings).

## Lesson

Never commit secrets or data files. If it happens, removing the file is not enough: you also have to clean the history and replace the secrets.
