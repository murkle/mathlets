import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_SEED,
  MIN_SEED,
  applyGgbSeed,
  buildGgbSetSeedCommand,
  createRng,
  deriveSeed,
  generateSeed,
  nextSeed,
  normalizeSeed,
} from '../lib/random.js';

test('normalizeSeed coerces valid inputs into [MIN_SEED, MAX_SEED] and rejects invalid ones', () => {
  assert.equal(normalizeSeed(null), null);
  assert.equal(normalizeSeed(undefined), null);
  assert.equal(normalizeSeed(''), null);
  assert.equal(normalizeSeed('not-a-number'), null);
  assert.equal(normalizeSeed(Number.NaN), null);

  for (const input of [0, -1, 1, 42, '12345', MAX_SEED, MAX_SEED + 500, 99999999999]) {
    const out = normalizeSeed(input);
    assert.ok(Number.isInteger(out), `Expected integer for ${input}`);
    assert.ok(out >= MIN_SEED && out <= MAX_SEED, `Seed ${out} out of range`);
    assert.equal(normalizeSeed(out), out, `normalizeSeed must be idempotent for ${out}`);
  }
});

test('createRng produces identical sequences for the same seed', () => {
  const a = createRng(987654);
  const b = createRng(987654);

  for (let i = 0; i < 25; i += 1) {
    assert.equal(a.next(), b.next());
    assert.equal(a.int(-10, 10), b.int(-10, 10));
    assert.equal(a.nonZeroInt(-5, 5), b.nonZeroInt(-5, 5));
    assert.equal(a.boolean(0.5), b.boolean(0.5));
  }
});

test('createRng int, nonZeroInt, pick, and shuffle obey invariants', () => {
  const rng = createRng(1337);
  for (let i = 0; i < 100; i += 1) {
    const v = rng.int(3, 7);
    assert.ok(v >= 3 && v <= 7);
    const nz = rng.nonZeroInt(-3, 3);
    assert.notEqual(nz, 0);
    assert.ok(nz >= -3 && nz <= 3);
  }

  const original = [1, 2, 3, 4, 5, 6];
  const shuffled = rng.shuffle(original);
  assert.deepEqual(original, [1, 2, 3, 4, 5, 6], 'shuffle must not mutate input');
  assert.deepEqual([...shuffled].sort((x, y) => x - y), original);

  assert.throws(() => rng.pick([]), RangeError);
  assert.throws(() => rng.nonZeroInt(0, 0), RangeError);
});

test('deriveSeed and nextSeed are deterministic and distinct', () => {
  const base = 424242;
  const d1 = deriveSeed(base, 'a');
  const d2 = deriveSeed(base, 'b');
  assert.equal(d1, deriveSeed(base, 'a'));
  assert.notEqual(d1, d2);

  const nxt = nextSeed(base);
  assert.notEqual(nxt, base);
  assert.equal(nxt, nextSeed(base));

  const generated = generateSeed(() => 0.25);
  assert.ok(generated >= MIN_SEED && generated <= MAX_SEED);
});

test('applyGgbSeed issues SetSeed(...) and UpdateConstruction() on GeoGebra API', () => {
  const commands = [];
  const fakeApi = {
    evalCommand(cmd) {
      commands.push(cmd);
    },
  };

  assert.equal(buildGgbSetSeedCommand(555), 'SetSeed(555)');
  const applied = applyGgbSeed(fakeApi, 555);
  assert.equal(applied, 555);
  assert.deepEqual(commands, ['SetSeed(555)', 'UpdateConstruction()']);

  commands.length = 0;
  applyGgbSeed(fakeApi, 555, { update: false });
  assert.deepEqual(commands, ['SetSeed(555)']);
});
