// Apply a saved preference before the page styles paint.
(() => {
  'use strict';
  const root = document.documentElement;
  const key = 'noire-theme';
  let button, tint;
  function readPreference() {
    try { return localStorage.getItem(key); }
    catch { return root.dataset.theme; }
  }
  function apply(theme) {
    const dark = theme === 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    if (tint) tint.content = dark ? '#19191b' : '#f9f7f1';
    if (!button) return;
    button.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
    button.setAttribute('aria-label', button.title);
  }
  apply(readPreference());

  document.addEventListener('DOMContentLoaded', () => {
    tint = document.querySelector('meta[name="theme-color"]');
    button = document.querySelector('.nn-theme');
    if (!button) return;
    button.innerHTML =
      '<svg class="moon" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M20.9 14.1A9.25 9.25 0 0 1 9.9 3.1a9.25 9.25 0 1 0 11 11Z"/></svg>' +
      '<svg class="sun" viewBox="0 0 24 24" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="4.25"/>' +
      '<path d="M12 1.5V4m0 16v2.5M1.5 12H4m16 0h2.5M4.58 4.58l1.77 1.77m11.3 11.3 1.77 1.77m0-14.84-1.77 1.77m-11.3 11.3-1.77 1.77"/></svg>';
    apply(root.dataset.theme);
    button.addEventListener('click', () => {
      apply(root.dataset.theme === 'dark' ? 'light' : 'dark');
      try { localStorage.setItem(key, root.dataset.theme); } catch { /* Keep the in-page choice. */ }
    });
    button.hidden = false;
  });
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) apply(readPreference());
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) apply(readPreference());
  });
})();
