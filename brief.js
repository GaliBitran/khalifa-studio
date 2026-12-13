// brief.js (09.12) - "בריפינג" screen of studio.khalifa-khalifa.com. Separate file so it never collides with the editor work in index.html.
// Data: Supabase items row '_brief' (written by the Mac worker from brief/briefs/<date>.json). Actions go through KH.sendAction('request', {brief: ...}).
export function init(KH) {
  const { S, h, ic } = KH;
  const put = (w, ...xs) => { for (const x of xs.flat(Infinity)) if (x != null) w.append(x); return w; };
  const ST = S.bf = S.bf || { arena: '', min: 0, type: '', open: {}, hideSent: false };
  const TYPES = { translate: 'תרגום', news: 'חדשות', report: 'כתבה', episode: 'פרק' };
  const fmtN = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + 'K' : String(n || 0);
  const dots = n => h('span', { class: 'bfdots', title: 'עניין לציבור בישראל: ' + n + ' מתוך 5' }, [1, 2, 3, 4, 5].map(i => h('i', { class: i <= n ? 'on' : '' })));
  const canSend = () => KH.canEdit();

  async function send(ev, d) {
    const type = (document.getElementById('bt_' + ev.id) || {}).value || ev.type;
    const r = await KH.sendAction('request', { brief: 'send', event: ev.id, date: d.brief.date, type }, null);
    if (r?.ok) { await KH.loadAll(); KH.render(); }
  }
  async function mark(ev, v) {
    const cur = ev.mark === v ? null : v;
    ev.mark = cur;
    KH.render();
    await KH.sendAction('request', { brief: 'mark', event: ev.id, date: S.brief.brief.date, v: cur }, null);
  }

  // 13.12: links to the ORIGINAL source (article / tweet / video / channel post) so he can read more. Only URLs that exist in the brief; nothing invented.
  const KIND = { article: 'הכתבה', video: 'הסרטון', post: 'הפוסט' };
  const srcLinks = (ls, lbl) => ls && ls.length ? h('div', { class: 'bfsrc bflinks' }, h('span', { class: 'meta' }, (lbl || 'לקריאה במקור') + ': '),
    ls.slice(0, 2).map(l => h('a', { href: l.url, target: '_blank', rel: 'noopener' }, (KIND[l.kind] || 'המקור') + ' · ' + l.name))) : null;

  function evCard(ev, d) {
    const sent = ev.sent;
    const open = ST.open[ev.id];
    return h('div', { class: 'card bfev' + (sent ? ' sent' : ''), id: 'ev_' + ev.id },
      h('div', { class: 'bfh' }, dots(ev.importance), h('span', { class: 'chip' }, ev.arena),
        ev.scoop ? h('span', { class: 'chip warn' }, 'סקופ פוטנציאלי') : null, ev.unverified ? h('span', { class: 'chip bad' }, 'לא מאומת') : null,
        ev.israeli_reported === false && !ev.scoop ? h('span', { class: 'chip' }, 'עוד לא דווח בישראל') : null,
        ev.has_video ? h('span', { class: 'chip ok' }, 'וידאו') : null,
        h('span', { class: 'chip' }, 'צפיות ' + fmtN(ev.views_max)), h('span', { class: 'chip' }, ev.sources_n + ' מקורות')),
      h('h3', { class: 'bft' }, ev.title),
      h('p', { class: 'bfs' }, ev.summary),
      h('p', { class: 'meta bfr' }, 'ציון ' + ev.importance + ': ' + ev.reason),
      h('div', { class: 'bfsrc' }, ev.sources.slice(0, open ? 6 : 2).map(s => h('a', { href: (s.ext && s.ext[0]) || s.url, target: '_blank', rel: 'noopener' }, s.name + (s.media === 'video' ? ' (וידאו)' : '') + ' · ' + fmtN(s.views)))),
      ev.sources.length > 2 ? h('button', { class: 'lnk', onclick: () => { ST.open[ev.id] = !open; KH.render(); } }, open ? 'פחות מקורות' : 'כל המקורות (' + ev.sources.length + ')') : null,
      h('div', { class: 'bfact' },
        sent ? h('span', { class: 'chip ok' }, 'נשלח לעיבוד: ' + sent.rid + (sent.test ? ' (בדיקה)' : ''))
          : canSend() ? [h('select', { id: 'bt_' + ev.id, class: 'bfsel', 'aria-label': 'סוג תוכן' }, Object.entries(TYPES).filter(([k]) => k !== 'translate' || ev.has_video).map(([k, v]) => h('option', { value: k, selected: k === ev.type }, v))),
            h('button', { class: 'btn blue', disabled: S.busy, onclick: () => send(ev, d) }, 'שלח לעיבוד')] : h('span', { class: 'meta' }, 'שליחה לעיבוד - באחריות ח׳ליפה'),
        canSend() ? h('span', { class: 'bfmk' },
          h('button', { class: 'btn ghost bfm' + (ev.mark === 'important' ? ' on' : ''), disabled: S.busy, onclick: () => mark(ev, 'important') }, 'חשוב'),
          h('button', { class: 'btn ghost bfm' + (ev.mark === 'not' ? ' on bad' : ''), disabled: S.busy, onclick: () => mark(ev, 'not') }, 'לא חשוב')) : null));
  }

  const topList = (title, ids, d) => h('div', { class: 'card bftop' }, h('b', {}, title),
    ids.map(id => d.brief.events.find(e => e.id === id)).filter(Boolean).map(e => h('a', { class: 'bftl', href: 'javascript:void 0', onclick: () => { ST.arena = ''; ST.min = 0; KH.render(); setTimeout(() => document.getElementById('ev_' + e.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50); } },
      h('span', { class: 'bfn' }, e.arena), e.title)));

  function briefScreen() {
    const d = S.brief;
    const wrap = h('div', { class: 'wrap bfwrap' }, KH.pageTitle('brief', 'מה קרה בלילה, מה חשוב לישראל, ומה כדאי להעלות בישיבת המערכת'));
    if (!d || d.empty) { put(wrap, h('div', { class: 'card' }, 'הבריף הראשון עוד לא הוכן. הוא מוכן כל בוקר ב-06:30.')); return wrap; }
    const b = d.brief;
    const when = new Date(b.generated_at);
    put(wrap, h('div', { class: 'meta bfmeta' }, `בריף ${b.date} · ${b.covers} · נבדקו ${b.posts_collected} פוסטים מ-${b.channels.filter(c => c.ok).length} ערוצים · עודכן ${when.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}`));
    if (b.recommendations?.length) put(wrap, h('h3', { class: 'bfsec' }, 'המלצות לישיבת המערכת'), b.recommendations.map((r, i) => h('div', { class: 'card bfrec' }, h('b', {}, (i + 1) + '. ' + r.title),
      h('p', {}, h('u', {}, 'מה קרה: '), r.what), h('p', {}, h('u', {}, 'למה זה חשוב לישראל: '), r.why_israel), h('p', {}, h('u', {}, 'מה אפשר להכין: '), r.angle), r.syncs ? h('p', { class: 'meta' }, 'סינקים אפשריים: ' + r.syncs) : null, srcLinks(r.links, 'לקריאה נוספת'))));
    if (b.top.scoop?.length) put(wrap, h('h3', { class: 'bfsec' }, 'סקופים פוטנציאליים'), h('div', { class: 'bftops' }, topList('דווח ע"י מקורות אמינים, ועוד לא בתקשורת בישראל', b.top.scoop, d)));
    put(wrap, h('h3', { class: 'bfsec' }, 'למעלה'), h('div', { class: 'bftops' }, topList('הכי ויראלי', b.top.viral, d), topList('הכי מדובר', b.top.talked, d), topList('הכי חשוב לישראל', b.top.important, d)));
    if (d.gems?.length) put(wrap, h('h3', { class: 'bfsec' }, 'פנינים מיוטיוב'), d.gems.map(g => h('div', { class: 'card' }, h('b', {}, g.source_name + ' - ' + g.title), h('div', { class: 'meta' }, 'עד שעתיים וידאו בלילה, מתומלל מקומית'),
      g.clips.map(c => { const mm = x => Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0'); return h('div', { class: 'bfev', style: 'border-top:1px solid #e3dcc6;margin-top:10px;padding-top:8px' },
        h('div', { class: 'bfh' }, dots(c.interest), h('span', { class: 'chip' }, mm(c.start) + ' - ' + mm(c.end)), c.sent ? h('span', { class: 'chip ok' }, 'נשלח ' + c.sent.rid) : null),
        h('h3', { class: 'bft' }, h('a', { href: g.url + '&t=' + c.start + 's', target: '_blank', rel: 'noopener', style: 'color:inherit' }, c.title)), h('p', { class: 'bfs' }, c.translation), h('p', { class: 'meta' }, c.why),
        KH.canEdit() && !c.sent ? h('div', { class: 'bfact' }, h('button', { class: 'btn blue', disabled: S.busy, onclick: async () => { const r = await KH.sendAction('request', { brief: 'send_gem', video: g.video, start: c.start }, null); if (r?.ok) { await KH.loadAll(); KH.render(); } } }, 'שלח לעיבוד')) : null); }))));
    // filters
    const arenas = [...new Set(b.events.map(e => e.arena))].sort((a, c) => d.arenas.indexOf(a) - d.arenas.indexOf(c));
    put(wrap, h('h3', { class: 'bfsec' }, 'הפיד'),
      h('div', { class: 'bffilt' },
        h('div', { class: 'chips' }, h('button', { class: 'chip bfc' + (!ST.arena ? ' on' : ''), onclick: () => { ST.arena = ''; KH.render(); } }, 'כל הזירות'), arenas.map(a => h('button', { class: 'chip bfc' + (ST.arena === a ? ' on' : ''), onclick: () => { ST.arena = ST.arena === a ? '' : a; KH.render(); } }, a + ' ' + b.events.filter(e => e.arena === a).length))),
        h('div', { class: 'bfrow' }, h('label', {}, 'ציון מינימלי ', h('select', { class: 'bfsel', onchange: e => { ST.min = +e.target.value; KH.render(); } }, [0, 2, 3, 4, 5].map(n => h('option', { value: n, selected: ST.min === n }, n ? n + ' ומעלה' : 'הכול'))))),
        h('label', {}, ' סוג ', h('select', { class: 'bfsel', onchange: e => { ST.type = e.target.value; KH.render(); } }, [['', 'הכול'], ...Object.entries(TYPES)].map(([k, v]) => h('option', { value: k, selected: ST.type === k }, v)))),
        h('label', { class: 'bfck' }, h('input', { type: 'checkbox', checked: ST.hideSent, onchange: e => { ST.hideSent = e.target.checked; KH.render(); } }), ' הסתר מה שנשלח')));
    const list = b.events.filter(e => (!ST.arena || e.arena === ST.arena) && e.importance >= ST.min && (!ST.type || e.type === ST.type) && !(ST.hideSent && e.sent));
    const byA = {}; for (const e of list) (byA[e.arena] = byA[e.arena] || []).push(e);
    for (const a of d.arenas) if (byA[a]) put(wrap, h('h4', { class: 'bfar' }, a, h('span', { class: 'bfn' }, byA[a].length)), byA[a].sort((x, y) => y.importance - x.importance).map(e => evCard(e, d)));
    if (!list.length) put(wrap, h('div', { class: 'card meta' }, 'אין פריטים לפי הסינון.'));
    if (b.week?.length) put(wrap, h('h3', { class: 'bfsec' }, 'מה היה השבוע'), h('div', { class: 'card' }, b.week.map(w => h('p', {}, h('b', {}, (w.arena ? w.arena + ': ' : '')), w.trend))));
    put(wrap, h('div', { class: 'card meta bfgap' }, h('b', {}, 'מה הבריף לא קורא: '), d.gaps.map(g => h('div', {}, g.platform + ' - ' + g.why + ' ' + g.workaround))),
      h('div', { class: 'meta' }, `הגדרת "עניין לציבור בישראל" ב-brief/importance.md. סימונים שנאספו: ${d.marks_n.important} חשוב, ${d.marks_n.not} לא חשוב.`));
    return wrap;
  }
  KH.briefScreen = briefScreen;
  const css = document.createElement('style');
  css.textContent = `
.bfwrap .bfmeta{margin:4px 2px 10px}.bfsec{margin:22px 2px 6px;font-size:18px}.bfar{margin:18px 2px 4px;font-size:16px;display:flex;align-items:center;gap:8px}
.bfn{font-size:12px;background:#eee9da;border-radius:999px;padding:1px 8px;color:#555;margin-inline-end:6px}
.bfrec p{margin:6px 0;line-height:1.55}.bftops{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.bftop{margin:0}.bftl{display:block;margin-top:8px;font-size:14px;line-height:1.4;color:inherit;text-decoration:none;cursor:pointer}
.bfev .bfh{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.bft{margin:8px 0 2px;font-size:17px;line-height:1.35}.bfs{margin:4px 0;line-height:1.55}.bfr{margin:4px 0}
.bfdots{display:inline-flex;gap:3px}.bfdots i{width:10px;height:10px;border-radius:50%;background:#ddd6c2;display:inline-block}.bfdots i.on{background:#b8860b}
.bfsrc{display:flex;flex-wrap:wrap;gap:6px 14px;margin:6px 0;font-size:13px}.bfsrc a{color:#1D6FE0}
.bfact{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}.bfmk{display:flex;gap:6px;margin-inline-start:auto}
.bfsel{min-height:44px;border-radius:10px;border:1px solid #cfc7ae;padding:0 10px;background:#fff;font:inherit}
.bfev .btn{min-height:44px}.bfm.on{background:#dff3e8;border-color:#1a7f4b}.bfm.on.bad{background:#fbe1de;border-color:#c0392b}
.bfev.sent{opacity:.72}.bffilt{margin:4px 0 8px}.bfrow{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:8px}.bfck{display:inline-flex;align-items:center;gap:6px}
.bfc{border:none;cursor:pointer;min-height:36px;font:inherit;font-size:13px}.bfc.on{background:#1b2130;color:#fff}.bfgap{margin-top:24px}
@media(max-width:640px){.bftops{grid-template-columns:1fr}.bfmk{margin-inline-start:0;width:100%}.bfmk .btn{flex:1}.bfact .btn.blue{flex:1}}`;
  document.head.append(css);

  // ================= sources screen (media map) =================
  const SF = S.sf = S.sf || { view: 'list', plat: '', arena: '', lean: '', kind: '', mincred: 0, q: '', sort: 'importance', edit: null, adding: false, newUrl: '' };
  const PL = { telegram: 'טלגרם', youtube: 'יוטיוב', x: 'X', instagram: 'אינסטגרם', tiktok: 'טיקטוק' };
  const credCls = c => c == null ? 'cx' : c >= 4 ? 'c4' : c == 3 ? 'c3' : 'c2';
  const credTxt = c => c == null ? 'לא סווג' : ['', 'אמינות נמוכה מאוד', 'אמינות נמוכה', 'אמינות בינונית', 'אמינות גבוהה', 'אמינות גבוהה מאוד'][c];
  const sact = async (op, extra) => { const r = await KH.sendAction('request', { brief: op, ...extra }, null); if (r?.ok) { SF.edit = null; SF.adding = false; SF.newUrl = ''; await KH.loadAll(); KH.render(); } return r; };

  function editBox(s, D) {
    const g = id => document.getElementById('se_' + id);
    const chk = D.arenas.map(a => h('label', { class: 'sechk' }, h('input', { type: 'checkbox', value: a, checked: (s.arenas || []).includes(a) }), ' ' + a));
    const row = (lb, el) => h('label', { class: 'serow' }, h('span', {}, lb), el);
    return h('div', { class: 'seedit' },
      row('שם', h('input', { id: 'se_name', value: s.name || '' })),
      h('div', { class: 'serow' }, h('span', {}, 'זירות'), h('div', { class: 'sechks', id: 'se_arenas' }, chk)),
      row('סוג', h('select', { id: 'se_kind' }, D.kinds.map(k => h('option', { value: k, selected: k === s.kind }, k)))),
      row('נטייה וכיוון', h('input', { id: 'se_lean', value: s.lean || '', list: 'se_leans', placeholder: 'למשל: קרוב לחמאס, קטאר, עצמאי' })),
      row('אמינות', h('select', { id: 'se_cred' }, [['', 'לא סווג'], [1, '1 - נמוכה מאוד'], [2, '2 - נמוכה'], [3, '3 - בינונית'], [4, '4 - גבוהה'], [5, '5 - גבוהה מאוד']].map(([v, l]) => h('option', { value: v, selected: String(v) === String(s.cred ?? '') }, l)))),
      row('חשיבות', h('select', { id: 'se_imp' }, [1, 2, 3, 4, 5].map(n => h('option', { value: n, selected: n === (s.importance || 3) }, n)))),
      row('סוג קהל', h('input', { id: 'se_aud', value: s.audience || '' })),
      row('נושאים (מופרדים בפסיק)', h('input', { id: 'se_top', value: (s.topics || []).join(', ') })),
      row('הערות', h('textarea', { id: 'se_notes', rows: 2 }, s.notes || '')),
      s.platform === 'telegram' ? h('label', { class: 'sechk' }, h('input', { type: 'checkbox', id: 'se_on', checked: s.on }), ' לקרוא את הערוץ בבריף היומי') : null,
      s.platform === 'youtube' ? h('label', { class: 'sechk' }, h('input', { type: 'checkbox', id: 'se_mine', checked: s.mine }), ' לכרייה (פנינים): לתמלל סרטונים חדשים ולהציע קטעים') : null,
      h('div', { class: 'bfact' }, h('button', { class: 'btn blue', disabled: S.busy, onclick: () => sact('src_edit', { id: s.id, fields: {
        name: g('name').value, kind: g('kind').value, lean: g('lean').value, cred: g('cred').value, importance: g('imp').value, audience: g('aud').value, notes: g('notes').value,
        topics: g('top').value.split(/[,،]/).map(x => x.trim()).filter(Boolean), arenas: [...g('arenas').querySelectorAll('input:checked')].map(i => i.value),
        ...(g('on') ? { on: g('on').checked } : {}), ...(g('mine') ? { mine: g('mine').checked } : {}) } }) }, 'שמור'),
        h('button', { class: 'btn ghost', onclick: () => { SF.edit = null; KH.render(); } }, 'ביטול')));
  }

  function srcCard(s, D) {
    const fol = s.followers ? fmtN(s.followers) + ' עוקבים' : '';
    return h('div', { class: 'card secard' + (s.on === false && s.platform === 'telegram' ? ' off' : '') },
      h('div', { class: 'bfh' }, h('span', { class: 'chip' }, PL[s.platform] || s.platform), h('span', { class: 'chip cred ' + credCls(s.cred) }, credTxt(s.cred)), h('span', { class: 'chip' }, 'חשיבות ' + (s.importance || '-') + '/5'),
        !s.classified ? h('span', { class: 'chip warn' }, 'ממתין לסיווג שלך') : null, s.mine ? h('span', { class: 'chip ok' }, 'לכרייה') : null, s.israeli ? h('span', { class: 'chip' }, 'בדיקת "דווח בישראל"') : null),
      h('h3', { class: 'bft' }, h('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.name || s.handle)),
      h('div', { class: 'meta' }, [s.kind, (s.arenas || []).join(', '), s.lean ? 'נטייה: ' + s.lean : '', fol, s.lang === 'ar' ? 'ערבית' : s.lang === 'he' ? 'עברית' : s.lang === 'fa' ? 'פרסית' : s.lang === 'en' ? 'אנגלית' : ''].filter(Boolean).join(' · ')),
      (s.topics || []).length || s.audience ? h('div', { class: 'meta' }, [s.audience ? 'קהל: ' + s.audience : '', (s.topics || []).join(', ')].filter(Boolean).join(' · ')) : null,
      s.rationale ? h('p', { class: 'meta serat' }, 'הערכת הסוכן: ' + s.rationale) : null, s.notes ? h('p', { class: 'meta' }, 'הערה: ' + s.notes) : null,
      SF.edit === s.id ? editBox(s, D) : (KH.canEdit() ? h('button', { class: 'btn ghost', onclick: () => { SF.edit = s.id; KH.render(); } }, s.classified ? 'עריכה' : 'סווג') : null));
  }

  function mapView(list, D) {
    const by = {};
    for (const s of list) for (const a of ((s.arenas || []).length ? s.arenas : ['לא משויך לזירה'])) ((by[a] = by[a] || {})[s.lean || 'נטייה לא ידועה'] = (by[a][s.lean || 'נטייה לא ידועה'] || [])).push(s);
    return [...D.arenas, 'לא משויך לזירה'].filter(a => by[a]).map(a => h('div', { class: 'card semap' }, h('h3', {}, a, h('span', { class: 'bfn' }, Object.values(by[a]).flat().length)),
      Object.entries(by[a]).sort((x, y) => y[1].length - x[1].length).map(([lean, ss]) => h('div', { class: 'semrow' }, h('b', {}, lean),
        h('div', { class: 'chips' }, ss.sort((x, y) => (y.cred || 0) - (x.cred || 0)).map(s => h('a', { class: 'chip secp ' + credCls(s.cred), href: s.url, target: '_blank', rel: 'noopener', title: PL[s.platform] + ' · ' + credTxt(s.cred) }, (PL[s.platform] || '')[0] + ' ' + (s.name || s.handle))))))));
  }

  function srcsScreen() {
    const D = S.srcdb;
    const wrap = h('div', { class: 'wrap bfwrap' }, KH.pageTitle('srcs', 'מפת התקשורת בעולם הערבי: ממי לוקחים מידע, כמה אפשר לסמוך עליו, ולאן הוא נוטה'));
    if (!D) { put(wrap, h('div', { class: 'card' }, 'המאגר עוד לא נטען. נסה לרענן בעוד דקה.')); return wrap; }
    const all = D.sources;
    put(wrap, h('div', { class: 'meta bfmeta' }, `${all.length} מקורות במאגר · ${all.filter(s => !s.classified).length} ממתינים לסיווג שלך. הדירוג ההתחלתי הוא הצעה של הסוכן עם נימוק, ואתה מתקן. המעקב אחרי החשבונות ב-X/אינסטגרם/טיקטוק הוא רישום בלבד (אין קריאה אוטומטית).`));
    if ((D.candidates || []).length) put(wrap, h('h3', { class: 'bfsec' }, 'מועמדים חדשים מהסריקה השבועית (' + D.candidates.length + ')'), D.candidates.map(c => h('div', { class: 'card secard' },
      h('div', { class: 'bfh' }, h('span', { class: 'chip' }, PL[c.platform] || c.platform), c.followers ? h('span', { class: 'chip' }, fmtN(c.followers) + ' עוקבים') : null, c.growth != null ? h('span', { class: 'chip ok' }, 'צמיחה ' + (c.growth > 0 ? '+' : '') + c.growth + '%') : null),
      h('h3', { class: 'bft' }, h('a', { href: c.url, target: '_blank', rel: 'noopener' }, c.name || c.handle)), h('p', { class: 'meta' }, c.rationale || ''),
      c.mentioned_by?.length ? h('p', { class: 'meta' }, 'הוזכר או הועבר מ: ' + c.mentioned_by.join(', ')) : null,
      KH.canEdit() ? h('div', { class: 'bfact' }, h('button', { class: 'btn blue', disabled: S.busy, onclick: () => sact('cand_add', { id: c.id }) }, 'הוסף למאגר'), h('button', { class: 'btn ghost', disabled: S.busy, onclick: () => sact('cand_reject', { id: c.id }) }, 'דחה')) : null)));
    const opts = (k) => [...new Set(all.map(s => s[k]).filter(Boolean))].sort();
    const sel = (lb, key, vals, fmt = x => x) => h('label', {}, lb + ' ', h('select', { class: 'bfsel', onchange: e => { SF[key] = e.target.value; KH.render(); } }, [['', 'הכול'], ...vals.map(v => [v, fmt(v)])].map(([v, l]) => h('option', { value: v, selected: SF[key] === v }, l))));
    put(wrap, h('div', { class: 'bffilt' }, h('div', { class: 'bfrow' }, h('button', { class: 'chip bfc' + (SF.view === 'list' ? ' on' : ''), onclick: () => { SF.view = 'list'; KH.render(); } }, 'רשימה'), h('button', { class: 'chip bfc' + (SF.view === 'map' ? ' on' : ''), onclick: () => { SF.view = 'map'; KH.render(); } }, 'מפה (זירה ונטייה)'),
      KH.canEdit() ? h('button', { class: 'btn ghost', onclick: () => { SF.adding = !SF.adding; KH.render(); } }, 'הוספת מקור') : null),
      SF.adding ? h('div', { class: 'card' }, h('p', { class: 'meta' }, 'הדבק קישור לערוץ טלגרם, חשבון X / אינסטגרם / טיקטוק או ערוץ יוטיוב. המערכת בודקת שהוא קיים לפני הוספה.'),
        h('input', { id: 'se_newurl', class: 'bfsel', style: 'width:100%', placeholder: 'https://t.me/...', value: SF.newUrl, oninput: e => { SF.newUrl = e.target.value; } }),
        h('div', { class: 'bfact' }, h('button', { class: 'btn blue', disabled: S.busy, onclick: () => sact('src_add', { url: SF.newUrl }) }, 'בדוק והוסף'))) : null,
      h('div', { class: 'bfrow' }, sel('פלטפורמה', 'plat', Object.keys(PL), v => PL[v]), sel('זירה', 'arena', D.arenas), sel('נטייה', 'lean', opts('lean')), sel('סוג', 'kind', D.kinds)),
      h('div', { class: 'bfrow' }, h('label', {}, 'אמינות מינימלית ', h('select', { class: 'bfsel', onchange: e => { SF.mincred = +e.target.value; KH.render(); } }, [0, 2, 3, 4, 5].map(n => h('option', { value: n, selected: SF.mincred === n }, n || 'הכול')))),
        h('label', {}, 'מיון ', h('select', { class: 'bfsel', onchange: e => { SF.sort = e.target.value; KH.render(); } }, [['importance', 'חשיבות'], ['cred', 'אמינות'], ['followers', 'עוקבים'], ['name', 'שם'], ['arena', 'זירה'], ['lean', 'נטייה']].map(([v, l]) => h('option', { value: v, selected: SF.sort === v }, l)))),
        h('input', { class: 'bfsel', placeholder: 'חיפוש', value: SF.q, oninput: e => { SF.q = e.target.value; clearTimeout(SF.qt); SF.qt = setTimeout(() => { KH.render(); const i = document.querySelector('.bfrow input[placeholder="חיפוש"]'); i && (i.focus(), i.setSelectionRange(i.value.length, i.value.length)); }, 350); } }))));
    const q = SF.q.trim().toLowerCase();
    let list = all.filter(s => (!SF.plat || s.platform === SF.plat) && (!SF.arena || (s.arenas || []).includes(SF.arena)) && (!SF.lean || s.lean === SF.lean) && (!SF.kind || s.kind === SF.kind) && (s.cred || 0) >= SF.mincred
      && (!q || [s.name, s.handle, s.lean, s.audience, (s.topics || []).join(' ')].join(' ').toLowerCase().includes(q)));
    const key = { importance: s => -(s.importance || 0), cred: s => -(s.cred || 0), followers: s => -(s.followers || 0), name: s => s.name || '', arena: s => (s.arenas || [''])[0], lean: s => s.lean || '' }[SF.sort];
    list = list.sort((x, y) => { const a = key(x), b = key(y); return a < b ? -1 : a > b ? 1 : 0; });
    put(wrap, h('div', { class: 'meta bfmeta' }, 'מוצגים ' + list.length + ' מתוך ' + all.length));
    if (!document.getElementById('se_leans')) { /* datalist for lean suggestions */ }
    put(wrap, h('datalist', { id: 'se_leans' }, opts('lean').map(l => h('option', { value: l }))));
    if (SF.view === 'map') put(wrap, mapView(list, D)); else put(wrap, list.map(s => srcCard(s, D)));
    return wrap;
  }
  KH.srcsScreen = srcsScreen;
  const css2 = document.createElement('style');
  css2.textContent = `.secard.off{opacity:.65}.secard h3 a{color:inherit;text-decoration:none}.serat{font-style:italic}.chip.cred.c4{background:#dff3e8;color:#1a7f4b}.chip.cred.c3{background:#fdf1d2;color:#8a6200}.chip.cred.c2{background:#fbe1de;color:#b3261e}.chip.cred.cx{background:#e6e6e6}
.seedit{border-top:1px solid #e3dcc6;margin-top:10px;padding-top:10px}.serow{display:flex;flex-direction:column;gap:3px;margin:8px 0;font-size:13px}.serow input,.serow select,.serow textarea{min-height:44px;border:1px solid #cfc7ae;border-radius:10px;padding:6px 10px;font:inherit;background:#fff}
.sechks{display:flex;flex-wrap:wrap;gap:4px 12px}.sechk{display:inline-flex;align-items:center;gap:5px;font-size:14px;min-height:36px}.semap h3{display:flex;gap:8px;align-items:center}.semrow{margin:10px 0}.secp{text-decoration:none;font-size:13px}.secp.c4{background:#dff3e8;color:#1a7f4b}.secp.c3{background:#fdf1d2;color:#8a6200}.secp.c2{background:#fbe1de;color:#b3261e}.secp.cx{background:#e6e6e6;color:#333}`;
  document.head.append(css2);
}
