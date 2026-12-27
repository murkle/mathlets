/**
 * ES6 module wrapper for GeoGebra JLM (`formula` and `editor`).
 *
 * Strictly loads GeoGebra JLM via the official ES6 module endpoint:
 * https://www.geogebra.org/apps/latest/editor/editor.nocache.mjs
 * (never legacy jsMath).
 */

export const GGB_EDITOR_MODULE_URL =
  'https://www.geogebra.org/apps/latest/editor/editor.nocache.mjs';

let cachedEditorPromise = null;

/**
 * Load the GeoGebra JLM ES6 module exporting `{ editor, formula }`.
 *
 * @param {() => Promise<{ editor: { create: Function }, formula: { create: Function } }>} [customLoader]
 */
export function loadEditorModule(customLoader) {
  if (typeof customLoader === 'function') {
    return customLoader();
  }
  if (!cachedEditorPromise) {
    cachedEditorPromise = import(/* @vite-ignore */ GGB_EDITOR_MODULE_URL);
  }
  return cachedEditorPromise;
}

/**
 * Reset the cached JLM module promise (useful in tests).
 */
export function resetEditorModuleCache() {
  cachedEditorPromise = null;
}

/**
 * Render a LaTeX expression into `container` using GeoGebra JLM `formula`.
 *
 * @param {HTMLElement} container
 * @param {string} latex
 * @param {{
 *   size?: number,
 *   type?: number,
 *   foregroundColor?: string,
 *   backgroundColor?: string,
 *   ariaLabel?: string,
 *   loadModule?: () => Promise<any>,
 * }} [options]
 */
export async function renderFormula(container, latex, options = {}) {
  if (!container) {
    throw new TypeError('renderFormula requires a target container element');
  }
  const {
    size = 20,
    type = 1,
    foregroundColor,
    backgroundColor,
    ariaLabel,
    loadModule,
  } = options;

  const { formula } = await loadEditorModule(loadModule);
  const cleanLatex = String(latex ?? '');

  if (typeof container.replaceChildren === 'function') {
    container.replaceChildren();
  } else {
    container.innerHTML = '';
  }

  if (typeof container.setAttribute === 'function') {
    container.setAttribute('data-latex', cleanLatex);
    container.setAttribute('role', 'img');
    container.setAttribute('aria-label', ariaLabel ?? cleanLatex);
  }

  /** @type {Record<string, unknown>} */
  const params = {
    latex: cleanLatex,
    size,
    type,
  };
  if (foregroundColor) params.foregroundColor = foregroundColor;
  if (backgroundColor) params.backgroundColor = backgroundColor;

  const widget = formula.create(params).inject(container);
  return { widget, latex: cleanLatex };
}

/**
 * Render all elements matching `[data-latex]` inside `root` using `renderFormula`.
 *
 * @param {ParentNode} root
 * @param {{ size?: number, loadModule?: () => Promise<any> }} [options]
 */
export async function renderLatexElements(root, options = {}) {
  if (!root || typeof root.querySelectorAll !== 'function') return [];
  const nodes = Array.from(root.querySelectorAll('[data-latex]'));
  const results = [];
  for (const node of nodes) {
    const latex = node.getAttribute('data-latex') ?? '';
    const sizeAttr = node.getAttribute('data-latex-size');
    const size = sizeAttr ? Number(sizeAttr) : options.size ?? 20;
    results.push(
      await renderFormula(/** @type {HTMLElement} */ (node), latex, {
        ...options,
        size: Number.isFinite(size) && size > 0 ? size : 20,
      }),
    );
  }
  return results;
}

/**
 * Mount a GeoGebra JLM formula editor inside `container` using `editor.nocache.mjs`.
 *
 * Follows the official pattern from editorModule.html: configures `data-param-*`
 * attributes on the host element and invokes `editor.create(host).getAPI()`.
 *
 * @param {HTMLElement} container
 * @param {{
 *   fontSize?: number,
 *   keyboardType?: 'scientific' | 'normal' | 'notes',
 *   showKeyboardOnFocus?: boolean,
 *   foregroundColor?: string,
 *   backgroundColor?: string,
 *   textmode?: boolean,
 *   preventFocus?: boolean,
 *   language?: string,
 *   initialContent?: string,
 *   onChange?: (payload: { content: string, latex: string, evalValue: string, key?: string }) => void,
 *   onSubmit?: (payload: { content: string, latex: string, evalValue: string }) => void,
 *   onKeyboardChange?: (isOpen: boolean) => void,
 *   loadModule?: () => Promise<any>,
 * }} [options]
 */
export async function createFormulaEditor(container, options = {}) {
  if (!container) {
    throw new TypeError('createFormulaEditor requires a target container element');
  }

  const {
    fontSize = 24,
    keyboardType = 'scientific',
    showKeyboardOnFocus = false,
    foregroundColor = '#182030',
    backgroundColor = '#ffffff',
    textmode = false,
    preventFocus = false,
    language = 'en',
    initialContent = '',
    onChange,
    onSubmit,
    onKeyboardChange,
    loadModule,
  } = options;

  const { editor } = await loadEditorModule(loadModule);

  const host =
    typeof container.ownerDocument?.createElement === 'function'
      ? container.ownerDocument.createElement('div')
      : container;

  if (host !== container) {
    host.className = 'ggb-editor-host';
    if (typeof container.replaceChildren === 'function') {
      container.replaceChildren(host);
    } else {
      container.innerHTML = '';
      container.appendChild(host);
    }
  }

  host.setAttribute('data-param-fontsize', String(fontSize));
  host.setAttribute('data-param-keyboardType', String(keyboardType));
  host.setAttribute('data-param-showKeyboardOnFocus', String(Boolean(showKeyboardOnFocus)));
  host.setAttribute('data-param-editorForegroundColor', String(foregroundColor));
  host.setAttribute('data-param-editorBackgroundColor', String(backgroundColor));
  host.setAttribute('data-param-textmode', String(Boolean(textmode)));
  host.setAttribute('data-param-preventFocus', String(Boolean(preventFocus)));
  host.setAttribute('data-param-language', String(language));

  const api = await editor.create(host).getAPI();

  let keyboardOpen = false;
  let userRequestedKeyboard = Boolean(showKeyboardOnFocus);
  let lastSubmitAt = 0;

  function readState() {
    const state = typeof api.getEditorState === 'function' ? api.getEditorState() ?? {} : {};
    return {
      content: typeof state.content === 'string' ? state.content : '',
      latex: typeof state.latex === 'string' ? state.latex : '',
      evalValue: typeof state.eval === 'string' ? state.eval : '',
    };
  }

  function triggerSubmit(payload) {
    const now = Date.now();
    // Guard against back-to-back editorKeyTyped('\n') + editorStop firing twice
    if (now - lastSubmitAt < 150) return;
    lastSubmitAt = now;
    if (typeof onSubmit === 'function') {
      onSubmit(payload);
    }
  }

  if (typeof api.registerClientListener === 'function') {
    api.registerClientListener((event) => {
      const eventType = Array.isArray(event) ? event[0] : event?.type;
      if (eventType === 'editorKeyTyped') {
        const snapshot = readState();
        const latex = typeof event.latex === 'string' ? event.latex : snapshot.latex;
        const payload = { ...snapshot, latex, key: event.key };
        if (typeof onChange === 'function') {
          onChange(payload);
        }
        if (event.key === '\n' || event.key === 'Enter') {
          triggerSubmit(payload);
        }
      } else if (eventType === 'editorStop') {
        const snapshot = readState();
        if (typeof onChange === 'function') {
          onChange(snapshot);
        }
      } else if (eventType === 'openKeyboard') {
        if (!userRequestedKeyboard && typeof api.closeKeyboard === 'function') {
          api.closeKeyboard();
          keyboardOpen = false;
          return;
        }
        keyboardOpen = true;
        if (typeof onKeyboardChange === 'function') onKeyboardChange(true);
      } else if (eventType === 'closeKeyboard') {
        keyboardOpen = false;
        if (typeof onKeyboardChange === 'function') onKeyboardChange(false);
      }
    });
  }

  if (typeof host.addEventListener === 'function') {
    host.addEventListener(
      'keydown',
      (evt) => {
        if (!evt || evt.key !== 'Enter') return;
        if (evt.repeat || evt.altKey || evt.ctrlKey || evt.metaKey || evt.shiftKey) return;
        // Defer a tick so JLM can flush editor state and fire editorKeyTyped first
        setTimeout(() => {
          triggerSubmit(readState());
        }, 0);
      },
      true,
    );
  }

  if (initialContent && typeof api.setEditorState === 'function') {
    api.setEditorState({ content: initialContent });
  }
  if (!showKeyboardOnFocus && typeof api.closeKeyboard === 'function') {
    api.closeKeyboard();
  }

  return {
    api,
    element: host,
    getState: readState,
    getValue() {
      const { content, latex } = readState();
      return content || latex;
    },
    getLatex() {
      return readState().latex;
    },
    setValue(content) {
      if (typeof api.setEditorState === 'function') {
        api.setEditorState({ content: String(content ?? '') });
      }
    },
    clear() {
      if (typeof api.setEditorState === 'function') {
        api.setEditorState({ content: '' });
      }
    },
    focus() {
      if (typeof api.setFocus === 'function') {
        api.setFocus(true);
      } else if (typeof host.focus === 'function') {
        host.focus();
      }
    },
    openKeyboard() {
      userRequestedKeyboard = true;
      keyboardOpen = true;
      if (typeof api.openKeyboard === 'function') {
        api.openKeyboard();
      }
      if (typeof onKeyboardChange === 'function') onKeyboardChange(true);
    },
    closeKeyboard() {
      userRequestedKeyboard = false;
      keyboardOpen = false;
      if (typeof api.closeKeyboard === 'function') {
        api.closeKeyboard();
      }
      if (typeof onKeyboardChange === 'function') onKeyboardChange(false);
    },
    toggleKeyboard() {
      if (keyboardOpen) {
        this.closeKeyboard();
      } else {
        this.openKeyboard();
      }
    },
    isKeyboardOpen() {
      return keyboardOpen;
    },
  };
}
