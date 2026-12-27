# England Retirement Model

A pre-retirement planner for **England** (not UK-wide: Scottish tax rates are omitted), for one person or a couple. It runs entirely in the browser; nothing entered is sent anywhere. It is not financial advice.

**Use it:** https://sgtbilko.github.io/UK-Pension-Modeller/ (or open `dist/index.html`).

## Develop

```
npm ci
npm test          # node --test
node build.js     # rebuilds dist/index.html (tracked in git)
```

A push to `main` runs the tests, builds the page from `src/` and publishes it to GitHub Pages only if they pass. `dist/index.html` is the tracked copy, rebuilt with `node build.js`.

## Layout

| Path | Contents |
|---|---|
| `src/config/` | Statutory rules, reference tables and input defaults (data only) |
| `src/core/`, `src/schema/`, `src/model/` | Calendar and ledger, inputs and settings files, accounts |
| `src/engine/`, `src/rules/`, `src/strategy/`, `src/solver/` | The monthly model |
| `src/analysis/` | What-if runs, death runs, inheritance tax |
| `src/output/`, `src/ui/` | Results, CSV files and screens |
| `src/cli/` | Command-line run of a fixture: `node src/cli/run.js test/fixtures/couple.json` |
| `test/` | Unit, acceptance, validation and random-household tests |
| `validation/` | Settings files with hand-worked answers |
| `docs/` | Specification, build plan, architecture, status, change history, validation |
