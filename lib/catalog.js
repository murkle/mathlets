/**
 * Mathlets catalog and subpath-safe URL resolution.
 *
 * All URLs are computed relative to the site root derived from `import.meta.url`
 * (`new URL('../', import.meta.url)`), ensuring identical behavior when served
 * from `/` (local dev) or `/mathlets/` (GitHub Pages).
 */

export const SITE_ROOT_URL = new URL('../', import.meta.url);

/**
 * @typedef {Object} MathletLevel
 * @property {string} id Level query param / storage scope (e.g. '0', '1', 'mixed')
 * @property {string} label Display label (e.g. 'Level 1')
 */

/**
 * @typedef {Object} MathletEntry
 * @property {string} id
 * @property {string} title
 * @property {string} path Relative path from site root (e.g. 'CircleTheorems/')
 * @property {string} category
 * @property {'ready' | 'planned'} status
 * @property {string} description
 * @property {number} [levels]
 * @property {readonly MathletLevel[]} [levelLinks]
 * @property {string} [defaultLevel]
 * @property {string} [materialId]
 * @property {string} [sourceUrl]
 */

/** @type {readonly MathletEntry[]} */
export const MATHLETS_CATALOG = Object.freeze([
  {
    id: 'circle-theorems',
    title: 'Circle Theorems',
    path: 'CircleTheorems/',
    category: 'Geometry',
    status: 'ready',
    description:
      'Find missing angles using all 11 circle theorems: centre & circumference, semicircles, tangents, cyclic quadrilaterals, alternate segment, same segment, and isosceles radii.',
    levels: 1,
    defaultLevel: 'mixed',
    materialId: 'yshmp5fc',
    sourceUrl: 'https://www.mathlets.co.uk/CircleTheorems/',
  },
  {
    id: 'bidmas',
    title: 'BIDMAS',
    path: 'BIDMAS/',
    category: 'Number',
    status: 'ready',
    description:
      'Evaluate multi-step arithmetic expressions using the order of operations with brackets, indices (squares, cubes, roots, and negative bases), division, multiplication, addition, and subtraction.',
    levels: 1,
    defaultLevel: '0',
    sourceUrl: 'https://www.mathlets.co.uk/BIDMAS/',
  },
  {
    id: 'logarithms',
    title: 'Logarithms',
    path: 'Logs/',
    category: 'Algebra',
    status: 'ready',
    description:
      'Evaluate exact integer and fractional logarithms across bases 2–100, including reciprocals, roots, and decimals.',
    levels: 1,
    defaultLevel: '0',
    sourceUrl: 'https://www.mathlets.co.uk/Logs/',
  },
  {
    id: 'decimals',
    title: 'Decimals',
    path: 'Decimals/',
    category: 'Number',
    status: 'ready',
    description:
      'Practise multiplying, dividing, adding, and subtracting decimal numbers with exact place-value accuracy.',
    levels: 1,
    defaultLevel: '0',
    sourceUrl: 'https://www.mathlets.co.uk/Decimals/',
  },
  {
    id: 'primes',
    title: 'Primes',
    path: 'Primes/',
    category: 'Number',
    status: 'ready',
    description:
      'Write numbers as a product of prime factors (or identify prime numbers), supporting both expanded and index notation.',
    levels: 2,
    defaultLevel: '0',
    levelLinks: [
      { id: '0', label: 'Level 1 (2–100)' },
      { id: '1', label: 'Level 2 (101–500)' },
    ],
    sourceUrl: 'https://www.mathlets.co.uk/Primes/',
  },
  {
    id: 'rounding',
    title: 'Rounding & Bounds',
    path: 'rounding/',
    category: 'Number',
    status: 'ready',
    description:
      'Round numbers to decimal places, powers of ten, and significant figures, plus upper and lower error bounds at Level 2.',
    levels: 2,
    defaultLevel: '0',
    levelLinks: [
      { id: '0', label: 'Level 1' },
      { id: '1', label: 'Level 2' },
    ],
    sourceUrl: 'https://www.mathlets.co.uk/rounding/',
  },
  {
    id: 'percentages',
    title: 'Percentages',
    path: 'Percentages/',
    category: 'Number',
    status: 'ready',
    description:
      'Percentage of an amount, percentage increase/decrease, reverse percentages, and compound interest — enter your working or final answer.',
    levels: 2,
    defaultLevel: '0',
    levelLinks: [
      { id: '0', label: 'Level 1' },
      { id: '1', label: 'Level 2' },
    ],
    sourceUrl: 'https://www.mathlets.co.uk/Percentages/',
  },
  {
    id: 'algebraic-fractions',
    title: 'Algebraic Fractions',
    path: 'AlgebraicFractions/',
    category: 'Algebra',
    status: 'ready',
    description:
      'Combine, multiply, and simplify algebraic fractions with linear and quadratic denominators into a single fraction.',
    levels: 2,
    defaultLevel: '1',
    levelLinks: [
      { id: '1', label: 'Algebraic' },
      { id: '0', label: 'Numeric' },
    ],
    sourceUrl: 'https://www.mathlets.co.uk/AlgebraicFractions/',
  },
  {
    id: 'completing-the-square',
    title: 'Completing the Square',
    path: 'CompleteSquare/',
    category: 'Algebra',
    status: 'ready',
    description:
      'Rewrite monic, fractional, negative, and non-monic quadratics in completed-square form across 2 levels.',
    levels: 2,
    defaultLevel: '0',
    levelLinks: [
      { id: '0', label: 'Level 1' },
      { id: '1', label: 'Level 2' },
    ],
    sourceUrl: 'https://www.mathlets.co.uk/CompleteSquare/',
  },
  {
    id: 'differentiation',
    title: 'Differentiation',
    path: 'differentiate/',
    category: 'Calculus',
    status: 'ready',
    description:
      'Differentiate polynomials, surds, reciprocals, exponentials, logarithms, and trig functions using power, chain, product, and quotient rules.',
    levels: 3,
    defaultLevel: '0',
    levelLinks: [
      { id: '0', label: 'Level 1 (C1)' },
      { id: '1', label: 'Level 2 (C3)' },
      { id: '2', label: 'Challenge' },
    ],
    sourceUrl: 'https://www.mathlets.co.uk/differentiate/',
  },
  {
    id: 'dimensions',
    title: 'Dimensions of Formulas',
    path: 'dimensions/',
    category: 'Geometry',
    status: 'ready',
    description: 'Identify whether each formula represents a length, area, volume, or is dimensionally inconsistent (42 cases).',
    levels: 1,
    defaultLevel: '0',
    sourceUrl: 'https://www.mathlets.co.uk/dimensions/',
  },
  {
    id: 'equations',
    title: 'Equations',
    path: 'Equations/',
    category: 'Algebra',
    status: 'ready',
    description: 'Solve linear, fractional, and quadratic equations across 3 progressive levels plus Challenge questions.',
    levels: 3,
    defaultLevel: '0',
    levelLinks: [
      { id: '0', label: 'Level 1' },
      { id: '1', label: 'Level 2' },
      { id: '2', label: 'Level 3' },
    ],
    sourceUrl: 'https://www.mathlets.co.uk/Equations/',
  },
  {
    id: 'expanding-brackets',
    title: 'Expanding Brackets',
    path: 'Expanding/',
    category: 'Algebra',
    status: 'ready',
    description:
      'Expand single, double, nested, bivariate, and cubic bracket expressions across 4 progressive levels.',
    levels: 4,
    defaultLevel: '0',
    levelLinks: [
      { id: '0', label: 'Year 7' },
      { id: '1', label: 'KS3' },
      { id: '2', label: 'GCSE' },
      { id: '3', label: 'A Level' },
    ],
    sourceUrl: 'https://www.mathlets.co.uk/Expanding/',
  },
  {
    id: 'estimation',
    title: 'Estimation (EyeBall)',
    path: 'EyeBall/',
    category: 'Geometry',
    status: 'ready',
    description:
      'Test your geometric intuition across 11 interactive GeoGebra estimation challenges: midpoints, bisectors, centres, and angles.',
    levels: 1,
    defaultLevel: '0',
    sourceUrl: 'https://www.mathlets.co.uk/EyeBall/',
  },
  {
    id: 'factoring',
    title: 'Factoring',
    path: 'factorise/',
    category: 'Algebra',
    status: 'ready',
    description:
      'Factorise common factors, difference of two squares, monic and non-monic quadratics, grouping, and cubics across 4 levels.',
    levels: 4,
    defaultLevel: '0',
    levelLinks: [
      { id: '0', label: 'KS3' },
      { id: '1', label: 'GCSE' },
      { id: '2', label: 'A* Quadratics' },
      { id: '3', label: 'C1' },
    ],
    sourceUrl: 'https://www.mathlets.co.uk/factorise/',
  },
  {
    id: 'formulas',
    title: 'Formulas',
    path: 'Formulae/',
    category: 'Algebra',
    status: 'ready',
    description:
      'Write exact area, perimeter, and circumference formulas for 7 geometric shapes using interactive GeoGebra diagrams.',
    levels: 1,
    defaultLevel: '0',
    sourceUrl: 'https://www.mathlets.co.uk/Formulae/',
  },
  {
    id: 'fractions',
    title: 'Fractions',
    path: 'Fractions/',
    category: 'Number',
    status: 'ready',
    description:
      'Add, subtract, multiply, divide, and square numeric fractions, convert recurring decimals to fractions, or simplify algebraic fractions.',
    levels: 2,
    defaultLevel: '0',
    levelLinks: [
      { id: '0', label: 'Numeric' },
      { id: '1', label: 'Algebraic' },
    ],
    sourceUrl: 'https://www.mathlets.co.uk/Fractions/',
  },
  {
    id: 'gradient',
    title: 'Gradient',
    path: 'Gradient/',
    category: 'Graphs & Functions',
    status: 'ready',
    description:
      'Calculate integer, fractional, zero, and undefined vertical gradients of straight lines from interactive GeoGebra graphs.',
    levels: 1,
    defaultLevel: '0',
    sourceUrl: 'https://www.mathlets.co.uk/Gradient/',
  },
  {
    id: 'graph-transformations',
    title: 'Graph Transformations',
    path: 'GraphTransformations/',
    category: 'Graphs & Functions',
    status: 'ready',
    description:
      'Identify translations, stretches, reflections, modulus curves, and inverse functions in terms of f(x) on live GeoGebra graphs.',
    levels: 2,
    defaultLevel: '0',
    levelLinks: [
      { id: '0', label: 'GCSE' },
      { id: '1', label: 'C3 (Modulus & Inverse)' },
    ],
    sourceUrl: 'https://www.mathlets.co.uk/GraphTransformations/',
  },
  {
    id: 'linear-graphs',
    title: 'Linear Graphs',
    path: 'LinearGraphs/',
    category: 'Graphs & Functions',
    status: 'ready',
    description:
      'Find equations of straight lines (y = mx + c and x = k) across 3 levels with live GeoGebra visual comparison.',
    levels: 3,
    defaultLevel: '0',
    levelLinks: [
      { id: '0', label: 'Year 7' },
      { id: '1', label: 'Year 8' },
      { id: '2', label: 'Year 9 / GCSE' },
    ],
    sourceUrl: 'https://www.mathlets.co.uk/LinearGraphs/',
  },
  {
    id: 'matrices',
    title: 'Matrices',
    path: 'Matrices/',
    category: 'Algebra',
    status: 'ready',
    description: 'Find 2×2 geometric transformation matrices for single and combined rotations, reflections, and enlargements.',
    levels: 2,
    defaultLevel: '1',
    levelLinks: [
      { id: '0', label: 'Single' },
      { id: '1', label: 'Combined' },
    ],
    sourceUrl: 'https://www.mathlets.co.uk/Matrices/',
  },
  {
    id: 'nth-terms',
    title: 'nth Terms of Sequences',
    path: 'nthterm/',
    category: 'Algebra',
    status: 'ready',
    description:
      'Find the nth term formula for linear, fractional, quadratic, exponential, and triangular number sequences.',
    levels: 2,
    defaultLevel: '0',
    levelLinks: [
      { id: '0', label: 'Linear' },
      { id: '1', label: 'Quadratic & Mixed' },
    ],
    sourceUrl: 'https://www.mathlets.co.uk/nthterm/',
  },
  {
    id: 'quadratic-graphs',
    title: 'Quadratic Graphs',
    path: 'QuadraticGraphs/',
    category: 'Graphs & Functions',
    status: 'ready',
    description:
      'Identify equations of parabolas from interactive GeoGebra graphs in factored, vertex, or expanded form.',
    levels: 1,
    defaultLevel: '0',
    sourceUrl: 'https://www.mathlets.co.uk/QuadraticGraphs/',
  },
  {
    id: 'rearranging-formulas',
    title: 'Rearranging Formulas',
    path: 'RearrangingFormulas/',
    category: 'Algebra',
    status: 'ready',
    description:
      'Change the subject of 12 classic physics and mathematics formulas (Ohm’s law, SUVAT, E = mc², parallel resistors, decay).',
    levels: 1,
    defaultLevel: '0',
    sourceUrl: 'https://www.mathlets.co.uk/RearrangingFormulas/',
  },
  {
    id: 'simplifying',
    title: 'Simplifying',
    path: 'simplifying/',
    category: 'Algebra',
    status: 'ready',
    description:
      'Collect like terms, apply positive, zero, and negative index laws, and simplify algebraic expressions across 3 progressive levels.',
    levels: 3,
    defaultLevel: '0',
    levelLinks: [
      { id: '0', label: 'Level 1' },
      { id: '1', label: 'Level 2' },
      { id: '2', label: 'Level 3' },
    ],
    sourceUrl: 'https://www.mathlets.co.uk/simplifying/',
  },
  {
    id: 'sohcahtoa',
    title: 'SOHCAHTOA (Trigonometry)',
    path: 'SOHCAHTOA/',
    category: 'Trigonometry & Vectors',
    status: 'ready',
    description:
      'Identify whether to use Sine, Cosine, Tangent, or Pythagoras’ Theorem across 11 right-angled triangle configurations.',
    levels: 1,
    defaultLevel: '0',
    sourceUrl: 'https://www.mathlets.co.uk/SOHCAHTOA/',
  },
  {
    id: 'surds',
    title: 'Surds',
    path: 'Surds/',
    category: 'Number',
    status: 'ready',
    description: 'Simplify surds, multiply and combine like surds, and rationalise denominators across all 7 question types.',
    levels: 1,
    defaultLevel: '0',
    sourceUrl: 'https://www.mathlets.co.uk/Surds/',
  },
  {
    id: 'tables-squares',
    title: 'Tables & Operation Squares',
    path: 'OperationSquare/',
    category: 'Number',
    status: 'ready',
    description: 'Timed mental arithmetic grids for 5×5 and 10×10 multiplication, addition, subtraction bonds, and division.',
    levels: 5,
    defaultLevel: 'mul5',
    sourceUrl: 'https://www.mathlets.co.uk/OperationSquare/',
  },
  {
    id: 'transformations',
    title: 'Transformations',
    path: 'Transformations/',
    category: 'Geometry',
    status: 'ready',
    description:
      'Drag quadrilateral vertices on a GeoGebra grid to perform translations, reflections, enlargements, and rotations across 6 modes.',
    levels: 6,
    defaultLevel: '5',
    levelLinks: [
      { id: '0', label: 'Translation' },
      { id: '1', label: 'Reflection' },
      { id: '2', label: 'Enlargement' },
      { id: '3', label: 'Rotation' },
      { id: '4', label: 'KS3' },
      { id: '5', label: 'GCSE' },
    ],
    sourceUrl: 'https://www.mathlets.co.uk/Transformations/',
  },
  {
    id: 'vectors',
    title: 'Vectors',
    path: 'Vectors/',
    category: 'Trigonometry & Vectors',
    status: 'ready',
    description:
      'Express geometric vectors on a regular hexagon in terms of basis vectors a and b, including reversed directions and edge midpoints.',
    levels: 2,
    defaultLevel: '0',
    levelLinks: [
      { id: '0', label: 'Vertices' },
      { id: '1', label: 'Midpoints & Reversed' },
    ],
    sourceUrl: 'https://www.mathlets.co.uk/Vectors/',
  },
]);

/**
 * Strip leading slashes from a site-relative path so URL resolution stays
 * safely scoped under any deployment subpath (such as `/mathlets/`).
 *
 * @param {string} path
 * @returns {string}
 */
export function stripLeadingSlashes(path) {
  return String(path ?? '').replace(/^\/+/, '');
}

/**
 * Compute a subpath-safe relative href between two site-relative paths.
 *
 * @param {string} targetPath Path relative to site root (e.g. '' or 'CircleTheorems/')
 * @param {string} [fromPath=''] Current page path relative to site root
 * @returns {string}
 */
export function resolveRelativeHref(targetPath, fromPath = '') {
  const cleanTarget = stripLeadingSlashes(targetPath);
  const cleanFrom = stripLeadingSlashes(fromPath);

  const fromParts = cleanFrom.split('/').filter(Boolean);
  if (
    cleanFrom &&
    !cleanFrom.endsWith('/') &&
    fromParts.length > 0 &&
    fromParts[fromParts.length - 1].includes('.')
  ) {
    fromParts.pop();
  }

  const targetHasTrailingSlash = cleanTarget === '' || cleanTarget.endsWith('/');
  const targetParts = cleanTarget.split('/').filter(Boolean);

  let common = 0;
  while (
    common < fromParts.length &&
    common < targetParts.length &&
    fromParts[common] === targetParts[common]
  ) {
    common += 1;
  }

  const upCount = fromParts.length - common;
  const downParts = targetParts.slice(common);

  const segments = [];
  for (let i = 0; i < upCount; i += 1) {
    segments.push('..');
  }
  segments.push(...downParts);

  if (segments.length === 0) {
    return './';
  }

  let href = segments.join('/');
  if (upCount === 0) {
    href = `./${href}`;
  }
  if (targetHasTrailingSlash && !href.endsWith('/')) {
    href += '/';
  }
  return href;
}

/**
 * Resolve a site-relative path against `baseUrl` (defaults to SITE_ROOT_URL,
 * which automatically preserves `/mathlets/` on GitHub Pages).
 *
 * @param {string} relativePath
 * @param {URL | string} [baseUrl=SITE_ROOT_URL]
 * @returns {string}
 */
export function resolveSiteUrl(relativePath, baseUrl = SITE_ROOT_URL) {
  const clean = stripLeadingSlashes(relativePath);
  return new URL(clean, baseUrl).href;
}

/**
 * Look up a mathlet entry by ID.
 *
 * @param {string} id
 * @returns {MathletEntry | undefined}
 */
export function getMathletById(id) {
  return MATHLETS_CATALOG.find((item) => item.id === id);
}

/**
 * Return all ready (converted & live) mathlets.
 *
 * @returns {MathletEntry[]}
 */
export function getReadyMathlets() {
  return MATHLETS_CATALOG.filter((item) => item.status === 'ready');
}

/**
 * Return unique categories in display order.
 *
 * @returns {string[]}
 */
export function getCategories() {
  const seen = new Set();
  const result = [];
  for (const item of MATHLETS_CATALOG) {
    if (!seen.has(item.category)) {
      seen.add(item.category);
      result.push(item.category);
    }
  }
  return result;
}
