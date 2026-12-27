/**
 * Pure domain logic for Prime Factorisation (`Primes/`).
 *
 * Modernized from mathlets.co.uk/Primes/ with bug fixes & improvements:
 * - Strict integer `isPrime()` check (fixes original accepting decimals/strings)
 * - Supports BOTH expanded prime products (`2 * 2 * 3`, `2 × 2 × 3`) AND index
 *   notation (`2^2 * 3`, `2^{2} \times 3`) entered via GeoGebra JLM `editor`
 * - Preserves helpful targeted feedback ("1 is not a prime number", "X is not prime!")
 * - Adds Level 2 (101–500) alongside original Level 1 (2–100)
 */

import { normalizeMathInput } from '../lib/math-eval.js';

/**
 * Strictly check whether `n` is a prime integer >= 2.
 *
 * @param {number} n
 * @returns {boolean}
 */
export function isPrime(n) {
  if (!Number.isInteger(n) || n < 2) return false;
  if (n === 2) return true;
  if (n % 2 === 0) return false;
  const limit = Math.floor(Math.sqrt(n));
  for (let i = 3; i <= limit; i += 2) {
    if (n % i === 0) return false;
  }
  return true;
}

/**
 * Compute the prime factorisation of an integer `n >= 2`.
 *
 * @param {number} n
 */
export function primeFactorize(n) {
  if (!Number.isInteger(n) || n < 2) {
    throw new RangeError(`primeFactorize requires an integer >= 2, received ${n}`);
  }
  const factors = [];
  let remaining = n;
  let d = 2;
  while (d * d <= remaining) {
    while (remaining % d === 0) {
      factors.push(d);
      remaining /= d;
    }
    d = d === 2 ? 3 : d + 2;
  }
  if (remaining > 1) {
    factors.push(remaining);
  }

  const grouped = [];
  for (const p of factors) {
    const prev = grouped[grouped.length - 1];
    if (prev && prev.prime === p) {
      prev.exp += 1;
    } else {
      grouped.push({ prime: p, exp: 1 });
    }
  }

  const expandedLatex = factors.join(' \\times ');
  const indexLatex = grouped
    .map(({ prime, exp }) => (exp === 1 ? String(prime) : `${prime}^{${exp}}`))
    .join(' \\times ');

  return {
    factors,
    grouped,
    isPrime: factors.length === 1,
    expandedLatex,
    indexLatex,
  };
}

/**
 * Generate a deterministic Prime Factorisation question.
 * - Level `'0'` (default): 2..100 (matching original mathlets.co.uk/Primes/)
 * - Level `'1'`: 101..500
 *
 * @param {ReturnType<import('../lib/random.js').createRng>} rng
 * @param {string} [level='0']
 */
export function generatePrimeQuestion(rng, level = '0') {
  const target = String(level) === '1' ? rng.int(101, 500) : rng.int(2, 100);
  const fact = primeFactorize(target);

  const steps = fact.isPrime
    ? [
        {
          note: `${target} has no divisors other than 1 and itself, so it is already prime:`,
          latex: `${target} \\text{ is prime}`,
        },
      ]
    : [
        {
          note: 'Divide repeatedly by the smallest prime factors:',
          latex: `${target} = ${fact.expandedLatex}`,
        },
        ...(fact.indexLatex !== fact.expandedLatex
          ? [
              {
                note: 'In index form:',
                latex: `${target} = ${fact.indexLatex}`,
              },
            ]
          : []),
      ];

  const smallestFactor = fact.factors[0];
  const hint = fact.isPrime
    ? `Try dividing ${target} by primes up to ${Math.floor(Math.sqrt(target))}. If none divide evenly, ${target} itself is prime.`
    : `Start by dividing ${target} by its smallest prime factor, ${smallestFactor}.`;

  return {
    target,
    latex: String(target),
    isPrime: fact.isPrime,
    factors: fact.factors,
    expandedLatex: fact.expandedLatex,
    indexLatex: fact.indexLatex,
    hint,
    steps,
  };
}

/**
 * Parse and grade a student's prime factorisation answer.
 * Accepts expanded products (`2 × 2 × 3`, `2*2*3`, `2 2 3`) and index notation
 * (`2^2 × 3`, `2^{2} \times 3`) from GeoGebra JLM `editor`.
 *
 * @param {string} rawInput
 * @param {{ target: number, isPrime: boolean }} question
 */
export function checkPrimeFactorisation(rawInput, question) {
  let cleaned = normalizeMathInput(rawInput);
  if (!cleaned) {
    return {
      valid: false,
      correct: false,
      message: 'Please enter a product of prime numbers (e.g. 2 × 3 × 5 or 2^2 × 3).',
    };
  }

  // Convert standalone `x` or `X` used as multiply sign (e.g. "3 x 2 x 3 x 2" or "2x3x5")
  cleaned = cleaned
    .replace(/(\d)\s*[xX]\s*(?=\d)/g, '$1 * ')
    .replace(/\)\s*[xX]\s*(?=\d)/g, ') * ')
    .replace(/(\d)\s*,\s*(?=\d)/g, '$1 * ')
    .replace(/\s+/g, ' ')
    .trim();

  // Split by multiplication sign (`*`) or whitespace between numbers (when not around `^`)
  const normalizedSeparators = cleaned
    .replace(/\s*\^\s*/g, '^')
    .replace(/\s*\*\s*/g, '*')
    .replace(/\s+/g, '*');

  const parts = normalizedSeparators.split('*');
  if (parts.length === 0 || parts.some((p) => p === '')) {
    return {
      valid: false,
      correct: false,
      message: 'Invalid product expression — separate prime factors with × or *.',
    };
  }

  let product = 1;
  for (const part of parts) {
    // Allow `p` or `p^k` or `p^(k)`
    const match = part.match(/^(\d+)(?:\^\(?(\d+)\)?)?$/);
    if (!match) {
      return {
        valid: false,
        correct: false,
        message: `Could not read "${part}" as a prime factor or prime power (e.g. 2 or 2^3).`,
      };
    }

    const base = Number(match[1]);
    const exp = match[2] !== undefined ? Number(match[2]) : 1;

    if (base === 1) {
      return {
        valid: true,
        correct: false,
        message: '1 is NOT a prime number — leave it out and try again.',
      };
    }

    if (exp < 1 || !Number.isInteger(exp)) {
      return {
        valid: false,
        correct: false,
        message: 'Exponents must be positive whole numbers.',
      };
    }

    if (!isPrime(base)) {
      return {
        valid: true,
        correct: false,
        message: `${base} is not prime — break it down into prime factors!`,
      };
    }

    product *= base ** exp;
    if (!Number.isSafeInteger(product)) {
      return {
        valid: true,
        correct: false,
        message: `That product is far larger than ${question.target}. Try again.`,
      };
    }
  }

  if (product === question.target) {
    return {
      valid: true,
      correct: true,
      numericValue: product,
      message: question.isPrime
        ? `Well done — ${question.target} is prime!`
        : 'Correct!',
    };
  }

  return {
    valid: true,
    correct: false,
    numericValue: product,
    message: `Your primes multiply to ${product}, not ${question.target}. Check your factors and try again.`,
  };
}
