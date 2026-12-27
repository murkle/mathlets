/**
 * Mathlets catalog and subpath-safe URL resolution.
 *
 * All URLs are computed relative to the site root derived from `import.meta.url`
 * (`new URL('../', import.meta.url)`), ensuring identical behavior when served
 * from `/` (local dev) or `/mathlets/` (GitHub Pages).
 */

export const SITE_ROOT_URL = new URL('../', import.meta.url);

/**
 * @typedef {Object} MathletEntry
 * @property {string} id
 * @property {string} title
 * @property {string} path Relative path from site root (e.g. 'CircleTheorems/')
 * @property {string} category
 * @property {'ready' | 'planned'} status
 * @property {string} description
 * @property {number} [levels]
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
    materialId: 'yshmp5fc',
    sourceUrl: 'https://www.mathlets.co.uk/CircleTheorems/',
  },
  {
    id: 'algebraic-fractions',
    title: 'Algebraic Fractions',
    path: 'AlgebraicFractions/',
    category: 'Algebra',
    status: 'planned',
    description: 'Simplify, add, subtract, multiply, and divide algebraic fractions.',
    levels: 1,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'bidmas',
    title: 'PEDMAS / BIDMAS',
    path: 'BIDMAS/',
    category: 'Number',
    status: 'planned',
    description: 'Order of operations with brackets, powers, division, multiplication, addition, and subtraction.',
    levels: 1,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'completing-the-square',
    title: 'Completing the Square',
    path: 'CompletingTheSquare/',
    category: 'Algebra',
    status: 'planned',
    description: 'Rewrite quadratic expressions in completed-square form.',
    levels: 2,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'decimals',
    title: 'Decimals',
    path: 'Decimals/',
    category: 'Number',
    status: 'planned',
    description: 'Arithmetic and place-value fluency with decimal numbers.',
    levels: 1,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'differentiation',
    title: 'Differentiation',
    path: 'Differentiation/',
    category: 'Calculus',
    status: 'planned',
    description: 'Differentiate polynomials, powers, and composite expressions.',
    levels: 2,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'dimensions',
    title: 'Dimensions of Formulas',
    path: 'Dimensions/',
    category: 'Geometry',
    status: 'planned',
    description: 'Identify whether expressions represent length, area, volume, or are inconsistent.',
    levels: 1,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'equations',
    title: 'Equations',
    path: 'Equations/',
    category: 'Algebra',
    status: 'planned',
    description: 'Solve linear and multi-step algebraic equations across 3 progressive levels.',
    levels: 3,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'expanding-brackets',
    title: 'Expanding Brackets',
    path: 'ExpandingBrackets/',
    category: 'Algebra',
    status: 'planned',
    description: 'Expand single, double, and algebraic bracket expressions across 4 levels.',
    levels: 4,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'estimation',
    title: 'Estimation',
    path: 'Estimation/',
    category: 'Number',
    status: 'planned',
    description: 'Visual and numerical estimation challenges.',
    levels: 1,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'factoring',
    title: 'Factoring',
    path: 'Factoring/',
    category: 'Algebra',
    status: 'planned',
    description: 'Factorise linear expressions, quadratics, and difference of two squares across 4 levels.',
    levels: 4,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'formulas',
    title: 'Formulas',
    path: 'Formulas/',
    category: 'Algebra',
    status: 'planned',
    description: 'Substitute values into mathematical formulas accurately.',
    levels: 1,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'fractions',
    title: 'Fractions',
    path: 'Fractions/',
    category: 'Number',
    status: 'planned',
    description: 'Core fraction operations and simplification.',
    levels: 1,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'gradient',
    title: 'Gradient',
    path: 'Gradient/',
    category: 'Graphs & Functions',
    status: 'planned',
    description: 'Calculate gradients of straight lines from graphs and coordinates.',
    levels: 1,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'graph-transformations',
    title: 'Graph Transformations',
    path: 'GraphTransformations/',
    category: 'Graphs & Functions',
    status: 'planned',
    description: 'Translations, stretches, and reflections of function graphs.',
    levels: 2,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'linear-graphs',
    title: 'Linear Graphs',
    path: 'LinearGraphs/',
    category: 'Graphs & Functions',
    status: 'planned',
    description: 'Find equations of straight lines in y = mx + c form.',
    levels: 1,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'logarithms',
    title: 'Logarithms',
    path: 'Logarithms/',
    category: 'Algebra',
    status: 'planned',
    description: 'Evaluate and manipulate logarithmic expressions.',
    levels: 1,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'matrices',
    title: 'Matrices',
    path: 'Matrices/',
    category: 'Algebra',
    status: 'planned',
    description: 'Matrix arithmetic, determinants, and inverses.',
    levels: 1,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'nth-terms',
    title: 'nth Terms of Sequences',
    path: 'NthTerms/',
    category: 'Algebra',
    status: 'planned',
    description: 'Find the nth term rule for arithmetic and quadratic sequences.',
    levels: 1,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'percentages',
    title: 'Percentages',
    path: 'Percentages/',
    category: 'Number',
    status: 'planned',
    description: 'Percentage increases, decreases, and reverse percentages.',
    levels: 2,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'primes',
    title: 'Primes',
    path: 'Primes/',
    category: 'Number',
    status: 'planned',
    description: 'Prime factorisation, HCF, and LCM practice.',
    levels: 1,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'quadratic-graphs',
    title: 'Quadratic Graphs',
    path: 'QuadraticGraphs/',
    category: 'Graphs & Functions',
    status: 'planned',
    description: 'Identify roots, vertices, and equations of parabolas.',
    levels: 1,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'rearranging-formulas',
    title: 'Rearranging Formulas',
    path: 'RearrangingFormulas/',
    category: 'Algebra',
    status: 'planned',
    description: 'Change the subject of a formula step by step.',
    levels: 1,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'rounding',
    title: 'Rounding',
    path: 'Rounding/',
    category: 'Number',
    status: 'planned',
    description: 'Round to decimal places and significant figures.',
    levels: 2,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'simplifying',
    title: 'Simplifying',
    path: 'Simplifying/',
    category: 'Algebra',
    status: 'planned',
    description: 'Collect like terms and simplify algebraic expressions across 3 levels.',
    levels: 3,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'sohcahtoa',
    title: 'SOHCAHTOA (Trigonometry)',
    path: 'SOHCAHTOA/',
    category: 'Trigonometry & Vectors',
    status: 'planned',
    description: 'Right-angled triangle side lengths and angles using sine, cosine, and tangent.',
    levels: 1,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'surds',
    title: 'Surds',
    path: 'Surds/',
    category: 'Number',
    status: 'planned',
    description: 'Simplify surds and rationalise denominators.',
    levels: 1,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'tables-squares',
    title: 'Tables, Squares & Roots',
    path: 'TablesSquares/',
    category: 'Number',
    status: 'planned',
    description: 'Mental fluency with multiplication tables, squares, cubes, and roots.',
    levels: 1,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'transformations',
    title: 'Transformations',
    path: 'Transformations/',
    category: 'Geometry',
    status: 'planned',
    description: 'Translation, reflection, dilation/enlargement, rotation, and mixed practice.',
    levels: 5,
    sourceUrl: 'https://www.mathlets.co.uk/',
  },
  {
    id: 'vectors',
    title: 'Vectors',
    path: 'Vectors/',
    category: 'Trigonometry & Vectors',
    status: 'planned',
    description: 'Vector addition, scalar multiples, and geometric paths.',
    levels: 1,
    sourceUrl: 'https://www.mathlets.co.uk/',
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
 * Examples:
 * - `resolveRelativeHref('CircleTheorems/', '')` => `'./CircleTheorems/'`
 * - `resolveRelativeHref('', 'CircleTheorems/')` => `'../'`
 * - `resolveRelativeHref('Equations/', 'CircleTheorems/')` => `'../Equations/'`
 * - `resolveRelativeHref('CircleTheorems/', 'CircleTheorems/index.html')` => `'./'`
 *
 * @param {string} targetPath Path relative to site root (e.g. '' or 'CircleTheorems/')
 * @param {string} [fromPath=''] Current page path relative to site root
 * @returns {string}
 */
export function resolveRelativeHref(targetPath, fromPath = '') {
  const cleanTarget = stripLeadingSlashes(targetPath);
  const cleanFrom = stripLeadingSlashes(fromPath);

  const fromParts = cleanFrom.split('/').filter(Boolean);
  // If fromPath points to a file (no trailing slash and last segment has a dot), drop filename
  if (cleanFrom && !cleanFrom.endsWith('/') && fromParts.length > 0 && fromParts[fromParts.length - 1].includes('.')) {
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
