# STATUS — England Retirement Model build

Updated 27 December 2026. Spec v1.26. Earlier stage notes are in `CHANGELOG.md`.

## Current state
**Stages 0 to 20 are built and published.** `node --test`: **322 tests, 322 pass**. No further stage is planned.

**Stopped: waiting for the owner.** Ask design questions before starting any new work.

## Open: questions for the owner (27 December 2026)
1. **First part year, bonus.** The estimate of earlier pay uses salary only; a bonus paid in the April before the model start is left out.
2. **First part year, fill personal allowance.** Planned DC draws still assume only a pro-rata share of the allowance was used before the start (spec 4.5a), although the salary estimate may show it was all used.
3. **Graph net income** now includes savings interest, so interest drawn again from savings appears twice.

## Held by the owner
- Automatic equity release: extra savings can move the trigger and give a slightly worse result (review later).
- Outgoings table defaults (owner to review their own expected figures first).

## Not tested
A screen reader and a real phone. (Layout was checked in headless Chrome at 1280, 390 and 320 px, the last standing for 400% zoom.)

## Upkeep
- Rules-derived default version ids are bumped by hand in `defaults.js`.

## Publishing
The app is published to both `dist/index.html` on `main` and GitHub Pages (https://sgtbilko.github.io/UK-Pension-Modeller/). `.github/workflows/pages.yml` runs on every push to `main`: it runs the tests, builds from `src/` and deploys only if they pass.
