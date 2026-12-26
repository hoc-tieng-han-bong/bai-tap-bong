// Lịch học ở trang đầu: ngày đã học, hẹn buổi tới, đặt / đổi / hủy lịch, link Google Meet.
// Nằm ở bảng bai_giang, khoá "lich": { list: [giờ hẹn], days: { '2026-12-26': 1 | 0 }, url }. Chỉ mã của chị ghi được.
(() => {
const $ = s => document.querySelector(s), Lec = () => window.Lecture || {}, two = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${two(d.getMonth()+1)}-${two(d.getDate())}`, dayOf = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m-1, d); };
const WD = ['Chủ nhật', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy'], cap = s => s[0].toUpperCase()+s.slice(1);
const LIVE = 2*3600e3; // trong 2 tiếng sau giờ hẹn vẫn coi là đang học
const HOURS = ['18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30', '22:00'];
const boss = () => !!(Lec().teacher && Lec().teacher()), inside = () => !!(Lec().signed && Lec().signed());
const plan = () => { const p = Lec().plan && Lec().plan() || {}; return { list: p.list || [], days: p.days || {}, url: p.url || '' }; };
const next = () => plan().list.filter(t => t > Date.now()).sort((a, b) => a-b)[0] || 0;
const live = () => plan().list.filter(t => t <= Date.now() && Date.now() < t+LIVE).pop() || 0;
const hm = t => { const d = new Date(t); return two(d.getHours())+':'+two(d.getMinutes()); };
const dm = d => `${WD[d.getDay()]} ${d.getDate()}/${d.getMonth()+1}`;
const learned = p => { const s = new Set(p.list.filter(t => t <= Date.now()).map(t => ymd(new Date(t)))); for (const k in p.days) p.days[k] ? s.add(k) : s.delete(k); return s; };
let month = null, pop = '', pick = '', hour = '', err = '', sure = false, last = '';
const save = p => { if (boss()) { Lec().setPlan(p); window.HomeSync && window.HomeSync(); } };

function html(){
  const p = plan(), now = new Date(), today = ymd(now), n = next(), on = live(), T = boss(), done = learned(p);
  const m = month || (n ? new Date(n) : now), y = m.getFullYear(), mo = m.getMonth(), total = new Date(y, mo+1, 0).getDate(), pad = (new Date(y, mo, 1).getDay()+6)%7, nk = n ? ymd(new Date(n)) : '';
  let g = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(x => `<i>${x}</i>`).join('')+'<span></span>'.repeat(pad), count = 0;
  for (let d = 1; d <= total; d++) {
    const k = `${y}-${two(mo+1)}-${two(d)}`, ok = done.has(k), sel = pop === 'hen' ? k === pick : k === nk; if (ok) count++;
    const c = [k < today ? 'cu' : '', k === today ? 'nay' : '', ok ? 'ok' : '', sel ? 'hen' : ''].filter(Boolean).join(' '), say = `${dm(new Date(y, mo, d))}${ok ? ', đã học' : ''}${k === nk ? ', có hẹn học' : ''}`;
    g += T ? `<button data-c="day" data-k="${k}" class="${c}" aria-label="${say}"${pop === 'hen' && k < today ? ' disabled' : ''}>${d}</button>` : `<span class="${c}" aria-label="${say}">${d}</span>`;
  }
  const when = on ? ['Đang trong giờ học', `Bắt đầu lúc ${hm(on)}`] : n ? ['Hẹn học buổi tới', `${hm(n)}, ${nk === today ? 'hôm nay' : dm(new Date(n))}`] : ['Buổi tới', inside() ? 'Chưa hẹn giờ' : 'Nhập mã để xem'];
  const meet = p.url ? `<a class="lb" href="${p.url}" target="_blank" rel="noopener">Vào Google Meet</a>` : T ? '<button class="lb" data-c="link">Gắn link Meet</button>' : '';
  let h = `<div class="lkinh${pop ? ' yen' : ''}"><div class="lthang"><h2><span>Tháng ${mo+1}${y !== now.getFullYear() ? '/'+y : ''}<small>đã học ${count} buổi</small></span><button data-c="truoc" aria-label="Tháng trước">‹</button><button data-c="sau" aria-label="Tháng sau">›</button></h2><div class="lg">${g}</div></div>
    <div class="lhen"><small>${when[0]}</small><b>${when[1]}</b><div class="lnut">${meet}${T ? `<button class="lb mo" data-c="dat">${n ? 'Đổi lịch' : 'Đặt lịch'}</button>` : ''}</div></div></div>`;
  if (T && pop === 'hen') { const own = hour && !HOURS.includes(hour);
    h += `<div class="lkinh lpop" role="dialog" aria-label="Chọn giờ học"><h3>${pick ? cap(dm(dayOf(pick)))+', học lúc mấy giờ?' : 'Chọn ngày trên lịch'}</h3><div class="lgio">${HOURS.map(x => `<button data-c="gio" data-k="${x}" aria-pressed="${x === hour}">${x}</button>`).join('')}</div>
      <label class="lkhac${own ? ' co' : ''}">Giờ khác <input type="time" data-c="khac" value="${own ? hour : ''}"></label>${err ? `<p>${err}</p>` : ''}<button class="lb" data-c="chot">Chốt lịch</button>
      <div class="lphu">${n ? `<button data-c="huy">${sure ? 'Bấm lần nữa để hủy' : 'Hủy buổi này'}</button>` : ''}${p.url ? '<button data-c="link">Đổi link Meet</button>' : ''}<button data-c="dong">Đóng</button></div></div>`; }
  if (T && pop === 'link') h += `<div class="lkinh lpop" role="dialog" aria-label="Gắn link Google Meet"><h3>Dán link Google Meet vào đây</h3><input class="llink" id="llink" placeholder="meet.google.com/..." autocomplete="off">${err ? `<p>${err}</p>` : ''}<button class="lb" data-c="luu">Lưu link</button><div class="lphu"><button data-c="dong">Đóng</button></div></div>`;
  return h;
}
function draw(){ const box = $('#lich'), h = html(); if (!box || h === last) return; const f = document.activeElement, a = box.contains(f) && f.dataset.c ? `[data-c="${f.dataset.c}"]${f.dataset.k ? `[data-k="${f.dataset.k}"]` : ''}` : '', typed = $('#llink') && $('#llink').value; last = h; box.innerHTML = h; if ($('#llink') && typed) $('#llink').value = typed; const t = a && box.querySelector(a); t && t.focus({ preventScroll: true }); }
const close = () => { pop = pick = hour = err = ''; sure = false; };
function open(k){ const n = next(); close(); pop = 'hen'; pick = k || (n ? ymd(new Date(n)) : ''); hour = n ? hm(n) : (() => { const l = plan().list; return l.length ? hm(l[l.length-1]) : '20:00'; })(); }
const act = {
  truoc(){ shift(-1); }, sau(){ shift(1); }, dong(){ close(); },
  dat(){ if (pop === 'hen') close(); else open(); },
  day(k){ const p = plan(), t = ymd(new Date()); if (pop === 'hen') { if (k >= t) { pick = k; err = ''; } return; } const ok = learned(p).has(k); if (k < t || ok) save({ ...p, days: { ...p.days, [k]: ok ? 0 : 1 } }); else open(k); },
  gio(k){ hour = k; err = ''; },
  chot(){ if (!pick) { err = 'Bạn chọn ngày trên lịch nhé.'; return; } if (!hour) { err = 'Bạn chọn giờ nhé.'; return; } const d = dayOf(pick), [a, b] = hour.split(':').map(Number); d.setHours(a, b, 0, 0); if (+d <= Date.now()) { err = 'Giờ này đã qua rồi.'; return; }
    const p = plan(), days = { ...p.days }; delete days[pick]; month = null; close(); save({ ...p, days, list: [...p.list.filter(t => t <= Date.now()), +d] }); },
  huy(){ if (!sure) { sure = true; return; } const p = plan(); month = null; close(); save({ ...p, list: p.list.filter(t => t <= Date.now()) }); },
  link(){ close(); pop = 'link'; },
  luu(){ const m = /(?:^|\/\/)(meet\.google\.com\/[a-z0-9/-]+)/i.exec($('#llink').value.trim()); if (!m) { err = 'Link chưa đúng. Link có dạng meet.google.com/abc-defg-hij'; return; } close(); save({ ...plan(), url: 'https://'+m[1] }); }
};
function shift(d){ const n = next(), m = month || (n ? new Date(n) : new Date()); month = new Date(m.getFullYear(), m.getMonth()+d, 1); }
document.addEventListener('click', e => { const b = e.target.closest('#lich button[data-c]'); if (!b || !act[b.dataset.c]) return; act[b.dataset.c](b.dataset.k); draw(); const w = /^(dat|link|day)$/.test(b.dataset.c) && $('#lich .lpop'); if (w) w.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); if (b.dataset.c === 'link') $('#llink') && $('#llink').focus({ preventScroll: true }); });
document.addEventListener('change', e => { if (e.target.matches('#lich [data-c="khac"]')) { hour = e.target.value; err = ''; draw(); } });
document.addEventListener('keydown', e => { if (!pop || !e.target.closest('#lich')) return; if (e.key === 'Escape') { close(); draw(); } else if (e.key === 'Enter' && e.target.id === 'llink') { act.luu(); draw(); } });
setInterval(() => { if (!document.hidden && window.HomeSync) window.HomeSync(); }, 20000);
window.Lich = { draw, due: () => { const n = next(); return n ? `Hạn: trước ${hm(n)}, ${ymd(new Date(n)) === ymd(new Date()) ? 'hôm nay' : dm(new Date(n))}` : ''; } };
})();
