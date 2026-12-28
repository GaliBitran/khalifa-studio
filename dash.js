// dash.js (28.12) - "דשבורד" screen, admin only (RLS: the row is is_test=true). What runs now on the Mac, the agents, and recent mails.
// Data: Supabase item '_dash', overwritten every minute by dash.py on the Mac. Updates in place; no full re-render.
export function init(KH) {
  const { S, h, ic, sb } = KH;
  const STALE_MIN = 4;
  const STATE = { run: ['רץ עכשיו', 'ok'], on: ['פועל ברקע', ''], wait: ['ממתין', ''], pause: ['מושהה', 'warn'], err: ['שגיאה', 'bad'] };
  const REQ = { done: 'ok', ans: 'ok', stuck: 'bad', gali: 'warn', appr: 'warn', part: 'warn', work: 'run', in: 'run' };
  const put = (w, ...xs) => { for (const x of xs.flat(Infinity)) if (x != null && x !== false) w.append(x); return w; };
  const minAgo = t => Math.max(0, Math.round((Date.now() - new Date(t)) / 60e3));
  const ago = m => m < 1 ? 'לפני פחות מדקה' : m < 60 ? `לפני ${m} דק׳` : m < 36 * 60 ? `לפני ${Math.round(m / 60)} שעות` : `לפני ${Math.round(m / 1440)} ימים`;
  const pad = n => String(n).padStart(2, '0'), dm = d => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}`;
  const when = s => {      // 'YYYY-MM-DD HH:MM' (Mac local time) -> 'היום 15:47'; other strings as they are
    const x = String(s || '').match(/^(~?)(\d{4})-(\d\d)-(\d\d) (\d\d:\d\d)/); if (!x) return s || '';
    const day = `${x[4]}.${x[3]}`, now = new Date();
    const lb = day === dm(now) ? 'היום' : day === dm(new Date(Date.now() - 864e5)) ? 'אתמול' : day === dm(new Date(Date.now() + 864e5)) ? 'מחר' : day;
    return (x[1] ? 'בערך ' : '') + lb + ' ' + x[5];
  };
  const tag = (t, c) => h('span', { class: 'dstag ' + (c || '') }, t);
  const row = (main, sub, side) => h('div', { class: 'dsrow' }, h('div', { class: 'dsm' }, h('b', { dir: 'auto' }, main), sub ? h('small', { dir: 'auto' }, sub) : null), side);
  const sec = (title, rows, empty) => h('section', { class: 'card dssec' }, h('h3', {}, title), rows.length ? rows : h('p', { class: 'meta' }, empty));

  function paint(box) {
    const d = S.dash;
    if (!d) { box.replaceChildren(h('div', { class: 'card' }, S.dashErr || 'טוען...')); return; }
    const age = minAgo(d.at), stale = age >= STALE_MIN;
    const body = h('div', { class: stale ? 'dsold' : '' });
    const o = d.open || {};
    const sum = [['נתקעו', o.stuck, 'bad'], ['בטיפול / נקלטו', (o.work || 0) + (o.in || 0), 'run'], ['ממתינים לח׳ליפה', o.appr, 'warn'], ['ממתינים לגלי', o.gali, 'warn']].filter(x => x[1]);
    put(body,
      sum.length ? h('div', { class: 'dssum' }, sum.map(x => tag(`${x[0]}: ${x[1]}`, x[2]))) : null,
      d.monitor_ok ? null : h('div', { class: 'dswarn' }, 'המוניטור במחשב לא עונה, ולכן רשימת הסוכנים והתהליכים חלקית.'),
      (d.failed_parts || []).length ? h('div', { class: 'dswarn' }, 'חלק מהנתונים לא נאסף בעדכון האחרון.') : null,
      sec('רץ עכשיו', (d.running || []).map(r => row(r.what, r.item, h('span', { class: 'meta' }, 'התחיל ' + when(r.since)))), stale ? 'לא ידוע - הנתונים ישנים.' : 'שום דבר לא רץ כרגע.'),
      sec('מיילים ובקשות אחרונים', (d.requests || []).slice(0, 12).map(r => row(r.title, [r.type, 'התקבל ' + when(r.received), r.receipt ? 'נשלח אישור קבלה' : ''].filter(Boolean).join(' · '), tag(r.label, REQ[r.st]))), 'אין בקשות להצגה.'),
      sec('סוכנים ואוטומציות', [...(d.agents || [])].sort((a, b) => (b.state === 'err') - (a.state === 'err') || (b.state === 'run') - (a.state === 'run')).map(a => {
        const st = STATE[a.state] || [a.state, ''];
        const times = [a.last ? 'פעילות אחרונה: ' + when(a.last) : '', a.next ? 'הבאה: ' + when(a.next) : ''].filter(Boolean).join(' · ');
        return row(a.name, [a.note, a.desc, times].filter(Boolean).join(' · '), tag(st[0], st[1]));
      }), 'אין נתונים על סוכנים.'));
    box.replaceChildren(...[
      stale ? h('div', { class: 'dsstale', role: 'alert' }, h('b', {}, `הנתונים לא עדכניים - העדכון האחרון ${ago(age)}`), h('span', {}, 'כנראה המחשב כבוי, ישן או תקוע. מה שמוצג כאן הוא המצב של אז, לא של עכשיו.')) : h('div', { class: 'dsfresh' }, `עודכן ${ago(age)} · מתעדכן כל דקה`),
      S.dashErr ? h('div', { class: 'dswarn' }, S.dashErr) : null, body].filter(Boolean));
  }
  async function pull() {
    try {
      const { data, error } = await sb.from('items').select('data').eq('id', '_dash').maybeSingle();
      if (error) throw error;
      if (data) { S.dash = data.data; S.dashErr = null; } else { S.dash = null; S.dashErr = 'אין נתונים להצגה.'; }
    } catch (e) { S.dashErr = 'לא הצלחתי לטעון מהשרת. מנסה שוב.'; }
  }
  let timer = null;
  function dashScreen() {
    const box = h('div', {});
    const wrap = h('div', { class: 'wrap' }, KH.pageTitle('dash', 'מה קורה עכשיו במחשב של הסטודיו: סוכנים, תהליכים ומיילים. אזור של גלי בלבד.'), box);
    const tick = async () => { if (!document.hidden || !S.dash) await pull(); paint(box); };
    clearInterval(timer); paint(box); tick();
    timer = setInterval(() => { if (!document.body.contains(box)) { clearInterval(timer); return; } tick(); }, 20000);
    return wrap;
  }
  KH.dashScreen = dashScreen;
  const css = document.createElement('style');
  css.textContent = `.dssec{margin:12px 0}.dssec h3{margin:0 0 6px}.dsrow{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:9px 0;border-top:1px solid var(--line)}.dsm{min-width:0;display:flex;flex-direction:column;overflow-wrap:anywhere}.dsm small{color:var(--ink2);font-size:13px}
.dstag{flex:none;font-size:13px;padding:3px 10px;border-radius:999px;border:1px solid var(--line);white-space:nowrap}.dstag.ok{background:#dff3e8;color:#1a7f4b;border-color:#bfe5d0}.dstag.bad{background:#fbe1de;color:#b3261e;border-color:#f2c3be}.dstag.warn{background:#fdf1d2;color:#8a6200;border-color:#f0dca0}.dstag.run{background:#e3edfb;color:#1d4f9e;border-color:#c5d8f3}
.dssum{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.dsfresh{font-size:13px;color:var(--ink2);margin:8px 0}.dsstale{background:#b3261e;color:#fff;border-radius:var(--r);padding:14px 16px;margin:10px 0;display:flex;flex-direction:column;gap:4px}.dsstale b{font-size:18px}.dswarn{background:#fdf1d2;color:#8a6200;border-radius:10px;padding:8px 12px;margin:8px 0}.dsold{opacity:.5}
@media (max-width:420px){.dsrow{align-items:flex-start}}
@media (min-width:1001px){.menu:has(.mg-gali .mi:nth-child(7)) .mg-kh{flex:6 1 220px}.menu:has(.mg-gali .mi:nth-child(7)) .mg-gali{flex:7 1 380px}.menu:has(.mg-gali .mi:nth-child(7)) .mi{flex-basis:58px;min-width:58px}}`;
  document.head.append(css);
  if (S.me && S.view === 'dash') KH.render();
}
