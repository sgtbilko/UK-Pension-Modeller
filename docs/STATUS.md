# STATUS — England Retirement Model build

Updated 29 December 2026. Spec v1.30. This is the `stage-21` branch; `main` and the published app are at v1.27. Earlier stage notes are in `CHANGELOG.md`.

## Current state
**Stages 0 to 20 are built and published. Stage 21 (home and care plan engine, spec 4.20) is built on the `stage-21` branch and not published** (owner: hold until stage 22). `node --test`: **335 tests, 335 pass**. The care settings have no screen until stage 22.

**Stopped: waiting for the owner** to confirm before stage 22.

## Stage 22: to build (owner, 29 December 2026; spec 4.20)
- Work from the `stage-21` branch.
- Shortfalls lasting more than 3 months (editable in Assumptions) count as failure in sustainable spending, earliest retirement and the scenario tiles.
- Older settings files with no downsize choice load with downsize off (a change to stage 21's `settingsFile.js`).
- What-ifs: move 5 years earlier and later; worst-case sale after 36 months at 70% of value (base 12 months); all scenario assumptions in a "Scenario settings" section.

## Open: questions for the owner (start of stage 22)
See spec section 9: how the 3 months are counted and which shortfalls; whether the 5-year shift also moves care and nursing ages; two readings to confirm. Stage 21 readings to confirm are in spec 4.20.

## Held by the owner
- Automatic equity release: extra savings can move the trigger and give a slightly worse result (review later).
- Outgoings table defaults (owner to review their own expected figures first).

## Not tested
A screen reader and a real phone. (Layout was checked in headless Chrome at 1280, 390 and 320 px, the last standing for 400% zoom.)

## Upkeep
- Rules-derived default version ids are bumped by hand in `defaults.js`.

## Publishing
The app is published to both `dist/index.html` on `main` and GitHub Pages (https://sgtbilko.github.io/UK-Pension-Modeller/). `.github/workflows/pages.yml` runs on every push to `main`: it runs the tests, builds from `src/` and deploys only if they pass.
