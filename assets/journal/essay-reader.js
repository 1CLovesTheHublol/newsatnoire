(() => {
  'use strict';
  const one = selector => document.querySelector(selector);
  const index = one('#section-index');
  const button = one('#save-essay');
  const key = button.dataset.key || 'rell';
  let size = 1.23, list = [], timer;
  try {
    size = Number(localStorage.getItem('noire-size')) || size;
    list = JSON.parse(localStorage.getItem('noire-list') || '[]');
  } catch {}
  if (!Array.isArray(list)) list = [];
  function syncSize() {
    one('.copy').style.setProperty('--size', size + 'rem');
    progress();
  }
  function syncSave() {
    const saved = list.includes(key);
    button.setAttribute('aria-pressed', String(saved));
    button.title = saved ? 'Remove from reading list' : 'Save to reading list';
    button.setAttribute('aria-label', button.title);
  }
  function progress() {
    const end = one('.next').getBoundingClientRect().top + scrollY - innerHeight;
    one('.progress').style.width = Math.max(0, Math.min(100, scrollY / Math.max(1, end) * 100)) + '%';
  }
  button.addEventListener('click', () => {
    const remove = list.includes(key);
    const updated = remove ? list.filter(k => k !== key) : [...list, key];
    let message = remove ? 'Removed from your reading list' : 'Saved to your reading list';
    try {
      localStorage.setItem('noire-list', JSON.stringify(updated));
      list = updated;
      syncSave();
    } catch { message = 'Device storage unavailable'; }
    clearTimeout(timer);
    one('#toast').textContent = message;
    one('#toast').classList.add('shown');
    timer = setTimeout(() => one('#toast').classList.remove('shown'), 2400);
  });
  document.querySelectorAll('[data-size]').forEach(b => b.addEventListener('click', () => {
    size = Math.max(1, Math.min(1.75, size + Number(b.dataset.size) / 10));
    try { localStorage.setItem('noire-size', String(size)); } catch {}
    syncSize();
  }));
  document.addEventListener('click', e => {
    if (index && !e.target.closest('summary')) index.open = false;
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && index?.open) {
      index.open = false;
      index.querySelector('summary').focus();
    }
  });
  addEventListener('scroll', progress, {passive:true});
  addEventListener('resize', progress);
  addEventListener('pageshow', () => {
    try { list = JSON.parse(localStorage.getItem('noire-list') || '[]'); } catch {}
    if (Array.isArray(list)) syncSave();
  });
  syncSize();
  syncSave();
})();
