// editor.js (09.12) - caption editor screen for the Khalifa approval site. ES module, loaded on demand by index.html (dynamic import).
// Self-contained: own CSS, own DOM, no dependency on the page's state. The page passes live data + callbacks (see mountEditor).
// Built for long videos (30 min = ~600 captions): the list is plain light divs (a textarea exists only in the one row being edited),
// rows use content-visibility:auto, the video streams (preload=metadata, HTTP range) and its signed URL is renewed before it expires.
const CSS = `
#edRoot{position:fixed;inset:0;z-index:50;background:var(--paper,#f5f1e8);display:flex;flex-direction:column;height:100dvh;font-family:Heebo,system-ui,sans-serif;color:var(--ink,#14171c)}
#edRoot *{box-sizing:border-box}
.ed-top{display:flex;align-items:center;gap:8px;padding:8px 12px;background:var(--ink,#14171c);color:#fff;flex:none}
.ed-top h2{flex:1;min-width:0;font-size:17px;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700}
.ed-top button{border:1px solid #ffffff55;background:none;color:#fff;border-radius:999px;padding:7px 14px;font-weight:700;cursor:pointer;min-height:40px}
.ed-top button.save{background:#1677c7;border-color:#1677c7}
.ed-top button:disabled{opacity:.45;cursor:not-allowed}
.ed-stat{flex:none;padding:6px 12px;font-size:14px;background:#fff8e1;border-bottom:1px solid #f1cf9a;display:none}
.ed-stat.on{display:block}.ed-stat.ok{background:#dff3e8;border-color:#a9dcc0}.ed-stat.bad{background:#fbe1de;border-color:#efb2ab}
.ed-main{flex:1;min-height:0;display:grid;grid-template-columns:minmax(300px,44%) 1fr;gap:0}
.ed-play{display:flex;flex-direction:column;gap:8px;padding:10px 12px;overflow:auto;border-inline-end:1px solid var(--line,#ded7c6)}
.ed-vwrap{background:#000;border-radius:12px;overflow:hidden;display:flex;justify-content:center}
.ed-vwrap video{width:100%;max-height:52vh;background:#000;display:block}
.ed-seek{display:flex;align-items:center;gap:8px;direction:ltr}
.ed-seek input{flex:1;height:32px;accent-color:#1677c7}
.ed-seek span{font-size:13px;color:var(--ink2,#4b5563);min-width:46px;text-align:center;font-variant-numeric:tabular-nums}
.ed-ctl{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center}
.ed-ctl button,.ed-spd button{border:1px solid var(--line,#ded7c6);background:var(--card,#fffdf8);border-radius:10px;padding:8px 10px;min-height:44px;min-width:46px;font-weight:700;cursor:pointer;font-size:14px}
.ed-ctl button.pp{background:var(--ink,#14171c);color:#fff;min-width:84px}
.ed-ctl button.on,.ed-spd button.on{background:#1677c7;color:#fff;border-color:#1677c7}
.ed-spd{display:flex;gap:5px;justify-content:center;flex-wrap:wrap;align-items:center}
.ed-spd b{font-size:13px;color:var(--ink2,#4b5563);font-weight:500}
.ed-opts{display:flex;gap:12px;flex-wrap:wrap;justify-content:center;font-size:13px;color:var(--ink2,#4b5563)}
.ed-opts label{display:flex;gap:5px;align-items:center;margin:0;font-weight:400;cursor:pointer}
.ed-help{font-size:13px;color:var(--ink2,#4b5563);background:var(--card,#fffdf8);border:1px solid var(--line,#ded7c6);border-radius:10px;padding:8px 12px;display:none;line-height:1.8}
.ed-help.on{display:block}.ed-help kbd{background:#eee8d8;border-radius:5px;padding:0 6px;font-family:inherit;font-weight:700}
.ed-side{display:flex;flex-direction:column;min-height:0;min-width:0}
.ed-tools{display:flex;gap:6px;padding:8px 12px;flex:none;align-items:center;flex-wrap:wrap;border-bottom:1px solid var(--line,#ded7c6)}
.ed-tools input{flex:1;min-width:120px;border:1px solid var(--line,#ded7c6);border-radius:10px;padding:8px 10px;background:#fff;min-height:40px}
.ed-tools button{border:1px solid var(--line,#ded7c6);background:var(--card,#fffdf8);border-radius:10px;padding:6px 10px;min-height:40px;cursor:pointer;font-weight:700}
.ed-tools .cnt{font-size:13px;color:var(--ink2,#4b5563)}
.ed-list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:6px 10px 40vh;-webkit-overflow-scrolling:touch}
.er{display:flex;gap:10px;padding:8px 8px;border-radius:10px;border:1px solid transparent;border-bottom-color:var(--line,#ded7c6);content-visibility:auto;contain-intrinsic-size:auto 86px;cursor:pointer}
.er.act{background:var(--blue-soft,#e3f1fc);border-color:#1677c7}
.er.chg .er-he,.er.chg .er-ar{background:var(--changed,#fff3c4)}
.er.hit{outline:2px solid #f0a030}
.er-t{flex:none;align-self:flex-start;border:none;background:none;color:#1677c7;font-weight:700;font-size:13px;direction:ltr;min-width:48px;padding:6px 0;cursor:pointer;font-variant-numeric:tabular-nums}
.er-n{display:block;font-size:11px;color:#8a8f98;font-weight:400}
.er-b{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.er-he,.er-ar{border-radius:8px;padding:5px 8px;white-space:pre-wrap;word-break:break-word;min-height:32px}
.er-he{font-size:15px;color:#3b4350}
.er-ar{font-family:"Noto Naskh Arabic",serif;font-size:19px;line-height:1.7;direction:rtl}
.er-he:empty:before,.er-ar:empty:before{content:'(ריק)';color:#aaa}
.er textarea{width:100%;display:block;border:2px solid #1677c7;border-radius:8px;padding:5px 8px;font:inherit;background:#fff;resize:none;overflow:hidden;line-height:inherit}
.er-ar textarea,.er-ar.ed textarea{font-family:"Noto Naskh Arabic",serif;font-size:19px;line-height:1.7}
.er-head .er-he{font-weight:700}
.ed-empty{padding:30px;text-align:center;color:var(--ink2,#4b5563)}
.ed-ro .er-he,.ed-ro .er-ar{cursor:default}
@media(max-width:820px){
 .ed-main{grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr)}
 .ed-play{border-inline-end:none;border-bottom:1px solid var(--line,#ded7c6);padding:8px 10px;gap:6px;overflow:visible}
 .ed-vwrap video{max-height:30vh}
 .ed-ctl button{min-width:42px;padding:6px 6px}
 .ed-help{display:none!important}
 .ed-typing .ed-vwrap video{max-height:14vh}
 .ed-typing .ed-ctl,.ed-typing .ed-spd,.ed-typing .ed-opts{display:none}
 .ed-list{padding-bottom:30vh}
}`;

const CSS_FX = `
.ed-fx{margin-top:10px;padding:10px;border:1px solid #d9cfb8;border-radius:10px;background:#fbf8f0;font-size:14px}
.ed-fx h3{margin:0 0 6px;font-size:14px}
.ed-fx .fxr{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:4px 0}
.ed-fx input[type=number]{width:74px;min-height:40px;padding:4px 6px;border:1px solid #c9bfa6;border-radius:8px;font:inherit}
.ed-fx select{min-height:40px;border:1px solid #c9bfa6;border-radius:8px;font:inherit;padding:0 6px}
.ed-fx button{min-height:40px;padding:0 10px;border:1px solid #c9bfa6;border-radius:8px;background:#fff;font:inherit;cursor:pointer}
.ed-fx .fxi{display:flex;gap:8px;align-items:center;justify-content:space-between;padding:4px 0;border-top:1px dashed #e0d7c0}
.ed-fx .fxi.new{background:#eef6ff}
.ed-fx .fxi span{flex:1}
`;
const fmt = (s) => { s = Math.max(0, s || 0); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = Math.floor(s % 60); return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

/**
 * o = { id, title, caps:[{s,e,he,ar}] (live, edited in place), orig:[{he,ar}], pk:boolean (he stored raw instead of ' // ' joined),
 *       head:{he:[lines], ar:''}|null (live) , origHead:{he:[],ar:''}, ro:boolean, videoUrl, refreshUrl():Promise<string>,
 *       onChange(), onSave():Promise, onClose() }
 * returns { setStatus(text, kind), setVideo(url), reload({caps, orig, head, origHead}), destroy(), changedCount() }
 */
export function mountEditor(root, o) {
  if (!document.getElementById('edCss')) { const st = document.createElement('style'); st.id = 'edCss'; st.textContent = CSS + CSS_FX; document.head.appendChild(st); }
  root.id = 'edRoot'; root.replaceChildren(); root.classList.toggle('ed-ro', !!o.ro);
  const prevOverflow = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';
  let es = !!o.endSlide, origEs = !!o.origEndSlide, fx = o.audioFx || [], origFx = (o.origAudioFx || []).map((x) => JSON.stringify(x)), caps = o.caps, orig = o.orig || [], head = o.head, origHead = o.origHead || { he: [], ar: '' };
  const st = { follow: true, active: -1, loop: false, loopIdx: -1, pauseType: true, editing: null, userScrollUntil: 0, hits: [], hitPos: -1, saving: false, raf: 0, saveBusy: false };
  const he2e = (c) => o.pk ? (c.he || '') : (c.he || '').replace(/ \/\/ /g, '\n');
  const e2he = (v) => o.pk ? v : v.split('\n').map((x) => x.trim()).filter(Boolean).join(' // ');
  const e2ar = (v) => o.pk ? v : v.replace(/\s*\n\s*/g, ' ').trim();

  // ---------- skeleton ----------
  const top = el('div', 'ed-top');
  const back = el('button', '', '→ חזרה לאישור'); back.onclick = () => close();
  const title = el('h2', '', o.title || o.id);
  const chg = el('button', '', ''); chg.title = 'קפיצה לשורה ששונתה הבאה'; chg.onclick = () => jumpChanged(1);
  const help = el('button', '', '?'); help.title = 'קיצורי מקלדת'; help.style.minWidth = '40px';
  const save = el('button', 'save', 'שמור ובנה מחדש'); save.onclick = () => doSave();
  top.append(back, title, chg, help, ...(o.ro ? [] : [save]));
  const stat = el('div', 'ed-stat');
  const main = el('div', 'ed-main');
  const play = el('div', 'ed-play');
  const vwrap = el('div', 'ed-vwrap'); const v = document.createElement('video'); v.playsInline = true; v.preload = 'metadata'; v.controls = false; v.setAttribute('playsinline', '');
  vwrap.append(v);
  const seekRow = el('div', 'ed-seek'); const tCur = el('span', '', '0:00'); const rng = document.createElement('input'); rng.type = 'range'; rng.min = 0; rng.max = 1; rng.step = 0.1; rng.value = 0; const tDur = el('span', '', '0:00'); seekRow.append(tCur, rng, tDur);
  const ctl = el('div', 'ed-ctl');
  const mkb = (txt, tip, fn, cls) => { const b = el('button', cls || '', txt); b.title = tip; b.onclick = fn; return b; };
  const pp = mkb('▶ נגן', 'רווח / K', () => toggle(), 'pp');
  ctl.append(mkb('⏪10', 'אחורה 10 שנ׳ (J)', () => skip(-10)), mkb('5◀', 'אחורה 5 שנ׳ (←)', () => skip(-5)), pp, mkb('▶5', 'קדימה 5 שנ׳ (→)', () => skip(5)), mkb('10⏩', 'קדימה 10 שנ׳ (L)', () => skip(10)),
    mkb('↑ שורה', 'שורה קודמת (↑)', () => stepCap(-1)), mkb('שורה ↓', 'שורה הבאה (↓)', () => stepCap(1)));
  const spd = el('div', 'ed-spd'); spd.append(el('b', '', 'מהירות:'));
  const SP = [0.5, 0.75, 1, 1.25, 1.5, 2], spBtns = [];
  const setSpeed = (x) => { v.playbackRate = x; spBtns.forEach((b, i) => b.classList.toggle('on', SP[i] === x)); };
  SP.forEach((x) => { const b = mkb(x + 'x', 'מהירות ' + x, () => setSpeed(x)); spBtns.push(b); spd.append(b); });
  const opts = el('div', 'ed-opts');
  const mkc = (lbl, init, fn) => { const l = el('label'); const c = document.createElement('input'); c.type = 'checkbox'; c.checked = init; c.onchange = () => fn(c.checked); l.append(c, lbl); return l; };
  const loopBtn = mkc('חזור על השורה', false, (on) => { st.loop = on; st.loopIdx = on ? Math.max(0, st.active) : -1; });
  opts.append(mkc('עקוב אחרי הניגון', true, (on) => { st.follow = on; if (on) followActive(true); }), mkc('עצור ניגון כשמקלידים', true, (on) => { st.pauseType = on; }), loopBtn);
  const helpBox = el('div', 'ed-help'); helpBox.innerHTML = '<kbd>רווח</kbd> / <kbd>K</kbd> ניגון · <kbd>←</kbd> <kbd>→</kbd> 5 שנ׳ (עם Shift: שנייה) · <kbd>J</kbd> <kbd>L</kbd> 10 שנ׳ · <kbd>↑</kbd> <kbd>↓</kbd> שורה קודמת/הבאה · <kbd>[</kbd> <kbd>]</kbd> מהירות · <kbd>E</kbd> עריכת השורה הנוכחית (ערבית) · בתוך שורה: <kbd>Enter</kbd> לשורה הבאה, <kbd>Shift+Enter</kbd> ירידת שורה, <kbd>Esc</kbd> יציאה, <kbd>Ctrl/⌘+S</kbd> שמירה';
  help.onclick = () => helpBox.classList.toggle('on');
  let fxRedraw = null;

  // ---------- audio tool (09.12): mute / lower a marked range; applied on rebuild, live-previewed here for new ranges ----------
  const fxBox = el('div', 'ed-fx');
  if ((o.audioFx || o.endSlideOk) && !o.ro) {
    fxBox.append(el('h3', '', 'כלי אודיו: השתקה או הנמכה בטווח'));
    const r1 = el('div', 'fxr'); const nS = document.createElement('input'), nE = document.createElement('input');
    for (const n of [nS, nE]) { n.type = 'number'; n.step = '0.1'; n.min = '0'; n.inputMode = 'decimal'; }
    const setHere = (n) => { n.value = (Math.round(v.currentTime * 10) / 10).toString(); };
    r1.append(el('span', '', 'מ-'), nS, mkb('לנקודה הנוכחית', 'קח את הזמן מהנגן', () => setHere(nS)), el('span', '', 'עד'), nE, mkb('לנקודה הנוכחית', 'קח את הזמן מהנגן', () => setHere(nE)));
    const r2 = el('div', 'fxr'); const mode = document.createElement('select');
    for (const [k, t] of [['mute', 'השתק'], ['gain', 'הנמך']]) { const op = document.createElement('option'); op.value = k; op.textContent = t; mode.append(op); }
    const db = document.createElement('input'); db.type = 'number'; db.value = '-12'; db.step = '1'; db.min = '-40'; db.max = '12';
    const dbl = el('span', '', 'דציבל'); mode.onchange = () => { db.style.display = dbl.style.display = mode.value === 'gain' ? '' : 'none'; }; db.style.display = dbl.style.display = 'none';
    const add = mkb('הוסף טווח', '', () => {
      const a = parseFloat(nS.value), b = parseFloat(nE.value), dur = v.duration || 1e9;
      if (!(a >= 0) || !(b > a) || b > dur + 0.5) { setStatus('טווח לא תקין: ההתחלה חייבת להיות לפני הסוף ובתוך הסרטון.', 'bad'); return; }
      const f = { s: Math.round(a * 100) / 100, e: Math.round(b * 100) / 100, mode: mode.value }; if (mode.value === 'gain') f.db = Math.max(-40, Math.min(12, parseFloat(db.value) || -12));
      fx.push(f); fx.sort((x, y) => x.s - y.s); setStatus('', ''); drawFx(); updTop(); o.onChange && o.onChange();
    });
    r2.append(mode, dbl, db, add);
    const lst = el('div', 'fxl');
    const drawFx = () => {
      lst.replaceChildren();
      fx.forEach((f, i) => {
        const row = el('div', 'fxi'); const isNew = !origFx.includes(JSON.stringify(f)); row.classList.toggle('new', isNew);
        row.append(el('span', '', fmt(f.s) + ' - ' + fmt(f.e) + ' · ' + (f.mode === 'mute' ? 'השתקה' : 'הנמכה ' + f.db + 'dB') + (isNew ? ' (חדש, יחול בבנייה)' : ' (כבר בסרטון)')),
          mkb('▶', 'נגן את הטווח', () => { seekTo(Math.max(0, f.s - 1)); v.play().catch(() => { }); }), mkb('מחק', 'מחק את הטווח', () => { fx.splice(i, 1); drawFx(); updTop(); o.onChange && o.onChange(); }));
        lst.append(row);
      });
      if (!fx.length) lst.append(el('div', '', 'אין טווחי אודיו. טווחים שנשמרו כבר מוטמעים בסרטון שרואים כאן.'));
    };
    fxBox.append(r1, r2, lst); drawFx();
    if (o.endSlideOk) { const lb = el('label'); lb.style.cssText = 'display:flex;gap:8px;align-items:center;margin-top:8px;border-top:1px dashed #e0d7c0;padding-top:8px'; const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = es; cb.onchange = () => { es = cb.checked; if (o.onEndSlide) o.onEndSlide(es); updTop(); o.onChange && o.onChange(); }; lb.append(cb, 'שקופית סיום (מבזק): לוגואים וכינויים ברשתות, כ-2.6 שניות בסוף'); fxBox.append(lb); }
    fxRedraw = drawFx;
  }
  play.append(vwrap, seekRow, ctl, spd, opts, ...((o.audioFx || o.endSlideOk) && !o.ro ? [fxBox] : []), helpBox);

  const side = el('div', 'ed-side'); const tools = el('div', 'ed-tools');
  const q = document.createElement('input'); q.type = 'text'; q.placeholder = 'חיפוש בכתוביות (עברית / ערבית)';
  const qc = el('span', 'cnt'); const qp = mkb('▲', 'תוצאה קודמת', () => hit(-1)), qn = mkb('▼', 'תוצאה הבאה', () => hit(1));
  tools.append(q, qp, qn, qc);
  const list = el('div', 'ed-list'); list.setAttribute('role', 'list');
  side.append(tools, list); main.append(play, side); root.append(top, stat, main);

  // ---------- rows ----------
  const rows = []; let headRow = null;
  const changedCap = (i) => { const c = caps[i], g = orig[i] || {}; return (c.he || '') !== (g.he || '') || (c.ar || '') !== (g.ar || ''); };
  const headChanged = () => !!head && ((head.he || []).join('|') !== (origHead.he || []).join('|') || (head.ar || '') !== (origHead.ar || ''));
  const fxChanged = () => fx.length !== origFx.length || fx.some((x, i) => JSON.stringify(x) !== origFx[i]);
  const changedCount = () => { let n = 0; for (let i = 0; i < caps.length; i++) if (changedCap(i)) n++; return n + (headChanged() ? 1 : 0) + (o.audioFx && fxChanged() ? 1 : 0) + (o.endSlideOk && es !== origEs ? 1 : 0); };
  function updTop() { const n = changedCount(); chg.textContent = n ? 'שונו: ' + n : 'לא שונה'; chg.disabled = !n; save.disabled = o.ro || st.saveBusy || !n; }
  function mkRow(i) {
    const c = caps[i]; const r = el('div', 'er'); r.dataset.i = i; r.setAttribute('role', 'listitem');
    const t = el('button', 'er-t'); t.append(document.createTextNode(fmt(c.s)), el('span', 'er-n', '#' + (i + 1))); t.title = 'קפיצה לשורה והפעלה';
    t.onclick = (e) => { e.stopPropagation(); seekTo(c.s + 0.01); v.play().catch(() => { }); };
    const b = el('div', 'er-b'); const he = el('div', 'er-he'); he.textContent = he2e(c); he.dataset.k = 'he'; const ar = el('div', 'er-ar'); ar.textContent = c.ar || ''; ar.dataset.k = 'ar'; ar.lang = 'ar'; ar.dir = 'rtl';
    b.append(he, ar); r.append(t, b); r.classList.toggle('chg', changedCap(i));
    r.onclick = (e) => { const k = e.target.closest && e.target.closest('[data-k]'); seekTo(c.s + 0.01); if (k && !o.ro) startEdit(i, k.dataset.k); };
    return r;
  }
  function mkHead() {
    const r = el('div', 'er er-head'); const t = el('button', 'er-t', 'כותרת'); t.onclick = (e) => { e.stopPropagation(); seekTo(0.01); };
    const b = el('div', 'er-b'); const he = el('div', 'er-he'); he.textContent = (head.he || []).join('\n'); he.dataset.k = 'hhe'; const ar = el('div', 'er-ar'); ar.textContent = head.ar || ''; ar.dataset.k = 'har'; ar.lang = 'ar'; ar.dir = 'rtl';
    b.append(he, ar); r.append(t, b); r.classList.toggle('chg', headChanged());
    r.onclick = (e) => { const k = e.target.closest && e.target.closest('[data-k]'); if (k && !o.ro) startEdit(-1, k.dataset.k); };
    return r;
  }
  function build() {
    list.replaceChildren(); rows.length = 0; headRow = null;
    if (head && ((head.he || []).length || head.ar)) { headRow = mkHead(); list.append(headRow); }
    if (!caps.length) { list.append(el('div', 'ed-empty', 'אין כתוביות בקטע הזה.')); }
    const fr = document.createDocumentFragment();
    for (let i = 0; i < caps.length; i++) { const r = mkRow(i); rows.push(r); fr.append(r); }
    list.append(fr); updTop();
  }
  build();

  // ---------- in-row editing (one textarea at a time) ----------
  function grow(ta) { ta.style.height = 'auto'; ta.style.height = (ta.scrollHeight + 2) + 'px'; }
  function startEdit(i, k) {
    if (o.ro) return;
    if (st.editing) stopEdit();
    const isHead = i < 0, row = isHead ? headRow : rows[i]; if (!row) return;
    const box = row.querySelector(`[data-k="${k}"]`); if (!box) return;
    const ta = document.createElement('textarea'); ta.rows = 1; ta.dir = k.endsWith('ar') ? 'rtl' : 'rtl'; if (k.endsWith('ar')) ta.lang = 'ar';
    ta.value = isHead ? (k === 'hhe' ? (head.he || []).join('\n') : (head.ar || '')) : (k === 'he' ? he2e(caps[i]) : (caps[i].ar || ''));
    box.textContent = ''; box.append(ta); st.editing = { i, k, ta, box }; root.classList.add('ed-typing');
    grow(ta); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
    let typed = false;
    ta.addEventListener('input', () => {
      if (!typed) { typed = true; if (st.pauseType && !v.paused) v.pause(); }
      const val = ta.value;
      if (isHead) { if (k === 'hhe') head.he = val.split('\n').map((x) => x.trim()).filter(Boolean); else head.ar = val.trim(); row.classList.toggle('chg', headChanged()); }
      else { if (k === 'he') caps[i].he = e2he(val); else caps[i].ar = e2ar(val); row.classList.toggle('chg', changedCap(i)); }
      grow(ta); updTop(); o.onChange && o.onChange();
    });
    ta.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.code === 'KeyS') { e.preventDefault(); doSave(); return; }
      if (e.key === 'Escape') { e.preventDefault(); stopEdit(); return; }
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); const n = isHead ? 0 : i + 1; stopEdit(); if (n < caps.length) { seekTo(caps[n].s + 0.01); startEdit(n, k === 'hhe' ? 'he' : (k === 'har' ? 'ar' : k)); scrollToRow(n, true); } return; }
      if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); const n = i + (e.key === 'ArrowDown' ? 1 : -1); if (n >= 0 && n < caps.length) { stopEdit(); seekTo(caps[n].s + 0.01); startEdit(n, k); scrollToRow(n, true); } }
    });
    ta.addEventListener('blur', () => { setTimeout(() => { if (st.editing && st.editing.ta === ta) stopEdit(); }, 0); });
  }
  function stopEdit() {
    const ed = st.editing; if (!ed) return; st.editing = null; root.classList.remove('ed-typing');
    const { i, k, box } = ed;
    if (i < 0) box.textContent = k === 'hhe' ? (head.he || []).join('\n') : (head.ar || '');
    else box.textContent = k === 'he' ? he2e(caps[i]) : (caps[i].ar || '');
  }

  // ---------- player ----------
  const dur = () => (isFinite(v.duration) ? v.duration : 0);
  function seekTo(t) { const d = dur(); v.currentTime = Math.max(0, d ? Math.min(d - 0.05, t) : t); tick(true); }
  function skip(d) { seekTo(v.currentTime + d); }
  function toggle() { if (v.paused) v.play().catch(() => { }); else v.pause(); }
  function findActive(t) { let lo = 0, hi = caps.length - 1, a = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (caps[m].s <= t + 0.03) { a = m; lo = m + 1; } else hi = m - 1; } return a; }
  function stepCap(d) { const cur = findActive(v.currentTime - (d < 0 ? 0.6 : 0)); const n = Math.max(0, Math.min(caps.length - 1, (d < 0 ? (caps[cur] && v.currentTime - caps[cur].s > 0.7 ? cur : cur - 1) : cur + 1))); if (caps[n]) { seekTo(caps[n].s + 0.01); scrollToRow(n, true); } }
  function scrollToRow(i, force) {
    const r = rows[i]; if (!r) return; const lr = list.getBoundingClientRect(), rr = r.getBoundingClientRect();
    const inView = rr.top >= lr.top + lr.height * 0.12 && rr.bottom <= lr.bottom - lr.height * 0.25;
    if (inView && !force) return;
    list.scrollTo({ top: list.scrollTop + (rr.top - lr.top) - (lr.height * 0.35 - rr.height / 2), behavior: 'auto' });
  }
  function followActive(force) { if (st.active >= 0 && !st.editing && (st.follow || force) && (force || Date.now() > st.userScrollUntil)) scrollToRow(st.active, force); }
  function setActive(i) {
    if (i === st.active) return; if (rows[st.active]) rows[st.active].classList.remove('act'); st.active = i; if (rows[i]) rows[i].classList.add('act'); followActive(false);
  }
  let lastUi = 0;
  function tick(force) {
    const t = v.currentTime, now = performance.now();
    if (st.loop && st.loopIdx >= 0 && caps[st.loopIdx] && !v.paused && t >= caps[st.loopIdx].e + 0.15) { v.currentTime = caps[st.loopIdx].s + 0.01; return; }
    setActive(st.loop && st.loopIdx >= 0 ? st.loopIdx : findActive(t));
    if (fx.length) { let vol = 1; for (const f of fx) if (t >= f.s && t < f.e && !origFx.includes(JSON.stringify(f))) vol = Math.min(vol, f.mode === 'mute' ? 0 : Math.pow(10, (f.db || -12) / 20)); if (v.volume !== vol) v.volume = vol; }
    if (force || now - lastUi > 120) { lastUi = now; tCur.textContent = fmt(t); if (!rng._drag) rng.value = t; }
  }
  const loop = () => { tick(); if (!v.paused) st.raf = requestAnimationFrame(loop); };
  v.addEventListener('play', () => { pp.textContent = '❚❚ עצור'; cancelAnimationFrame(st.raf); st.raf = requestAnimationFrame(loop); });
  v.addEventListener('pause', () => { pp.textContent = '▶ נגן'; tick(true); });
  v.addEventListener('timeupdate', () => { if (v.paused) tick(); });
  v.addEventListener('seeked', () => tick(true));
  v.addEventListener('loadedmetadata', () => { rng.max = dur(); tDur.textContent = fmt(dur()); });
  v.addEventListener('click', () => toggle());
  rng.addEventListener('input', () => { rng._drag = true; tCur.textContent = fmt(+rng.value); });
  rng.addEventListener('change', () => { rng._drag = false; seekTo(+rng.value); });
  v.addEventListener('error', () => { renewUrl(true); });
  setSpeed(1);
  if (o.videoUrl) v.src = o.videoUrl; else stat.classList.add('on'), stat.textContent = 'אין תצוגת וידאו לקטע הזה.';
  // the signed URL lives 1-4 hours: renew it every 40 minutes and whenever the video errors (a 30-minute item can take more than an hour to edit)
  let renewing = false;
  async function renewUrl(onErr) {
    if (renewing || !o.refreshUrl) return; renewing = true;
    try { const u = await o.refreshUrl(); if (u) { const t = v.currentTime, was = !v.paused, sp = v.playbackRate; v.src = u; v.addEventListener('loadedmetadata', function f() { v.removeEventListener('loadedmetadata', f); v.currentTime = t; v.playbackRate = sp; if (was) v.play().catch(() => { }); }); } } catch (e) { if (onErr) setStatus('הווידאו לא נטען. רענן את הדף.', 'bad'); }
    renewing = false;
  }
  const renewT = setInterval(() => renewUrl(false), 40 * 60e3);

  // ---------- search / changed ----------
  function doSearch() {
    const s = q.value.trim().toLowerCase(); rows.forEach((r) => r.classList.remove('hit')); st.hits = []; st.hitPos = -1;
    if (s) { caps.forEach((c, i) => { if (he2e(c).toLowerCase().includes(s) || (c.ar || '').toLowerCase().includes(s)) st.hits.push(i); }); st.hits.forEach((i) => rows[i].classList.add('hit')); }
    qc.textContent = s ? (st.hits.length ? st.hits.length + ' תוצאות' : 'אין תוצאות') : '';
  }
  function hit(d) { if (!st.hits.length) return; st.hitPos = (st.hitPos + d + st.hits.length) % st.hits.length; const i = st.hits[st.hitPos]; qc.textContent = (st.hitPos + 1) + '/' + st.hits.length; st.userScrollUntil = 0; scrollToRow(i, true); seekTo(caps[i].s + 0.01); }
  q.addEventListener('input', doSearch);
  q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); hit(e.shiftKey ? -1 : 1); } if (e.key === 'Escape') q.blur(); });
  function jumpChanged(d) {
    const idx = []; caps.forEach((_, i) => { if (changedCap(i)) idx.push(i); }); if (!idx.length) return;
    const cur = st.active; let n = d > 0 ? idx.find((i) => i > cur) : [...idx].reverse().find((i) => i < cur); if (n == null) n = d > 0 ? idx[0] : idx[idx.length - 1];
    scrollToRow(n, true); seekTo(caps[n].s + 0.01);
  }
  // user scrolling the list pauses auto-follow for a few seconds
  const us = () => { st.userScrollUntil = Date.now() + 4000; };
  list.addEventListener('wheel', us, { passive: true }); list.addEventListener('touchmove', us, { passive: true });

  // ---------- keyboard ----------
  function onKey(e) {
    if (!document.getElementById('edRoot')) return;
    if ((e.metaKey || e.ctrlKey) && e.code === 'KeyS') { e.preventDefault(); doSave(); return; }
    const tag = (e.target.tagName || '').toLowerCase(); if (['input', 'textarea', 'select'].includes(tag) || e.metaKey || e.ctrlKey || e.altKey) return;
    switch (e.code) {
      case 'Space': case 'KeyK': e.preventDefault(); toggle(); return;
      case 'ArrowLeft': e.preventDefault(); skip(e.shiftKey ? -1 : -5); return;
      case 'ArrowRight': e.preventDefault(); skip(e.shiftKey ? 1 : 5); return;
      case 'KeyJ': skip(-10); return; case 'KeyL': skip(10); return;
      case 'ArrowUp': e.preventDefault(); stepCap(-1); return; case 'ArrowDown': e.preventDefault(); stepCap(1); return;
      case 'BracketLeft': { const k = SP.indexOf(v.playbackRate); if (k > 0) setSpeed(SP[k - 1]); return; }
      case 'BracketRight': { const k = SP.indexOf(v.playbackRate); if (k >= 0 && k < SP.length - 1) setSpeed(SP[k + 1]); return; }
      case 'KeyE': if (!o.ro && st.active >= 0) { e.preventDefault(); startEdit(st.active, 'ar'); } return;
      case 'Escape': close(); return;
    }
    if (e.key === '?') helpBox.classList.toggle('on');
  }
  document.addEventListener('keydown', onKey);

  // ---------- save / close ----------
  async function doSave() {
    if (o.ro || st.saveBusy || !changedCount()) return;
    if (st.editing) stopEdit();
    st.saveBusy = true; save.textContent = 'שומר...'; updTop();
    try { await o.onSave(); } catch (e) { setStatus('השמירה נכשלה: ' + (e && e.message || e), 'bad'); }
    st.saveBusy = false; save.textContent = 'שמור ובנה מחדש'; updTop();
  }
  function close() { if (st.editing) stopEdit(); o.onClose && o.onClose(); }
  function setStatus(text, kind) { stat.className = 'ed-stat' + (text ? ' on ' + (kind || '') : ''); stat.textContent = text || ''; }
  function destroy() { cancelAnimationFrame(st.raf); clearInterval(renewT); document.removeEventListener('keydown', onKey); v.pause(); v.removeAttribute('src'); v.load(); root.replaceChildren(); root.remove(); document.documentElement.style.overflow = prevOverflow; }
  function setVideo(url) { const t = v.currentTime, was = !v.paused, sp = v.playbackRate; v.src = url; v.addEventListener('loadedmetadata', function f() { v.removeEventListener('loadedmetadata', f); v.currentTime = t; v.playbackRate = sp; if (was) v.play().catch(() => { }); }); }
  function reload(n) { if (n.endSlide != null) { es = !!n.endSlide; origEs = !!n.origEndSlide; }
  if (n.audioFx) { fx = n.audioFx; origFx = (n.origAudioFx || []).map((x) => JSON.stringify(x)); if (fxRedraw) fxRedraw(); } caps = n.caps; orig = n.orig || orig; head = n.head || head; origHead = n.origHead || origHead; st.active = -1; build(); tick(true); }
  updTop(); tick(true);
  return { setStatus, setVideo, reload, destroy, changedCount, _v: v };
}
