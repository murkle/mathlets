import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MATHLETS_CATALOG,
  getCategories,
  getMathletById,
  getReadyMathlets,
  resolveRelativeHref,
  resolveSiteUrl,
} from '../lib/catalog.js';
import { buildNavModel } from '../lib/nav.js';

test('MATHLETS_CATALOG contains unique IDs and includes ready CircleTheorems', () => {
  const ids = new Set(MATHLETS_CATALOG.map((m) => m.id));
  assert.equal(ids.size, MATHLETS_CATALOG.length, 'Catalog IDs must be unique');
  assert.ok(MATHLETS_CATALOG.length >= 25);

  const ct = getMathletById('circle-theorems');
  assert.ok(ct);
  assert.equal(ct.status, 'ready');
  assert.equal(ct.path, 'CircleTheorems/');
  assert.equal(ct.materialId, 'yshmp5fc');

  const ready = getReadyMathlets();
  assert.ok(ready.some((item) => item.id === 'circle-theorems'));
  assert.ok(getCategories().includes('Geometry'));
});

test('resolveRelativeHref produces subpath-safe relative URLs with no leading slashes', () => {
  assert.equal(resolveRelativeHref('CircleTheorems/', ''), './CircleTheorems/');
  assert.equal(resolveRelativeHref('', 'CircleTheorems/'), '../');
  assert.equal(resolveRelativeHref('Equations/', 'CircleTheorems/'), '../Equations/');
  assert.equal(resolveRelativeHref('CircleTheorems/', 'CircleTheorems/'), './');
  assert.equal(resolveRelativeHref('CircleTheorems/', 'CircleTheorems/index.html'), './');
  assert.equal(resolveRelativeHref('styles/mathlets.css', 'CircleTheorems/'), '../styles/mathlets.css');

  // Verify leading slashes in targetPath are safely stripped
  assert.equal(resolveRelativeHref('/CircleTheorems/', ''), './CircleTheorems/');
});

test('resolveSiteUrl preserves GitHub Pages /mathlets/ subpath', () => {
  const pagesBase = 'https://murkle.github.io/mathlets/';
  assert.equal(
    resolveSiteUrl('CircleTheorems/', pagesBase),
    'https://murkle.github.io/mathlets/CircleTheorems/',
  );
  assert.equal(
    resolveSiteUrl('/lib/nav.js', pagesBase),
    'https://murkle.github.io/mathlets/lib/nav.js',
  );
  assert.equal(resolveSiteUrl('', pagesBase), 'https://murkle.github.io/mathlets/');
});

test('buildNavModel computes subpath-safe links for root and nested pages', () => {
  const rootNav = buildNavModel({ currentId: null, currentPath: '' });
  assert.equal(rootNav.homeHref, './');
  assert.equal(rootNav.currentEntry, null);
  assert.equal(rootNav.readyItems[0].href, './CircleTheorems/');

  const ctNav = buildNavModel({ currentId: 'circle-theorems', currentPath: 'CircleTheorems/' });
  assert.equal(ctNav.homeHref, '../');
  assert.equal(ctNav.currentEntry?.id, 'circle-theorems');
  assert.equal(ctNav.readyItems[0].href, './');
  assert.equal(ctNav.readyItems[0].isCurrent, true);
  assert.ok(!ctNav.homeHref.startsWith('/'));
});
