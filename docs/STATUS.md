# STATUS — England Retirement Model build

Updated 27 December 2026. Spec v1.28 (app built to v1.27). Earlier stage notes are in `CHANGELOG.md`.

## Current state
**Stages 0 to 20 are built and published.** `node --test`: **324 tests, 324 pass**. Stages 21 and 22 (home and care plan, spec 4.20) are specified and not built.

**Stopped: waiting for the owner.** Ask design questions before starting any new work.

## Open: questions for the owner
None for stage 21. The stage 22 what-if sizes (spec section 9).

## Held by the owner
- Automatic equity release: extra savings can move the trigger and give a slightly worse result (review later).
- Outgoings table defaults (owner to review their own expected figures first).

## Not tested
A screen reader and a real phone. (Layout was checked in headless Chrome at 1280, 390 and 320 px, the last standing for 400% zoom.)

## Upkeep
- Rules-derived default version ids are bumped by hand in `defaults.js`.

## Publishing
The app is published to both `dist/index.html` on `main` and GitHub Pages (https://sgtbilko.github.io/UK-Pension-Modeller/). `.github/workflows/pages.yml` runs on every push to `main`: it runs the tests, builds from `src/` and deploys only if they pass.
