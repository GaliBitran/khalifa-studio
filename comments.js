// comments.js (20.12) - "תגובות" screen: comments on his videos that need HIS attention (negative / sensitive / questions), each with a suggested reply
// he can approve as-is, edit, or dismiss; plus what was answered automatically. Data: Supabase item '_comments' (written by the Mac worker). Actions: KH.sendAction('request', {cmt: ...}).
export function init(KH) {
  const { S, h, ic } = KH;
  const NET = { youtube: 'יוטיוב', facebook: 'פייסבוק', instagram: 'אינסטגרם', tiktok: 'טיקטוק', x: 'X', twitter: 'X' };
  const CAT = { question: 'שאלה אליך', negative: 'ביקורת / חילוקי דעות', sensitive: 'נושא רגיש', positive: 'חיובית (ודאות נמוכה)' };
  const ST = S.cm = S.cm || { edits: {} };
  const put = (w, ...xs) => { for (const x of xs.flat(Infinity)) if (x != null) w.append(x); return w; };
  async function act(op, c) {
    const text = (document.getElementById('cm_' + c.key) || {}).value ?? c.draft;
    const r = await KH.sendAction('request', { cmt: op, key: c.key, text }, null);
    if (r?.ok) { await KH.loadAll(); KH.render(); }
  }
  function card(c) {
    return h('div', { class: 'card cmcard' },
      h('div', { class: 'bfh' }, h('span', { class: 'chip' }, NET[c.net] || c.net), h('span', { class: 'chip' }, c.channel || ''), h('span', { class: 'chip warn' }, CAT[c.cat] || c.cat)),
      h('p', { class: 'meta' }, h('a', { href: c.url || c.video_url, target: '_blank', rel: 'noopener' }, c.video_title || 'לסרטון'), ' · ', c.author, ' · ', c.seen),
      h('blockquote', { class: 'cmq', dir: 'auto' }, c.text),
      c.why ? h('p', { class: 'meta' }, 'למה זה אצלך: ' + c.why) : null,
      KH.canEdit() ? [h('label', { class: 'meta', for: 'cm_' + c.key }, 'התשובה המוצעת (אפשר לערוך):'),
        h('textarea', { id: 'cm_' + c.key, class: 'cmta', dir: 'auto', rows: 3, maxlength: 500 }, c.draft || ''),
        h('div', { class: 'bfact' }, h('button', { class: 'btn blue', disabled: S.busy, onclick: () => act('send', c) }, 'אשר ושלח תשובה'),
          h('button', { class: 'btn ghost', disabled: S.busy, onclick: () => act('dismiss', c) }, 'לא להשיב / טופל'))] : h('p', { class: 'meta' }, 'האישור באחריות ח׳ליפה.'));
  }
  const mini = (c, extra) => h('div', { class: 'card cmmini' }, h('div', { class: 'meta' }, (NET[c.net] || c.net) + ' · ' + c.author + ' · ' + (c.sent_at || c.seen || '')),
    h('div', { dir: 'auto' }, c.text), c.draft ? h('div', { class: 'cmrep', dir: 'auto' }, 'התשובה: ' + c.draft) : null, extra);
  function cmtsScreen() {
    const d = S.cmts;
    const wrap = h('div', { class: 'wrap' }, KH.pageTitle('cmts', 'תגובות שדורשות אותך. תגובות חיובית פשוטות נענות לבד.'));
    if (!d) { put(wrap, h('div', { class: 'card' }, 'המחשב המבצע עוד לא טען את התגובות. נסו לרענן בעוד דקה.')); return wrap; }
    const off = Object.values(d.sources || {}).filter(x => !x.ok);
    if (!d.live) put(wrap, h('div', { class: 'card' }, 'הסוכן במצב בדיקה: עדיין לא שולח תשובות.'));
    if (d.paused) put(wrap, h('div', { class: 'card' }, 'הסוכן מושהה.'));
    if (off.length) put(wrap, h('div', { class: 'card' }, off.map(x => h('div', { class: 'meta' }, x.note))));
    put(wrap, h('h3', {}, 'ממתינות לך (' + d.open.length + ')'), d.open.length ? d.open.map(card) : h('div', { class: 'card' }, 'אין תגובות שממתינות לך.'));
    if (d.waiting.length) put(wrap, h('h3', {}, 'אושרו וממתינות לשליחה (' + d.waiting.length + ')'), d.waiting.map(c => mini(c, h('div', { class: 'meta' }, c.note || ''))));
    if (d.auto.length) put(wrap, h('details', { class: 'card' }, h('summary', {}, 'נענו אוטומטית (' + d.auto.length + ')'), d.auto.map(c => mini(c))));
    if (d.done.length) put(wrap, h('details', { class: 'card' }, h('summary', {}, 'טופלו (' + d.done.length + ')'), d.done.map(c => mini(c))));
    put(wrap, h('p', { class: 'meta' }, 'ריצה אחרונה: ' + (d.last_run || '-') + ' · נשלחו היום: ' + d.today_sent));
    return wrap;
  }
  KH.cmtsScreen = cmtsScreen;
  const css = document.createElement('style');
  css.textContent = `.cmq{margin:8px 0;padding:8px 12px;border-inline-start:3px solid #d8cfb4;background:#faf6e9}.cmta{width:100%;box-sizing:border-box;font:inherit;padding:8px;border:1px solid #d8cfb4;border-radius:8px;margin:4px 0}.cmmini{margin:6px 0;font-size:14px}.cmrep{color:#1a7f4b;margin-top:4px}`;
  document.head.append(css);
}
