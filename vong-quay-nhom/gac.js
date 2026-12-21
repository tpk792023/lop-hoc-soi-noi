'use strict';
// Chống chép đề sang ChatGPT: khoá sao chép và dán, ghi lại những lần rời trang khi đang làm bài.
// Trang không biết học sinh dùng một máy khác; đây chỉ là lời nhắc và thông tin để thầy xem xét.
function gacTrang(dangLam, khiVe) {
  let tu = 0, chup = 0;
  const bao = s => { let o = document.getElementById('nhacGac'); if (!o) { o = document.createElement('div'); o.id = 'nhacGac'; o.setAttribute('role', 'alert'); document.body.append(o); } o.textContent = s; o.hidden = false; clearTimeout(bao.h); bao.h = setTimeout(() => { o.hidden = true; }, 6000); };
  for (const k of ['copy', 'cut', 'contextmenu', 'dragstart']) document.addEventListener(k, e => { if (dangLam()) { e.preventDefault(); if (k === 'copy') bao('Trang này không cho sao chép.'); } });
  const chan = e => { if (dangLam()) { e.preventDefault(); bao('Trang này không cho dán. Em tự gõ bài làm nhé.'); } };
  document.addEventListener('paste', chan); document.addEventListener('drop', chan);
  document.addEventListener('beforeinput', e => { if (e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop') chan(e); });
  const di = () => { if (!tu && dangLam()) tu = Date.now(); };
  const ve = () => {
    if (!tu || document.hidden) return; const s = Math.round((Date.now() - tu) / 1000); tu = 0;
    const laChup = chup && Date.now() - chup < 180000; chup = 0;
    if (s < 3 || laChup || !dangLam()) return; // lỡ tay, hoặc đang mở máy ảnh
    khiVe(s); bao(`Em vừa rời trang ${s < 60 ? s + ' giây' : Math.round(s / 60) + ' phút'}. Trang đã ghi lại để thầy biết.`);
  };
  document.addEventListener('visibilitychange', () => document.hidden ? di() : ve());
  addEventListener('blur', di); addEventListener('focus', ve); addEventListener('pointerdown', ve, true); addEventListener('keydown', ve, true);
  // hộp hỏi của chính trang này không tính là rời trang
  const hoi = window.confirm; window.confirm = x => { const r = hoi.call(window, x); tu = 0; return r; };
  return { chup: () => { chup = Date.now(); } };
}
