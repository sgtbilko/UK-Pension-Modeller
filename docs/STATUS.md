# STATUS — UK Retirement Model build

Updated 27 December 2026. Spec v1.25. Earlier stage notes are in `CHANGELOG.md`.

## Current state
**Stages 0 to 20 are built and published.** `node --test`: **320 tests, 320 pass**. No further stage is planned.

**Stopped: waiting for the owner.** Ask design questions before starting any new work.

## Open: questions for the owner (income tax review, 27 December 2026)
1. **First part year.** With no "so far" figures, earlier pay is estimated from the average of the modelled months (spec 4.2). If salary stops before April (retirement), earlier pay is badly understated; DC draws after it are also scaled back into the earlier months.
2. **Contribution above salary.** An employee contribution larger than monthly salary gets no tax relief on the excess (for example salary £0 with a bonus). No error or warning is shown.
3. **Income and outgoings graph.** Its net income line leaves out savings interest and does not deduct employee contributions, unlike the outgoings tile.

## Held by the owner
- Automatic equity release: extra savings can move the trigger and give a slightly worse result (review later).
- Outgoings table defaults (owner to review their own expected figures first).

## Not tested
A screen reader and a real phone. (Layout was checked in headless Chrome at 1280, 390 and 320 px, the last standing for 400% zoom.)

## Upkeep
- Rules-derived default version ids are bumped by hand in `defaults.js`.

## Publishing
The app is published to both `dist/index.html` on `main` and GitHub Pages (https://sgtbilko.github.io/UK-Pension-Modeller/). `.github/workflows/pages.yml` runs on every push to `main`: it runs the tests, builds from `src/` and deploys only if they pass.
