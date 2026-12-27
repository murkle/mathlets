/**
 * Standard navigation bar and footer shared across the landing page and all mathlets.
 *
 * Uses subpath-safe relative hrefs computed from `lib/catalog.js` so navigation
 * works seamlessly under `/mathlets/` on GitHub Pages as well as local root dev servers.
 */

import {
  MATHLETS_CATALOG,
  getMathletById,
  getReadyMathlets,
  resolveRelativeHref,
} from './catalog.js';

export const GITHUB_REPO_URL = 'https://github.com/murkle/mathlets';
export const SOURCE_SITE_URL = 'https://www.mathlets.co.uk/';

/**
 * Pure helper that builds navigation links and metadata for a page.
 * Easily unit-tested without a DOM.
 *
 * @param {{ currentId?: string | null, currentPath?: string }} [options]
 */
export function buildNavModel(options = {}) {
  const currentEntry = options.currentId ? getMathletById(options.currentId) ?? null : null;
  const fromPath = options.currentPath ?? currentEntry?.path ?? '';

  const homeHref = resolveRelativeHref('', fromPath);
  const readyItems = getReadyMathlets().map((item) => ({
    ...item,
    href: resolveRelativeHref(item.path, fromPath),
    isCurrent: item.id === currentEntry?.id,
  }));

  const plannedCount = MATHLETS_CATALOG.length - readyItems.length;

  return {
    homeHref,
    currentEntry,
    readyItems,
    plannedCount,
    totalCount: MATHLETS_CATALOG.length,
  };
}

/**
 * Escape text for safe insertion into HTML markup.
 *
 * @param {string} value
 * @returns {string}
 */
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Render the standard top navigation bar into `container` (or prepend to `document.body`).
 *
 * @param {{
 *   container?: HTMLElement | null,
 *   currentId?: string | null,
 *   currentPath?: string,
 * }} [options]
 */
export function renderNav(options = {}) {
  const model = buildNavModel(options);
  const target =
    options.container ?? document.getElementById('site-nav') ?? document.createElement('div');

  const breadcrumbHtml = model.currentEntry
    ? `<span class="site-nav__sep" aria-hidden="true">/</span>
       <span class="site-nav__current" aria-current="page">${escapeHtml(model.currentEntry.title)}</span>`
    : '';

  const readyLinksHtml = model.readyItems
    .map(
      (item) => `
        <li>
          <a
            class="site-nav__menu-link${item.isCurrent ? ' is-current' : ''}"
            href="${escapeHtml(item.href)}"
            ${item.isCurrent ? 'aria-current="page"' : ''}
          >
            <span class="site-nav__menu-title">${escapeHtml(item.title)}</span>
            <span class="site-nav__menu-meta">${escapeHtml(item.category)}</span>
          </a>
        </li>`,
    )
    .join('');

  target.innerHTML = `
    <header class="site-nav" role="banner">
      <div class="site-nav__inner">
        <div class="site-nav__brand-group">
          <a class="site-nav__brand" href="${escapeHtml(model.homeHref)}" id="nav-home-link">
            <svg class="site-nav__logo" viewBox="0 0 28 28" width="24" height="24" aria-hidden="true">
              <circle cx="14" cy="14" r="11" fill="none" stroke="currentColor" stroke-width="2.1"/>
              <path d="M6.5 19.5 L14 6.5 L21.5 19.5 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
              <circle cx="14" cy="14" r="2.2" fill="#d63a2f"/>
            </svg>
            <span class="site-nav__brand-name">Mathlets</span>
          </a>
          ${breadcrumbHtml}
        </div>

        <nav class="site-nav__actions" aria-label="Main navigation">
          <a class="site-nav__link" href="${escapeHtml(model.homeHref)}">All Topics</a>
          <div class="site-nav__dropdown">
            <button
              type="button"
              class="site-nav__menu-btn"
              id="nav-topics-toggle"
              aria-expanded="false"
              aria-controls="nav-topics-menu"
            >
              <span>Practice</span>
              <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
            <div class="site-nav__menu" id="nav-topics-menu" hidden>
              <div class="site-nav__menu-label">Interactive Mathlets</div>
              <ul class="site-nav__menu-list">
                ${readyLinksHtml}
              </ul>
              <div class="site-nav__menu-foot">
                <a href="${escapeHtml(model.homeHref)}">View full catalog (${model.totalCount} topics) &rarr;</a>
              </div>
            </div>
          </div>
          <a
            class="site-nav__link site-nav__link--subtle"
            href="${GITHUB_REPO_URL}"
            target="_blank"
            rel="noopener noreferrer"
          >GitHub</a>
        </nav>
      </div>
    </header>
  `;

  if (!target.parentNode && document.body) {
    document.body.prepend(target);
  }

  const toggleBtn = target.querySelector('#nav-topics-toggle');
  const menu = target.querySelector('#nav-topics-menu');

  if (toggleBtn && menu) {
    const closeMenu = () => {
      menu.hidden = true;
      toggleBtn.setAttribute('aria-expanded', 'false');
    };

    toggleBtn.addEventListener('click', (evt) => {
      evt.stopPropagation();
      const willOpen = menu.hidden;
      menu.hidden = !willOpen;
      toggleBtn.setAttribute('aria-expanded', String(willOpen));
    });

    document.addEventListener('click', (evt) => {
      if (!menu.hidden && !target.contains(/** @type {Node} */ (evt.target))) {
        closeMenu();
      }
    });

    document.addEventListener('keydown', (evt) => {
      if (evt.key === 'Escape' && !menu.hidden) {
        closeMenu();
        /** @type {HTMLElement} */ (toggleBtn).focus();
      }
    });
  }

  return model;
}

/**
 * Render the minimal shared footer into `container`.
 *
 * @param {{ container?: HTMLElement | null }} [options]
 */
export function renderFooter(options = {}) {
  const target =
    options.container ?? document.getElementById('site-footer') ?? document.createElement('div');

  target.innerHTML = `
    <footer class="site-footer">
      <div class="site-footer__inner">
        <p class="site-footer__ethos">No adverts, no tracking — just Math Practice.</p>
        <p class="site-footer__links">
          Modernized from
          <a href="${SOURCE_SITE_URL}" target="_blank" rel="noopener noreferrer">mathlets.co.uk</a>
          &middot; Powered by
          <a href="https://www.geogebra.org/" target="_blank" rel="noopener noreferrer">GeoGebra</a>
          &middot;
          <a href="${GITHUB_REPO_URL}" target="_blank" rel="noopener noreferrer">Source on GitHub</a>
        </p>
      </div>
    </footer>
  `;

  if (!target.parentNode && document.body) {
    document.body.appendChild(target);
  }
}
