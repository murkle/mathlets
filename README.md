# Mathlets

Interactive mathematics practice applets modernized from [mathlets.co.uk](https://www.mathlets.co.uk/) and hosted at [murkle.github.io/mathlets](https://murkle.github.io/mathlets/).

No adverts, no tracking — just Math Practice.

## Architecture

- **Zero legacy wrappers:** All SCORM wrappers, `deployggb.js`, `jsMath`, `cookieLib.js`, `jsDeriv.js`, and `disableF5.js` have been removed.
- **GeoGebra Web3D ES6 module:** Applets load via `https://www.geogebra.org/apps/latest/web3d/web3d.nocache.mjs` through [`lib/ggb-applet.js`](lib/ggb-applet.js).
- **GeoGebra JLM ES6 module:** All LaTeX rendering (`formula`) and formula input (`editor`) outside GeoGebra applets use `https://www.geogebra.org/apps/latest/editor/editor.nocache.mjs` through [`lib/ggb-editor.js`](lib/ggb-editor.js).
- **Deterministic reload persistence:** [`lib/storage.js`](lib/storage.js) and [`lib/random.js`](lib/random.js) preserve the active question seed, score, and streak per mathlet and level across page reloads (using `randomSeed` and `SetSeed()` for GeoGebra applets).
- **Subpath-safe relative URLs:** All shared modules and links resolve cleanly under `/mathlets/` on GitHub Pages as well as local root servers.

## Shared Library (`lib/`)

| Module | Purpose |
| --- | --- |
| `lib/catalog.js` | Topic catalog, levels, and subpath-safe URL resolution |
| `lib/nav.js` | Shared navigation bar, breadcrumbs, and topic menu |
| `lib/storage.js` | Scoped `localStorage` persistence per mathlet and level |
| `lib/random.js` | Deterministic seeded PRNG (`Mulberry32`) and GeoGebra `SetSeed()` helpers |
| `lib/math-eval.js` | Safe mathematical expression parser and equivalence evaluator |
| `lib/ggb-applet.js` | ES6 wrapper for `web3d.nocache.mjs` with seeded state |
| `lib/ggb-editor.js` | ES6 wrapper for `editor.nocache.mjs` (`formula` + `editor`) |
| `lib/exercise.js` | Shared exercise lifecycle controller (seed, score, streak, hints, solutions) |

## Live Mathlets

- **Circle Theorems** (`CircleTheorems/`): All 11 circle theorem cases using GeoGebra material `yshmp5fc`.
- **BIDMAS** (`BIDMAS/`): Order of operations with brackets, indices (squares, cubes, roots, negative bases), and whole-class mode.
- **Logarithms** (`Logs/`): Exact integer and fractional logarithms across all 12 cases (bases 2–100).
- **Decimals** (`Decimals/`): Exact decimal multiplication, division, addition, and subtraction.
- **Primes** (`Primes/`): Prime factorisation (expanded and index notation) across Levels 1–2.
- **Rounding & Bounds** (`rounding/`): Decimal places, significant figures, and Level 2 error bounds (`lower ≤ x < upper`).
- **Percentages** (`Percentages/`): Core percentages, reverse percentages, and compound interest with live working evaluation.
- **Surds** (`Surds/`): All 7 surd simplification, multiplication, addition, and denominator rationalisation cases.
- **Dimensions of Formulas** (`dimensions/`): All 42 dimensional-analysis formulas (Length, Area, Volume, None of these).
- **Transformation Matrices** (`Matrices/`): 2×2 geometric transformation matrices (Single & Combined modes).
- **Tables & Operation Squares** (`OperationSquare/`): Timed mental arithmetic grids across all 5 modes with saved best times.
- **Equations** (`Equations/`): All 35 standard equation cases across 3 levels plus 3 Challenge cases.
- **Simplifying** (`simplifying/`): All 15 algebraic simplification cases across 3 levels (with "Cannot be simplified" detection).
- **Expanding Brackets** (`Expanding/`): All 20 expansion cases across 4 levels (Year 7, KS3, GCSE, A Level), including bivariate and cubic brackets.
- **Factoring** (`factorise/`): All 26 factorisation cases across 4 levels (KS3, GCSE, A* Quadratics, C1), with AST factor-set grading and irreducible detection.
- **Completing the Square** (`CompleteSquare/`): All 16 cases across 2 levels (monic, fractional, negative, and non-monic quadratics).
- **Fractions** (`Fractions/`) & **Algebraic Fractions** (`AlgebraicFractions/`): Numeric fraction operations, all 21 recurring/terminating decimal conversions, and algebraic fraction combination.
- **nth Terms of Sequences** (`nthterm/`): Linear, fractional, quadratic, exponential (`2^n`), and triangular number sequences across 2 levels.
- **Differentiation** (`differentiate/`): Power rule (C1), chain/product/quotient rules with exp/ln/trig (C3), and Triple Chain Rule Challenge — exact symbolic derivatives with zero legacy `jsDeriv.js`.
- **Rearranging Formulas** (`RearrangingFormulas/`): Change the subject of 12 physics & mathematics formulas (23 rearrangements, fixing the original `28s/(u+v)` typo).
- **Formulas** (`Formulae/`): Interactive GeoGebra geometry diagrams for area, perimeter, and circumference of 7 shapes.
- **Gradient** (`Gradient/`): Calculate integer, fractional, zero, and undefined vertical slopes on a GeoGebra coordinate grid.
- **Linear Graphs** (`LinearGraphs/`): Find straight-line equations across 3 progressive levels (fixing the original level fall-through bug) with live visual comparison.
- **Quadratic Graphs** (`QuadraticGraphs/`): Identify parabola equations in factored, vertex, or expanded form with live GeoGebra visual comparison.
- **Graph Transformations** (`GraphTransformations/`): Identify reflections, stretches, translations (GCSE), modulus curves, and inverses `f⁻¹(x)` (C3) on live GeoGebra graphs.
- **SOHCAHTOA (Trigonometry)** (`SOHCAHTOA/`): Identify Sine, Cosine, Tangent, or Pythagoras across 11 right-angled triangle configurations.
- **Transformations** (`Transformations/`): Drag vertices on a GeoGebra grid to perform translations (JLM column vectors), reflections, enlargements, and rotations across 6 modes.
- **Vectors** (`Vectors/`): Express regular-hexagon vectors in terms of basis vectors **a** and **b**, including reversed basis vectors and edge midpoints.
- **Estimation (EyeBall)** (`EyeBall/`): 11 interactive GeoGebra visual estimation challenges (midpoints, bisectors, centres, right angles) modernized from the legacy Java applet.

## Testing & Deployment

Run the test suite locally with Node.js 20+:

```bash
npm test
```

Pushing to `main` runs `npm test` in GitHub Actions and deploys the static site to GitHub Pages.
