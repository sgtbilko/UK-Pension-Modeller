# STATUS — UK Retirement Model build

Updated 26 December 2026. Spec v1.24. Earlier stage notes are in `CHANGELOG.md`.

## Current state
**Stages 0 to 20 are built and published.** `node --test`: **318 tests, 318 pass**. No further stage is planned.

**Stopped: waiting for the owner.** Ask design questions before starting any new work.

## Open: questions for the owner
1. **Outgoings tile and tax.** Take-home pay deducts all income tax, including tax on savings interest or on a DB pension drawn while still working, but counts neither as income (this follows spec 7.2a as worded).
2. **Ages on scenario tiles.** Spec 7.2a says each living person's age at run-out or at the model end. When funds last and the last projected death is before the model end, the tile gives only the last person's age at death.
3. **Lump sum note.** Spec 4.6 proposes a note beside the lump sum choice about cash that does not fit in ISAs. It is not on screen.
4. **Readings not yet confirmed.** Stage 19: the income gap warning sits above the scenario tiles, reads the both-alive run and ignores a year short by less than £1. Stage 20: when only one scenario of the range runs out, the sentence names each separately; "one-offs in the first 12 months" counts what the run pays, in the display basis. A minimum pension age set below 55 uses the age-55 annuity rate.

## Held by the owner
- Automatic equity release: extra savings can move the trigger and give a slightly worse result (review later).
- Outgoings table defaults (owner to review their own expected figures first).

## Not tested
A screen reader and a real phone. (Layout was checked in headless Chrome at 1280, 390 and 320 px, the last standing for 400% zoom.)

## Upkeep
- Rules-derived default version ids are bumped by hand in `defaults.js`.

## Publishing
The app is published to both `dist/index.html` on `main` and GitHub Pages (https://sgtbilko.github.io/UK-Pension-Modeller/). `.github/workflows/pages.yml` runs on every push to `main`: it runs the tests, builds from `src/` and deploys only if they pass.
