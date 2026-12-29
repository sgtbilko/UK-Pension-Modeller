# STATUS — England Retirement Model build

Updated 29 December 2026. Spec v1.32. Earlier stage notes are in `CHANGELOG.md`.

## Current state
**Stages 0 to 22 are built and published.** `node --test`: **349 tests, all pass**. No further stage is planned.

**Stopped: waiting for the owner.**

## To confirm
The stage 21 readings listed in spec 4.20 (stage 22 readings are confirmed).

## Next
Review of the Assumptions layout and grouping, and section navigation on other tabs (owner, 29 December 2026). Proposal to be agreed before building.

## Held by the owner
- Automatic equity release: extra savings can move the trigger and give a slightly worse result (review later).
- Outgoings table defaults (owner to review their own expected figures first).

## Not tested
A screen reader and a real phone. (Layout was checked in headless Chrome at 1280, 390 and 320 px, the last standing for 400% zoom.)

## Upkeep
- Rules-derived default version ids are bumped by hand in `defaults.js`.

## Publishing
The app is published to both `dist/index.html` on `main` and GitHub Pages (https://sgtbilko.github.io/UK-Pension-Modeller/). `.github/workflows/pages.yml` runs on every push to `main`: it runs the tests, builds from `src/` and deploys only if they pass.
