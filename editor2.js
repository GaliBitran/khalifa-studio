// editor2.js (19.12, T100 stage 1) - the full video editor of the Khalifa approval site (Capwing-style): player with format preview, timeline
// (video + waveform + captions), split / delete / trim with undo, headline editing, build-for-viewing. ES module, loaded on demand by index.html.
// The project document is the item's text.json on the Mac: cuts are sent in OUTPUT time of the video as built (op `cuts`), the server maps them to source time
// (project_doc.py), clips the captions and rebuilds with the same pipeline as every other edit (same gates: textgate, Shabbat, 12 min, hash).
// API like editor.js: { setStatus, setVideo, reload, destroy, changedCount }.  Both editors edit the SAME live caption array (S.draft.caps).
const CSS = `
#e2Root{position:fixed;inset:0;z-index:51;background:#f4f1ea;display:flex;flex-direction:column;height:100dvh;font-family:Heebo,system-ui,sans-serif;color:#14171c;direction:rtl}
#e2Root *{box-sizing:border-box}
.e2-top{display:flex;align-items:center;gap:8px;padding:8px 12px;background:#14171c;color:#fff;flex:none;flex-wrap:wrap}
.e2-top h2{flex:1;min-width:120px;font-size:17px;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.e2-top button{border:1px solid #ffffff55;background:none;color:#fff;border-radius:999px;padding:7px 14px;font-weight:700;cursor:pointer;min-height:40px;font:inherit}
.e2-top button.go{background:#1677c7;border-color:#1677c7}.e2-top button:disabled{opacity:.4;cursor:not-allowed}
.e2-top .beta{background:#f0b429;color:#14171c;border-radius:6px;padding:1px 8px;font-size:12px;font-weight:800}
.e2-stat{display:none;padding:6px 12px;font-size:14px;background:#fff8e1;border-bottom:1px solid #f1cf9a;flex:none;white-space:pre-wrap}
.e2-stat.on{display:block}.e2-stat.ok{background:#dff3e8}.e2-stat.bad{background:#fbe1de}
.e2-body{flex:1;min-height:0;display:grid;grid-template-columns:minmax(300px,38%) 1fr;grid-template-rows:minmax(0,1fr) auto}
.e2-prev{grid-row:1;padding:10px;display:flex;flex-direction:column;gap:8px;overflow:auto;border-inline-end:1px solid #ddd6c4}
.e2-tabs{display:flex;gap:6px;flex-wrap:wrap}
.e2-tabs button{border:1px solid #cfc7b2;background:#fff;border-radius:999px;padding:5px 12px;min-height:36px;font:inherit;font-weight:700;cursor:pointer}
.e2-tabs button.on{background:#14171c;color:#fff;border-color:#14171c}
.e2-stage{display:flex;justify-content:center;background:#222;border-radius:12px;padding:8px}
.e2-frame{position:relative;background:#000;overflow:hidden;width:100%;max-width:300px;container-type:inline-size;direction:ltr}
.e2-frame video{position:absolute;left:0;width:100%;object-fit:cover;background:#000}
.e2-frame .pl{position:absolute;left:0;width:100%;background:#0e0e12;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;overflow:hidden;padding:0 4%}
.e2-frame .pl b{font-size:4.6cqw;line-height:1.25;color:#62C6FF;direction:rtl}.e2-frame .pl i{font-style:normal;font-size:3.6cqw;direction:rtl;color:#fff}
.e2-frame .cb{position:absolute;left:0;width:100%;background:#0009;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 7%;overflow:hidden}
.e2-frame .cb b{font-size:4.8cqw;line-height:1.25;color:#fff;direction:rtl;white-space:pre-line}.e2-frame .cb i{font-style:normal;font-size:4.2cqw;color:#62C6FF;direction:rtl;margin-top:1cqw}
.e2-frame .cut{position:absolute;inset:0;background:#000c;color:#fff;display:none;align-items:center;justify-content:center;font-weight:700}
.e2-frame.incut .cut{display:flex}
.e2-note{font-size:12px;color:#6b7280}
.e2-ctl{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
.e2-ctl button,.e2-side button.b{border:1px solid #cfc7b2;background:#fffdf8;border-radius:10px;padding:6px 10px;min-height:42px;min-width:44px;font:inherit;font-weight:700;cursor:pointer}
.e2-ctl button.pp{background:#14171c;color:#fff;min-width:88px}.e2-ctl button.bad{color:#b3261e}.e2-ctl button:disabled,.e2-side button.b:disabled{opacity:.4;cursor:not-allowed}
.e2-time{text-align:center;font-variant-numeric:tabular-nums;direction:ltr;font-size:14px;color:#4b5563}
.e2-side{grid-row:1;overflow:auto;padding:10px 12px;min-width:0}
.e2-side h3{margin:12px 0 6px;font-size:15px}
.e2-side textarea,.e2-side input[type=text]{width:100%;border:1px solid #cfc7b2;border-radius:8px;padding:6px 8px;font:inherit;background:#fff;resize:vertical}
.e2-side .ar{direction:rtl;font-family:"Noto Naskh Arabic",serif;font-size:18px}
.e2-cap{display:flex;gap:8px;border-bottom:1px solid #ddd6c4;padding:7px 4px;content-visibility:auto;contain-intrinsic-size:auto 120px}
.e2-cap.act{background:#e3f1fc}.e2-cap.gone{opacity:.45;background:repeating-linear-gradient(135deg,#fff,#fff 6px,#fbe1de 6px,#fbe1de 12px)}
.e2-cap .tm{flex:none;width:52px;border:none;background:none;color:#1677c7;font-weight:700;direction:ltr;cursor:pointer;font:inherit;align-self:flex-start;padding:4px 0}
.e2-cap .bx{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.e2-cap .bx textarea{min-height:34px;overflow:hidden;resize:none}
.e2-cap .x{flex:none;align-self:flex-start;border:1px solid #cfc7b2;background:#fff;border-radius:8px;min-height:34px;padding:0 8px;color:#b3261e;cursor:pointer;font:inherit}
.e2-tl{grid-column:1 / -1;grid-row:2;border-top:2px solid #14171c;background:#fbf9f4;direction:ltr;padding:6px 0 8px;display:flex;flex-direction:column;gap:4px;min-width:0}
.e2-tlbar{display:flex;gap:10px;align-items:center;padding:0 10px;font-size:13px;color:#4b5563;direction:rtl;flex-wrap:wrap}
.e2-tlbar input[type=range]{width:140px;accent-color:#1677c7}
.e2-scroll{overflow-x:auto;overflow-y:hidden;position:relative;height:178px;touch-action:pan-x}
.e2-in{position:relative;height:100%}
.e2-rul{position:absolute;top:0;left:0;height:20px;width:100%;border-bottom:1px solid #ddd6c4;cursor:pointer}
.e2-rul span{position:absolute;top:2px;font-size:11px;color:#6b7280;transform:translateX(3px);user-select:none}
.e2-rul i{position:absolute;bottom:0;width:1px;height:6px;background:#9ca3af}
.e2-vt{position:absolute;top:24px;height:72px;left:0;width:100%;background:#e9f3fb;border:1px solid #9cc4e4;border-radius:6px;cursor:crosshair;overflow:hidden}
.e2-vt canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.e2-ct{position:absolute;top:100px;height:42px;left:0;width:100%;background:#f3efe4;border:1px solid #d6cdb6;border-radius:6px}
.e2-blk{position:absolute;top:3px;height:34px;background:#fff1b8;border:1px solid #d9b94a;border-radius:5px;overflow:hidden;font-size:11px;white-space:nowrap;padding:2px 8px;cursor:pointer;direction:rtl}
.e2-blk.act{background:#ffd966;border-color:#14171c}.e2-blk.gone{opacity:.4}
.e2-blk u{position:absolute;top:0;bottom:0;width:7px;cursor:ew-resize;background:#14171c33;text-decoration:none}
.e2-blk u.l{left:0}.e2-blk u.r{right:0}
.e2-cutr{position:absolute;top:0;bottom:0;background:repeating-linear-gradient(135deg,#f5b5ae88,#f5b5ae88 5px,#fbe1de99 5px,#fbe1de99 10px);border-inline:2px solid #b3261e;pointer-events:none}
.e2-selr{position:absolute;top:0;bottom:0;background:#1677c744;border-inline:2px solid #1677c7;pointer-events:none}
.e2-spl{position:absolute;top:24px;height:72px;width:0;border-left:2px dashed #14171c;pointer-events:none}
.e2-ph{position:absolute;top:0;bottom:0;width:2px;background:#e11d48;pointer-events:none;z-index:5}
.e2-ph:before{content:'';position:absolute;top:0;left:-5px;border:6px solid transparent;border-top-color:#e11d48}
@media(max-width:820px){.e2-body{grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr) auto}.e2-prev{grid-row:1;border-inline-end:none;border-bottom:1px solid #ddd6c4;max-height:46vh}.e2-side{grid-row:2}.e2-tl{grid-row:3}.e2-frame{max-width:200px}.e2-scroll{height:168px}}`;

const fmt = (s) => { s = Math.max(0, s || 0); const m = Math.floor(s / 60), x = s - m * 60; return m + ':' + (x < 10 ? '0' : '') + x.toFixed(1); };
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const R2 = (x) => Math.round(x * 100) / 100;

export async function mountEditor2(root, o) {
  if (!document.getElementById('e2Css')) { const st = document.createElement('style'); st.id = 'e2Css'; st.textContent = CSS; document.head.appendChild(st); }
  root.id = 'e2Root'; root.replaceChildren();
  const prevOv = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';
  let layout = null; try { layout = await (await fetch('layout.json?v=1912')).json(); } catch (e) { layout = null; }
  let caps = o.caps, orig = o.orig || [], head = o.head, origHead = o.origHead || { he: [], ar: '' };
  const SO = !!o.structOk && !o.ro;
  const S = { dur: (o.info && o.info().dur) || 0, cuts: [], splits: [], sel: null, pps: 14, fmt: 'src', hist: [], redo: [], act: -1, raf: 0, busy: false };
  const LS = () => 'e2:' + o.id + ':' + (o.rev ? o.rev() : '');
  try { const j = JSON.parse(localStorage.getItem(LS()) || 'null'); if (j && Array.isArray(j.cuts)) { S.cuts = j.cuts; S.splits = j.splits || []; } } catch (e) { }
  const persist = () => { try { localStorage.setItem(LS(), JSON.stringify({ cuts: S.cuts, splits: S.splits })); } catch (e) { } };
  const idOrig = () => { if (caps.some((c) => c.o === undefined)) { const same = caps.length === orig.length; caps.forEach((c, i) => { if (c.o === undefined) c.o = same ? i : null; }); } };
  idOrig();
  const he2e = (c) => (c.he || '').replace(/ \/\/ /g, '\n');
  const e2he = (v) => v.split('\n').map((x) => x.trim()).filter(Boolean).join(' // ');

  // ----- skeleton -----
  const top = el('div', 'e2-top');
  const back = el('button', '', '→ חזרה לאישור'); back.onclick = () => close();
  const title = el('h2', '', o.title || o.id); title.append(' ', el('span', 'beta', 'עורך חדש - בטא'));
  const bUndo = el('button', '', '↶ בטל'), bRedo = el('button', '', '↷ חזור'), bAdv = el('button', '', 'כתוביות מתקדם');
  bAdv.title = 'העורך הקודם: פיצול ואיחוד כתוביות'; bAdv.onclick = () => o.onAdvanced && o.onAdvanced();
  const bSave = el('button', 'go', 'בנה גרסה לצפייה'); bSave.onclick = () => doSave();
  top.append(back, title, bUndo, bRedo, ...(o.onAdvanced ? [bAdv] : []), ...(o.ro ? [] : [bSave]));
  const stat = el('div', 'e2-stat');
  const body = el('div', 'e2-body');
  // preview
  const prev = el('div', 'e2-prev');
  const tabs = el('div', 'e2-tabs');
  const FM = [['src', 'מקור'], ['reel_9x16', '9:16 ריל'], ['square_1x1', '1:1 טלגרם / X'], ['story_9x16', 'סטורי']];
  const tabB = {};
  FM.forEach(([k, t]) => { const b = el('button', k === S.fmt ? 'on' : '', t); b.onclick = () => { S.fmt = k; for (const x in tabB) tabB[x].classList.toggle('on', x === k); drawFrame(); }; tabB[k] = b; tabs.append(b); });
  const stage = el('div', 'e2-stage'); const frame = el('div', 'e2-frame');
  const v = document.createElement('video'); v.playsInline = true; v.preload = 'auto'; v.controls = false; v.setAttribute('playsinline', '');
  const pl = el('div', 'pl'); const plB = el('b'), plI = el('i'); pl.append(plB, plI);
  const cb = el('div', 'cb'); const cbB = el('b'), cbI = el('i'); cb.append(cbB, cbI);
  const cutMsg = el('div', 'cut', 'חלק שנמחק');
  frame.append(v, pl, cb, cutMsg); stage.append(frame);
  const note = el('div', 'e2-note', 'התצוגה משוערת: הכותרת והכתוביות מצוירות לפי הפריסה האמיתית, אבל הגרסה הסופית נבנית (כפתור "בנה גרסה לצפייה") ואז אפשר לראות אותה כמו שהיא.');
  const tcur = el('div', 'e2-time', '0:00.0 / 0:00.0');
  const ctl = el('div', 'e2-ctl');
  const mk = (txt, tip, fn, cls) => { const b = el('button', cls || '', txt); b.title = tip; b.type = 'button'; b.onclick = fn; ctl.append(b); return b; };
  const pp = mk('▶ נגן', 'רווח / K', () => toggle(), 'pp');
  mk('5◀', 'אחורה 5 שנ׳ (←)', () => seek(v.currentTime - 5)); mk('▶5', 'קדימה 5 שנ׳ (→)', () => seek(v.currentTime + 5));
  const bSplit = mk('✂ פצל כאן (S)', 'מוסיף סימן פיצול בנקודה הנוכחית. אחרי שני פיצולים אפשר ללחוץ על הקטע שביניהם ולמחוק אותו', () => doSplit());
  const bDel = mk('🗑 מחק בחירה (Del)', 'מוחק את הקטע המסומן מהסרטון', () => doDelete(), 'bad');
  const bTrimS = mk('חתוך עד כאן', 'מוחק מהתחלת הסרטון ועד הנקודה הנוכחית', () => addCut(0, v.currentTime));
  const bTrimE = mk('חתוך מכאן', 'מוחק מהנקודה הנוכחית ועד סוף הסרטון', () => addCut(v.currentTime, S.dur));
  const bClr = mk('בטל כל המחיקות', 'מחזיר את כל הקטעים שנמחקו', () => { if (S.cuts.length) { pushH(); S.cuts = []; S.splits = []; S.sel = null; persist(); redraw(); } });
  prev.append(tabs, stage, note, tcur, ctl);
  // side
  const side = el('div', 'e2-side');
  const hh = el('h3', '', 'כותרת על הסרטון');
  const heT = document.createElement('textarea'); heT.rows = 2; heT.placeholder = 'כותרת בעברית (שתי שורות)';
  const arT = document.createElement('input'); arT.type = 'text'; arT.className = 'ar'; arT.placeholder = 'כותרת בערבית'; arT.lang = 'ar'; arT.dir = 'rtl';
  const ch = el('h3', '', 'כתוביות');
  const bAdd = el('button', 'b', '+ כתובית בנקודה הנוכחית'); bAdd.onclick = () => addCap();
  const list = el('div', 'e2-list');
  side.append(hh, heT, arT, ch, ...(SO ? [bAdd] : []), list);
  // timeline
  const tl = el('div', 'e2-tl');
  const tlbar = el('div', 'e2-tlbar'); const info = el('span', '', '');
  const zoom = document.createElement('input'); zoom.type = 'range'; zoom.min = 4; zoom.max = 80; zoom.value = S.pps; zoom.oninput = () => { S.pps = +zoom.value; layoutTl(); };
  tlbar.append(el('span', '', 'זום'), zoom, info);
  const scroll = el('div', 'e2-scroll'); const inn = el('div', 'e2-in');
  const rul = el('div', 'e2-rul'), vt = el('div', 'e2-vt'), ct = el('div', 'e2-ct'), ph = el('div', 'e2-ph');
  const wave = document.createElement('canvas'); vt.append(wave);
  inn.append(rul, vt, ct, ph); scroll.append(inn); tl.append(tlbar, scroll);
  body.append(prev, side, tl); root.append(top, stat, body);

  // ----- helpers -----
  const total = () => Math.max(S.dur, 1);
  const cutAt = (t) => S.cuts.find(([a, b]) => t >= a - 0.001 && t < b - 0.001);
  const cutSum = () => S.cuts.reduce((s, [a, b]) => s + (b - a), 0);
  const capsChanged = () => { let n = 0; for (let i = 0; i < caps.length; i++) { const c = caps[i], g = c.o == null ? null : orig[c.o]; if (!g || (c.he || '') !== (g.he || '') || (c.ar || '') !== (g.ar || '') || (g.s != null && (Math.abs(c.s - g.s) > 0.006 || Math.abs(c.e - g.e) > 0.006))) n++; } const u = new Set(caps.map((c) => c.o).filter((x) => x != null)); return n + Math.max(0, orig.length - u.size); };
  const headChanged = () => !!head && ((head.he || []).join('|') !== (origHead.he || []).join('|') || (head.ar || '') !== (origHead.ar || ''));
  const changedCount = () => S.cuts.length + capsChanged() + (headChanged() ? 1 : 0);
  const snap = () => JSON.stringify({ cuts: S.cuts, splits: S.splits, caps: caps.map((c) => ({ s: c.s, e: c.e, he: c.he, ar: c.ar, o: c.o })), he: head ? [...(head.he || [])] : [], ar: head ? head.ar : '' });
  const pushH = () => { S.hist.push(snap()); if (S.hist.length > 80) S.hist.shift(); S.redo = []; };
  const restore = (j) => { const d = JSON.parse(j); S.cuts = d.cuts; S.splits = d.splits; caps.length = 0; d.caps.forEach((c) => caps.push(c)); if (head) { head.he = d.he; head.ar = d.ar; } S.sel = null; persist(); fillHead(); drawList(); redraw(); o.onChange && o.onChange(); };
  const undo = () => { if (!S.hist.length) return; S.redo.push(snap()); restore(S.hist.pop()); };
  const redoF = () => { if (!S.redo.length) return; S.hist.push(snap()); restore(S.redo.pop()); };
  bUndo.onclick = undo; bRedo.onclick = redoF;
  function seek(t) { t = Math.max(0, Math.min(S.dur || t, t)); v.currentTime = t; paint(); }
  function toggle() { if (v.paused) { const c = cutAt(v.currentTime); if (c) v.currentTime = c[1]; v.play().catch(() => { }); } else v.pause(); }
  function addCut(a, b) {
    if (o.ro) return; a = R2(Math.max(0, Math.min(a, b))); b = R2(Math.min(S.dur, Math.max(a, b))); if (b - a < 0.1) return;
    pushH(); S.cuts.push([a, b]); S.cuts.sort((x, y) => x[0] - y[0]);
    const m = []; for (const c of S.cuts) { if (m.length && c[0] <= m[m.length - 1][1] + 0.001) m[m.length - 1][1] = Math.max(m[m.length - 1][1], c[1]); else m.push([...c]); } S.cuts = m;
    S.splits = S.splits.filter((t) => !cutAt(t)); S.sel = null; persist(); redraw(); o.onChange && o.onChange();
    const c = cutAt(v.currentTime); if (c) seek(c[1]);
  }
  function doSplit() { if (o.ro) return; const t = R2(v.currentTime); if (cutAt(t) || t < 0.1 || t > S.dur - 0.1 || S.splits.some((x) => Math.abs(x - t) < 0.05)) return; pushH(); S.splits.push(t); S.splits.sort((a, b) => a - b); persist(); redraw(); }
  function clipAround(t) { const pts = [0, ...S.splits, S.dur]; for (let i = 0; i < pts.length - 1; i++) if (t >= pts[i] && t < pts[i + 1]) return [pts[i], pts[i + 1]]; return null; }
  function doDelete() { if (o.ro) return; if (S.sel) addCut(S.sel[0], S.sel[1]); else setStatus('סמן קודם קטע: גרור על שורת הוידאו, או פצל (S) ולחץ על הקטע שביניהם.', 'warn'); }
  function setStatus(text, kind) { stat.className = 'e2-stat' + (text ? ' on ' + (kind || '') : ''); stat.textContent = text || ''; }

  // ----- timeline drawing -----
  function layoutTl() {
    const w = Math.max(scroll.clientWidth, total() * S.pps + 20); inn.style.width = w + 'px';
    for (const x of [rul, vt, ct]) x.style.width = (total() * S.pps) + 'px';
    rul.replaceChildren(); const step = S.pps >= 40 ? 1 : S.pps >= 18 ? 2 : S.pps >= 9 ? 5 : 10;
    for (let t = 0; t <= total(); t += step) { const i = el('i'); i.style.left = (t * S.pps) + 'px'; rul.append(i); const s = el('span', '', fmt(t).replace(/\.0$/, '')); s.style.left = (t * S.pps) + 'px'; rul.append(s); }
    drawWave(); redraw();
  }
  let peaks = null;
  function drawWave() {
    const w = Math.round(total() * S.pps), h = 72; wave.width = w; wave.height = h; wave.style.width = w + 'px';
    const g = wave.getContext('2d'); g.clearRect(0, 0, w, h); if (!peaks) return; g.fillStyle = '#4a90c2';
    for (let x = 0; x < w; x++) { const i = Math.min(peaks.length - 1, Math.floor(x / w * peaks.length)); const a = peaks[i] * (h / 2 - 4); g.fillRect(x, h / 2 - a, 1, Math.max(1, 2 * a)); }
  }
  async function loadPeaks() {
    try {
      const buf = await (await fetch(o.videoUrl)).arrayBuffer(); const ac = new (window.AudioContext || window.webkitAudioContext)();
      const ab = await ac.decodeAudioData(buf); const ch0 = ab.getChannelData(0), N = Math.min(4000, Math.ceil(ab.duration * 40)), blk = Math.floor(ch0.length / N) || 1;
      const p = new Float32Array(N); let mx = 0.001;
      for (let i = 0; i < N; i++) { let m = 0; for (let j = i * blk; j < Math.min(ch0.length, (i + 1) * blk); j += 8) { const a = Math.abs(ch0[j]); if (a > m) m = a; } p[i] = m; if (m > mx) mx = m; }
      for (let i = 0; i < N; i++) p[i] = Math.min(1, p[i] / mx); peaks = p; ac.close(); drawWave();
    } catch (e) { peaks = null; }
  }
  const blocks = [];
  function redraw() {
    // cut / selection / split overlays on both tracks
    for (const x of [...vt.querySelectorAll('.e2-cutr,.e2-selr,.e2-spl')]) x.remove(); for (const x of [...ct.querySelectorAll('.e2-cutr,.e2-selr')]) x.remove();
    const add = (par, cls, a, b) => { const d = el('div', cls); d.style.left = (a * S.pps) + 'px'; d.style.width = Math.max(2, (b - a) * S.pps) + 'px'; par.append(d); };
    for (const [a, b] of S.cuts) { add(vt, 'e2-cutr', a, b); add(ct, 'e2-cutr', a, b); }
    if (S.sel) { add(vt, 'e2-selr', S.sel[0], S.sel[1]); }
    for (const t of S.splits) { const d = el('div', 'e2-spl'); d.style.left = (t * S.pps) + 'px'; vt.append(d); ct.append(d.cloneNode()); }
    // caption blocks
    for (const x of [...ct.querySelectorAll('.e2-blk')]) x.remove(); blocks.length = 0;
    caps.forEach((c, i) => {
      const b = el('div', 'e2-blk'); b.style.left = (c.s * S.pps) + 'px'; b.style.width = Math.max(10, (c.e - c.s) * S.pps) + 'px'; b.textContent = he2e(c).replace(/\n/g, ' '); b.dataset.i = i;
      if (S.cuts.some(([a, bb]) => c.s >= a - 0.01 && c.e <= bb + 0.01)) b.classList.add('gone');
      if (SO) { const l = el('u', 'l'), r = el('u', 'r'); b.append(l, r); edgeDrag(l, i, 's'); edgeDrag(r, i, 'e'); }
      b.onclick = (e) => { if (e.target.tagName === 'U') return; seek(c.s + 0.02); focusRow(i); };
      ct.append(b); blocks.push(b);
    });
    const left = S.dur - cutSum();
    info.textContent = 'אורך אחרי החיתוכים: ' + fmt(left) + ' (מקור ' + fmt(S.dur) + ')' + (S.cuts.length ? ' · ' + S.cuts.length + ' מחיקות' : '');
    bDel.disabled = o.ro || !S.sel; bSplit.disabled = o.ro; bTrimS.disabled = bTrimE.disabled = o.ro; bClr.disabled = o.ro || !S.cuts.length;
    bUndo.disabled = !S.hist.length; bRedo.disabled = !S.redo.length;
    const n = changedCount(); bSave.disabled = o.ro || S.busy || !n; bSave.textContent = S.busy ? 'שולח...' : 'בנה גרסה לצפייה' + (n ? ' (' + n + ' שינויים)' : '');
    paint(true);
  }
  function edgeDrag(h, i, k) {
    h.onpointerdown = (e) => {
      e.stopPropagation(); e.preventDefault(); h.setPointerCapture(e.pointerId); pushH(); const c = caps[i], prevC = caps[i - 1], nextC = caps[i + 1];
      const mv = (ev) => { const r = ct.getBoundingClientRect(); let t = R2((ev.clientX - r.left) / S.pps); if (k === 's') { t = Math.max(prevC ? prevC.e : 0, Math.min(t, c.e - 0.2)); c.s = t; } else { t = Math.min(nextC ? nextC.s : S.dur, Math.max(t, c.s + 0.2)); c.e = t; } const b = blocks[i]; b.style.left = (c.s * S.pps) + 'px'; b.style.width = Math.max(10, (c.e - c.s) * S.pps) + 'px'; };
      const up = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); drawList(); redraw(); o.onChange && o.onChange(); };
      h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up);
    };
  }
  // drag on the video track = select a range; click = seek + select the clip between split marks
  vt.onpointerdown = (e) => {
    if (e.button) return; vt.setPointerCapture(e.pointerId); const r = vt.getBoundingClientRect(), t0 = Math.max(0, Math.min(S.dur, (e.clientX - r.left) / S.pps)); let moved = false;
    const mv = (ev) => { const t1 = Math.max(0, Math.min(S.dur, (ev.clientX - r.left) / S.pps)); if (Math.abs(t1 - t0) * S.pps > 4) { moved = true; S.sel = [R2(Math.min(t0, t1)), R2(Math.max(t0, t1))]; redraw(); } };
    const up = () => { vt.removeEventListener('pointermove', mv); vt.removeEventListener('pointerup', up); if (!moved) { seek(t0); S.sel = (S.splits.length && !cutAt(t0)) ? clipAround(t0) : null; redraw(); } };
    vt.addEventListener('pointermove', mv); vt.addEventListener('pointerup', up);
  };
  rul.onclick = (e) => { const r = rul.getBoundingClientRect(); seek((e.clientX - r.left) / S.pps); };

  // ----- preview frame -----
  function drawFrame() {
    const f = S.fmt, L = layout && layout[f]; frame.classList.toggle('src', f === 'src');
    if (!L || f === 'src') { frame.style.aspectRatio = (o.vw && o.vh) ? o.vw + '/' + o.vh : '1/1'; v.style.top = '0'; v.style.height = '100%'; v.style.objectFit = 'contain'; pl.style.display = cb.style.display = 'none'; frame.style.maxWidth = '420px'; return; }
    frame.style.maxWidth = f === 'square_1x1' ? '360px' : '240px'; frame.style.aspectRatio = L.w + '/' + L.h; pl.style.display = cb.style.display = ''; v.style.objectFit = 'cover';
    const P = (y) => (y / L.h * 100) + '%', Hh = (a, b) => ((b - a) / L.h * 100) + '%';
    v.style.top = P(L.video[0]); v.style.height = Hh(L.video[0], L.video[1]);
    pl.style.top = P(L.title[0]); pl.style.height = Hh(L.title[0], L.title[1]); cb.style.top = P(L.caps[0]); cb.style.height = Hh(L.caps[0], L.caps[1]);
    frame.style.background = L.top_blank ? '#000' : '#000';
    paint(true);
  }
  function curCap(t) { for (let i = 0; i < caps.length; i++) if (t >= caps[i].s && t < caps[i].e) return i; return -1; }
  function paint(force) {
    const t = v.currentTime || 0; ph.style.left = (t * S.pps) + 'px'; tcur.textContent = fmt(t) + ' / ' + fmt(S.dur);
    frame.classList.toggle('incut', !!cutAt(t));
    const i = curCap(t);
    if (i !== S.act || force) {
      S.act = i; const c = caps[i]; cbB.textContent = c ? he2e(c) : ''; cbI.textContent = c ? c.ar || '' : '';
      blocks.forEach((b, k) => b.classList.toggle('act', k === i)); [...list.children].forEach((r) => r.classList.toggle('act', +r.dataset.i === i));
      const r = list.querySelector('.act'); if (r && !v.paused && !S.userScroll) r.scrollIntoView({ block: 'nearest' });
    }
    const left = scroll.scrollLeft, w = scroll.clientWidth; if (!v.paused && (t * S.pps < left || t * S.pps > left + w - 40)) scroll.scrollLeft = Math.max(0, t * S.pps - 60);
  }
  function tick() {
    const t = v.currentTime; if (!v.paused) { const c = cutAt(t); if (c) { if (c[1] >= S.dur - 0.05) { v.pause(); seek(c[0]); } else v.currentTime = c[1]; } }
    pp.textContent = v.paused ? '▶ נגן' : '⏸ השהה'; paint(); S.raf = requestAnimationFrame(tick);
  }

  // ----- headline + captions list -----
  function fillHead() { if (!head) { hh.style.display = heT.style.display = arT.style.display = 'none'; return; } heT.value = (head.he || []).join('\n'); arT.value = head.ar || ''; plB.textContent = (head.he || []).join('\n'); plI.textContent = head.ar || ''; plB.style.whiteSpace = 'pre-line'; }
  heT.onfocus = arT.onfocus = () => { S.hsnap = snap(); };
  const headIn = () => { if (S.hsnap && S.hsnap !== snap()) { } head.he = heT.value.split('\n').map((x) => x.trim()).filter(Boolean); head.ar = arT.value.trim(); plB.textContent = head.he.join('\n'); plI.textContent = head.ar; o.onChange && o.onChange(); redraw(); };
  heT.oninput = arT.oninput = headIn; heT.onchange = arT.onchange = () => { if (S.hsnap) { S.hist.push(S.hsnap); S.redo = []; S.hsnap = null; redraw(); } };
  function drawList() {
    list.replaceChildren();
    caps.forEach((c, i) => {
      const r = el('div', 'e2-cap'); r.dataset.i = i; if (S.cuts.some(([a, b]) => c.s >= a - 0.01 && c.e <= b + 0.01)) r.classList.add('gone');
      const t = el('button', 'tm', fmt(c.s).replace(/\.0$/, '')); t.onclick = () => { seek(c.s + 0.02); v.play().catch(() => { }); };
      const bx = el('div', 'bx'); const he = document.createElement('textarea'); he.value = he2e(c); he.rows = 2; const ar = document.createElement('textarea'); ar.className = 'ar'; ar.value = c.ar || ''; ar.rows = 1; ar.lang = 'ar'; ar.dir = 'rtl';
      const fit = (x) => { x.style.height = 'auto'; x.style.height = x.scrollHeight + 'px'; }; setTimeout(() => { fit(he); fit(ar); }, 0);
      let sn = null; for (const x of [he, ar]) { x.readOnly = o.ro; x.onfocus = () => { sn = snap(); v.pause(); S.userScroll = true; }; x.onblur = () => { S.userScroll = false; };
        x.onchange = () => { if (sn) { S.hist.push(sn); S.redo = []; sn = null; } redraw(); }; }
      he.oninput = () => { c.he = e2he(he.value); fit(he); cbB.textContent = he2e(c); o.onChange && o.onChange(); blocks[i] && (blocks[i].textContent = he2e(c).replace(/\n/g, ' ')); };
      ar.oninput = () => { c.ar = ar.value.replace(/\s*\n\s*/g, ' ').trim(); fit(ar); cbI.textContent = c.ar; o.onChange && o.onChange(); };
      bx.append(he, ar); r.append(t, bx);
      if (SO) { const x = el('button', 'x', '✕'); x.title = 'מחיקת הכתובית (הווידאו לא נחתך)'; x.onclick = () => { pushH(); caps.splice(i, 1); S.act = -2; drawList(); redraw(); o.onChange && o.onChange(); }; r.append(x); }
      list.append(r);
    });
    if (!caps.length) list.append(el('div', 'e2-note', 'אין כתוביות בקטע.'));
  }
  function focusRow(i) { const r = list.children[i]; if (r) r.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  function addCap() {
    if (!SO) return; const t = R2(v.currentTime), nx = caps.find((c) => c.s > t); pushH(); const e = Math.min(t + 2, nx ? nx.s : S.dur);
    if (caps.some((c) => c.s <= t && c.e > t) || e - t < 0.25) { setStatus('אין מקום לכתובית בנקודה הזאת. הזז את הנגן למקום פנוי.', 'warn'); S.hist.pop(); return; }
    caps.push({ s: t, e: R2(e), he: 'כתובית חדשה', ar: 'ترجمة جديدة', o: null }); caps.sort((a, b) => a.s - b.s); drawList(); redraw(); o.onChange && o.onChange();
  }

  // ----- save / lifecycle -----
  async function doSave(confirmBig) {
    if (o.ro || S.busy || !changedCount()) return; S.busy = true; redraw();
    try {
      const r = await o.onSave({ cuts: S.cuts.map(([a, b]) => [R2(a), R2(b)]), confirm_big: !!confirmBig });
      if (r && r.ok === false && /מסיר \d+% מהסרטון/.test(r.result || '') && confirm((r.result || '') + '\nלהמשיך?')) { S.busy = false; return doSave(true); }
    } catch (e) { setStatus('השמירה נכשלה: ' + (e && e.message || e), 'bad'); }
    S.busy = false; redraw();
  }
  function close() { o.onClose && o.onClose(); }
  function onKey(e) {
    const tg = e.target && e.target.tagName; if (tg === 'TEXTAREA' || tg === 'INPUT') return; const k = ({ KeyS: 's', KeyK: 'k', KeyZ: 'z' })[e.code] || e.key;   // לפי מקש פיזי: עובד גם במקלדת עברית וערבית
    if (k === ' ' || k === 'k') { e.preventDefault(); toggle(); } else if (k === 's' && !e.ctrlKey && !e.metaKey) doSplit(); else if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); doDelete(); }
    else if (k === 'ArrowLeft') seek(v.currentTime - (e.shiftKey ? 1 : 5)); else if (k === 'ArrowRight') seek(v.currentTime + (e.shiftKey ? 1 : 5));
    else if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? redoF() : undo(); }
  }
  document.addEventListener('keydown', onKey);
  function destroy() { cancelAnimationFrame(S.raf); document.removeEventListener('keydown', onKey); v.pause(); v.removeAttribute('src'); v.load(); root.replaceChildren(); root.remove(); document.documentElement.style.overflow = prevOv; }
  function setVideo(url) { o.videoUrl = url; const t = v.currentTime; v.src = url; v.addEventListener('loadedmetadata', function f() { v.removeEventListener('loadedmetadata', f); S.dur = v.duration || S.dur; v.currentTime = Math.min(t, S.dur); layoutTl(); }); peaks = null; loadPeaks(); }
  function reload(n) {
    caps = n.caps; orig = n.orig || orig; caps.forEach((c, i) => { c.o = i; }); head = n.head || head; origHead = n.origHead || origHead;
    try { localStorage.removeItem(LS()); } catch (e) { } S.cuts = []; S.splits = []; S.sel = null; S.hist = []; S.redo = []; const i2 = o.info && o.info(); if (i2 && i2.dur) S.dur = i2.dur; fillHead(); drawList(); layoutTl();
  }
  v.addEventListener('loadedmetadata', () => { o.vw = v.videoWidth; o.vh = v.videoHeight; if (v.duration) S.dur = v.duration; drawFrame(); layoutTl(); });
  v.addEventListener('play', () => { const c = cutAt(v.currentTime); if (c) v.currentTime = c[1]; });
  scroll.addEventListener('scroll', () => { });
  if (o.videoUrl) v.src = o.videoUrl; fillHead(); drawList(); drawFrame(); layoutTl(); tick(); loadPeaks();
  if (o.ro) setStatus('תצוגה בלבד - אין הרשאת עריכה בקטע הזה.', 'warn');
  return { setStatus, setVideo, reload, destroy, changedCount, v2: true, _v: v };
}
