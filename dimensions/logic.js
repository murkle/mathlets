/**
 * Pure domain logic for Dimensions of Formulas (`dimensions/`).
 *
 * Preserves all 42 original dimensional-analysis cases from mathlets.co.uk/dimensions/
 * where a, b, c, r, h represent lengths (dimension L), and constants/π are dimensionless.
 *
 * Choices:
 *   1 = Length (L)
 *   2 = Area (L²)
 *   3 = Volume (L³)
 *   4 = None of these (dimensionless, mismatched sum, or non-integer/other power)
 */

export const DIMENSION_CHOICES = Object.freeze([
  { id: 1, label: 'Length', symbol: 'L' },
  { id: 2, label: 'Area', symbol: 'L^{2}' },
  { id: 3, label: 'Volume', symbol: 'L^{3}' },
  { id: 4, label: 'None of these', symbol: '\\text{None of these}' },
]);

/**
 * All 42 formula generators matching cases 1..42 of original `dimensions/javascript.js`.
 */
export const DIMENSION_CASES = Object.freeze([
  {
    id: 1,
    answer: 1,
    build: () => ({
      latex: 'a + b',
      dimLatex: 'L + L \\to L \\implies \\text{Length}',
      reason: 'Adding two lengths gives a length.',
    }),
  },
  {
    id: 2,
    answer: 2,
    build: (rng) => ({
      latex: `\\frac{ab}{${rng.int(2, 7)}\\pi}`,
      dimLatex: '\\frac{L \\cdot L}{1} = L^{2} \\implies \\text{Area}',
      reason: 'The product of two lengths divided by a dimensionless constant gives an area.',
    }),
  },
  {
    id: 3,
    answer: 3,
    build: (rng) => ({
      latex: `\\frac{${rng.int(2, 6)}\\pi r^{3}}{${rng.int(7, 9)}}`,
      dimLatex: 'L^{3} \\implies \\text{Volume}',
      reason: 'A length cubed multiplied by dimensionless constants gives a volume.',
    }),
  },
  {
    id: 4,
    answer: 2,
    build: (rng) => ({
      latex: `\\frac{r(a-b)}{${rng.int(2, 7)}}`,
      dimLatex: 'L \\cdot (L - L) = L^{2} \\implies \\text{Area}',
      reason: 'Subtracting two lengths gives a length; multiplying by r gives an area.',
    }),
  },
  {
    id: 5,
    answer: 2,
    build: (rng) => ({
      latex: `${rng.int(2, 7)}\\pi r^{2}`,
      dimLatex: 'L^{2} \\implies \\text{Area}',
      reason: 'A length squared multiplied by dimensionless constants gives an area.',
    }),
  },
  {
    id: 6,
    answer: 1,
    build: (rng) => ({
      latex: `${rng.int(3, 7)}\\pi r`,
      dimLatex: 'L \\implies \\text{Length}',
      reason: 'A dimensionless constant times a length gives a length.',
    }),
  },
  {
    id: 7,
    answer: 1,
    build: (rng) => ({
      latex: `\\sqrt[3]{${rng.int(2, 7)}abc}`,
      dimLatex: '\\sqrt[3]{L^{3}} = L \\implies \\text{Length}',
      reason: 'The cube root of a volume (L³) has dimension L (Length).',
    }),
  },
  {
    id: 8,
    answer: 4,
    build: (rng) => ({
      latex: `\\sqrt{${rng.int(2, 7)}abc}`,
      dimLatex: '\\sqrt{L^{3}} = L^{3/2} \\implies \\text{None of these}',
      reason: 'The square root of L³ is L^(3/2), which is neither length, area, nor volume.',
    }),
  },
  {
    id: 9,
    answer: 3,
    build: (rng) => ({
      latex: `\\sqrt{${rng.int(2, 7)}a^{2}b^{2}c^{2}}`,
      dimLatex: '\\sqrt{L^{6}} = L^{3} \\implies \\text{Volume}',
      reason: 'The square root of L⁶ has dimension L³ (Volume).',
    }),
  },
  {
    id: 10,
    answer: 2,
    build: (rng) => ({
      latex: `\\sqrt[3]{${rng.int(2, 7)}a^{2}b^{2}c^{2}}`,
      dimLatex: '\\sqrt[3]{L^{6}} = L^{2} \\implies \\text{Area}',
      reason: 'The cube root of L⁶ has dimension L² (Area).',
    }),
  },
  {
    id: 11,
    answer: 1,
    build: () => ({
      latex: '\\sqrt{a^{2} + b^{2} + c^{2}}',
      dimLatex: '\\sqrt{L^{2} + L^{2} + L^{2}} = \\sqrt{L^{2}} = L \\implies \\text{Length}',
      reason: 'Every term inside the square root has dimension L², and √(L²) = L.',
    }),
  },
  {
    id: 12,
    answer: 4,
    build: () => ({
      latex: '\\sqrt[3]{a^{2} + b^{2} + c^{2}}',
      dimLatex: '\\sqrt[3]{L^{2}} = L^{2/3} \\implies \\text{None of these}',
      reason: 'The cube root of L² is L^(2/3), which is none of length, area, or volume.',
    }),
  },
  {
    id: 13,
    answer: 1,
    build: (rng) => ({
      latex: `\\sqrt{ab + ${rng.int(2, 7)}bc + ca}`,
      dimLatex: '\\sqrt{L^{2} + L^{2} + L^{2}} = L \\implies \\text{Length}',
      reason: 'Each term inside the square root is an area (L²), so its square root is a length.',
    }),
  },
  {
    id: 14,
    answer: 2,
    build: (rng) => ({
      latex: `a(b - ${rng.int(2, 7)}c)`,
      dimLatex: 'L \\cdot (L - L) = L^{2} \\implies \\text{Area}',
      reason: 'Length times length gives area (L²).',
    }),
  },
  {
    id: 15,
    answer: 4,
    build: (rng) => ({
      latex: `a + ${rng.int(2, 7)}bc`,
      dimLatex: 'L + L^{2} \\implies \\text{Inconsistent (None of these)}',
      reason: 'You cannot add a length (L) to an area (L²).',
    }),
  },
  {
    id: 16,
    answer: 2,
    build: (rng) => ({
      latex: `ab + ${rng.int(2, 7)}bc`,
      dimLatex: 'L^{2} + L^{2} \\to L^{2} \\implies \\text{Area}',
      reason: 'Both terms have dimension L², so their sum is an area.',
    }),
  },
  {
    id: 17,
    answer: 1,
    build: (rng) => ({
      latex: `\\frac{\\pi (a^{2} - ${rng.int(2, 7)}b^{2})}{c}`,
      dimLatex: '\\frac{L^{2}}{L} = L \\implies \\text{Length}',
      reason: 'Area (L²) divided by length (L) gives length (L).',
    }),
  },
  {
    id: 18,
    answer: 4,
    build: (rng) => ({
      latex: `\\frac{\\pi (a^{3} - ${rng.int(2, 7)}b^{2})}{c}`,
      dimLatex: '\\frac{L^{3} - L^{2}}{L} \\implies \\text{Inconsistent (None of these)}',
      reason: 'The numerator subtracts an area (L²) from a volume (L³), which is dimensionally inconsistent.',
    }),
  },
  {
    id: 19,
    answer: 4,
    build: (rng) => ({
      latex: `\\frac{\\pi (a - ${rng.int(2, 7)}b^{2})}{c}`,
      dimLatex: '\\frac{L - L^{2}}{L} \\implies \\text{Inconsistent (None of these)}',
      reason: 'You cannot subtract an area (L²) from a length (L).',
    }),
  },
  {
    id: 20,
    answer: 4,
    build: (rng) => ({
      latex: `\\frac{\\pi (a + ${rng.int(2, 7)}b^{3})}{c^{2}}`,
      dimLatex: '\\frac{L + L^{3}}{L^{2}} \\implies \\text{Inconsistent (None of these)}',
      reason: 'The numerator adds a length (L) to a volume (L³), which is inconsistent.',
    }),
  },
  {
    id: 21,
    answer: 2,
    build: (rng) => ({
      latex: `\\frac{\\pi (a^{3} - ${rng.int(2, 7)}b^{3})}{c}`,
      dimLatex: '\\frac{L^{3}}{L} = L^{2} \\implies \\text{Area}',
      reason: 'Volume (L³) divided by length (L) gives area (L²).',
    }),
  },
  {
    id: 22,
    answer: 1,
    build: (rng) => ({
      latex: `\\frac{\\pi (a^{3} - ${rng.int(2, 7)}b^{3})}{c^{2}}`,
      dimLatex: '\\frac{L^{3}}{L^{2}} = L \\implies \\text{Length}',
      reason: 'Volume (L³) divided by area (L²) gives length (L).',
    }),
  },
  {
    id: 23,
    answer: 2,
    build: (rng) => ({
      latex: `\\sqrt{${rng.int(2, 7)}a^{2}b^{2} + b^{2}ca - ${rng.int(2, 7)}c^{3}a}`,
      dimLatex: '\\sqrt{L^{4} + L^{4} - L^{4}} = L^{2} \\implies \\text{Area}',
      reason: 'Every term inside the square root has dimension L⁴, so its square root has dimension L² (Area).',
    }),
  },
  {
    id: 24,
    answer: 2,
    build: (rng) => ({
      latex: `\\sqrt{${rng.int(2, 7)}a^{2}bc + b^{2}ca - ${rng.int(2, 7)}c^{2}ab}`,
      dimLatex: '\\sqrt{L^{4} + L^{4} - L^{4}} = L^{2} \\implies \\text{Area}',
      reason: 'All three terms inside the square root are L⁴, giving √(L⁴) = L² (Area).',
    }),
  },
  {
    id: 25,
    answer: 2,
    build: (rng) => ({
      latex: `\\sqrt{${rng.int(2, 7)}a^{2}bc + b^{4} - ${rng.int(2, 7)}c^{3}a}`,
      dimLatex: '\\sqrt{L^{4} + L^{4} - L^{4}} = L^{2} \\implies \\text{Area}',
      reason: 'Each term inside the square root has dimension L⁴, so the square root is L² (Area).',
    }),
  },
  {
    id: 26,
    answer: 4,
    build: (rng) => ({
      latex: `\\sqrt{${rng.int(2, 7)}a^{2}bc + b^{4} - ${rng.int(2, 7)}c^{3}ab}`,
      dimLatex: '\\sqrt{L^{4} + L^{4} - L^{5}} \\implies \\text{Inconsistent (None of these)}',
      reason: 'The last term c³ab has dimension L⁵, which cannot be subtracted from L⁴.',
    }),
  },
  {
    id: 27,
    answer: 4,
    build: (rng) => ({
      latex: `\\sqrt{${rng.int(2, 7)}a^{2}bc + b^{2}c^{2} - ${rng.int(2, 7)}c^{3}ab}`,
      dimLatex: '\\sqrt{L^{4} + L^{4} - L^{5}} \\implies \\text{Inconsistent (None of these)}',
      reason: 'The term c³ab has dimension L⁵ while the other terms are L⁴.',
    }),
  },
  {
    id: 28,
    answer: 3,
    build: (rng) => ({
      latex: `${rng.int(2, 7)}(a+b)(b+c)(c+a)`,
      dimLatex: 'L \\cdot L \\cdot L = L^{3} \\implies \\text{Volume}',
      reason: 'Each bracket is a length (L), so the product of three brackets is L³ (Volume).',
    }),
  },
  {
    id: 29,
    answer: 2,
    build: (rng) => ({
      latex: `(${rng.int(2, 7)}a + b)^{2}`,
      dimLatex: '(L + L)^{2} = L^{2} \\implies \\text{Area}',
      reason: 'A length squared has dimension L² (Area).',
    }),
  },
  {
    id: 30,
    answer: 3,
    build: (rng) => ({
      latex: `(${rng.int(2, 7)}a + b)^{3}`,
      dimLatex: '(L + L)^{3} = L^{3} \\implies \\text{Volume}',
      reason: 'A length cubed has dimension L³ (Volume).',
    }),
  },
  {
    id: 31,
    answer: 2,
    build: (rng) => ({
      latex: `\\frac{a^{2}}{${rng.int(2, 7)}}`,
      dimLatex: '\\frac{L^{2}}{1} = L^{2} \\implies \\text{Area}',
      reason: 'Dividing an area (L²) by a pure number leaves dimension L² (Area).',
    }),
  },
  {
    id: 32,
    answer: 4,
    build: (rng) => ({
      latex: `${rng.int(2, 7)}a + ${rng.int(2, 7)}ab + ${rng.int(2, 7)}abc`,
      dimLatex: 'L + L^{2} + L^{3} \\implies \\text{Inconsistent (None of these)}',
      reason: 'You cannot add length (L), area (L²), and volume (L³) together.',
    }),
  },
  {
    id: 33,
    answer: 4,
    build: (rng) => ({
      latex: `${rng.int(2, 7)}a^{2} + ${rng.int(2, 7)}ab + ${rng.int(2, 7)}abc`,
      dimLatex: 'L^{2} + L^{2} + L^{3} \\implies \\text{Inconsistent (None of these)}',
      reason: 'The final term abc is a volume (L³), which cannot be added to areas (L²).',
    }),
  },
  {
    id: 34,
    answer: 3,
    build: (rng) => ({
      latex: `${rng.int(2, 7)}a^{3} + ${rng.int(2, 7)}ab^{2} + ${rng.int(2, 7)}abc`,
      dimLatex: 'L^{3} + L^{3} + L^{3} \\to L^{3} \\implies \\text{Volume}',
      reason: 'All three terms have dimension L³, so their sum is a volume.',
    }),
  },
  {
    id: 35,
    answer: 3,
    build: (rng) => ({
      latex: `${rng.int(2, 7)}a^{3} + ${rng.int(2, 7)}ab^{2} + ${rng.int(2, 7)}a^{2}c`,
      dimLatex: 'L^{3} + L^{3} + L^{3} \\to L^{3} \\implies \\text{Volume}',
      reason: 'Every term is a product of three lengths (L³), giving a volume.',
    }),
  },
  {
    id: 36,
    answer: 4,
    build: () => ({
      latex: '\\frac{a}{b} + c',
      dimLatex: '\\frac{L}{L} + L = 1 + L \\implies \\text{Inconsistent (None of these)}',
      reason: 'a/b is dimensionless (L⁰ = 1), which cannot be added to a length (L).',
    }),
  },
  {
    id: 37,
    answer: 1,
    build: (rng) => ({
      latex: `\\frac{${rng.int(2, 7)}(r+h)^{2}}{h}`,
      dimLatex: '\\frac{L^{2}}{L} = L \\implies \\text{Length}',
      reason: 'Area (L²) divided by length (L) gives length (L).',
    }),
  },
  {
    id: 38,
    answer: 3,
    build: (rng) => ({
      latex: `\\frac{${rng.int(2, 7)}\\pi r^{4}}{${rng.int(2, 7)}h}`,
      dimLatex: '\\frac{L^{4}}{L} = L^{3} \\implies \\text{Volume}',
      reason: 'L⁴ divided by L gives L³ (Volume).',
    }),
  },
  {
    id: 39,
    answer: 3,
    build: () => ({
      latex: '(a + b)rh',
      dimLatex: 'L \\cdot L \\cdot L = L^{3} \\implies \\text{Volume}',
      reason: 'The product of three lengths has dimension L³ (Volume).',
    }),
  },
  {
    id: 40,
    answer: 2,
    build: () => ({
      latex: '\\pi (a^{2} - b^{2})',
      dimLatex: 'L^{2} - L^{2} \\to L^{2} \\implies \\text{Area}',
      reason: 'Subtracting two areas gives an area (L²).',
    }),
  },
  {
    id: 41,
    answer: 3,
    build: () => ({
      latex: '\\pi a^{2}b',
      dimLatex: 'L^{2} \\cdot L = L^{3} \\implies \\text{Volume}',
      reason: 'Area (a²) times length (b) gives volume (L³).',
    }),
  },
  {
    id: 42,
    answer: 1,
    build: (rng) => ({
      latex: `${rng.int(2, 7)}a`,
      dimLatex: 'L \\implies \\text{Length}',
      reason: 'A constant multiple of a length is a length (L).',
    }),
  },
]);

/**
 * Generate a deterministic Dimensions question across all 42 cases.
 *
 * @param {ReturnType<import('../lib/random.js').createRng>} rng
 */
export function generateDimensionQuestion(rng) {
  const item = rng.pick(DIMENSION_CASES);
  const built = item.build(rng);
  const choice = DIMENSION_CHOICES.find((c) => c.id === item.answer);
  return {
    caseIndex: item.id,
    latex: built.latex,
    answer: item.answer,
    answerLabel: choice.label,
    hint: 'Replace every length variable (a, b, c, r, h) with L and ignore pure numbers and π. Check that any added or subtracted terms have the exact same power of L!',
    steps: [
      {
        note: built.reason,
        latex: built.dimLatex,
      },
    ],
  };
}

/**
 * Grade a selected dimension choice (1..4).
 *
 * @param {number | string} rawChoice
 * @param {{ answer: number, answerLabel: string }} question
 */
export function checkDimensionAnswer(rawChoice, question) {
  const chosen = Number(rawChoice);
  if (![1, 2, 3, 4].includes(chosen)) {
    return { valid: false, correct: false, message: 'Select Length, Area, Volume, or None of these.' };
  }
  const correct = chosen === question.answer;
  return {
    valid: true,
    correct,
    chosen,
    message: correct
      ? `Correct — this formula has the dimension of ${question.answerLabel}.`
      : 'Not quite — check the power of L in every term and try again.',
  };
}
