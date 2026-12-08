// Answers the dashboard page's requests from recording.json, so the real page runs on a static host with no server.
// The page is unchanged: it calls fetch() as it would against the live server, and this script answers instead.
// Recorded with examples/dashboard-demo/record.ts in the framework repository.
(() => {
  const realFetch = window.fetch.bind(window);
  let recording = null;
  const load = () => (recording ??= realFetch('recording.json').then((r) => r.json()));
  const spent = {};
  const norm = (q) => String(q || '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/[?.!]+$/, '');
  // Only questions with a recorded answer are offered, so a button never leads nowhere. The answers are unchanged.
  const asked = {};
  const offerable = (user, artifacts, question) => {
    const seen = (asked[user.me.userId] ??= new Set());
    seen.add(norm(question));
    const own = artifacts.filter((a) => a.kind === 'suggestions').flatMap((a) => a.items);
    const all = Object.values(user.answers).map((a) => a.question);
    const items = [...new Set([...own, ...all])].filter((q) => user.answers[norm(q)] && !seen.has(norm(q))).slice(0, 3);
    return [...artifacts.filter((a) => a.kind !== 'suggestions'), ...(items.length ? [{ kind: 'suggestions', id: 'suggest-recorded', items }] : [])];
  };
  const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

  window.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    if (url.origin !== location.origin || url.pathname.endsWith('.json') || url.pathname.endsWith('.js')) return realFetch(input, init);
    const rec = await load();
    const headers = new Headers(init.headers || {});
    const user = rec.users[headers.get('x-demo-user')];
    const path = url.pathname.slice(url.pathname.lastIndexOf('/'));
    if (!user) return reply({ error: 'Unknown user' }, 401);

    if (path === '/me') return reply(user.me);
    if (path === '/regions') return reply(user.regions);
    if (path === '/usage') return reply({ day: 'demo', spentTodayUsd: spent[user.me.userId] || 0, capUsd: 2 });
    if (path === '/report') {
      const p = url.searchParams;
      const r = user.reports[`${p.get('year')}|${p.get('comparison') || 'prior_year'}|${p.get('region') || ''}`];
      return r ? reply(r.body, r.status) : reply({ error: 'Not part of this recording.' }, 404);
    }
    if (path === '/chat') {
      const body = JSON.parse(init.body || '{}');
      // Confirm on an action: what the server did with the stored draft, as recorded.
      const confirmId = (body.confirmedActions || [])[0];
      const hit = confirmId ? (user.confirms || {})[confirmId] : user.answers[norm(body.question)];
      const history = (body.history || []).concat([{ role: 'user', content: body.question }]);
      await new Promise((r) => setTimeout(r, 450 + Math.random() * 500)); // a moment, so the answer does not look canned
      if (!hit) {
        const offer = Object.values(user.answers).slice(0, 4).map((a) => a.question);
        const text = 'This demo replays **recorded** answers, so it can only answer questions it has seen. Try one of the suggestions below, or click a bar in a chart or a row in a table to drill down.';
        return reply({ text, outcome: 'unsupported', rounds: 0, costUsd: 0, artifacts: [{ kind: 'suggestions', id: 'suggest-demo', items: offer }], tables: [], history: history.concat([{ role: 'assistant', content: text }]) });
      }
      spent[user.me.userId] = (spent[user.me.userId] || 0) + (hit.costUsd || 0);
      return reply({ ...hit, artifacts: offerable(user, hit.artifacts, body.question), history: history.concat([{ role: 'assistant', content: hit.text }]) });
    }
    return reply({ error: 'Not part of this recording.' }, 404);
  };
})();
