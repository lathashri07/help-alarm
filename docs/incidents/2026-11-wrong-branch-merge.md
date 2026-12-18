# Incident note: PR merged into the wrong branch

**Date:** 7 Nov 2026
**Status:** Resolved

## What happened

The monorepo restructure (PR #2) was merged into `main` instead of `develop`.

## Why it happened

- The PR's base branch defaulted to `main`, and the base was not checked before merging.
- The repo's default branch was `main`.

## Impact

`main` briefly contained the unfinished restructure, which broke the rule that `main` is always deployable. No data was lost, no secrets were involved, and nothing was deployed.

## Fix

1. Used GitHub's Revert button on PR #2, which opened a PR (base `main`) that undoes the change.
2. Squash-merged it as PR #3, so `main` was back to the original layout.
3. Opened a new PR (base `develop`, compare `chore/monorepo-restructure`) and squash-merged it as PR #4.
4. Checked both branches. `develop` has `legacy/`, `package.json` and the root config files. `main` has the original `backend`, `frontend`, `cloud_functions` and `README.md`.

## Why we reverted instead of rewriting history

`main` is shared and public, so rewriting it with a force push would be riskier. A revert is a new commit that undoes the old one and keeps the full history. (We did rewrite history in the database incident, but only because the secret had to be erased.)

## Follow-up

- [x] Set the default branch to `develop`, so new PRs target it by default.
- [x] Add a PR template with a base-branch checkbox.
- [x] Add a CI check that fails any PR into `main` that does not come from `develop`.
- [x] Protect `main` and `develop` with rulesets (require a PR and passing CI).

## Lesson

Read the base branch before you merge. If you merge into the wrong branch, revert with a new commit rather than rewriting shared history, then redo the merge in the right place. Then make the mistake impossible with settings, not memory.
