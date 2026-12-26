/* Mũi tên cam đi theo chuột hoặc bút, để học sinh thấy chị đang chỉ câu nào khi chia sẻ một thẻ. Chỉ hiện với mã của chị. */
(() => {
  const KEY = 'bong-tro', css = document.createElement('style');
  css.textContent = `#tro{position:fixed;left:0;top:0;width:1px;height:1px;overflow:visible;pointer-events:none;z-index:2147483000;opacity:0;will-change:transform}
#tro.on{opacity:1}#tro.viet{opacity:.35}
#troNut{position:fixed;left:10px;bottom:84px;z-index:95;height:40px;padding:0 12px 0 10px;border-radius:20px;border:1px solid #D9D9DE;background:#fff;color:#55555E;font-family:inherit;font-size:13px;font-weight:600;line-height:1;display:flex;align-items:center;gap:7px;box-shadow:0 2px 10px rgba(0,0,0,.12);cursor:pointer}
#troNut i{width:14px;height:14px;border-radius:50%;border:2px solid #B9B9C0;box-sizing:border-box}#troNut[aria-pressed=true] i{background:#FF7A1A;border-color:#FF7A1A}
@media(max-width:640px){#troNut span{display:none}#troNut{padding:0 12px}}@media print{#tro,#troNut{display:none}}`;
  document.head.appendChild(css);
  const dot = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), nut = document.createElement('button'), M = 'M0 0 L2.6 29 L8.6 22 L13.4 32.4 L17 30.7 L12.3 20.5 L21.4 19.4 Z';
  dot.innerHTML = `<g transform="scale(.76)" stroke-linejoin="miter" stroke-miterlimit="8"><path d="${M}" fill="none" stroke="#fff" stroke-width="5"/><path d="${M}" fill="#FF7A1A" stroke="#B8430F" stroke-width="1.6"/></g>`; // mẫu 1 cỡ A, chị chọn ngày 27/12
  dot.id = 'tro'; dot.setAttribute('aria-hidden', 'true');
  nut.id = 'troNut'; nut.type = 'button'; nut.innerHTML = '<i></i><span>Con trỏ</span>'; nut.setAttribute('aria-label', 'Mũi tên cam đi theo chuột'); nut.hidden = true;
  let bat = true; try { bat = localStorage.getItem(KEY) !== '0'; } catch (e) {}
  const co = () => !!(window.Lecture && Lecture.teacher && Lecture.teacher());
  const ve = () => { nut.hidden = !co(); nut.setAttribute('aria-pressed', bat); nut.title = bat ? 'Tắt mũi tên cam' : 'Bật mũi tên cam'; if (!bat || nut.hidden) dot.classList.remove('on'); };
  const di = e => {
    if (e.pointerType === 'touch') return;
    if (!bat || nut.hidden) return;
    const cha = document.querySelector('dialog[open]') || document.body; if (dot.parentNode !== cha) cha.appendChild(dot); // hộp thoại nằm trên cùng, mũi tên phải vào trong đó
    dot.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; dot.classList.add('on'); dot.classList.toggle('viet', !!e.buttons);
  };
  nut.onclick = () => { bat = !bat; try { localStorage.setItem(KEY, bat ? '1' : '0'); } catch (e) {} ve(); };
  document.body.append(dot, nut); ve(); setInterval(ve, 1500);
  for (const t of ['pointermove', 'pointerdown', 'pointerup']) addEventListener(t, di, { capture: true, passive: true });
  document.documentElement.addEventListener('pointerleave', () => dot.classList.remove('on'));
})();
