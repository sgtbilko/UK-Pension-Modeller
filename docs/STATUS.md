# STATUS — England Retirement Model build

Updated 30 December 2026. Spec v1.37. Earlier stage notes are in `CHANGELOG.md`.

## Current state
**Stages 0 to 25 are built and published.** `node --test`: **356 tests, all pass**. No further stage is planned.

**Stopped: waiting for the owner.**

## Outstanding action
- **Review the outgoings table defaults** (owner, against their own expected figures first). Nothing else is outstanding.

## Future ideas (not planned)
- **Retirement scenario comparison:** run various retirement scenarios to find the best approach to retiring and funding it, with expected ages, income, outgoings and savings unchanged (spec 11).

## Notes (no action)
- A screen reader and a real phone have not been tested. Layout was checked in headless Chrome at 1280, 390 and 320 px, the last standing for 400% zoom.
- Rules-derived default version ids are bumped by hand in `defaults.js`.

## Publishing
The app is published to both `dist/index.html` on `main` and GitHub Pages (https://sgtbilko.github.io/UK-Pension-Modeller/). `.github/workflows/pages.yml` runs on every push to `main`: it runs the tests, builds from `src/` and deploys only if they pass.
