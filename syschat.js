// syschat.js (28.12) - "שיחה עם הסוכן": Khalifa talks with the main agent (טימוג׳ין) about system-wide matters - faults, why something did not happen, general requests.
// Data: Supabase item '_syschat' (written by the Mac worker, syschat_site.py). A message is an actions row type 'request' {sys:'msg'}; access is enforced by the table rules.
export function init(KH) {
  const { S, h, ic, sb } = KH;
  const TEST = (() => { try { return localStorage.getItem('khs_chat_test') === '1'; } catch (e) { return false; } })();
  const ROW = TEST ? '_syschat_test' : '_syschat', SEEN = 'khs_chat_seen', DRAFT = 'khs_chat_draft', POLL = 3500, MAX = 3000;
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k) || ''; localStorage.setItem(k, v); } catch (e) { return ''; } };
  const C = { data: null, sent: [], root: null, timer: null, sig: '', loaded: false };
  const LBL = { sending: 'נשלח...', sent: 'נשלח', received: 'התקבל', working: 'הסוכן בודק...', answered: 'נענה', escalated: 'הועבר לטיפול' };
  const QUICK = [['דיווח על תקלה', 'יש תקלה: '], ['למה משהו לא קרה', 'למה '], ['מה המצב עכשיו', 'מה מצב המערכת עכשיו ומה יוצא היום?'], ['בקשה כללית', 'אני רוצה שהמערכת ']];
  const when = iso => { const d = new Date(iso); if (isNaN(d)) return ''; const t = d.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }); return d.toDateString() === new Date().toDateString() ? t : d.toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' }) + ' ' + t; };
  KH.chatUnread = () => !TEST && S.view !== 'chat' && (S.chat?.last || 0) > Number(ls(SEEN) || 0);

  function opChip(o) {
    if (o.op === 'task') return h('div', { class: 'cto t-' + o.s, title: o.title || '' }, h('b', {}, 'משימה ' + o.id), h('span', {}, o.lb), o.title ? h('small', {}, o.title) : null);
    return h('div', { class: 'cto ' + (o.ok ? 't-done' : 't-no') }, h('b', {}, (o.op === 'restore' ? 'החזרת ' : 'הורדת ') + o.id), h('span', {}, o.ok ? 'בוצע' : 'לא בוצע'), o.res ? h('small', {}, o.res) : null);
  }
  function bubble(m) {
    const ag = m.who === 'agent', mine = !ag && (m.who === 'gali') === (S.me?.role === 'admin');
    return h('div', { class: 'cm ' + (ag ? 'ag' : 'us') },
      h('div', { class: 'cmb' },
        ag ? h('div', { class: 'cmn' }, 'טימוג׳ין') : !mine ? h('div', { class: 'cmn' }, m.who === 'gali' ? 'גלי' : 'ח׳ליפה') : null,
        h('div', { class: 'cmt', dir: 'auto' }, m.text),
        (m.ops || []).map(opChip),
        h('div', { class: 'cmf' }, when(m.at), !ag && LBL[m.st] ? h('span', { class: 'cst s-' + m.st }, LBL[m.st]) : null, m.err ? h('span', { class: 'cst s-err' }, m.err) : null,
          m.err ? h('button', { class: 'lnk', onclick: () => { C.sent = C.sent.filter(x => x !== m); C.sig = ''; send(m.text); } }, 'לשלוח שוב') : null)));
  }
  function msgs() {
    const srv = C.data?.msgs || [], cids = new Set(srv.map(m => m.cid).filter(Boolean));
    C.sent = C.sent.filter(m => !cids.has(m.cid));
    return [...srv, ...C.sent];
  }
  function paint(force) {
    if (!C.root) return;
    const list = msgs(), sig = JSON.stringify(list) + C.loaded;
    if (!force && sig === C.sig) return;
    const log = C.root.querySelector('.clog'), atEnd = force || log.scrollHeight - log.scrollTop - log.clientHeight < 90, first = !C.sig;
    C.sig = sig;
    const wait = list.some(m => m.who !== 'agent' && ['received', 'working'].includes(m.st));
    log.replaceChildren(...(list.length ? list.map(bubble) : [h('div', { class: 'cempty' }, ic('chat', 34), h('b', {}, C.loaded ? 'כאן מדברים על המערכת עצמה' : 'טוען...'),
      h('span', {}, 'תקלה, משהו שלא יצא, או בקשה כללית. על סרטון מסוים כותבים בתוך הקטע שלו.'))]), ...(wait ? [h('div', { class: 'cm ag' }, h('div', { class: 'cmb ctyp' }, h('i'), h('i'), h('i')))] : []));
    if (atEnd || first) log.scrollTop = log.scrollHeight;
    if (C.root.isConnected && !TEST && C.data?.last) ls(SEEN, String(C.data.last));
  }
  async function load() {
    const { data, error } = await sb.from('items').select('data').eq('id', ROW).maybeSingle();
    if (error) return note('אין חיבור כרגע. מנסה שוב.');
    if (C.net) note('');
    C.loaded = true; C.data = data?.data || null; if (!TEST) S.chat = C.data; paint();
    const open = C.sent.filter(m => m.aid && !m.err);      // a message the Mac refused (or could not take) must say so
    if (open.length) {
      const { data: ac } = await sb.from('actions').select('id,ok,result,done_at').in('id', open.map(m => m.aid));
      for (const a of ac || []) if (a.done_at && a.ok === false) { const m = open.find(x => x.aid === a.id); m.err = a.result || 'ההודעה לא התקבלה.'; m.st = ''; }
      for (const m of open) if (!m.err && Date.now() - new Date(m.at) > 90e3) note('ההודעה נשמרה. המחשב המבצע לא ענה עדיין, והיא תטופל כשהוא יחזור.');
      paint();
    }
  }
  function note(t) { C.net = !!t; const n = C.root?.querySelector('.cnote'); if (n) n.textContent = t || ''; }
  function tick() { clearTimeout(C.timer); C.timer = setTimeout(async () => { if (!C.root?.isConnected || S.view !== 'chat') return; if (!document.hidden) { try { await load(); } catch (e) { note('אין חיבור כרגע. מנסה שוב.'); } } tick(); }, POLL); }
  async function send(text) {
    text = (text || '').trim(); if (!text) return false;
    const m = { cid: crypto.randomUUID(), who: S.me?.role === 'admin' ? 'gali' : 'kh', text, at: new Date().toISOString(), st: 'sending' };
    C.sent.push(m); paint(true);
    let r; try { r = await sb.from('actions').insert({ item_id: null, type: 'request', payload: { sys: 'msg', text, cid: m.cid, ...(TEST ? { test: true } : {}) }, user_email: S.me.email }).select('id').single(); } catch (e) { r = { error: e }; }
    if (r.error) { m.err = 'לא נשלח.'; m.st = ''; } else { m.aid = r.data.id; m.st = 'sent'; }
    paint(true); return !r.error;
  }
  function build() {
    const ta = h('textarea', { class: 'cta', rows: 2, maxlength: MAX, dir: 'rtl', placeholder: 'כתוב לסוכן...', 'aria-label': 'הודעה לסוכן' });
    ta.value = ls(DRAFT);
    const grow = () => { ta.dir = ta.value ? 'auto' : 'rtl'; ta.style.height = 'auto'; ta.style.height = Math.min(180, ta.scrollHeight + 4) + 'px'; };
    ta.addEventListener('input', () => { ls(DRAFT, ta.value); grow(); });
    const go = () => { const t = ta.value; if (!t.trim()) return; ta.value = ''; ls(DRAFT, ''); grow(); send(t); };
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(hover:hover)').matches) { e.preventDefault(); go(); } });
    const box = h('div', { class: 'card chatc' },
      h('div', { class: 'chh' }, h('span', { class: 'cav' }, 'ט'), h('div', {}, h('b', {}, 'טימוג׳ין'), h('small', {}, 'הקלוד של גלי - הסוכן הראשי של המערכת')), TEST ? h('span', { class: 'chip warn' }, 'מצב בדיקה') : null),
      h('div', { class: 'clog', role: 'log', 'aria-live': 'polite' }),
      h('div', { class: 'cnote', role: 'status' }),
      KH.canEdit() ? h('div', { class: 'cin' },
        h('div', { class: 'cqs' }, QUICK.map(([l, t]) => h('button', { class: 'cq', onclick: () => { ta.value = t; ls(DRAFT, t); grow(); ta.focus(); ta.setSelectionRange(t.length, t.length); } }, l))),
        h('div', { class: 'crow' }, ta, h('button', { class: 'btn blue csend', onclick: go }, 'שליחה'))) : h('p', { class: 'meta' }, 'צפייה בלבד.'),
      h('details', { class: 'chelp' }, h('summary', {}, 'מה הסוכן יכול לעשות מכאן'),
        h('div', { class: 'meta' }, 'לבדוק את מצב המערכת ולענות, להוריד או להחזיר קטע לפי המספר שלו (למשל T169), ולפתוח משימה על תקלה או בקשה. שינויים במערכת עצמה נפתחים כמשימה, והמצב שלה מופיע כאן. סרטון חדש לתרגום שולחים דרך ״בקשה חדשה״.')));
    return h('div', { class: 'wrap chatw' }, KH.pageTitle('chat', 'תקלות, שאלות ובקשות על המערכת'), box);
  }
  KH.chatScreen = () => {
    if (!C.root) C.root = build(); C.sig = '';
    if (!TEST && S.chat) { C.data = S.chat; C.loaded = true; }
    setTimeout(() => { paint(true); load().catch(() => note('אין חיבור כרגע. מנסה שוב.')); tick(); }, 0);
    return C.root;
  };
  const css = document.createElement('style');
  css.textContent = `.chatw .ptw .own{display:none}.hbtn.chatb .chs{display:none}@media (max-width:700px){.hbtn.chatb .chl{display:none}.hbtn.chatb .chs{display:inline}.hd .wdot .tx{display:none}}
.hbtn.chatb{position:relative;border-color:#0F766E;color:#0F766E}.hbtn.chatb.on{background:#0F766E;border-color:#0F766E;color:#fff}.chdot{position:absolute;top:-4px;inset-inline-start:-4px;width:12px;height:12px;border-radius:50%;background:#D92D20;border:2px solid #fff}
.chatc{padding:0;overflow:hidden;display:flex;flex-direction:column}.chh{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid var(--line)}.chh>div{flex:1;min-width:0}.chh b{display:block;font-size:17px;line-height:1.2}.chh small{color:var(--ink2);font-size:13px}
.cav{flex:none;width:38px;height:38px;border-radius:50%;background:#0F766E;color:#fff;display:grid;place-items:center;font-weight:700;font-size:18px}
.clog{height:clamp(260px,52vh,620px);overflow-y:auto;overscroll-behavior:contain;padding:14px;display:flex;flex-direction:column;gap:10px;background:#f7f5ef}
.cm{display:flex}.cm.us{justify-content:flex-start}.cm.ag{justify-content:flex-end}.cmb{max-width:min(82%,560px);padding:9px 13px;border-radius:14px;overflow-wrap:anywhere}.cm.us .cmb{background:var(--navy,#1f2a44);color:#fff;border-start-start-radius:4px}.cm.ag .cmb{background:#fff;border:1px solid var(--line);border-start-end-radius:4px}
.cmn{font-size:12.5px;font-weight:700;color:#0F766E;margin-bottom:2px}.cm.us .cmn{color:#ffe9b0}.cmt{white-space:pre-wrap;line-height:1.5}.cmf{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:12px;margin-top:4px;color:var(--ink2)}.cm.us .cmf{color:#d5dbe8}.cst{font-weight:600}.cst.s-answered{color:#9fe3c2}.cst.s-escalated{color:#ffd58a}.cst.s-err{color:#ffb4ad}.cmf .lnk{color:inherit;min-height:0;padding:0;text-decoration:underline}
.cto{margin-top:7px;padding:7px 10px;border-radius:10px;background:#fff;color:var(--ink);border-inline-start:4px solid #b98a1d;display:flex;flex-wrap:wrap;gap:2px 8px;font-size:14px}.cto span{color:var(--ink2)}.cto small{flex-basis:100%;color:var(--ink2);font-size:12.5px}.cto.t-done{border-color:#1f8a5b}.cto.t-no{border-color:#b3261e}
.cempty{margin:auto;text-align:center;color:var(--ink2);display:flex;flex-direction:column;align-items:center;gap:6px;max-width:340px}.cempty b{color:var(--ink);font-size:17px}
.ctyp{display:flex;gap:5px;padding:13px}.ctyp i{width:7px;height:7px;border-radius:50%;background:#0F766E;animation:ctyp 1.1s infinite}.ctyp i:nth-child(2){animation-delay:.18s}.ctyp i:nth-child(3){animation-delay:.36s}@keyframes ctyp{0%,70%,100%{opacity:.25}35%{opacity:1}}@media (prefers-reduced-motion:reduce){.ctyp i{animation:none;opacity:.6}}
.cnote:empty{display:none}.cnote{padding:7px 16px;font-size:13.5px;background:#fdecd2;color:#7a3d05}.cin{padding:10px 14px 14px;border-top:1px solid var(--line)}.cqs{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:9px}.cq{font:inherit;font-size:13.5px;border:1px solid var(--line);background:#fff;border-radius:999px;padding:6px 12px;cursor:pointer;color:var(--ink)}.cq:hover{border-color:#0F766E;color:#0F766E}
.crow{display:flex;gap:9px;align-items:flex-end}.cta{flex:1;min-width:0;box-sizing:border-box;font:inherit;font-size:16px;line-height:1.45;padding:10px 12px;border:1px solid #cbc3ae;border-radius:12px;resize:none;background:#fff;color:var(--ink)}.cta:focus-visible,.cq:focus-visible{outline:2px solid #0F766E;outline-offset:1px}.csend{flex:none;margin:0;width:auto}.chelp{padding:0 16px 12px;font-size:14px}.chelp summary{cursor:pointer;color:var(--ink2)}
@media (max-width:700px){.chatw{padding-bottom:24px}.clog{height:clamp(240px,50vh,520px);padding:10px}.cmb{max-width:88%}.cin{padding:9px 10px 11px}.cq{padding:9px 12px}}`;
  document.head.append(css);
  if (S.me) KH.render();
}
