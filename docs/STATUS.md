# STATUS — England Retirement Model build

Updated 29 December 2026. Spec v1.29. This is the `stage-21` branch; `main` and the published app are at v1.27. Earlier stage notes are in `CHANGELOG.md`.

## Current state
**Stages 0 to 20 are built and published. Stage 21 (home and care plan engine, spec 4.20) is built on the `stage-21` branch and not published** (owner: hold until stage 22). `node --test`: **335 tests, 335 pass**. The care settings have no screen until stage 22.

**Stopped: waiting for the owner** to confirm before stage 22.

## Open: questions for the owner (start of stage 22)
1. Should sustainable spending, earliest retirement and the scenario tiles count unfunded months before the planned sale as failure? As built (owner: cash gap) only funds exhausted counts, so a plan can show "Retire now" or "More than 300%" with large shortfalls before the move.
2. Should an older settings file with no downsize choice leave downsize off? As built it gets the new default (on, at 65), with an untouched 60% kept.
3. The what-if sizes (spec section 9).

Stage 21 readings to confirm are in spec 4.20.

## Held by the owner
- Automatic equity release: extra savings can move the trigger and give a slightly worse result (review later).
- Outgoings table defaults (owner to review their own expected figures first).

## Not tested
A screen reader and a real phone. (Layout was checked in headless Chrome at 1280, 390 and 320 px, the last standing for 400% zoom.)

## Upkeep
- Rules-derived default version ids are bumped by hand in `defaults.js`.

## Publishing
The app is published to both `dist/index.html` on `main` and GitHub Pages (https://sgtbilko.github.io/UK-Pension-Modeller/). `.github/workflows/pages.yml` runs on every push to `main`: it runs the tests, builds from `src/` and deploys only if they pass.
