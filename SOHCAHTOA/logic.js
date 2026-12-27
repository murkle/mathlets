/**
 * Pure question generation, GeoGebra label visibility binding, and choice grading
 * for SOHCAHTOA / Right-Angled Trigonometry (`SOHCAHTOA/`).
 *
 * Covers all 11 triangle label configurations across 4 methods:
 *   sin (3 variants), cos (3 variants), tan (3 variants), pythag (2 variants)
 */

export const METHODS = Object.freeze([
  { id: 'sin', label: 'Sine (SOH)', shortLabel: 'Sine' },
  { id: 'cos', label: 'Cosine (CAH)', shortLabel: 'Cosine' },
  { id: 'tan', label: 'Tangent (TOA)', shortLabel: 'Tangent' },
  { id: 'pythag', label: 'Pythagoras', shortLabel: 'Pythagoras' },
]);

const LABEL_CONFIGS = Object.freeze({
  tan: [
    {
      variant: 1,
      finding: 'angle',
      visibility: { adjlabel: false, hyplabel: false, opplabel: false, anglelabel: true, adjlabel2: true, opplabel2: true, hyplabel2: false, anglelabel2: false },
      hint: 'You know the Opposite and Adjacent sides and need to find the angle — which ratio connects O and A?',
      steps: [{ note: 'Opposite and Adjacent are labelled (Hypotenuse is unused), so use Tangent (TOA):', latex: '\\tan(\\theta) = \\frac{\\text{Opposite}}{\\text{Adjacent}}' }],
    },
    {
      variant: 2,
      finding: 'adjacent',
      visibility: { adjlabel: true, hyplabel: false, opplabel: false, anglelabel: false, adjlabel2: false, opplabel2: true, hyplabel2: false, anglelabel2: true },
      hint: 'You know the angle and the Opposite side, and want the Adjacent side.',
      steps: [{ note: 'Opposite, Adjacent, and the angle are involved, so use Tangent (TOA):', latex: '\\tan(\\theta) = \\frac{\\text{Opposite}}{\\text{Adjacent}}' }],
    },
    {
      variant: 3,
      finding: 'opposite',
      visibility: { adjlabel: false, hyplabel: false, opplabel: true, anglelabel: false, adjlabel2: true, opplabel2: false, hyplabel2: false, anglelabel2: true },
      hint: 'You know the angle and the Adjacent side, and want the Opposite side.',
      steps: [{ note: 'Opposite, Adjacent, and the angle are involved, so use Tangent (TOA):', latex: '\\tan(\\theta) = \\frac{\\text{Opposite}}{\\text{Adjacent}}' }],
    },
  ],
  sin: [
    {
      variant: 1,
      finding: 'angle',
      visibility: { adjlabel: false, hyplabel: false, opplabel: false, anglelabel: true, adjlabel2: false, opplabel2: true, hyplabel2: true, anglelabel2: false },
      hint: 'You know the Opposite side and the Hypotenuse and want the angle — which ratio connects O and H?',
      steps: [{ note: 'Opposite and Hypotenuse are labelled, so use Sine (SOH):', latex: '\\sin(\\theta) = \\frac{\\text{Opposite}}{\\text{Hypotenuse}}' }],
    },
    {
      variant: 2,
      finding: 'opposite',
      visibility: { adjlabel: false, hyplabel: false, opplabel: true, anglelabel: false, adjlabel2: false, opplabel2: false, hyplabel2: true, anglelabel2: true },
      hint: 'You know the angle and the Hypotenuse, and want the Opposite side.',
      steps: [{ note: 'Opposite, Hypotenuse, and the angle are involved, so use Sine (SOH):', latex: '\\sin(\\theta) = \\frac{\\text{Opposite}}{\\text{Hypotenuse}}' }],
    },
    {
      variant: 3,
      finding: 'hypotenuse',
      visibility: { adjlabel: false, hyplabel: true, opplabel: false, anglelabel: false, adjlabel2: false, opplabel2: true, hyplabel2: false, anglelabel2: true },
      hint: 'You know the angle and the Opposite side, and want the Hypotenuse.',
      steps: [{ note: 'Opposite, Hypotenuse, and the angle are involved, so use Sine (SOH):', latex: '\\sin(\\theta) = \\frac{\\text{Opposite}}{\\text{Hypotenuse}}' }],
    },
  ],
  cos: [
    {
      variant: 1,
      finding: 'angle',
      visibility: { opplabel: false, hyplabel: false, adjlabel: false, anglelabel: true, opplabel2: false, adjlabel2: true, hyplabel2: true, anglelabel2: false },
      hint: 'You know the Adjacent side and the Hypotenuse and want the angle — which ratio connects A and H?',
      steps: [{ note: 'Adjacent and Hypotenuse are labelled, so use Cosine (CAH):', latex: '\\cos(\\theta) = \\frac{\\text{Adjacent}}{\\text{Hypotenuse}}' }],
    },
    {
      variant: 2,
      finding: 'adjacent',
      visibility: { opplabel: false, hyplabel: false, adjlabel: true, anglelabel: false, opplabel2: false, adjlabel2: false, hyplabel2: true, anglelabel2: true },
      hint: 'You know the angle and the Hypotenuse, and want the Adjacent side.',
      steps: [{ note: 'Adjacent, Hypotenuse, and the angle are involved, so use Cosine (CAH):', latex: '\\cos(\\theta) = \\frac{\\text{Adjacent}}{\\text{Hypotenuse}}' }],
    },
    {
      variant: 3,
      finding: 'hypotenuse',
      visibility: { opplabel: false, hyplabel: true, adjlabel: false, anglelabel: false, opplabel2: false, adjlabel2: true, hyplabel2: false, anglelabel2: true },
      hint: 'You know the angle and the Adjacent side, and want the Hypotenuse.',
      steps: [{ note: 'Adjacent, Hypotenuse, and the angle are involved, so use Cosine (CAH):', latex: '\\cos(\\theta) = \\frac{\\text{Adjacent}}{\\text{Hypotenuse}}' }],
    },
  ],
  pythag: [
    {
      variant: 1,
      finding: 'hypotenuse',
      visibility: { opplabel: false, hyplabel: true, adjlabel: false, anglelabel: false, opplabel2: true, adjlabel2: true, hyplabel2: false, anglelabel2: false },
      hint: 'No acute angle is given or asked for — only two sides and the unknown third side!',
      steps: [{ note: 'Three side lengths (and no acute angle) means use Pythagoras’ Theorem:', latex: 'a^{2} + b^{2} = c^{2}' }],
    },
    {
      variant: 2,
      finding: 'opposite',
      visibility: { opplabel: true, hyplabel: false, adjlabel: false, anglelabel: false, opplabel2: false, adjlabel2: true, hyplabel2: true, anglelabel2: false },
      hint: 'Notice no acute angle is involved — you know two sides and want the third side.',
      steps: [{ note: 'Three side lengths (and no acute angle) means use Pythagoras’ Theorem:', latex: 'a^{2} + b^{2} = c^{2}' }],
    },
  ],
});

/**
 * Generate a deterministic SOHCAHTOA question.
 *
 * @param {import('../lib/random.js').SeededRandom} rng
 */
export function generateSohcahtoaQuestion(rng) {
  const angle1 = Number((rng.next() * 2 * Math.PI).toFixed(4));
  const angle2 = Number((((rng.next() * 20 + 30) / 180) * Math.PI).toFixed(4));
  const methodKeys = ['tan', 'sin', 'cos', 'pythag'];
  const ratio = methodKeys[rng.int(0, methodKeys.length - 1)];
  const variants = LABEL_CONFIGS[ratio];
  const cfg = variants[rng.int(0, variants.length - 1)];

  return {
    ratio,
    variant: cfg.variant,
    finding: cfg.finding,
    angle1,
    angle2,
    visibility: cfg.visibility,
    hint: cfg.hint,
    steps: cfg.steps,
  };
}

/**
 * Update the GeoGebra right-angled triangle orientation and label visibility.
 */
export function applySohcahtoaToApplet(api, question) {
  if (!api) return;
  if (typeof api.setRepaintingActive === 'function') api.setRepaintingActive(false);
  if (typeof api.setValue === 'function') {
    api.setValue('a', question.angle1);
    api.setValue('b', question.angle1 + question.angle2);
  }
  if (typeof api.setVisible === 'function') {
    for (const [label, vis] of Object.entries(question.visibility)) {
      api.setVisible(label, vis);
    }
  }
  if (typeof api.setRepaintingActive === 'function') api.setRepaintingActive(true);
}

/**
 * Grade a selected method choice (`'sin' | 'cos' | 'tan' | 'pythag'`).
 */
export function checkSohcahtoaAnswer(choice, question) {
  const clean = String(choice ?? '').trim().toLowerCase();
  if (!clean) {
    return { valid: false, correct: false, message: 'Choose Sine, Cosine, Tangent, or Pythagoras.' };
  }
  if (clean === question.ratio) {
    const label = METHODS.find((m) => m.id === question.ratio)?.label ?? question.ratio;
    return {
      valid: true,
      correct: true,
      message: `Correct! Use ${label} for this triangle.`,
    };
  }
  return {
    valid: true,
    correct: false,
    message: 'Not quite — identify which sides (Opposite, Adjacent, Hypotenuse) and angle are marked on the triangle.',
  };
}
