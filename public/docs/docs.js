// Search over search.json, and a closed menu on small screens.
(() => {
  const nav = document.querySelector('.docs-nav');
  if (nav && matchMedia('(max-width: 820px)').matches) nav.open = false;
  const input = document.getElementById('q');
  const list = document.getElementById('results');
  if (!input || !list) return;
  let index = null;
  const load = () => index ?? (index = fetch(input.dataset.index).then((r) => r.json()).catch(() => []));
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const rx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  input.addEventListener('focus', load);
  input.addEventListener('input', async () => {
    // Each word must start a word in the page ("port" finds "port" and "ports", not "report").
    const terms = input.value.toLowerCase().split(/\s+/).filter(Boolean).map((w) => new RegExp(`(^|[^a-z0-9_])${rx(w)}`, 'g'));
    if (!terms.length) { list.hidden = true; return; }
    const pages = await load();
    const hits = pages.map((p) => {
      const t = p.t.toLowerCase();
      if (!terms.every((r) => { r.lastIndex = 0; return r.test(t) || r.test(p.x) || p.h.some(([, h]) => { r.lastIndex = 0; return r.test(h.toLowerCase()); }); })) return null;
      const count = (s, r) => (s.match(r) ?? []).length;
      const heading = p.h.find(([, h]) => terms.every((r) => { r.lastIndex = 0; return r.test(h.toLowerCase()); })) ?? p.h.find(([, h]) => terms.some((r) => { r.lastIndex = 0; return r.test(h.toLowerCase()); }));
      const score = terms.reduce((n, r) => n + 10 * count(t, r) + Math.min(count(p.x, r), 6), 0) + (heading ? 4 : 0);
      return { p, score, heading };
    }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 8);
    list.innerHTML = hits.length
      ? hits.map(({ p, heading }) => `<li><a href="${esc(input.dataset.root + p.u + (heading ? `#${heading[0]}` : ''))}">${esc(p.t)}${heading ? `<small>${esc(heading[1])}</small>` : ''}</a></li>`).join('')
      : '<li class="none">Nothing found</li>';
    list.hidden = false;
  });
  input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { input.value = ''; list.hidden = true; } if (e.key === 'Enter') list.querySelector('a')?.click(); });
  document.addEventListener('click', (e) => { if (!e.target.closest('.docs-search')) list.hidden = true; });
})();
