# UK Retirement Model

A pre-retirement planner for England, Wales and Northern Ireland, for one person or a couple. It runs entirely in the browser; nothing entered is sent anywhere. It is not financial advice.

**Use it:** https://sgtbilko.github.io/UK-Pension-Modeller/ (or open `dist/index.html`).

## Develop

```
npm ci
npm test          # node --test
node build.js     # rebuilds dist/index.html (tracked in git)
```

A push to `main` publishes `dist/` to GitHub Pages.

## Layout

| Path | Contents |
|---|---|
| `src/config/` | Statutory rules, reference tables and input defaults (data only) |
| `src/engine/`, `src/rules/`, `src/strategy/` | The monthly model |
| `src/analysis/` | What-if runs, death runs, inheritance tax |
| `src/output/`, `src/ui/` | Results, CSV files and screens |
| `test/` | Unit, acceptance, validation and random-household tests |
| `validation/` | Settings files with hand-worked answers |
| `docs/` | Specification, build plan, architecture, status, change history, validation |
