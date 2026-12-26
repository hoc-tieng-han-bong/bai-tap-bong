// Tab "Bài giảng": viết lên trang sách PDF, lưu theo từng buổi.
// Cấu hình ở config.js > lecture. remote:false = bản thử, mọi thứ chỉ nằm trên máy đang dùng.
// Sách KHÔNG để trong kho GitHub (kho công khai), mà ở kho riêng tư của Supabase.
(() => {
const CFG = window.EPS_CONFIG || {}, C = CFG.lecture || {};
const BOOKS = C.books || [], REMOTE = !!C.remote;
const BASE = (CFG.supabaseUrl || '').replace(/\/$/, '');
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/';
const W = 4000; // bề ngang trang quy ước, nét bút lưu theo đơn vị này
const COLORS = { red: '#D0342C', blue: '#2F62D0', black: '#2A2620' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bookName = id => (BOOKS.find(b => b.id === id) || {}).name || id;

/* ---------- Kho trên máy (IndexedDB) ---------- */
const dbp = new Promise((ok, no) => {
  const r = indexedDB.open('bong-bai-giang', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('rows'); r.result.createObjectStore('files'); };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
async function idb(store, how, fn){
  const db = await dbp;
  return new Promise((ok, no) => { const t = db.transaction(store, how); const q = fn(t.objectStore(store)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); });
}
const idbGet = (s, k) => idb(s, 'readonly', o => o.get(k));
const idbSet = (s, k, v) => idb(s, 'readwrite', o => o.put(v, k));

/* ---------- Mã vào ---------- */
const AK = 'bong-lec-auth';
let auth = null; try { auth = JSON.parse(localStorage.getItem(AK) || 'null'); } catch (e) {}
const isTeacher = () => !REMOTE || !!(auth && auth.email === C.teacher);
const signedIn = () => !REMOTE || !!auth;
function setAuth(a){ auth = a; try { a ? localStorage.setItem(AK, JSON.stringify(a)) : localStorage.removeItem(AK); } catch (e) {} }
async function token(grant, body){
  const r = await fetch(BASE + '/auth/v1/token?grant_type=' + grant, { method: 'POST', headers: { apikey: CFG.supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) { const e = new Error('auth ' + r.status); e.status = r.status; throw e; }
  const j = await r.json();
  setAuth({ at: j.access_token, rt: j.refresh_token, exp: Date.now() + j.expires_in * 1000, email: j.user.email });
}
async function login(code){
  for (const email of [C.student, C.teacher]) {
    try { await token('password', { email, password: code }); return; }
    catch (e) { if (e.status !== 400) throw e; }
  }
  const e = new Error('wrong'); e.status = 400; throw e;
}
let refreshing = null;
async function headers(){
  if (auth && Date.now() > auth.exp - 60000) {
    refreshing = refreshing || token('refresh_token', { refresh_token: auth.rt }).finally(() => { refreshing = null; });
    try { await refreshing; } catch (e) { if (e.status === 400 || e.status === 401 || e.status === 403) { setAuth(null); closeView(); render(); } throw e; }
  }
  if (!auth) throw new Error('no auth');
  return { apikey: CFG.supabaseKey, Authorization: 'Bearer ' + auth.at };
}

/* ---------- Dữ liệu: lec:<id>, ink:<id>:<sách>:<trang>, pos, books ---------- */
const R = {};             // key -> data
const dirty = new Map();  // key -> data chưa lên mạng
let saveOk = true, flushT = null, flushing = false;
const ready = idb('rows', 'readonly', o => { const out = {}; o.openCursor().onsuccess = e => { const c = e.target.result; if (c) { out[c.key] = c.value; c.continue(); } }; return { result: out }; })
  .then(all => { for (const k in all) { R[k] = all[k].data; if (REMOTE && all[k].dirty) dirty.set(k, all[k].data); } }).catch(() => {});
function put(key, data){
  R[key] = data;
  if (REMOTE) { dirty.set(key, data); clearTimeout(flushT); flushT = setTimeout(flush, 900); }
  idbSet('rows', key, { data, dirty: REMOTE }).then(() => { if (!REMOTE) { saveOk = true; status(); } }).catch(() => { if (!REMOTE) { saveOk = false; status(); } });
  status();
}
async function flush(){
  if (!REMOTE || flushing || !dirty.size || !auth) return;
  flushing = true; clearTimeout(flushT);
  const batch = [...dirty];
  try {
    const r = await fetch(`${BASE}/rest/v1/${C.table}?on_conflict=key`, { method: 'POST', headers: { ...await headers(), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(batch.map(([key, data]) => ({ key, data, updated_at: new Date().toISOString() }))) });
    if (!r.ok) throw new Error(r.status);
    for (const [k, d] of batch) if (dirty.get(k) === d) { dirty.delete(k); idbSet('rows', k, { data: d }).catch(() => {}); }
    saveOk = true;
  } catch (e) { saveOk = false; }
  flushing = false; status();
  if (dirty.size) flushT = setTimeout(flush, saveOk ? 300 : 5000);
}
// Chỉ lấy những gì mới đổi kể từ lần trước
const CUR = 'bong-lec-cur';
async function pull(){
  if (!REMOTE || !auth) return [];
  const changed = []; let cur = ''; try { cur = Object.keys(R).length ? localStorage.getItem(CUR) || '' : ''; } catch (e) {}
  for (;;) {
    const r = await fetch(`${BASE}/rest/v1/${C.table}?select=key,data,updated_at&order=updated_at.asc,key.asc&limit=300${cur ? '&updated_at=gte.' + encodeURIComponent(cur) : ''}`, { headers: await headers() });
    if (!r.ok) throw new Error(r.status);
    const rows = await r.json(), last = rows.length ? rows[rows.length - 1].updated_at : cur;
    for (const { key, data } of rows) { if (dirty.has(key) || JSON.stringify(R[key]) === JSON.stringify(data)) continue; R[key] = data; changed.push(key); idbSet('rows', key, { data }).catch(() => {}); }
    const end = rows.length < 300 || last === cur; cur = last; if (end) break;
  }
  try { localStorage.setItem(CUR, cur); } catch (e) {}
  return changed;
}
const lectures = () => Object.keys(R).filter(k => k.startsWith('lec:') && R[k] && !R[k].del).map(k => R[k]).sort((a, b) => a.n - b.n || a.at - b.at);
const inkKey = (id, b, p) => `ink:${id}:${b}:${p}`;
const inkOf = (id, b, p) => (R[inkKey(id, b, p)] || {}).ink || [];
addEventListener('beforeunload', e => { if (dirty.size) { flush(); e.preventDefault(); } });

function status(){
  const t = !REMOTE ? (saveOk ? '💾 Lưu trên máy này' : '⚠️ Chưa lưu được') : !saveOk ? '⚠️ Chưa lưu, đang thử lại' : dirty.size ? 'Đang lưu…' : '✓ Đã lưu';
  document.querySelectorAll('[data-lsave]').forEach(e => { e.textContent = t; });
}

/* ---------- Sách ---------- */
const docs = {}; let libp = null;
const lib = () => libp || (libp = import(PDFJS + 'legacy/build/pdf.min.mjs').then(async m => {
  // Worker khác tên miền phải bọc trong blob
  m.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([`import "${PDFJS}legacy/build/pdf.worker.min.mjs";`], { type: 'text/javascript' }));
  return m;
}).catch(e => { libp = null; throw e; }));
const bookInfo = id => (R.books || {})[id];
const netOf = i => isTeacher() && i.full ? null : i.net;
async function bookBlob(id, onPct){
  const info = bookInfo(id); if (!info) return null; const src = isTeacher() && info.full || info;
  const c = await idbGet('files', id).catch(() => null);
  if (c && c.at === info.at) return c.blob;
  if (!REMOTE) return null;
  const parts = []; let n = 0;
  for (let i = 0; i < src.parts; i++) {
    const r = await fetch(`${BASE}/storage/v1/object/authenticated/${C.bucket}/${src.path}-${i}.pdf`, { headers: await headers() });
    if (!r.ok) throw new Error('book ' + r.status);
    const rd = r.body.getReader();
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; onPct && onPct(Math.min(99, Math.round(n / src.size * 100))); }
  }
  const blob = new Blob(parts, { type: 'application/pdf' });
  idbSet('files', id, { at: info.at, blob }).catch(() => {});
  return blob;
}
/* Bản nét (info.net): sách gốc nặng vài trăm MB nên chỉ tải khúc nào cần cho trang đang xem, rồi nhớ trên máy */
const KH = 524288, PDFOPT = { cMapUrl: PDFJS + 'cmaps/', cMapPacked: true, standardFontDataUrl: PDFJS + 'standard_fonts/' };
const wait = ms => new Promise(ok => setTimeout(ok, ms));
async function netGet(net, a, z){ // byte a..z của cả cuốn; các phần tải lên dài net.chunk
  const out = new Uint8Array(z - a), jobs = [];
  for (let x = a; x < z;) { const part = Math.floor(x / net.chunk), o = part * net.chunk, y = Math.min(z, o + net.chunk, x + 4 * KH), from = x; jobs.push([part, from - o, y - o, from - a]); x = y; }
  await Promise.all(jobs.map(async ([part, f, t, at]) => {
    for (let n = 0;; n++) {
      try {
        const r = await fetch(`${BASE}/storage/v1/object/authenticated/${C.bucket}/${net.path}-${part}.pdf`, { headers: { ...await headers(), Range: `bytes=${f}-${t - 1}` } });
        if (r.status !== 206 && r.status !== 200) throw new Error('book ' + r.status);
        let d = new Uint8Array(await r.arrayBuffer()); if (r.status === 200 && d.length > t - f) d = d.subarray(f, t);
        if (d.length !== t - f) throw new Error('book short'); out.set(d, at); return;
      } catch (e) { if (!auth || n > 7) throw e; await wait(Math.min(15000, 600 * 2 ** n)); }
    }
  }));
  return out;
}
async function netRange(net, a, z){
  const key = i => `net:${net.path}:${i}`, i0 = Math.floor(a / KH), i1 = Math.ceil(z / KH), got = await Promise.all(Array.from({ length: i1 - i0 }, (_, i) => idbGet('files', key(i0 + i)).catch(() => null)));
  for (let i = 0; i < got.length; i++) if (!got[i]) {
    let j = i; while (j < got.length && !got[j]) j++; const s = (i0 + i) * KH, d = await netGet(net, s, Math.min(net.size, (i0 + j) * KH));
    for (let k = i; k < j; k++) { got[k] = d.slice((k - i) * KH, (k - i + 1) * KH); idbSet('files', key(i0 + k), got[k]).catch(() => {}); } i = j;
  }
  const out = new Uint8Array(z - a); got.forEach((d, i) => { const s = (i0 + i) * KH, f = Math.max(0, a - s), t = Math.min(d.length, z - s); if (t > f) out.set(d.subarray(f, t), s + f - a); }); return out;
}
async function openNet(net){
  const m = await lib(); let bad; const fail = new Promise((_, no) => { bad = no; }); fail.catch(() => {});
  class Tr extends m.PDFDataRangeTransport { requestDataRange(a, z){ netRange(net, a, z).then(d => this.onDataRange(a, d), bad); } }
  const pdf = await Promise.race([m.getDocument({ range: new Tr(net.size, null), rangeChunkSize: KH, disableAutoFetch: true, disableStream: true, ...PDFOPT }).promise, fail]);
  return pdf;
}
async function openBook(id, onPct){
  const info = bookInfo(id); if (!info) return null;
  if (docs[id] && docs[id].at === info.at && docs[id].net === (netOf(info) || {}).path) return docs[id].pdf;
  const net = netOf(info); if (net && REMOTE) {
    try {
      const pdf = await openNet(net), d = docs[id] = { at: info.at, net: net.path, pdf };
      d.base = (async () => { const c = await idbGet('files', id); if (!c || c.at !== info.at) return null; const m = await lib(); return m.getDocument({ data: await c.blob.arrayBuffer(), ...PDFOPT }).promise; })().catch(() => null);
      return pdf;
    } catch (e) { if (!auth) throw e; console.warn('net', e); }
  }
  const blob = await bookBlob(id, onPct); if (!blob) return null;
  const m = await lib();
  const pdf = await m.getDocument({ data: await blob.arrayBuffer(), cMapUrl: PDFJS + 'cmaps/', cMapPacked: true, standardFontDataUrl: PDFJS + 'standard_fonts/' }).promise;
  docs[id] = { at: info.at, net: (netOf(info) || {}).path, pdf };
  return pdf;
}
// Sách quá nặng (kho miễn phí nhận tối đa 50 MB mỗi file): vẽ lại từng trang thành ảnh vừa đủ nét rồi ghép thành PDF mới.
const LIMIT = 60e6, CHUNK = 40e6; // tải lên theo khúc 40 MB
async function shrink(pdf, onPct, max, keep){ // keep: sách chụp ảnh, giữ đúng số điểm ảnh gốc và gần như không nén
  const cv = document.createElement('canvas'), n = Math.min(max || 1e9, pdf.numPages);
  const shot = async (i, w, q) => {
    const p = await pdf.getPage(i), v = p.getViewport({ scale: 1 }), vv = p.getViewport({ scale: w ? w / v.width : 1 });
    cv.width = Math.round(vv.width); cv.height = Math.round(vv.height);
    await p.render({ canvasContext: cv.getContext('2d'), viewport: vv, intent: 'print' }).promise; // print: không dừng khi chuyển cửa sổ
    const b = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', q)); p.cleanup();
    return { b, w: cv.width, h: cv.height, pw: v.width, ph: v.height };
  };
  const enc = new TextEncoder(), out = [], off = []; let len = 0;
  const add = x => { const d = typeof x === 'string' ? enc.encode(x) : x; out.push(d); len += d.size ?? d.length; };
  const obj = (no, ...xs) => { off[no] = len; add(no + ' 0 obj\n'); xs.forEach(add); add('\nendobj\n'); };
  add('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>');
  obj(2, `<</Type/Pages/Count ${n}/Kids[${Array.from({ length: n }, (_, i) => 3 + i * 3 + ' 0 R').join(' ')}]>>`);
  for (let i = 1; i <= n; i++) {
    const s = await shot(i, keep ? 0 : 1500, keep ? .92 : .65), o = i * 3, c = `q ${s.pw} 0 0 ${s.ph} 0 0 cm /I Do Q`;
    obj(o, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${s.pw} ${s.ph}]/Contents ${o + 1} 0 R/Resources<</XObject<</I ${o + 2} 0 R>>>>>>`);
    obj(o + 1, `<</Length ${c.length}>>stream\n${c}\nendstream`);
    obj(o + 2, `<</Type/XObject/Subtype/Image/Width ${s.w}/Height ${s.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${s.b.size}>>stream\n`, s.b, '\nendstream');
    onPct && onPct(Math.round(i / n * 100));
  }
  const x = len, N = off.length;
  add(`xref\n0 ${N}\n0000000000 65535 f \n` + off.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer<</Size ${N}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(out, { type: 'application/pdf' });
}
async function sendPart(blob, path, i){
  const r = await fetch(`${BASE}/storage/v1/object/${C.bucket}/${path}-${i}.pdf`, { method: 'POST', headers: { ...await headers(), 'Content-Type': 'application/pdf' }, body: blob.slice(i * CHUNK, (i + 1) * CHUNK, 'application/pdf') });
  if (!r.ok) { const e = new Error('upload ' + r.status); e.big = r.status === 413 || /too large|exceeded/i.test(await r.text()); throw e; }
}
/* Thêm bản nét cho cuốn đã có: từng trang phải trùng bản cũ thì nét bút mới không lệch */
async function addSharp(id, file, onText){
  const old = bookInfo(id); if (!REMOTE || !isTeacher() || !old) return;
  const path = `${id}-net-${Date.now()}`, parts = Math.ceil(file.size / CHUNK);
  for (let i = 0; i < parts; i++) { onText(`${i}/${parts}`); await sendPart(file, path, i); }
  put('books', { ...R.books, [id]: { ...bookInfo(id), net: { path, parts, size: file.size, chunk: CHUNK } } }); onText('xong');
}
/* Tách lại bản cho Bong (không có đáp án) từ bản đủ của chị */
async function recut(id, onText){
  const cfg = BOOKS.find(b => b.id === id), info = bookInfo(id); if (!REMOTE || !isTeacher() || !info || !info.full || !cfg.answersFrom) return;
  const pdf = await openBook(id), n = cfg.answersFrom + (cfg.offset || 0) - 1, cut = await shrink(pdf, p => onText('tách ' + p + '%'), n, cfg.scan), path = `${id}-net-${Date.now()}`, parts = Math.ceil(cut.size / CHUNK);
  for (let i = 0; i < parts; i++) { onText(`${i}/${parts}`); await sendPart(cut, path, i); }
  put('books', { ...R.books, [id]: { ...bookInfo(id), net: { path, parts, size: cut.size, chunk: CHUNK } } }); onText('xong'); return { trang: n, cut };
}
async function addBook(id, file, onText){
  const m = await lib();
  let pdf = await m.getDocument({ data: await file.arrayBuffer(), cMapUrl: PDFJS + 'cmaps/', cMapPacked: true, standardFontDataUrl: PDFJS + 'standard_fonts/' }).promise;
  const big = file.size > LIMIT;
  if (REMOTE && big && (BOOKS.find(b => b.id === id) || {}).answersFrom) { onText('Đang nén…'); file = await shrink(pdf, p => onText(`Đang nén… ${p}%`)); onText(REMOTE ? 'Đang tải lên…' : 'Đang lưu…'); }
  const at = Date.now(), pages = pdf.numPages, cfg = BOOKS.find(b => b.id === id) || {}, info = { at, pages, cover: await makeCover(pdf, id) };
  const send = async (blob, path) => {
    const parts = Math.ceil(blob.size / CHUNK);
    for (let i = 0; i < parts; i++) {
      onText(`Đang tải lên… ${Math.round(i / parts * 100)}%`);
      await sendPart(blob, path, i);
    }
    return { path, parts, size: blob.size };
  };
  if (REMOTE) {
    if (cfg.answersFrom) { // Bong chỉ nhận bản không có trang đáp án; bản đủ tên "gv-" chỉ chị tải được
      const cut = await shrink(pdf, p => onText(`Đang tách đáp án… ${p}%`), cfg.answersFrom + (cfg.offset || 0) - 1, cfg.scan), s = await send(cut, `${id}-${at}`);
      Object.assign(info, s, { net: { ...s, chunk: CHUNK }, full: await send(file, `gv-${id}-${at}`) });
    } else { const s = await send(file, `${id}-${at}`); Object.assign(info, s, { net: { ...s, chunk: CHUNK } }); }
  }
  pdf.destroy();
  if (!REMOTE || !info.net) await idbSet('files', id, { at, blob: new Blob([file], { type: 'application/pdf' }) });
  put('books', { ...(R.books || {}), [id]: info });
}

/* ---------- Dùng chung cho hai trang tổng quan ---------- */
let host = null, page = 'le', asBong = false, showAll = false;
const T = () => isTeacher() && !asBong;
const CLOCK = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 6.5V12l3.5 2.2"/></svg>';
const fmtDay = t => { const d = new Date(t); return `${d.getDate()} tháng ${d.getMonth() + 1} (${['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getDay()]})`; };
const today = () => { const d = new Date(), p2 = x => String(x).padStart(2, '0'); return p2(d.getDate()) + '/' + p2(d.getMonth() + 1); };
const coverOf = id => { const i = bookInfo(id); return i && i.cover ? `<img alt="" src="${esc(i.cover)}">` : '<i class="nocov"></i>'; };
const pagesIn = (l, b) => l.pages.filter(x => x.b === b).sort((x, y) => x.p - y.p);
const foot = () => `<div class="lfoot"><span data-lsave></span>${REMOTE ? '<button class="llink" data-l="out">Đổi mã</button>' : ''}</div>`;
const more = (n, shown) => n > shown ? `<button class="btn lmore" data-l="all">Xem ${n - shown} buổi cũ hơn</button>` : '';
function render(main, which){
  if (main) host = main; if (which) page = which;
  if (!host || !host.isConnected || (!main && !host.querySelector('[data-lroot]'))) return;
  if (!signedIn()) { gate(); return; }
  host.innerHTML = page === 'le' ? `<div class="lx bgi" data-lroot>${homeLe()}</div>` : `<div class="lx" data-lroot>${homeWb()}${foot()}</div>`; status(); if (page === 'le') BaiGiang.show(host.querySelector('.bgi'));
}
function gate(){
  host.innerHTML = `<div class="lx lgate" data-lroot><h1>Nhập mã để vào học</h1>
    <form class="lcode"><input type="password" autocomplete="current-password" aria-label="Mã vào" placeholder="Mã" required><button class="btn lnew">Vào</button></form>
    <label class="lshow"><input type="checkbox"> Hiện mã đang gõ</label>
    <p data-lerr role="alert">Chỉ cần nhập một lần trên máy này.</p></div>`;
  host.querySelector('.lshow input').onchange = e => { host.querySelector('.lcode input').type = e.target.checked ? 'text' : 'password'; };
  host.querySelector('form').onsubmit = async e => {
    e.preventDefault(); const err = host.querySelector('[data-lerr]'), b = host.querySelector('form button'); b.disabled = true; err.textContent = 'Đang vào…';
    try { await login(e.target.querySelector('input').value.trim()); await pull().catch(() => {}); render(); }
    catch (x) { b.disabled = false; err.textContent = x.status === 400 ? 'Mã chưa đúng.' : x.status === 429 ? 'Thử nhiều lần quá, đợi một chút nhé.' : 'Không kết nối được, thử lại nhé.'; }
  };
}
const asBtn = () => isTeacher() ? `<button class="btn" data-l="as">${asBong ? 'Về chế độ của chị' : 'Xem như Bong'}</button>` : '';

/* ---------- Tổng quan Bài giảng ---------- */
const GAY = { eps1: ['#7C6BC4', '#fff', '한국어 표준교재'] }; // màu và chữ gáy sách; sách khác dùng màu xanh lá của bìa
const SUA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 013 3L8 19z"/></svg>', XOA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const sachKe = (b, i) => { const f = bookInfo(b.id), g = GAY[b.id] || ['#A9C813', '#25300a', b.name.replace('Sách tiếng', 'Tiếng').replace(' tiếng Hàn tổng hợp', '')], st = `style="--g:${g[0]};--c:${g[1]};--i:${i}"`,
  k = `<span class="dung"><span class="bong"></span><span class="khoi">${f && f.cover ? `<img class="truoc" alt="" src="${esc(f.cover)}">` : '<i class="truoc"></i>'}<span class="gay" aria-hidden="true">${esc(g[2])}</span><span class="giay"></span></span><span class="cham"></span></span>`;
  return f ? `<button class="bk" data-l="book" data-id="${b.id}" ${st}>${k}<span class="ten" data-lb="${b.id}">${esc(b.name)}</span></button>`
    : `<label class="bk" ${st}>${k}<span class="ten">${esc(b.name)}</span><small data-lb="${b.id}">Chọn file PDF</small><input type="file" accept="application/pdf,.pdf" data-lfile="${b.id}" aria-label="File PDF ${esc(b.name)}"></label>`; };
function homeLe(){
  const ls = lectures().reverse(), shown = showAll ? ls : ls.slice(0, 10);
  const h = `<div class="tuong">${BaiGiang.troi()}<div class="gioi"><div class="dau"><h1>Bài giảng</h1>${asBtn()}${T() ? '<button class="btn moi" data-l="new">＋ Buổi mới</button>' : ''}</div>${T()
    ? `<h2>Mở sách để dạy</h2><div class="ke"><i class="van"></i><i class="cot"></i>${BOOKS.map(sachKe).join('')}</div>` : '<div class="ke trong"><i class="van"></i></div>'}</div></div><div class="gioi duoi"><h2>Các buổi đã học</h2>`;
  if (!ls.length) return h + '<p class="lnone">Chưa có buổi nào.</p>' + foot() + '</div>';
  return h + '<div class="lrows">' + shown.map(l => `<div class="lrow"><button class="lopen" data-l="open" data-id="${l.id}"><span class="lpill">Buổi ${l.n}</span>
    <span class="ln"><strong>${esc(l.title || 'Bài giảng')}</strong><em>${fmtDay(l.at)}</em></span>
    <span class="lc">${BOOKS.map(b => { const n = pagesIn(l, b.id).length; return n ? `<span title="${esc(b.name)}">${coverOf(b.id)}<b>${n}</b> trang</span>` : ''; }).join('')}</span></button>
    ${T() ? `<button class="lic" data-l="name" data-id="${l.id}" aria-label="Đổi tên buổi ${l.n}" title="Đổi tên">${SUA}</button><button class="lic" data-l="del" data-id="${l.id}" aria-label="Xoá buổi ${l.n}" title="Xoá">${XOA}</button>` : ''}</div>`).join('') + '</div>' + more(ls.length, shown.length) + foot() + '</div>';
}
function newLecture(){
  const nums = [...(window.DAYS || []).map(d => +String(d.label).replace(/\D+/g, '') || 0), ...lectures().map(l => l.n)];
  const l = { id: Date.now().toString(36), n: lectures().length ? Math.max(...lectures().map(l => l.n)) + 1 : Math.max(1, ...nums), date: today(), title: '', pages: [], at: Date.now() };
  put('lec:' + l.id, l); return l;
}

/* ---------- Sách bài tập: giao bài và theo dõi ----------
   asg:<id> lần giao · wb:<id>:<trang> chữ của Bong · wbs:<id> đã nộp · wm:<id>:<trang> bút đỏ · ak:<id> ảnh đáp án (chỉ có khi chị mở) */
const WB = BOOKS.find(b => b.lessons) || { lessons: [] }, L = WB.lessons, OFF = WB.offset || 0;
const lesName = i => (i ? `Bài ${i}. ` : '') + L[i][0];
const lesPages = i => { const a = []; for (let p = L[i][1]; p < (L[i + 1] ? L[i + 1][1] : WB.answersFrom); p++) a.push(p); return a; };
const lesOf = p => { let k = 0; L.forEach((x, i) => { if (p >= x[1]) k = i; }); return k; };
const asgs = () => Object.keys(R).filter(k => k.startsWith('asg:') && R[k] && !R[k].del).map(k => R[k]).sort((a, b) => b.n - a.n || b.at - a.at);
const doneP = a => a.pages.filter(p => ((R[`wb:${a.id}:${p}`] || {}).ink || []).length).length;
const sent = a => R['wbs:' + a.id];
const pageTxt = ps => { const run = ps.length > 2 && ps.every((p, i) => !i || p === ps[i - 1] + 1); return 'Trang ' + (run ? `${ps[0]} đến ${ps[ps.length - 1]}` : ps.join(', ')); };
const curN = () => Math.max(1, ...lectures().map(l => l.n), ...(window.DAYS || []).map(d => +String(d.label).replace(/\D+/g, '') || 0));
function assign(n, pages){
  for (const i of new Set(pages.map(lesOf))) {
    const ps = pages.filter(p => lesOf(p) === i), old = asgs().find(a => a.n === n && a.les === i && !sent(a));
    if (old) put('asg:' + old.id, { ...old, pages: [...new Set([...old.pages, ...ps])].sort((a, b) => a - b) });
    else { const id = Date.now().toString(36) + i; put('asg:' + id, { id, n, les: i, pages: ps.sort((a, b) => a - b), at: Date.now() }); }
  }
}
function homeWb(){
  if (!bookInfo(WB.id)) return '<div class="lt"><h1>Sách bài tập</h1></div><p class="lnone">Chưa có sách bài tập.</p>';
  const as = asgs(), shown = showAll ? as : as.slice(0, 10), tot = as.reduce((s, a) => s + a.pages.length, 0), ok = as.filter(sent).reduce((s, a) => s + a.pages.length, 0);
  let h = `<div class="lt"><h1>Sách bài tập</h1>${asBtn()}${T() ? '<button class="btn lnew" data-l="give">＋ Giao bài</button>' : ''}</div>`;
  if (!as.length) return h + `<p class="lnone">${T() ? 'Chưa giao trang nào.' : 'Chị chưa giao bài nào.'}</p>`;
  h += `<p class="lsum">${T() ? 'Bong đã nộp' : 'Em đã nộp'} <b>${ok}</b> trên ${tot} trang được giao</p>`;
  return h + '<div class="lrows">' + shown.map(a => { const d = doneP(a), s = sent(a), n = a.pages.length;
    return `<div class="lrow wrow"><button class="lopen" data-l="work" data-id="${a.id}"><span class="lpill">Buổi ${a.n}</span><span class="wn"><strong>${esc(lesName(a.les))}</strong><small>${pageTxt(a.pages)}</small></span>
      <span class="wq"><span><b>${d}/${n}</b> trang</span><i><u style="width:${d / n * 100}%"></u></i></span><span class="wst ${s ? 'ok' : ''}">${s ? (a.done ? '✓ Đã chữa' : '✓ Đã nộp') : d ? 'Đang làm' : 'Chưa làm'}</span></button>
      ${T() ? `<button class="lsw" role="switch" aria-checked="${!!a.ans}" data-l="ans" data-id="${a.id}"><i></i>Cho xem đáp án</button><button class="lic" data-l="undo-give" data-id="${a.id}" aria-label="Bỏ lần giao này" title="Bỏ giao">✕</button>` : `<span class="wans">${a.ans ? 'Có đáp án' : 'Chưa mở đáp án'}</span>`}</div>`; }).join('') + '</div>' + more(as.length, shown.length);
}
/* Màn hình chọn trang để giao */
let G = null; const thumbs = {};
async function pageCanvas(p, w){ const pdf = await openBook(WB.id), pp = await pdf.getPage(p + OFF), v = pp.getViewport({ scale: 1 }), q = pp.getViewport({ scale: w / v.width }), c = document.createElement('canvas'); c.width = q.width; c.height = q.height; await pp.render({ canvasContext: c.getContext('2d'), viewport: q, intent: 'print' }).promise; return c; }
function openGive(){
  G = { sel: new Set(), les: (asgs()[0] || { les: 1 }).les, n: curN() };
  host.innerHTML = `<div class="lx" data-lroot data-give><div class="lt"><h1>Giao bài cho Buổi <input class="gnum" inputmode="numeric" value="${G.n}" aria-label="Số buổi"></h1><button class="btn" data-l="give-x">Đóng</button></div>
    <p class="lsum">Bấm vào trang để xem to. Bấm ô tròn để chọn.</p><div class="gas"><div class="gls">${L.map((x, i) => `<button data-l="gles" data-id="${i}"><b>${i || ''}</b><span>${esc(x[0])}</span></button>`).join('')}</div><div class="ggd"></div></div>
    <div class="gft"><div><p></p><button class="btn lnew" data-l="give-ok">Giao bài</button></div></div>
    <dialog class="gdg" aria-label="Xem trang"><div class="gdt"><b></b><button class="btn" data-l="big-x">Đóng</button></div><div class="gdm"></div><div class="gdb"><button class="btn" data-l="big-p">‹ Trang trước</button><button class="btn lnew" data-l="big-ok"></button><button class="btn" data-l="big-n">Trang sau ›</button></div></dialog></div>`;
  host.querySelector('.gnum').oninput = e => { G.n = parseInt(e.target.value, 10) || 0; };
  host.querySelector('.gdg').onclick = e => { if (e.target.matches('dialog')) e.target.close(); };
  gles(G.les);
}
async function gles(i){
  G.les = i; const g = G; host.querySelectorAll('.gls button').forEach(b => b.classList.toggle('on', +b.dataset.id === i));
  const gd = host.querySelector('.ggd'); gd.innerHTML = lesPages(i).map(p => `<div class="gth" data-p="${p}"><button data-l="big" data-id="${p}"><span class="gim"></span>Trang ${p}</button><button class="gtk" data-l="tick" data-id="${p}" aria-label="Chọn trang ${p}">✓</button></div>`).join(''); gsync();
  try { for (const p of lesPages(i)) { const c = thumbs[p] || (thumbs[p] = await pageCanvas(p, 420)); if (G !== g || g.les !== i) return; const s = gd.querySelector(`[data-p="${p}"] .gim`); s && s.replaceChildren(c); } } catch (e) { gd.insertAdjacentHTML('afterbegin', '<p>Không mở được sách, thử lại nhé.</p>'); }
}
function gsync(){
  const a = [...G.sel].sort((x, y) => x - y); host.querySelectorAll('.gth').forEach(t => t.classList.toggle('on', G.sel.has(+t.dataset.p)));
  host.querySelector('.gft p').innerHTML = a.length ? `Đã chọn <b>${a.length} trang</b>: ${a.join(', ')}` : 'Chưa chọn trang nào'; host.querySelector('[data-l=give-ok]').disabled = !a.length;
  if (G.big) { const o = G.sel.has(G.big), b = host.querySelector('[data-l=big-ok]'); b.textContent = o ? '✓ Đã chọn, bấm để bỏ' : 'Chọn trang này'; b.classList.toggle('un', o); }
}
async function big(p){
  if (p < L[0][1] || p >= WB.answersFrom) return; const g = G; g.big = p; if (lesOf(p) !== g.les) gles(lesOf(p)); gsync();
  const d = host.querySelector('.gdg'); d.querySelector('b').textContent = 'Trang ' + p; if (!d.open) { d.showModal(); d.onclose = () => unstep('b'); step1('b'); } const m = d.querySelector('.gdm');
  const c = await pageCanvas(p, 1300); if (G === g && g.big === p) { m.replaceChildren(c); m.scrollTop = 0; }
}
/* Đáp án: cắt đúng phần của bài đó, không lộ đáp án bài khác */
async function answerImgs(les){
  const out = [], S = WB.answerStarts || [], a = S[les], z = S[les + 1] || [152, 1, .945], regs = [];
  for (let k = a[0] * 2 + a[1]; k <= z[0] * 2 + z[1]; k++) { const y0 = k === a[0] * 2 + a[1] ? a[2] - .008 : .075, y1 = k === z[0] * 2 + z[1] ? z[2] - .012 : .945; if (y1 - y0 > .04) regs.push([k >> 1, k % 2 ? .5 : .05, y0, .45, y1 - y0]); }
  for (const [p, x, y, w, h] of regs) { const c = await pageCanvas(p, 1700), o = document.createElement('canvas'); o.width = w * c.width; o.height = h * c.height; o.getContext('2d').drawImage(c, -x * c.width, -y * c.height); out.push(o.toDataURL('image/jpeg', .72)); } return out;
}

/* ---------- Bấm nút ở trang tổng quan ---------- */
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-l]'); if (!b) return; const a = b.dataset.l, id = b.dataset.id;
  const sure = fn => { if (b.dataset.sure) fn(); else { const t = b.innerHTML; b.dataset.sure = 1; b.classList.add('sure'); b.textContent = 'Xoá?'; setTimeout(() => { if (b.isConnected) { b.innerHTML = t; b.classList.remove('sure'); delete b.dataset.sure; } }, 3000); } };
  switch (a) {
    case 'as': asBong = !asBong; render(); break;
    case 'all': showAll = true; render(); break;
    case 'new': openLecture(newLecture().id, true); break;
    case 'book': { const l = lectures().filter(x => x.date === today()).pop() || newLecture(); openLecture(l.id, true, id); break; }
    case 'open': openLecture(id, T()); break;
    case 'name': {
      const inp = document.createElement('input'), o = b.closest('.lrow').querySelector('.lopen'); inp.className = 'lname'; inp.value = R['lec:' + id].title || ''; inp.placeholder = 'Tên buổi'; inp.setAttribute('aria-label', 'Tên buổi');
      o.replaceWith(inp); inp.focus(); let done = false; const save = ok => { if (done) return; done = true; if (ok) put('lec:' + id, { ...R['lec:' + id], title: inp.value.trim() }); render(); };
      inp.onblur = () => save(true); inp.onkeydown = k => { if (k.key === 'Enter') save(true); if (k.key === 'Escape') save(false); }; break;
    }
    case 'del': sure(() => { put('lec:' + id, { ...R['lec:' + id], del: true }); render(); }); break;
    case 'undo-give': sure(() => { put('asg:' + id, { ...R['asg:' + id], del: true }); render(); }); break;
    case 'ans': {
      const g = R['asg:' + id], on = !g.ans; b.setAttribute('aria-checked', on);
      try { put('ak:' + id, on ? { img: await answerImgs(g.les) } : { img: [] }); put('asg:' + id, { ...R['asg:' + id], ans: on }); } catch (x) {} render(); break;
    }
    case 'work': openWork(id); break;
    case 'give': openGive(); if (G) step1('g'); break;
    case 'give-x': G = null; render(); unstep('g'); break;
    case 'gles': gles(+id); break;
    case 'tick': G.sel.has(+id) ? G.sel.delete(+id) : G.sel.add(+id); gsync(); break;
    case 'big': big(+id); break;
    case 'big-p': big(G.big - 1); break;
    case 'big-n': big(G.big + 1); break;
    case 'big-ok': G.sel.has(G.big) ? G.sel.delete(G.big) : G.sel.add(G.big); gsync(); break;
    case 'big-x': host.querySelector('.gdg').close(); break;
    case 'give-ok': if (!G.n) { host.querySelector('.gnum').focus(); break; } assign(G.n, [...G.sel]); G = null; render(); unstep('g'); break;
    case 'out':
      await flush(); if (dirty.size) { status(); return; }
      setAuth(null); for (const k in R) delete R[k]; for (const k in docs) delete docs[k]; try { localStorage.removeItem(CUR); } catch (x) {}
      await idb('rows', 'readwrite', o => o.clear()).catch(() => {}); await idb('files', 'readwrite', o => o.clear()).catch(() => {}); asBong = false; render();
  }
});
document.addEventListener('change', async e => {
  const id = e.target.dataset && e.target.dataset.lfile; if (!id || !e.target.files[0]) return;
  const say = t => { const o = document.querySelector(`[data-lb="${id}"]`); if (o) o.textContent = t; }; say('Đang mở…');
  try { await addBook(id, e.target.files[0], say); render(); } catch (x) { e.target.value = ''; say(x.big ? 'File quá lớn' : 'Không đọc được file, thử lại'); }
});

/* ---------- Bộ xem sách ----------
   teach: chị dạy, cuộn qua cả cuốn · view: Bong xem các trang của buổi · hw: Bong làm bài · mark: chị chữa. */
let V = null;
/* Nút trở lại của trình duyệt: mở sách (v), giao bài (g), xem to một trang (b) đều là một bước, bấm trở lại thì đóng đúng cái đang mở */
const step1 = k => { const s = history.state || {}; if (!s[k]) history.pushState({ ...s, [k]: 1 }, '', location.hash || '#trang-dau'); };
const unstep = k => { if ((history.state || {})[k]) history.back(); };
addEventListener('popstate', e => {
  const s = e.state || {}, d = host && host.querySelector('.gdg');
  if (d && d.open && !s.b) d.close();
  if (V && !s.v) closeView(true);
  if (G && !s.g) { G = null; render(); }
  if (s.v && !V || s.g && !G || s.b && !(d && d.open)) history.back(); // bước cũ của màn đã đóng thì bỏ qua
}, true);
if ((history.state || {}).v || (history.state || {}).g) history.back(); // tải lại trang khi đang mở sách
const lec = () => R['lec:' + V.id];
const btn = (k, t, x = '') => `<button class="lb" data-v2="${k}" ${x}>${t}</button>`;
const tool = (k, t, x = '') => `<button class="lb" data-tool="${k}" ${x}>${t}</button>`;
function shell(mode, id, label, top, bot){
  closeView(true); step1('v');
  const el = document.createElement('div'); el.className = 'lv lv-' + mode; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', label);
  el.innerHTML = `<div class="lvtop">${top}<button class="lvx" data-v2="close" aria-label="Đóng">✕</button></div><div class="lvbody"><aside class="lvside2"></aside><div class="lvstage" tabindex="0"><div class="lvlist"></div><div class="lvmsg" hidden></div></div><aside class="lvans" hidden></aside></div><div class="lvbot">${bot}</div>`;
  document.body.appendChild(el); document.documentElement.style.overflow = 'hidden';
  const q = s => el.querySelector(s);
  V = { mode, id, el, q, teach: mode === 'teach', stage: q('.lvstage'), list: q('.lvlist'), msg: q('.lvmsg'), side: q('.lvside2'), items: [], at: {}, hist: [], zoom: 1, seq: 0, page: 1, showInk: true, tool: 'pen', prevFocus: document.activeElement };
  V.pen = mode === 'teach' || mode === 'mark'; const me = V;
  el.addEventListener('click', onView); gestures(me);
  V.ro = new ResizeObserver(() => { clearTimeout(me.rt); me.rt = setTimeout(() => { if (V !== me) return; me.teach && me.items.length ? zoomAt(me.zoom) : relayout(); }, 100); }); V.ro.observe(V.stage);
  if (V.teach) V.stage.addEventListener('scroll', () => { if (!me.sr) me.sr = requestAnimationFrame(() => { me.sr = 0; V === me && seePage(); }); }, { passive: true });
  V.stage.focus({ preventScroll: true });
  if (REMOTE) { sync(); V.timer = setInterval(sync, 4000); }
  return V;
}
const ZOOM = btn('out', '−', 'aria-label="Thu nhỏ"') + btn('in', '＋', 'aria-label="Phóng to"');
const UNDO = btn('undo', 'Hoàn tác');
const FINGER = matchMedia('(pointer:coarse)').matches ? btn('finger', 'Viết bằng tay', 'aria-pressed="false"') : '';
function openLecture(id, teach, want){
  const l = R['lec:' + id]; if (!l) return; const p2 = l.date;
  shell(teach ? 'teach' : 'view', id, 'Buổi ' + l.n, `<div class="lvrib"><small>Buổi</small><b>${l.n}</b><i>${esc(p2)}</i></div><div class="lvshelf">${BOOKS.map(b => `<button data-sec="${b.id}">${coverOf(b.id)}<span>${esc(b.name)}</span></button>`).join('')}</div>`,
    teach ? `<span class="ltools">${['red', 'blue', 'black'].map((c, i) => tool(c, `<i style="background:${COLORS[c]}"></i>`, `aria-label="Bút ${['đỏ', 'xanh', 'đen'][i]}"`)).join('')}${tool('hl', 'Dạ quang')}${tool('er', 'Tẩy')}${UNDO}${FINGER}</span><span class="sp"></span><span data-lsave></span>${btn('give', 'Giao trang này', 'hidden')}${btn('add', '')}${ZOOM}<form class="lvgo"><label>Trang <input inputmode="numeric" aria-label="Số trang"></label><span></span></form>`
      : `${btn('ink', 'Ẩn nét bút')}<span class="sp"></span>${ZOOM}`);
  if (!teach) { showBook((BOOKS.find(b => pagesIn(l, b.id).length) || BOOKS[0]).id); return; }
  V.q('.lvgo').onsubmit = e => { e.preventDefault(); const n = parseInt(V.q('.lvgo input').value, 10); if (n) turnTo(V.book, n + offOf(V.book)); V.stage.focus(); };
  setTool('red'); const last = l.pages[l.pages.length - 1], has = b => b && bookInfo(b), pos = R.pos || {}, first = (BOOKS.find(b => has(b.id)) || {}).id;
  const bk = want || (last && has(last.b) ? last.b : has(pos.book) ? pos.book : first);
  if (!bk) { nav(); say('Chưa có sách. Đóng lại rồi chọn file PDF nhé.'); return; }
  turnTo(bk, last && last.b === bk ? last.p : pos[bk] || 1);
}
function openWork(id){
  const a = R['asg:' + id]; if (!a) return; const mk = T();
  const v = shell(mk ? 'mark' : 'hw', id, lesName(a.les), `<div class="lvh"><h1>${esc(lesName(a.les))}</h1><p></p></div>${btn('key', 'Xem đáp án', 'aria-pressed="false" hidden')}`,
    `<span class="ltools">${tool('pen', mk ? 'Bút đỏ' : 'Bút')}${tool('er', 'Tẩy')}${UNDO}${FINGER}</span><span class="sp"></span><span data-lsave></span>${ZOOM}${btn('send', '', 'data-main')}`);
  v.book = WB.id; setTool('pen'); workBar(); showPages(WB.id, a.pages.map(p => p + OFF));
}
const offOf = b => (BOOKS.find(x => x.id === b) || {}).offset || 0;
function workBar(){
  const a = R['asg:' + V.id], s = sent(a), mk = V.mode === 'mark', b = V.q('[data-v2=send]');
  V.pen = mk || (!s && !(REMOTE && isTeacher()));
  V.q('.lvh p').innerHTML = `Buổi ${a.n}, ${mk && !s ? 'Bong chưa nộp, đã làm <b>' + doneP(a) + '</b> trên ' + a.pages.length : (s ? 'đã nộp ' : '') + '<b>' + a.pages.length + '</b>'} trang${!mk && a.done ? ', chị đã chữa' : ''}`;
  b.textContent = mk ? (a.done ? '✓ Đã chữa' : 'Chữa xong') : s ? '✓ Đã nộp' : 'Nộp bài'; b.disabled = !mk && !!s; b.hidden = mk && !s;
  V.q('.ltools').hidden = !V.pen; V.q('[data-v2=key]').hidden = !mk && !a.ans; if (!mk && !a.ans) V.q('.lvans').hidden = true;
  V.items.forEach(it => it.el.classList.toggle('ro', !V.pen));
}
async function toggleKey(b){
  const p = V.q('.lvans'), me = V, on = p.hidden; p.hidden = !on; b.setAttribute('aria-pressed', on); relayoutSoon(); if (!on || p.childElementCount) return;
  p.innerHTML = '<p>Đang mở…</p>'; const a = R['asg:' + V.id];
  try { const im = me.mode === 'mark' ? await answerImgs(a.les) : (R['ak:' + a.id] || {}).img || []; if (V === me) p.innerHTML = '<h2>Đáp án</h2>' + im.map(s => `<img alt="Đáp án" src="${esc(s)}">`).join(''); } catch (e) { p.innerHTML = '<p>Không mở được đáp án.</p>'; }
}
const relayoutSoon = () => { const me = V; requestAnimationFrame(() => V === me && relayout()); setTimeout(() => V === me && relayout(), 60); };
async function sync(){
  const me = V; if (!me || document.hidden) return;
  try {
    const ch = await pull(); if (V !== me || !ch.length) return;
    if (me.mode === 'view') { nav(); if (pagesIn(lec(), me.book).map(x => x.p).join() !== me.items.map(x => x.p).join()) showBook(me.book); }
    if (me.mode === 'hw' || me.mode === 'mark') workBar();
    if (!me.cur) me.items.forEach(it => { if (keysOf(it.p).some(k => ch.includes(k))) inkAll(it); });
  } catch (e) {}
}
function closeView(popped){
  if (!V) return; ngStop(); const me = V, l0 = R['lec:' + me.id]; savePos(); V = null; clearInterval(me.timer); me.ro.disconnect(); me.io && me.io.disconnect(); me.items.forEach(it => it.task && it.task.cancel());
  if (me.teach && l0 && !l0.pages.length && !l0.title) put('lec:' + me.id, { ...l0, del: true }); // mở ra rồi đóng, chưa dạy gì
  me.el.remove(); document.documentElement.style.overflow = ''; flush(); render(); me.prevFocus && me.prevFocus.isConnected && me.prevFocus.focus(); if (!popped) unstep('v');
}
function say(t){ V.msg.textContent = t; V.msg.hidden = !t; V.list.hidden = !!t; }
const inLec = () => lec().pages.some(x => x.b === V.book && x.p === V.page);
function nav(){
  V.el.querySelectorAll('[data-sec]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sec === V.book));
  V.side.innerHTML = `<h2>Bài học hôm nay</h2><ul>${BOOKS.map(b => { const n = pagesIn(lec(), b.id).length; return `<li class="${b.id === V.book ? 'on' : ''} ${n ? '' : 'zero'}"><span>${esc(b.short || b.name)}</span><b>${n}<small>trang</small></b></li>`; }).join('')}</ul>`;
  if (!V.teach) return;
  const a = V.q('[data-v2=add]'), g = V.q('[data-v2=give]'), p = V.page - OFF; a.textContent = inLec() ? '✓ Trong buổi' : '＋ Thêm vào buổi'; a.setAttribute('aria-pressed', inLec());
  g.hidden = V.book !== WB.id || p < (L[0] || [0, 1e9])[1] || p >= WB.answersFrom; const on = asgs().some(x => x.n === lec().n && x.pages.includes(p)); g.textContent = on ? '✓ Đã giao' : 'Giao trang này'; g.setAttribute('aria-pressed', on);
}
async function turnTo(book, p){
  savePos(); p = Math.max(1, p);
  if (V.book === book && V.items.length) { toPage(p); return; }
  const me = V, pdf = await showPages(book, null, p); if (!pdf || V !== me) return;
  V.q('.lvgo span').textContent = '/ ' + (pdf.numPages - offOf(book)); pageNo(); savePos();
}
/* Dạy: cả cuốn nằm trong một dải cuộn dọc, trang nào tới gần mới vẽ */
const pageNo = () => { const i = V.q('.lvgo input'), n = V.page - offOf(V.book); if (document.activeElement !== i) i.value = n > 0 ? n : ''; };
function savePos(){ if (!V || !V.teach || !V.items.length) return; clearTimeout(V.posT); const pos = R.pos || {}, b = V.book; if (pos.book !== b || pos[b] !== V.page) put('pos', { ...pos, book: b, [b]: V.page }); }
function toPage(p){
  const it = V.items[Math.min(V.items.length, p) - 1]; if (!it) return; relayout(); V.stage.scrollTop = it.el.offsetTop - 10; V.page = it.p; nav(); pageNo();
}
function seePage(){
  if (V.cur || !V.items.length) return; const y = V.stage.scrollTop + V.stage.clientHeight * .4, a = V.items; let lo = 0, hi = a.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (a[m].el.offsetTop <= y) lo = m; else hi = m - 1; }
  if (a[lo].p === V.page) return; V.page = a[lo].p; nav(); pageNo(); const me = V; clearTimeout(me.posT); me.posT = setTimeout(() => V === me && savePos(), 1200);
}
function showBook(book){ const ps = pagesIn(lec(), book).map(x => x.p); if (V.book && V.items.length) V.at[V.book] = V.stage.scrollTop; return showPages(book, ps); }
async function showPages(book, ps, clamp){
  const me = V, n = ++me.seq, same = me.book === book && me.items.length; if (ng && ng.b !== book) ngStop(); me.book = book; me.hist = []; me.cur = null; if (clamp) { me.page = clamp; me.items = []; } if (me.mode === 'teach' || me.mode === 'view') nav();
  me.io && me.io.disconnect(); me.items.forEach(it => it.task && it.task.cancel());
  if (ps && !ps.length) { me.items = []; say(''); me.list.innerHTML = '<div class="lvpg lvblank">Hôm nay không học sách này</div>'; relayout(); return null; }
  try {
    if (!same) say('Đang mở sách…');
    const pdf = await openBook(book, x => { if (V === me && n === me.seq) say(`Đang tải sách… ${x}%`); }); if (V !== me || n !== me.seq) return null; me.base = (docs[book] || {}).base; me.net = !!(docs[book] || {}).net;
    if (!pdf) { say('Chưa có sách này trên máy.'); return null; }
    let items;
    if (clamp) { me.page = Math.min(pdf.numPages, clamp); me.total = pdf.numPages; me.pdf = pdf; const v = (await pdf.getPage(me.page)).getViewport({ scale: 1 }); items = Array.from({ length: pdf.numPages }, (_, i) => ({ p: i + 1, v })); }
    else items = await Promise.all(ps.filter(p => p <= pdf.numPages).map(async p => ({ p, pp: await pdf.getPage(p) }))); if (V !== me || n !== me.seq) return null;
    me.list.textContent = '';
    for (const it of items) { if (it.pp) it.v = it.pp.getViewport({ scale: 1 }); it.el = document.createElement('div'); it.el.className = 'lvpg' + (me.pen ? '' : ' ro'); it.el.innerHTML = '<canvas></canvas><canvas></canvas><canvas></canvas>'; it.c = [...it.el.children]; it.el.insertAdjacentHTML('beforeend', ngButtons(book, it.p)); it.c.forEach(c => { c.width = 0; }); me.list.appendChild(it.el); bindPen(me, it); }
    if (!me.teach) me.list.insertAdjacentHTML('beforeend', '<div class="lvend">Hết</div>');
    me.items = items; say(''); if (me.teach) toPage(me.page); else { relayout(); me.stage.scrollTop = me.at[book] || 0; }
    { const byEl = new Map(items.map(x => [x.el, x])); me.io = new IntersectionObserver(es => { for (const e of es) { const it = byEl.get(e.target); it.vis = e.isIntersecting; if (it.vis) paintItem(it); else { it.task && it.task.cancel(); it.c.forEach(c => { c.width = 0; }); it.w = 0; } } }, { root: me.stage, rootMargin: '900px 0px' }); items.forEach(it => me.io.observe(it.el)); }
    return pdf;
  } catch (e) { if (V === me && n === me.seq) say('Không mở được sách. Kiểm tra mạng rồi thử lại nhé.'); return null; }
}
/* Cỡ trang: thấy trọn một trang trên máy tính; trên tablet thì rộng hơn cho chữ đủ to */
function baseW(ratio){
  const sw = V.stage.clientWidth, wide = innerWidth > 700, side = wide && (V.mode === 'teach' || V.mode === 'view') ? 2 * V.side.offsetWidth + 24 : 28, avail = Math.max(200, sw - side);
  if (!wide) return sw - 16; const fit = (V.stage.clientHeight - 28) / ratio;
  return Math.min(avail, Math.max(fit, matchMedia('(pointer:coarse)').matches || V.mode === 'hw' || V.mode === 'mark' ? 720 : 0));
}
function sizeItem(it){ const r = it.v.height / it.v.width, w = Math.round(baseW(r) * V.zoom); it.el.style.width = w + 'px'; it.el.style.height = Math.round(w * r) + 'px'; }
function relayout(){
  const bl = V.list.querySelector('.lvblank'); if (bl) { const w = baseW(1.377); bl.style.width = w + 'px'; bl.style.height = w * 1.377 + 'px'; }
  let r0, w0; for (const it of V.items) { const r = it.v.height / it.v.width; if (r !== r0) { r0 = r; w0 = Math.round(baseW(r) * V.zoom); } it.el.style.width = w0 + 'px'; it.el.style.height = Math.round(w0 * r) + 'px'; }
  for (const it of V.items) if (it.vis) paintItem(it);
}
/* Sách là ảnh chụp: thu/phóng mượt rồi làm sắc nét độ sáng (tự tính, vì Safari cũ không có ctx.filter) */
const isScan = id => !!(BOOKS.find(b => b.id === id) || {}).scan;
function crisp(src, W1, H1){
  const s = Math.min(W1 / src.width, 1.5), w = Math.round(src.width * s), h = Math.round(src.height * s), c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, w, h);
  const im = g.getImageData(0, 0, w, h), d = im.data, n = w * h, y = new Float32Array(n), t = new Float32Array(n), sg = Math.max(.8, .2 + s), amt = .9 + .45 * s, r = Math.ceil(sg * 2), K = []; let sum = 0;
  for (let i = -r; i <= r; i++) sum += K[i + r] = Math.exp(-i * i / (2 * sg * sg)); for (let i = 0; i < K.length; i++) K[i] /= sum;
  for (let i = 0, j = 0; i < n; i++, j += 4) y[i] = .3 * d[j] + .59 * d[j + 1] + .11 * d[j + 2];
  for (let b = 0; b < h; b++) for (let a = 0, o = b * w; a < w; a++) { let v = 0; if (a >= r && a < w - r) for (let k = -r; k <= r; k++) v += y[o + a + k] * K[k + r]; else for (let k = -r; k <= r; k++) v += y[o + Math.min(w - 1, Math.max(0, a + k))] * K[k + r]; t[o + a] = v; }
  const row = new Float32Array(w);
  for (let b = 0; b < h; b++) {
    row.fill(0); for (let k = -r; k <= r; k++) { const o = Math.min(h - 1, Math.max(0, b + k)) * w, q = K[k + r]; for (let a = 0; a < w; a++) row[a] += t[o + a] * q; }
    for (let a = 0, i = b * w, j = i * 4; a < w; a++, i++, j += 4) { let e = (y[i] - row[a]) * amt; if (e > 0) e *= .5; d[j] += e; d[j + 1] += e; d[j + 2] += e; } // phần sáng nhẹ tay hơn để không viền trắng quanh chữ
  }
  g.putImageData(im, 0, 0); return c;
}
async function paintItem(it){
  if (!it.pp) {
    if (it.ld) return; it.ld = true; const me = V; let pp; try { pp = await me.pdf.getPage(it.p); } catch (e) {} it.ld = false;
    if (!pp || V !== me || !me.items.includes(it)) return; it.pp = pp; const v = pp.getViewport({ scale: 1 });
    if (Math.abs(v.height / v.width - it.v.height / it.v.width) > .002) { it.v = v; sizeItem(it); } else it.v = v; if (!it.vis) return;
  }
  const w = parseInt(it.el.style.width, 10), h = parseInt(it.el.style.height, 10); if (!w || it.w === w) return; it.w = w;
  const k = Math.min(window.devicePixelRatio || 1, Math.sqrt(16e6 / (w * h))), tmp = document.createElement('canvas'); tmp.width = Math.round(w * k); tmp.height = Math.round(h * k);
  for (const c of it.c.slice(1)) { c.width = tmp.width; c.height = tmp.height; } inkAll(it); it.task && it.task.cancel();
  const me = V, ok = () => V === me && it.vis && it.w === w, draw = async (pp, ss = 1) => { // ss: vẽ to hơn rồi thu lại, chữ nhỏ mới mịn
    const W1 = it.c[1].width, H1 = it.c[1].height, v1 = pp.getViewport({ scale: 1 }), sc = isScan(me.book) && ss > 0; tmp.width = Math.round(sc ? v1.width : W1 * ss); tmp.height = Math.round(sc ? v1.height : H1 * ss);
    const g = tmp.getContext('2d'); g.clearRect(0, 0, tmp.width, tmp.height); const task = it.task = pp.render({ canvasContext: g, viewport: pp.getViewport({ scale: tmp.width / v1.width }) });
    try { await task.promise; } catch (e) { return; } if (it.task !== task || !ok()) return;
    it.c[0].width = W1; it.c[0].height = H1; const o = it.c[0].getContext('2d'); o.imageSmoothingQuality = 'high'; o.drawImage(sc ? crisp(tmp, W1, H1) : tmp, 0, 0, W1, H1); tmp.width = 0; it.el.classList.remove('cho');
  };
  if (me.net) {
    if (!it.c[0].width) { it.el.classList.add('cho'); const b = await me.base; if (!ok()) return; if (b) try { await draw(await b.getPage(it.p)); } catch (e) {} } // bản cũ hiện trước
    await wait(180); if (!ok()) return; // lướt nhanh qua thì khỏi tải
  }
  await draw(it.pp, me.net ? Math.max(1, Math.min(3, 1600 / it.c[1].width)) : 1);
  if (ok() && REMOTE) for (const [n] of (ngAt[me.book] || {})[it.p] || []) ngGet(me.book, n).catch(() => {}); // tải sẵn để bấm là nghe ngay
}
/* Phóng to đúng chỗ đang nhìn */
function zoomAt(z, cx, cy){
  const s = V.stage, sr = s.getBoundingClientRect(); cx = cx ?? sr.left + s.clientWidth / 2; cy = cy ?? sr.top + s.clientHeight / 2;
  const it = V.items.find(i => i.el.getBoundingClientRect().bottom >= cy) || V.items[V.items.length - 1]; if (!it) return;
  const a = it.el.getBoundingClientRect(), fx = (cx - a.left) / a.width, fy = (cy - a.top) / a.height; V.zoom = Math.max(.6, Math.min(4, z)); relayout();
  const b = it.el.getBoundingClientRect(); s.scrollLeft += b.left + fx * b.width - cx; s.scrollTop += b.top + fy * b.height - cy;
}
function gestures(me){
  const s = me.stage; let pin = null, pan = null, tap = 0, raf = 0;
  const two = e => { const [a, b] = e.touches; return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 }; };
  s.addEventListener('touchstart', e => {
    if (me.pid != null && !me.byTouch) return; cancelAnimationFrame(raf);
    if (e.touches.length === 2) { me.cancel && me.cancel(); const t = two(e), l = me.list.getBoundingClientRect(); pin = { ...t, z: me.zoom, r: 1 }; pan = null; me.list.style.transformOrigin = `${t.x - l.left}px ${t.y - l.top}px`; e.preventDefault(); }
    else if (e.touches.length === 1 && me.pen && !me.finger) { const t = e.touches[0]; pan = { x: t.clientX, y: t.clientY, vy: 0, t: e.timeStamp }; }
  }, { passive: false });
  s.addEventListener('touchmove', e => {
    if (pin && e.touches.length === 2) { e.preventDefault(); pin.r = Math.max(.6 / pin.z, Math.min(4 / pin.z, two(e).d / pin.d)); me.list.style.transform = `scale(${pin.r})`; return; }
    if (pan && e.touches.length === 1 && me.pid == null) { const t = e.touches[0], dy = t.clientY - pan.y; s.scrollLeft -= t.clientX - pan.x; s.scrollTop -= dy; pan.vy = .7 * dy / Math.max(1, e.timeStamp - pan.t) + .3 * pan.vy; pan.x = t.clientX; pan.y = t.clientY; pan.t = e.timeStamp; pan.m = true; }
  }, { passive: false });
  s.addEventListener('touchend', e => {
    if (pin) { if (e.touches.length < 2) { const p = pin; pin = null; me.list.style.transform = ''; if (Math.abs(p.r - 1) > .03) zoomAt(p.z * p.r, p.x, p.y); tap = 0; } return; }
    if (pan && pan.m) { let v = e.timeStamp - pan.t < 60 ? pan.vy * 16 : 0; const go = () => { if (Math.abs(v) < .4 || V !== me) return; s.scrollTop -= v; v *= .95; raf = requestAnimationFrame(go); }; go(); pan = null; tap = 0; return; }
    pan = null; if (me.pid != null || me.finger || e.target.closest('button')) return; const n = e.timeStamp; if (n - tap < 320) { const t = e.changedTouches[0]; tap = 0; if (Math.abs(me.zoom - 1) > .02) zoomAt(1, t.clientX, t.clientY); } else tap = n;
  });
  s.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); zoomAt(me.zoom * Math.exp(-e.deltaY / 300), e.clientX, e.clientY); } }, { passive: false });
}
function step(d){ const n = V.page + d; if (V.total && n >= 1 && n <= V.total) turnTo(V.book, n); }
function setTool(t){ V.tool = t; V.el.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === t)); }
function addPage(p = V.page){ if (V.teach && !lec().pages.some(x => x.b === V.book && x.p === p)) { put('lec:' + V.id, { ...lec(), pages: [...lec().pages, { b: V.book, p }] }); nav(); } }
function onView(e){
  const b = e.target.closest('button'); if (!b || !V) return;
  if (b.dataset.sec) { const k = b.dataset.sec; if (k !== V.book) V.teach ? turnTo(k, (R.pos || {})[k] || 1) : showBook(k); return; }
  if (b.dataset.tool) { setTool(b.dataset.tool); return; }
  if (b.dataset.nghe) { ngPlay(V.book, +b.dataset.nghe); V.stage.focus({ preventScroll: true }); return; }
  if (b.dataset.ng) { ngCtl(b.dataset.ng); return; }
  switch (b.dataset.v2) {
    case 'close': closeView(); break;
    case 'in': zoomAt(V.zoom * 1.2); break;
    case 'out': zoomAt(V.zoom / 1.2); break;
    case 'undo': undo(); break;
    case 'finger': V.finger = !V.finger; b.setAttribute('aria-pressed', V.finger); break;
    case 'ink': V.showInk = !V.showInk; b.textContent = V.showInk ? 'Ẩn nét bút' : 'Hiện nét bút'; V.items.forEach(inkAll); break;
    case 'key': toggleKey(b); break;
    case 'add': if (!V.items.length) break; if (inLec()) { put('lec:' + V.id, { ...lec(), pages: lec().pages.filter(x => !(x.b === V.book && x.p === V.page)) }); nav(); } else addPage(); break;
    case 'give': { const p = V.page - OFF, n = lec().n, a = asgs().find(x => x.n === n && x.pages.includes(p)); if (!a) assign(n, [p]); else if (!sent(a)) { const ps = a.pages.filter(x => x !== p); put('asg:' + a.id, { ...a, pages: ps, del: !ps.length }); } nav(); break; }
    case 'send': {
      const a = R['asg:' + V.id]; if (V.mode === 'mark') { put('asg:' + a.id, { ...a, done: !a.done }); workBar(); break; }
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Bấm lần nữa để nộp'; setTimeout(() => { if (b.isConnected && b.dataset.sure) { delete b.dataset.sure; workBar(); } }, 3500); break; }
      delete b.dataset.sure; put('wbs:' + a.id, { at: Date.now() }); workBar();
    }
  }
}
document.addEventListener('keydown', e => {
  if (!V || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.key === 'Escape') closeView();
  else if (V.pen && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
  else if (V.teach && e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  else if (V.teach && e.key === 'ArrowRight') { e.preventDefault(); step(1); }
});

/* ---------- File nghe của sách ----------
   Mỗi hình tai nghe trên trang có một nút. File ở kho riêng, tải về lần đầu rồi nhớ trên máy. */
const NGK = ['Hội thoại 1', 'Phát âm', 'Hội thoại 2', 'Biểu hiện hữu ích', 'Luyện nghe EPS-TOPIK'], PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg>', PAUSE = PLAY.replace('M7 4.5v15l12.5-7.5z', 'M6 4.5h4.2v15H6zM13.8 4.5H18v15h-4.2z');
const ngAt = {}; for (const b of BOOKS) if (b.nghe) { const m = ngAt[b.id] = {}; b.nghe.at.split(';').forEach((s, i) => { const [p, x, y] = s.split(',').map(Number); (m[p] = m[p] || []).push([i + 1, x, y]); }); }
let AU = null, ng = null, ngSlow = false; // ng: { b sách, n track, url }
const ngFile = {}, ngName = n => n < 28 ? 'Phần mở đầu' : `Bài ${Math.floor((n - 28) / 5) + 1} · ${NGK[(n - 28) % 5]}`;
function ngGet(b, n){
  const cf = BOOKS.find(x => x.id === b).nghe, k = `nghe:${cf.path}:${n}`; if (ngFile[k]) return ngFile[k];
  const job = (async () => {
    const old = await idbGet('files', k).catch(() => null); if (old) return old;
    for (let i = 0;; i++) try {
      const r = await fetch(`${BASE}/storage/v1/object/authenticated/${C.bucket}/${cf.path}-${n}.pdf`, { headers: await headers() }); if (!r.ok) throw new Error('nghe ' + r.status);
      const d = new Blob([await r.arrayBuffer()], { type: 'audio/mpeg' }); idbSet('files', k, d).catch(() => {}); return d;
    } catch (e) { if (!auth || i > 2) throw e; await wait(500 * 2 ** i); }
  })();
  ngFile[k] = job; job.then(() => { delete ngFile[k]; }, () => { delete ngFile[k]; }); return job;
}
const ngButtons = (b, p) => ((ngAt[b] || {})[p] || []).map(([n, x, y]) => { const l = n === 27; return `<button class="ngb${l ? ' trai' : ''}" data-nghe="${n}" aria-label="Nghe track ${n}, ${ngName(n)}" style="top:${y / 10}%;${l ? `right:${(977 - x) / 10}%` : `left:${(x - 23) / 10}%`}"><i><span class="a">${PLAY}</span><span class="b">${PAUSE}</span></i></button>`; }).join('');
const mmss = s => isFinite(s) ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '0:00';
function ngBar(txt){
  if (!V) return; let t = V.q('.ngt');
  if (!t) {
    V.q('.lvbody').insertAdjacentHTML('beforeend', `<div class="ngt" role="group" aria-label="Đang nghe" hidden><p></p><button data-ng="back" aria-label="Tua lại 5 giây">↺ 5s</button><button data-ng="play" class="ngp"></button><button data-ng="slow">Chậm</button><button data-ng="off" aria-label="Tắt nghe">✕</button><label><span>0:00</span><input type="range" min="0" max="1000" value="0" aria-label="Chỗ đang nghe"><span>0:00</span></label></div>`);
    t = V.q('.ngt'); const r = t.querySelector('input'); r.oninput = () => { if (AU.duration) AU.currentTime = r.value / 1000 * AU.duration; }; r.onchange = () => V && V.stage.focus();
  }
  t.hidden = !ng; const on = !!ng && !AU.paused && !txt;
  V.el.querySelectorAll('.ngb').forEach(b => b.classList.toggle('on', !!ng && ng.b === V.book && +b.dataset.nghe === ng.n && on)); if (!ng) return;
  t.querySelector('p').innerHTML = `<b>Track ${ng.n}</b>${txt || ngName(ng.n)}`; const p = t.querySelector('.ngp'); p.innerHTML = on ? PAUSE : PLAY; p.setAttribute('aria-label', on ? 'Dừng' : 'Nghe');
  t.querySelector('[data-ng=slow]').setAttribute('aria-pressed', ngSlow); ngTime();
}
function ngTime(){ const t = V && V.q('.ngt'); if (!t || !ng) return; const s = t.querySelectorAll('span'), d = ng.url ? AU.duration : 0, c = ng.url ? AU.currentTime : 0; s[0].textContent = mmss(c); s[1].textContent = mmss(d); t.querySelector('input').value = d ? c / d * 1000 : 0; }
const ngRate = () => { AU.defaultPlaybackRate = AU.playbackRate = ngSlow ? .75 : 1; };
function ngGo(){ AU.play().catch(() => ngBar()); }
async function ngPlay(b, n){
  if (!AU) { AU = new Audio(); AU.preservesPitch = true; ['play', 'pause', 'ended'].forEach(k => AU.addEventListener(k, () => ng && ng.url && ngBar())); AU.addEventListener('timeupdate', ngTime); AU.addEventListener('loadedmetadata', ngTime); }
  if (ng && ng.b === b && ng.n === n && ng.url) { AU.paused ? ngGo() : AU.pause(); return; }
  if (ng && ng.url) URL.revokeObjectURL(ng.url); AU.pause(); const me = ng = { b, n };
  // iPhone chỉ cho phát ngay trong lúc bấm: phát một đoạn lặng trước, tải xong thì thay file thật vào
  AU.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA='; AU.play().catch(() => {}); ngBar('Đang tải…');
  try { const f = await ngGet(b, n); if (ng !== me) return; me.url = URL.createObjectURL(f); AU.src = me.url; ngRate(); ngGo(); ngBar(); }
  catch (e) { if (ng === me) ngBar('Chưa tải được, bấm nghe lại nhé'); }
}
function ngStop(){ if (!ng) return; const u = ng.url; ng = null; AU.pause(); AU.removeAttribute('src'); u && URL.revokeObjectURL(u); ngBar(); }
function ngCtl(k){
  if (!ng) return; if (k === 'off') { ngStop(); V.stage.focus(); return; } if (k === 'play') { ngPlay(ng.b, ng.n); return; }
  if (k === 'slow') { ngSlow = !ngSlow; ngRate(); ngBar(); return; } if (ng.url) { AU.currentTime = Math.max(0, AU.currentTime - 5); if (AU.paused) ngGo(); }
}
/* Đưa file nghe lên kho riêng (chỉ mã của chị) */
async function addNghe(b, n, blob){
  const cf = BOOKS.find(x => x.id === b).nghe, r = await fetch(`${BASE}/storage/v1/object/${C.bucket}/${cf.path}-${n}.pdf`, { method: 'POST', headers: { ...await headers(), 'Content-Type': 'application/pdf' }, body: blob.slice(0, blob.size, 'application/pdf') });
  if (!r.ok) throw new Error(n + ' ' + r.status + ' ' + await r.text());
}

/* ---------- Bút ---------- */
COLORS.work = '#1B3A9A';
const keysOf = p => V.mode === 'hw' || V.mode === 'mark' ? [`wb:${V.id}:${p - OFF}`, `wm:${V.id}:${p - OFF}`] : [inkKey(V.id, V.book, p)];
const myKey = p => keysOf(p)[V.mode === 'mark' ? 1 : 0];
const inkAt = k => (R[k] || {}).ink || [];
function setup(x, st){ x.lineCap = x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = st.c === 'hl' ? '#FFD43B' : COLORS[st.c] || COLORS.red; x.globalAlpha = st.c === 'hl' ? .4 : 1; }
function seg(x, st, i){ const a = st.p; x.lineWidth = Math.max(4, st.w * (.5 + a[i + 2] / 100)); x.beginPath(); x.moveTo(a[i - 3], a[i - 2]); x.lineTo(a[i], a[i + 1]); x.stroke(); }
function stroke(x, st){
  const a = st.p; setup(x, st);
  if (a.length <= 3) { x.beginPath(); x.arc(a[0], a[1], st.w / 2, 0, 7); x.fill(); }
  else if (st.c === 'hl') { x.lineWidth = st.w; x.beginPath(); x.moveTo(a[0], a[1]); for (let i = 3; i < a.length; i += 3) x.lineTo(a[i], a[i + 1]); x.stroke(); }
  else for (let i = 3; i < a.length; i += 3) seg(x, st, i);
  x.globalAlpha = 1;
}
function clean(c){ const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); const s = c.width / W; x.setTransform(s, 0, 0, s, 0, 0); return x; }
function inkAll(it){ if (!it.c[1].width) return; const x = clean(it.c[1]); clean(it.c[2]); if (V.showInk) for (const k of keysOf(it.p)) for (const st of inkAt(k)) stroke(x, st); }
function save(p, ink){ put(myKey(p), { ink }); }
function undo(){ const h = V.hist.pop(); if (!h) return; save(h.p, h.ink); const it = V.items.find(i => i.p === h.p); it && inkAll(it); }
function bindPen(me, it){
  const cv = it.c[2]; let er = false, erased = false;
  const pt = e => { const r = cv.getBoundingClientRect(), s = W / r.width; return [Math.round((e.clientX - r.left) * s), Math.round((e.clientY - r.top) * s), e.pointerType === 'pen' ? Math.round((e.pressure || .5) * 100) : 50]; };
  const rub = (x, y) => {
    const ink = inkAt(myKey(it.p)), keep = ink.filter(st => { const a = st.p, lim = 45 + st.w / 2; for (let i = 0; i < a.length; i += 3) { const j = Math.max(0, i - 3), dx = a[i] - a[j], dy = a[i + 1] - a[j + 1], q = dx * dx + dy * dy, t = q ? Math.max(0, Math.min(1, ((x - a[j]) * dx + (y - a[j + 1]) * dy) / q)) : 0; if (Math.hypot(a[j] + t * dx - x, a[j + 1] + t * dy - y) < lim) return false; } return true; });
    if (keep.length !== ink.length) { if (!erased) { me.hist.push({ p: it.p, ink }); erased = true; } save(it.p, keep); inkAll(it); }
  };
  cv.addEventListener('pointerdown', e => {
    if (!me.pen || me.pid != null || (e.pointerType === 'touch' && (!me.finger || !e.isPrimary)) || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault(); cv.setPointerCapture(e.pointerId); me.pid = e.pointerId; me.byTouch = e.pointerType === 'touch'; const [x, y, p] = pt(e);
    me.cancel = () => { me.cur = null; me.pid = null; er = false; clean(cv); };
    if (me.tool === 'er' || e.button === 5 || e.buttons & 32) { er = true; erased = false; rub(x, y); return; }
    me.cur = { c: me.mode === 'hw' ? 'work' : me.tool === 'pen' ? 'red' : me.tool, w: me.tool === 'hl' ? 75 : 11, p: [x, y, p] }; stroke(clean(cv), me.cur);
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerId !== me.pid) return; let evs = e.getCoalescedEvents ? e.getCoalescedEvents() : []; if (!evs.length) evs = [e];
    if (er) { for (const v of evs) { const [x, y] = pt(v); rub(x, y); } return; } if (!me.cur) return;
    const a = me.cur.p, x = cv.getContext('2d'), hl = me.cur.c === 'hl'; if (!hl) setup(x, me.cur);
    for (const v of evs) { const n = pt(v); if (Math.hypot(a[a.length - 3] - n[0], a[a.length - 2] - n[1]) < 5) continue; a.push(...n); if (!hl) seg(x, me.cur, a.length - 3); } if (hl) stroke(clean(cv), me.cur);
  });
  const up = e => {
    if (e.pointerId !== me.pid) return; me.pid = null; if (er) { er = false; return; } const st = me.cur; me.cur = null; if (!st || V !== me) return;
    const ink = inkAt(myKey(it.p)); me.hist.push({ p: it.p, ink }); save(it.p, [...ink, st]); addPage(it.p); stroke(it.c[1].getContext('2d'), st); clean(cv);
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up); cv.addEventListener('contextmenu', e => me.pen && e.preventDefault());
}

/* ---------- Khởi động ---------- */
// Ảnh bìa nhỏ, lưu kèm thông tin sách để Bong thấy ngay cả khi chưa tải sách
async function makeCover(pdf, id){
  const [n, x, y, w, h] = (BOOKS.find(b => b.id === id) || {}).cover || [1, 0, 0, 1, 1], p = await pdf.getPage(n), v = p.getViewport({ scale: 1 }), q = p.getViewport({ scale: 260 / w / v.width }), c = document.createElement('canvas'), o = document.createElement('canvas');
  c.width = q.width; c.height = q.height; await p.render({ canvasContext: c.getContext('2d'), viewport: q, intent: 'print' }).promise; o.width = 260; o.height = Math.round(h * c.height); o.getContext('2d').drawImage(c, -x * c.width, -y * c.height); return o.toDataURL('image/jpeg', .85);
}
async function prepare(){
  if (!isTeacher()) return;
  for (const b of BOOKS) try {
    if (!bookInfo(b.id) && !REMOTE && location.hostname === 'localhost') { const r = await fetch('_sach/' + b.id + '.pdf'); if (r.ok) await addBook(b.id, await r.blob(), () => {}); } // bản thử trên máy: tự lấy sách có sẵn
    const i = bookInfo(b.id); if (i && !i.cover) { const pdf = await openBook(b.id); if (pdf) put('books', { ...R.books, [b.id]: { ...bookInfo(b.id), cover: await makeCover(pdf, b.id) } }); }
    if (!G && !document.activeElement.matches('.lname')) render();
  } catch (e) {}
}
const tell = () => window.HomeSync && window.HomeSync(); // trang đầu cập nhật theo
ready.then(() => { render(); tell(); prepare(); flush(); return pull(); }).then(c => { if (c && c.length) { render(); tell(); } }).catch(() => {});
if (REMOTE) setInterval(() => { if (!V && !G && !document.hidden && auth) pull().then(c => { if (c.length) tell(); if (c.length && !document.activeElement.matches('.lname')) render(); }).catch(() => {}); }, 15000);
window.Lecture = { addSharp, recut, addNghe, render: (main, which) => { G = null; showAll = false; render(main, which); },
  teacher: T, signed: signedIn, route: () => +(R.lotrinh || {}).eps || 0, setRoute: n => put('lotrinh', { eps: n, at: Date.now() }), // chỉ mã của chị ghi được
  plan: () => R.lich, setPlan: d => put('lich', { ...d, at: Date.now() }),
  work: () => { const as = asgs(), f = as.find(a => !sent(a)) || as[0]; if (!f) return null; const g = as.filter(a => a.n === f.n), sum = k => g.reduce((s, a) => s + k(a), 0); return { n: f.n, total: sum(a => a.pages.length), done: sum(a => sent(a) ? a.pages.length : doneP(a)), ok: g.every(sent) }; },
  lessons: () => Math.max(0, ...lectures().map(l => l.n)), todo: () => asgs().filter(a => !sent(a))[0] && { ...asgs().filter(a => !sent(a))[0], name: lesName(asgs().filter(a => !sent(a))[0].les) } };
})();
