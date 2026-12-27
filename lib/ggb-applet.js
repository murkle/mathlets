/**
 * ES6 module wrapper for GeoGebra Web3D applets.
 *
 * Strictly loads GeoGebra via the official ES6 module endpoint:
 * https://www.geogebra.org/apps/latest/web3d/web3d.nocache.mjs
 * (never legacy deployggb.js).
 */

import { applyGgbSeed, normalizeSeed } from './random.js';

export const GGB_WEB3D_MODULE_URL =
  'https://www.geogebra.org/apps/latest/web3d/web3d.nocache.mjs';

let cachedWeb3dPromise = null;

/**
 * Load the GeoGebra Web3D ES6 module (cached across calls in the browser).
 *
 * @param {() => Promise<{ mathApps: { create: Function } }>} [customLoader]
 * @returns {Promise<{ mathApps: { create: Function } }>}
 */
export function loadWeb3dModule(customLoader) {
  if (typeof customLoader === 'function') {
    return customLoader();
  }
  if (!cachedWeb3dPromise) {
    cachedWeb3dPromise = import(/* @vite-ignore */ GGB_WEB3D_MODULE_URL);
  }
  return cachedWeb3dPromise;
}

/**
 * Reset the cached module promise (useful in tests).
 */
export function resetWeb3dModuleCache() {
  cachedWeb3dPromise = null;
}

/**
 * Build GeoGebra `mathApps.create(...)` parameters with clean interactive
 * practice defaults and normalized `randomSeed`.
 *
 * @param {Record<string, unknown>} options
 * @returns {Record<string, unknown>}
 */
export function buildAppletParams(options = {}) {
  const {
    materialId,
    material_id,
    seed,
    randomSeed,
    width = 480,
    height = 460,
    showToolBar = false,
    showAlgebraInput = false,
    showMenuBar = false,
    showResetIcon = false,
    showZoomButtons = false,
    showFullscreenButton = false,
    enableShiftDragZoom = false,
    enableLabelDrags = false,
    enableRightClick = false,
    preventFocus = true,
    showLogging = false,
    useBrowserForJS = false,
    ...rest
  } = options;

  const resolvedMaterialId = material_id ?? materialId;
  const resolvedSeed = normalizeSeed(randomSeed ?? seed);

  /** @type {Record<string, unknown>} */
  const params = {
    width,
    height,
    showToolBar,
    showAlgebraInput,
    showMenuBar,
    showResetIcon,
    showZoomButtons,
    showFullscreenButton,
    enableShiftDragZoom,
    enableLabelDrags,
    enableRightClick,
    preventFocus,
    showLogging,
    useBrowserForJS,
    ...rest,
  };

  if (resolvedMaterialId) {
    params.material_id = resolvedMaterialId;
  }
  if (resolvedSeed !== null) {
    params.randomSeed = resolvedSeed;
  }

  return params;
}

/**
 * Mount a GeoGebra applet into `container` using `web3d.nocache.mjs`.
 *
 * Pattern:
 *   const { mathApps } = await import(GGB_WEB3D_MODULE_URL);
 *   mathApps.create(params).inject(container).getAPI();
 *
 * @param {HTMLElement} container
 * @param {Record<string, unknown> & {
 *   materialId?: string,
 *   seed?: number,
 *   applySeedOnLoad?: boolean,
 *   loadModule?: () => Promise<{ mathApps: { create: Function } }>,
 * }} options
 */
export async function mountGeoGebraApplet(container, options = {}) {
  if (!container) {
    throw new TypeError('mountGeoGebraApplet requires a target container element');
  }

  const { loadModule, applySeedOnLoad = false, ...appletOptions } = options;
  const params = buildAppletParams(appletOptions);
  const { mathApps } = await loadWeb3dModule(loadModule);

  if (typeof container.replaceChildren === 'function') {
    container.replaceChildren();
  } else {
    container.innerHTML = '';
  }

  const widget = mathApps.create(params).inject(container);
  const api = await widget.getAPI();

  if (applySeedOnLoad && params.randomSeed !== undefined) {
    applyGgbSeed(api, /** @type {number} */ (params.randomSeed), { update: true });
  }

  /**
   * Apply a deterministic seed to the running applet via `SetSeed(seed)`.
   *
   * @param {number} nextSeedValue
   * @param {{ update?: boolean }} [seedOpts]
   */
  function setSeed(nextSeedValue, seedOpts = {}) {
    return applyGgbSeed(api, nextSeedValue, seedOpts);
  }

  return {
    api,
    widget,
    params,
    setSeed,
  };
}
