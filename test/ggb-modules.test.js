import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GGB_WEB3D_MODULE_URL,
  buildAppletParams,
  mountGeoGebraApplet,
} from '../lib/ggb-applet.js';
import {
  GGB_EDITOR_MODULE_URL,
  createFormulaEditor,
  renderFormula,
} from '../lib/ggb-editor.js';

function createFakeElement(tag = 'div') {
  const attrs = new Map();
  const children = [];
  const el = {
    tagName: tag.toUpperCase(),
    className: '',
    innerHTML: '',
    children,
    setAttribute(k, v) {
      attrs.set(k, String(v));
    },
    getAttribute(k) {
      return attrs.has(k) ? attrs.get(k) : null;
    },
    replaceChildren(...nodes) {
      children.length = 0;
      children.push(...nodes);
    },
    appendChild(node) {
      children.push(node);
      return node;
    },
    ownerDocument: {
      createElement: (t) => createFakeElement(t),
    },
  };
  return el;
}

test('GeoGebra module URLs point strictly to latest official ES6 endpoints', () => {
  assert.equal(
    GGB_WEB3D_MODULE_URL,
    'https://www.geogebra.org/apps/latest/web3d/web3d.nocache.mjs',
  );
  assert.equal(
    GGB_EDITOR_MODULE_URL,
    'https://www.geogebra.org/apps/latest/editor/editor.nocache.mjs',
  );
});

test('mountGeoGebraApplet creates widget via mathApps.create().inject().getAPI() with randomSeed & SetSeed', async () => {
  const container = createFakeElement('div');
  const calls = [];
  let createdParams = null;
  let injectedTarget = null;

  const fakeApi = {
    evalCommand(cmd) {
      calls.push(cmd);
    },
  };

  const fakeLoader = async () => ({
    mathApps: {
      create(params) {
        createdParams = params;
        return {
          inject(el) {
            injectedTarget = el;
            return {
              async getAPI() {
                return fakeApi;
              },
            };
          },
        };
      },
    },
  });

  const handle = await mountGeoGebraApplet(container, {
    materialId: 'yshmp5fc',
    seed: 123456,
    width: 460,
    height: 440,
    applySeedOnLoad: true,
    loadModule: fakeLoader,
  });

  assert.equal(createdParams.material_id, 'yshmp5fc');
  assert.equal(createdParams.randomSeed, 123456);
  assert.equal(createdParams.showAlgebraInput, false);
  assert.equal(injectedTarget, container);
  assert.deepEqual(calls, ['SetSeed(123456)', 'UpdateConstruction()']);

  calls.length = 0;
  handle.setSeed(999);
  assert.deepEqual(calls, ['SetSeed(999)', 'UpdateConstruction()']);
});

test('buildAppletParams omits randomSeed when no seed is provided', () => {
  const params = buildAppletParams({ materialId: 'yshmp5fc' });
  assert.equal(params.material_id, 'yshmp5fc');
  assert.equal('randomSeed' in params, false);
});

test('renderFormula uses JLM formula.create({ latex, size, type: 1 }).inject(container)', async () => {
  const container = createFakeElement('span');
  let captured = null;
  let injectedEl = null;

  const fakeLoader = async () => ({
    formula: {
      create(opts) {
        captured = opts;
        return {
          inject(el) {
            injectedEl = el;
            return { ok: true };
          },
        };
      },
    },
  });

  await renderFormula(container, 'x = 2 \\times 32^\\circ', {
    size: 22,
    loadModule: fakeLoader,
  });

  assert.deepEqual(captured, {
    latex: 'x = 2 \\times 32^\\circ',
    size: 22,
    type: 1,
  });
  assert.equal(injectedEl, container);
  assert.equal(container.getAttribute('data-latex'), 'x = 2 \\times 32^\\circ');
});

test('createFormulaEditor configures data-param-* attributes and wires Enter submit & keyboard controls', async () => {
  const container = createFakeElement('div');
  let createdHost = null;
  let registeredListener = null;
  let state = { content: '', latex: '', eval: '' };
  let keyboardEvents = [];
  let submitted = [];

  const fakeApi = {
    registerClientListener(fn) {
      registeredListener = fn;
    },
    getEditorState() {
      return state;
    },
    setEditorState(next) {
      state = { ...state, ...next };
    },
    openKeyboard() {
      keyboardEvents.push('open');
    },
    closeKeyboard() {
      keyboardEvents.push('close');
    },
  };

  const fakeLoader = async () => ({
    editor: {
      create(hostEl) {
        createdHost = hostEl;
        return {
          async getAPI() {
            return fakeApi;
          },
        };
      },
    },
  });

  const handle = await createFormulaEditor(container, {
    fontSize: 24,
    keyboardType: 'scientific',
    showKeyboardOnFocus: false,
    onSubmit: (payload) => submitted.push(payload),
    loadModule: fakeLoader,
  });

  assert.ok(createdHost);
  assert.equal(createdHost.getAttribute('data-param-fontsize'), '24');
  assert.equal(createdHost.getAttribute('data-param-keyboardType'), 'scientific');
  assert.equal(createdHost.getAttribute('data-param-showKeyboardOnFocus'), 'false');

  handle.setValue('64');
  assert.equal(handle.getValue(), '64');

  // Simulate JLM Enter key event
  const keyEvent = ['editorKeyTyped'];
  keyEvent.key = '\n';
  keyEvent.latex = '64';
  registeredListener(keyEvent);
  assert.equal(submitted.length, 1);
  assert.equal(submitted[0].content, '64');

  handle.toggleKeyboard();
  assert.equal(handle.isKeyboardOpen(), true);
  handle.toggleKeyboard();
  assert.equal(handle.isKeyboardOpen(), false);
  assert.deepEqual(keyboardEvents, ['close', 'open', 'close']);
});
