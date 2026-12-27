import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../lib/random.js';
import {
  checkPrimeFactorisation,
  generatePrimeQuestion,
  isPrime,
  primeFactorize,
} from '../Primes/logic.js';

test('isPrime strictly validates integers >= 2 (fixing original non-integer bug)', () => {
  assert.equal(isPrime(2), true);
  assert.equal(isPrime(3), true);
  assert.equal(isPrime(97), true);
  assert.equal(isPrime(1), false);
  assert.equal(isPrime(0), false);
  assert.equal(isPrime(-7), false);
  assert.equal(isPrime(4), false);
  assert.equal(isPrime(91), false);
  assert.equal(isPrime(2.5), false);
  assert.equal(isPrime(Number.NaN), false);
});

test('primeFactorize and generatePrimeQuestion satisfy product invariant across both levels', () => {
  for (let n = 2; n <= 120; n += 1) {
    const f = primeFactorize(n);
    const prod = f.factors.reduce((acc, p) => {
      assert.equal(isPrime(p), true);
      return acc * p;
    }, 1);
    assert.equal(prod, n);
  }

  for (let seed = 1; seed <= 50; seed += 1) {
    const q0 = generatePrimeQuestion(createRng(seed), '0');
    assert.ok(q0.target >= 2 && q0.target <= 100);
    const q1 = generatePrimeQuestion(createRng(seed), '1');
    assert.ok(q1.target >= 101 && q1.target <= 500);
  }
});

test('checkPrimeFactorisation accepts expanded, index, and JLM LaTeX forms and rejects non-primes/1', () => {
  const q36 = { target: 36, isPrime: false };
  assert.equal(checkPrimeFactorisation('2 * 2 * 3 * 3', q36).correct, true);
  assert.equal(checkPrimeFactorisation('2 × 2 × 3 × 3', q36).correct, true);
  assert.equal(checkPrimeFactorisation('2^2 * 3^2', q36).correct, true);
  assert.equal(checkPrimeFactorisation('2^{2} \\times 3^{2}', q36).correct, true);
  assert.equal(checkPrimeFactorisation('3 x 2 x 3 x 2', q36).correct, true);

  // Composite factor rejected with helpful message
  const comp = checkPrimeFactorisation('4 * 9', q36);
  assert.equal(comp.correct, false);
  assert.match(comp.message, /not prime/i);

  // 1 rejected explicitly
  const withOne = checkPrimeFactorisation('1 * 2 * 2 * 3 * 3', q36);
  assert.equal(withOne.correct, false);
  assert.match(withOne.message, /1 is NOT a prime/i);

  // Prime number itself accepted
  const q37 = { target: 37, isPrime: true };
  const okPrime = checkPrimeFactorisation('37', q37);
  assert.equal(okPrime.correct, true);
  assert.match(okPrime.message, /37 is prime/i);

  // Non-integer / invalid input rejected cleanly
  assert.equal(checkPrimeFactorisation('2.5 * 3', q36).valid, false);
  assert.equal(checkPrimeFactorisation('', q36).valid, false);
});
