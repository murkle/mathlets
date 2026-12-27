import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getReadyMathlets } from '../lib/catalog.js';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const REQUIRED_LIB_FILES = [
  'lib/catalog.js',
  'lib/nav.js',
  'lib/storage.js',
  'lib/random.js',
  'lib/math-eval.js',
  'lib/ggb-applet.js',
  'lib/ggb-editor.js',
  'lib/exercise.js',
];

const FORBIDDEN_LEGACY_PATTERNS = [
  /deployggb\.js/i,
  /\bjsMath\b/,
  /cookieLib\.js/i,
  /jsDeriv\.js/i,
  /disableF5\.js/i,
  /\bSCORM\b/,
  /API_1484_11/,
  /LMSInitialize/,
];

function walkFiles(dir, extensions) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['.git', 'node_modules', '_site', 'test'].includes(entry.name)) continue;
      results.push(...walkFiles(full, extensions));
    } else if (extensions.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

test('all 8 shared ES6 helper modules exist in lib/', () => {
  for (const relPath of REQUIRED_LIB_FILES) {
    const fullPath = path.join(ROOT_DIR, relPath);
    assert.ok(fs.existsSync(fullPath), `Missing required helper module: ${relPath}`);
  }
});

test('no legacy SCORM, deployggb.js, jsMath, cookieLib.js, jsDeriv.js, or disableF5.js references remain in runtime code', () => {
  const runtimeFiles = walkFiles(ROOT_DIR, ['.html', '.js', '.mjs', '.css']);
  assert.ok(runtimeFiles.length > 0);

  for (const filePath of runtimeFiles) {
    const rel = path.relative(ROOT_DIR, filePath);
    const content = fs.readFileSync(filePath, 'utf8');
    // Strip JS/CSS comments before checking so explanatory comments don't trigger false positives
    const withoutComments = content
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/[^\n]*/g, '')
      .replace(/<!--[\s\S]*?-->/g, '');

    for (const pattern of FORBIDDEN_LEGACY_PATTERNS) {
      assert.equal(
        pattern.test(withoutComments),
        false,
        `Forbidden legacy reference matching ${pattern} found in ${rel}`,
      );
    }
  }
});

test('HTML pages use subpath-safe relative URLs and valid local script/stylesheet paths', () => {
  const htmlFiles = walkFiles(ROOT_DIR, ['.html']);
  assert.ok(htmlFiles.some((f) => f.endsWith(path.sep + 'index.html')));
  assert.ok(htmlFiles.some((f) => f.endsWith(path.join('CircleTheorems', 'index.html'))));

  for (const htmlFile of htmlFiles) {
    const rel = path.relative(ROOT_DIR, htmlFile);
    const html = fs.readFileSync(htmlFile, 'utf8');

    // Must use ES6 modules
    assert.match(html, /<script\s+type="module"/, `${rel} must load ES6 module scripts`);

    // Must not use root-absolute href="/..." or src="/..."
    assert.equal(
      /(?:href|src)=["']\/(?!\/)/.test(html),
      false,
      `${rel} must not contain root-absolute URLs that break under /mathlets/`,
    );

    // Every relative local href/src must resolve to an existing file on disk
    const assetMatches = html.matchAll(/(?:href|src)=["'](\.\.?\/[^"'#?]+)["']/g);
    for (const match of assetMatches) {
      const target = path.resolve(path.dirname(htmlFile), match[1]);
      assert.ok(
        fs.existsSync(target),
        `${rel} references missing local asset "${match[1]}" (resolved to ${target})`,
      );
    }
  }
});

test('GeoGebra Web3D and JLM ES6 module endpoints are wired in lib/', () => {
  const ggbAppletSrc = fs.readFileSync(path.join(ROOT_DIR, 'lib/ggb-applet.js'), 'utf8');
  const ggbEditorSrc = fs.readFileSync(path.join(ROOT_DIR, 'lib/ggb-editor.js'), 'utf8');

  assert.ok(
    ggbAppletSrc.includes('https://www.geogebra.org/apps/latest/web3d/web3d.nocache.mjs'),
    'lib/ggb-applet.js must use latest web3d.nocache.mjs',
  );
  assert.ok(
    ggbEditorSrc.includes('https://www.geogebra.org/apps/latest/editor/editor.nocache.mjs'),
    'lib/ggb-editor.js must use latest editor.nocache.mjs',
  );
});

test('every status: ready mathlet in catalog has an index.html and ES6 app.js on disk', () => {
  const ready = getReadyMathlets();
  assert.ok(ready.length >= 7, `Expected at least 7 ready mathlets, found ${ready.length}`);

  for (const item of ready) {
    const dir = path.join(ROOT_DIR, item.path);
    assert.ok(
      fs.existsSync(path.join(dir, 'index.html')),
      `Ready mathlet "${item.id}" is missing ${item.path}index.html`,
    );
    assert.ok(
      fs.existsSync(path.join(dir, 'app.js')),
      `Ready mathlet "${item.id}" is missing ${item.path}app.js`,
    );
  }
});

test('every createExerciseController mathlet wires bindQuickAdvance for double-Enter and button morphing', () => {
  const ready = getReadyMathlets();
  for (const item of ready) {
    const appPath = path.join(ROOT_DIR, item.path, 'app.js');
    const src = fs.readFileSync(appPath, 'utf8');
    if (src.includes('createExerciseController')) {
      assert.ok(
        src.includes('bindQuickAdvance'),
        `${item.path}app.js uses createExerciseController and must wire bindQuickAdvance`,
      );
      assert.ok(
        src.includes('quickAdvance?.sync(snapshot)'),
        `${item.path}app.js must call quickAdvance?.sync(snapshot) in onStateChange`,
      );
    }
  }
});

test('no PEDMAS labelling remains in runtime HTML, JS, or CSS files', () => {
  const runtimeFiles = walkFiles(ROOT_DIR, ['.html', '.js', '.mjs', '.css']);
  for (const filePath of runtimeFiles) {
    const rel = path.relative(ROOT_DIR, filePath);
    const content = fs.readFileSync(filePath, 'utf8');
    assert.equal(
      /pedmas/i.test(content),
      false,
      `Found leftover PEDMAS labelling in ${rel}`,
    );
  }
});
