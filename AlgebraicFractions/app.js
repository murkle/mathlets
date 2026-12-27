/**
 * Algebraic Fractions entry point (`AlgebraicFractions/`).
 * Mounts the shared Fractions controller defaulting to Level 2 (Algebraic Fractions).
 */

import { mountFractionsApp } from '../Fractions/app.js';

mountFractionsApp({
  navId: 'algebraic-fractions',
  navPath: 'AlgebraicFractions/',
  defaultLevel: '1',
});
