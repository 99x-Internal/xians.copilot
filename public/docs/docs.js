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
  input.addEventListener('focus', load);
  input.addEventListener('input', async () => {
    const terms = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) { list.hidden = true; return; }
    const pages = await load();
    const hits = pages.map((p) => {
      const t = p.t.toLowerCase(), h = p.h.join(' ').toLowerCase();
      if (!terms.every((w) => t.includes(w) || h.includes(w) || p.x.includes(w))) return null;
      const score = terms.reduce((n, w) => n + (t.includes(w) ? 10 : 0) + (h.includes(w) ? 4 : 0) + Math.min(p.x.split(w).length - 1, 5), 0);
      const heading = p.h.find((x) => terms.some((w) => x.toLowerCase().includes(w)));
      return { p, score, heading };
    }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 8);
    list.innerHTML = hits.length
      ? hits.map(({ p, heading }) => `<li><a href="${esc(input.dataset.root + p.u)}">${esc(p.t)}${heading ? `<small>${esc(heading)}</small>` : ''}</a></li>`).join('')
      : '<li class="none">Nothing found</li>';
    list.hidden = false;
  });
  input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { input.value = ''; list.hidden = true; } if (e.key === 'Enter') list.querySelector('a')?.click(); });
  document.addEventListener('click', (e) => { if (!e.target.closest('.docs-search')) list.hidden = true; });
})();
