# Testing

Unit tests run on [Jest](https://jestjs.io/) with the `jsdom` environment.

```bash
npm install
npm test              # run the suite
npm run test:coverage # run the suite with a coverage report
```

## What is covered

| Module | Tests |
| --- | --- |
| `food-heroes-web/game.js` | `tests/food-heroes-game.test.js` |
| `js/main.js`, `main.js` | `tests/site-nav.test.js` |
| inline script of `protein_game.html` | `tests/protein-game.test.js` |

`npm run test:coverage` enforces a 95% global threshold.

## How the browser scripts are loaded

The site ships classic `<script>` files rather than ES modules, so nothing is
exported. `tests/scriptTransform.js` is a Jest transform that makes them
requirable:

- inline `<script>` blocks are extracted from `.html` files (markup lines are
  replaced with blank lines so coverage line numbers still line up)
- top-level declarations are re-exported through getters, so a test always
  reads the current value of a reassigned binding such as `score`

Tests render the relevant page's `<body>` into the document first (see
`tests/helpers/domFixture.js`), then require the script under test, so the
scripts find the same elements they do in the browser.
