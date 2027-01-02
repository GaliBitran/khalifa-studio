// requests.js (02.01.2027) - "בקשות": every request Khalifa sent and its live status. Data: Supabase item '_requests' (site/requests_site.py on the Mac).
export function init(KH) {
  const { S, h } = KH;
  const ST = { received: ['התקבל', '#5F6B7A'], working: ['בטיפול', '#B45309'], waiting_you: ['מחכה לך', '#B4236B'], sent: ['נשלח', '#1a7f4b'], failed: ['בבדיקה', '#B42318'] };
  const day = t => { const [d, c] = String(t || '').split(' '); const [, m, x] = d.split('-'); return `${x}.${m} ${c || ''}`; };
  const url = u => /^https:\/\//.test(u || '') ? u : null;
  const row = r => { const [lb, c] = ST[r.status] || ST.received;
    return h('div', { class: 'card rqrow' },
      h('span', { class: 'rqst', style: `background:${c}` }, lb),
      h('div', { class: 'rqb' }, h('b', { dir: 'auto' }, r.title),
        h('div', { class: 'meta' }, [r.id, 'התקבל ' + day(r.at), r.done ? 'נשלח ' + day(r.done) : null, r.status === 'sent' ? null : r.note].filter(Boolean).join(' · ')),
        h('div', { class: 'rql' }, url(r.link) ? h('a', { href: r.link, target: '_blank', rel: 'noopener' }, 'לתיקייה בדרייב') : null, url(r.src) ? h('a', { href: r.src, target: '_blank', rel: 'noopener' }, 'למקור') : null))); };
  KH.reqsScreen = () => {
    const d = S.reqs, wrap = h('div', { class: 'wrap' }, KH.pageTitle('reqs', 'כל מה שביקשת ומה המצב שלו. מתעדכן לבד.'));
    if (!d) { wrap.append(h('div', { class: 'card' }, 'הבקשות עוד לא נטענו. נסו לרענן בעוד דקה.')); return wrap; }
    const open = d.rows.filter(r => r.status !== 'sent'), done = d.rows.filter(r => r.status === 'sent');
    wrap.append(h('h3', {}, `פתוחות (${open.length})`), ...(open.length ? open.map(row) : [h('div', { class: 'card' }, 'אין בקשות פתוחות.')]), h('h3', {}, `נשלחו (${done.length})`), ...done.map(row));
    return wrap;
  };
  setInterval(async () => { if (S.me && S.view === 'reqs' && !S.busy && !document.hidden) { const a = JSON.stringify(S.reqs?.rows); await KH.loadAll(); if (S.view === 'reqs' && JSON.stringify(S.reqs?.rows) !== a) KH.render(); } }, 10000);
  const css = document.createElement('style');
  css.textContent = '.rqrow{display:flex;gap:12px;align-items:flex-start;margin:8px 0}.rqst{color:#fff;border-radius:999px;padding:3px 12px;font-size:13px;white-space:nowrap}.rqb{min-width:0;flex:1;overflow-wrap:anywhere}.rql{display:flex;gap:14px;margin-top:4px}';
  document.head.append(css);
  if (S.view === 'reqs' && S.me) KH.render();
}
