'use strict';
const app = $('#app'), P = (new URLSearchParams(location.search).get('p') || '').replace(/\D/g, '').slice(0, 4);
const KP = 'vqn_hs_' + P;
// T: trạng thái thầy gửi {k: khối, n: tên nhóm, d: số đề, c: các câu của đề, t: giờ mở lượt, h: hạn nộp tính bằng giây từ t, l: lượt phát, s: điểm}; N: bài của nhóm trên máy này
let C = [], T = null, lech = 0, N = kho.get(KP) || {}, man = '', dangNop = false, anh = [], hetGui = '', mat = 0;
const luu = () => kho.set(KP, N);
const coNhom = () => Number.isInteger(N.g) && T && T.n[N.g] !== undefined;
const deCua = () => T.d[N.g], conLai = () => T.t + T.h[N.g] * 1000 - (Date.now() + lech);
const khoa = () => `${deCua()}_${T.l[N.g]}`; // mỗi lần thầy phát đề cho nhóm là một khoá
const trong = (h, p, them = '') => `<div class="giua"><h1>${h}</h1><p>${p}</p>${them}</div>`;

// ---------- Hỏi máy chủ ----------
async function lay() {
  const j = await goi(`/room/${P}/state`);
  lech = j.now - Date.now(); mat = 0;
  let t = null; try { t = j.q ? moGoi(j.q) : null; } catch {}
  if (t && t.k) await taiBo(t.k); // bộ ôn tập của khối (đề soạn riêng thì không cần)
  T = t;
  ve();
}
async function hoi() {
  try { await lay(); } catch (e) {
    if (e.ma === 404) { T = null; $('#dau').hidden = true; app.innerHTML = trong('Không tìm thấy phòng này', 'Mã QR đã cũ. Các em quét lại mã trên màn hình lớp.'); return; }
    if (++mat > 2 && !T) app.innerHTML = trong('Chưa kết nối được', 'Kiểm tra mạng của điện thoại. Trang tự thử lại.');
  }
  setTimeout(hoi, document.hidden ? 15000 : 4000);
}

// ---------- Vẽ màn hình ----------
function ve() {
  if (!T) { if (man !== 'mo') { man = 'mo'; app.innerHTML = trong('Đợi thầy mở lượt chơi', 'Giữ trang này mở.'); } return; }
  const co = coNhom(); let loai, m;
  if (!co) m = (loai = 'chon') + T.n.join('|');
  else if (deCua() != null && (C = cauCua(T.c[N.g])) && T.s[N.g]) m = (loai = 'diem') + T.s[N.g].join('|');
  else if (deCua() == null) m = (loai = 'cho') + T.n[N.g];
  else if (N.nop === khoa() && !N.sua) m = (loai = 'nop') + khoa() + (conLai() > 0);
  else m = (loai = 'lam') + khoa();
  $('#dau').hidden = !co;
  if (co) $('#ten').textContent = T.n[N.g] + (deCua() == null ? '' : ` · Đề số ${deCua()}`);
  if (m === man) return;
  man = m; window.scrollTo(0, 0);
  if (loai === 'chon') app.innerHTML = `<h1>Các em ở nhóm nào?</h1><p>Mỗi nhóm dùng một điện thoại để làm và nộp bài.</p><div class="nhom">${T.n.map((t, i) => `<button data-g="${i}">${esc(t)}</button>`).join('')}</div>`;
  else if (loai === 'diem') veDiem();
  else if (loai === 'cho') app.innerHTML = trong('Đợi vòng quay gọi nhóm', 'Đề tự hiện ra ở đây khi vòng quay trúng nhóm mình.', '<button class="nut" data-doi>Chọn lại nhóm</button>');
  else if (loai === 'nop') app.innerHTML = trong('Đã nộp bài', 'Đợi thầy chấm, điểm sẽ hiện ở đây.', conLai() > 0 ? '<button class="nut" data-sua>Sửa bài và nộp lại</button>' : '');
  else veBai();
}
const trangMoi = () => C.map(x => x.loai === 'pt' ? { l: [], r: [] } : x.loai === 'ds' ? x.q.items.map(() => null) : x.loai === 'tn' ? null : '');
// Ghép phương trình: chọn vế, chạm công thức trong bảng để đưa vào, rồi điền hệ số
const phia = {};
function vePT(x, q) {
  const a = N.a[q], p = phia[q] || 'l', da = [...a.l, ...a.r].map(v => v[0]);
  const ve = (k, ten) => `<div class="ve${p === k ? ' chon' : ''}" data-ve="${q}" data-k="${k}"><button class="tenve" data-ve="${q}" data-k="${k}" aria-pressed="${p === k}">${ten}</button><div class="pt">${a[k].map(([c, h], i) => `${i ? '<b>+</b>' : ''}<span><input inputmode="numeric" maxlength="3" autocomplete="off" data-q="${q}" data-k="${k}" data-i="${i}" value="${esc(h)}" aria-label="Hệ số của ${c}"><bdi>${fmt(c)}</bdi><button class="bo" data-tra="${q}" data-k="${k}" data-i="${i}" aria-label="Bỏ ${c}">×</button></span>`).join('') || '<i>Chạm công thức ở bảng bên dưới</i>'}</div></div>`;
  return ve('l', 'Chất tham gia') + `<p class="mt">${x.dk ? `<small>${fmt(x.dk)}</small>` : ''}→</p>` + ve('r', 'Sản phẩm')
    + `<div class="bang" role="group" aria-label="Bảng công thức">${x.bang.map(c => `<button data-ct="${q}" data-c="${c}" ${da.includes(c) ? 'disabled' : ''}>${fmt(c)}</button>`).join('')}</div>`;
}
function than(x, q) {
  const a = N.a[q];
  const de = `<p>${fmt(x.de)}</p>`;
  if (x.loai === 'pt') return de + x.y.map(t => `<p>${fmt(t)}</p>`).join('') + `<p class="ghi">Chọn vế, chạm công thức đúng trong bảng, rồi điền hệ số nguyên nhỏ nhất. Hệ số 1 có thể để trống.</p><div id="pt${q}">${vePT(x, q)}</div>`;
  if (x.loai === 'bt') return de + `<label class="ds"><span>Đáp số:</span><input inputmode="decimal" maxlength="12" autocomplete="off" data-q="${q}" value="${esc(a)}"><span>gam</span></label>`;
  if (x.loai === 'tln') return de + `<label class="ds"><span>Trả lời:</span><input maxlength="40" autocomplete="off" data-q="${q}" value="${esc(a)}"></label>`;
  if (x.loai === 'tn') return de + `<div class="pa">${x.q.options.map((t, i) => `<button data-tn="${q}" data-v="${i}" aria-pressed="${a === i}">${chuCai(i, a === i)}<span>${fmt(t)}</span></button>`).join('')}</div>`;
  if (x.loai === 'ds') return de + x.q.items.map((t, j) => `<div class="nd"><p>${'abcdef'[j]}) ${fmt(t.t)}</p><div>${[1, 0].map(v => `<button data-ds="${q}" data-j="${j}" data-v="${v}" aria-pressed="${a[j] === !!v}">${v ? 'Đúng' : 'Sai'}</button>`).join('')}</div></div>`).join('');
  return (x.tach ? '' : de) + x.y.map(t => `<p>${fmt(t)}</p>`).join('') + (x.nho ? `<p class="ct">n = m : M &nbsp;và&nbsp; ${fmt('C_{M} = n : V')} (V tính bằng lít)</p>` : '')
    + `<textarea id="tl" maxlength="2500" aria-label="Bài làm tự luận" placeholder="Viết từng bước, mỗi bước một dòng, có đơn vị">${esc(a)}</textarea><div class="xem" id="xem" aria-live="off"></div><p class="ghi">${CACH}</p><p class="ghi">Hoặc làm ra giấy rồi chụp gửi, tối đa 3 ảnh.</p><div class="anh" id="anh"></div>`;
}
function veBai() {
  if (N.bai !== khoa()) { N = { g: N.g, bai: khoa(), a: trangMoi(), tv: N.tv || '', roi: [0, 0] }; anh.forEach(x => URL.revokeObjectURL(x.u)); anh = []; luu(); }
  N.a = sachBai(C, N.a);
  app.innerHTML = `<p class="canhbao">Các em tự làm, không mở ChatGPT hay ứng dụng khác. Trang ghi lại những lần rời trang và báo cho thầy.</p><label><b>Tên các bạn trong nhóm</b><input id="tv" maxlength="200" autocomplete="off" value="${esc(N.tv)}"></label>`
    + C.map((x, i) => `<section class="cau"><h2>Câu ${i + 1}. ${x.ten}<span>${so(x.diem)} điểm</span></h2>${than(x, i)}</section>`).join('')
    + '<p class="loi" id="loi" role="alert"></p><button class="nut chinh" id="nop">Nộp bài</button>';
  veAnh(); veXem();
}
// Bài đang gõ hiện lại ngay bên dưới với công thức đúng kiểu
const CACH = ['Na2CO3', 'nNa2CO3', 'CM'].map(x => `gõ <b>${x}</b> sẽ hiện ${hienCT(x)}`).join(', ').replace(/^g/, 'G') + '.';
function veXem() { const o = $('#xem'), t = $('#tl'); if (o && t) o.innerHTML = t.value.trim() ? hienCT(t.value) : ''; }
function veAnh() {
  const o = $('#anh'); if (!o) return;
  o.innerHTML = anh.map((x, i) => `<figure><img src="${x.u}" alt="Ảnh bài làm ${i + 1}"><button data-xoa="${i}" aria-label="Bỏ ảnh ${i + 1}">×</button></figure>`).join('')
    + (anh.length < 3 ? '<button class="nut" data-chup>Chụp bài làm</button><input type="file" id="tep" accept="image/*" hidden>' : '');
}
function veDiem() {
  const s = T.s[N.g], t = s.reduce((a, b) => a + b, 0);
  app.innerHTML = `<div class="giua"><h1>Điểm của ${esc(T.n[N.g])}</h1><p class="tong">${so(t)}<small>/10</small></p><table>${s.map((x, i) => `<tr><td>Câu ${i + 1}. ${C[i].ten}</td><td>${so(x)} / ${so(C[i].diem)}</td></tr>`).join('')}</table></div>`;
}

// ---------- Ảnh và nộp bài ----------
async function thuNho(f) {
  const u = URL.createObjectURL(f);
  try {
    const im = new Image(); im.src = u; await im.decode();
    for (const [c, q] of [[1600, .8], [1200, .7], [900, .6]]) {
      const k = Math.min(1, c / Math.max(im.naturalWidth, im.naturalHeight)), v = document.createElement('canvas');
      v.width = Math.round(im.naturalWidth * k); v.height = Math.round(im.naturalHeight * k);
      const x = v.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, v.width, v.height); x.drawImage(im, 0, 0, v.width, v.height);
      const b = await new Promise(r => v.toBlob(r, 'image/jpeg', q));
      if (b && b.size < 1800000) return b;
    }
    throw new Error('Ảnh quá lớn');
  } finally { URL.revokeObjectURL(u); }
}
const boTrong = () => C.map((x, i) => coLam(x, N.a[i]) && (x.loai !== 'ds' || !N.a[i].includes(null)) && (x.loai !== 'pt' || N.a[i].l.length && N.a[i].r.length) || x.loai === 'tl' && anh.length ? 0 : i + 1).filter(Boolean);
async function nop() {
  if (dangNop) return;
  dangNop = true;
  const kk = khoa(), g = N.g, de = deCua(), nut = $('#nop');
  if (nut) { nut.disabled = true; nut.textContent = 'Đang nộp…'; }
  if ($('#loi')) $('#loi').textContent = '';
  try {
    const gui = (b, ten, note) => { const f = new FormData(); f.append('file', new File([b], ten, { type: b.type })); f.append('name', T.n[g]); f.append('qid', de); f.append('note', note); return goi(`/room/${P}/file`, f); };
    for (const x of anh) if (!x.id) x.id = (await gui(x.b, 'bai-lam.jpg', 'anh')).id;
    await gui(new Blob([JSON.stringify({ g, k: kk, a: N.a, tv: N.tv, roi: N.roi, anh: anh.map(x => x.id) })], { type: 'text/plain' }), 'bai.txt', 'bai');
    N.nop = kk; N.sua = 0; luu(); dangNop = false; ve();
  } catch {
    dangNop = false;
    if (nut) { nut.disabled = false; nut.textContent = 'Nộp lại'; }
    if ($('#loi')) $('#loi').textContent = 'Chưa nộp được, bài vẫn còn trên máy. Kiểm tra mạng rồi bấm Nộp lại.';
    setTimeout(() => { hetGui = ''; }, 5000);
  }
}

// ---------- Thao tác ----------
function hoiLai(h, nd, khong, co) {
  const d = $('#hoi');
  $('#hoiTen').textContent = h; $('#hoiND').textContent = nd; $('[data-khong]').textContent = khong; $('[data-co]').textContent = co;
  d.returnValue = ''; d.showModal();
  return new Promise(r => d.addEventListener('close', () => r(d.returnValue === 'co'), { once: true }));
}
document.addEventListener('click', async e => {
  const o = e.target.closest('[data-ve]'), b = e.target.closest('button') || (e.target.closest('input') ? null : o); if (!b) return;
  const x = b.dataset, lai = q => { luu(); $('#pt' + q).innerHTML = vePT(C[q], q); };
  if (x.ve !== undefined) { phia[x.ve] = x.k; return lai(+x.ve); }
  if (x.ct !== undefined) { const q = +x.ct; N.a[q][phia[q] || 'l'].push([x.c, '']); return lai(q); }
  if (x.tra !== undefined) { N.a[+x.tra][x.k].splice(+x.i, 1); return lai(+x.tra); }
  if ('co' in x) return $('#hoi').close('co');
  if ('khong' in x) return $('#hoi').close('');
  if (x.g !== undefined) { const i = +x.g; if (await hoiLai(`Vào ${T.n[i]}?`, 'Bài nộp sẽ tính điểm cho nhóm này.', 'Chọn lại', 'Vào nhóm')) { N = { ...N, g: i }; luu(); ve(); } }
  else if (x.tn !== undefined) { const q = +x.tn, v = +x.v; N.a[q] = v; luu(); $$(`[data-tn="${q}"]`).forEach((o, i) => { o.setAttribute('aria-pressed', i === v); $('.chu-cai', o).outerHTML = chuCai(i, i === v); }); }
  else if (x.ds !== undefined) { const q = +x.ds, j = +x.j; N.a[q][j] = x.v === '1'; luu(); $$(`[data-ds="${q}"][data-j="${j}"]`).forEach(o => o.setAttribute('aria-pressed', o === b)); }
  else if ('doi' in x) { delete N.g; luu(); ve(); }
  else if ('sua' in x) { if (conLai() > 0) { N.sua = 1; luu(); } ve(); }
  else if ('chup' in x) { gac.chup(); $('#tep').click(); }
  else if (x.xoa !== undefined) { URL.revokeObjectURL(anh[+x.xoa].u); anh.splice(+x.xoa, 1); veAnh(); }
  else if (b.id === 'nop') {
    const t = boTrong(), kk = khoa();
    if (await hoiLai(t.length ? `Còn trống câu ${t.join(', ')}` : 'Nộp bài?', t.length ? 'Các em có muốn nộp luôn không?' : 'Nhóm đã làm đủ các câu.', 'Làm tiếp', 'Nộp bài') && kk === khoa()) nop();
  }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'tv') N.tv = t.value;
  else if (t.id === 'tl') { N.a[C.length - 1] = t.value; veXem(); }
  else if (t.dataset.k) N.a[+t.dataset.q][t.dataset.k][+t.dataset.i][1] = t.value.trim();
  else if (t.dataset.q) N.a[+t.dataset.q] = t.value;
  else return;
  luu();
});
document.addEventListener('change', async e => {
  if (e.target.id !== 'tep' || !e.target.files[0]) return;
  const f = e.target.files[0], kk = khoa();
  try { const b = await thuNho(f); if (kk === khoa()) { anh.push({ b, u: URL.createObjectURL(b) }); $('#loi').textContent = ''; } }
  catch { if ($('#loi')) $('#loi').textContent = 'Không đọc được ảnh này, các em chụp lại.'; }
  veAnh();
});
setInterval(() => {
  const g = $('#gio');
  if (!T || !coNhom() || deCua() == null || T.s[N.g]) { g.textContent = ''; g.classList.remove('gap'); return; }
  const c = conLai();
  g.textContent = c > 0 ? dh(c) : 'Hết giờ'; g.classList.toggle('gap', c < 60000);
  if (man.startsWith('nop')) ve();
  // hết giờ thì tự nộp phần đã làm
  if (c <= 0 && man.startsWith('lam') && hetGui !== khoa() && !dangNop) { hetGui = khoa(); if ($('#hoi').open) $('#hoi').close(''); nop(); }
}, 500);
document.addEventListener('visibilitychange', () => { if (!document.hidden && T) lay().catch(() => {}); });
const gac = gacTrang(() => man.startsWith('lam'), s => { const [n, t] = N.roi || [0, 0]; N.roi = [n + 1, t + s]; luu(); });
if (P.length === 4) hoi(); else app.innerHTML = trong('Quét mã QR trên màn hình lớp', 'Mã QR của thầy sẽ đưa các em vào đúng phòng.');
