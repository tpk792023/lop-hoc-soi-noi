'use strict';
const app = $('#app'), hop = $('#hop'), KP = 'vqn_thay';
const MAU = ['#c8102e', '#35278a', '#0a6e45', '#b25a00', '#0b6790', '#8a1a6b', '#4d6310', '#7a3b1d'];
// hai ô cạnh nhau trên vòng quay không trùng màu, kể cả ô cuối với ô đầu
const mau = g => MAU[g > 0 && g === S.n.length - 1 && g % 8 === 0 ? 4 : g % 8];
// S: phòng đang chơi. k: khối của bộ ôn tập (0: 8 đề soạn riêng), chon: các bài được chọn, n: tên nhóm, d: số đề, c: các câu của đề, h: hạn nộp (giờ máy chủ), l: lượt phát, s: điểm đã trả, bai: bài đã nộp, bc: điểm từng ý tự luận thầy cho
let S = kho.get(KP), lech = 0, can = false, dangGui = false, loiMang = false, goc = 0, dangQuay = false, mo = null, che = 'de', am = null, vong = 0;
const luu = () => kho.set(KP, S), gio = () => Date.now() + lech, ngau = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const link = () => new URL('./?p=' + S.code, location.href).href, gon = () => link().replace(/^https?:\/\//, '');
const cong = a => a.reduce((s, x) => s + x, 0), nghi = ms => new Promise(r => setTimeout(r, ms));

// ---------- Gửi trạng thái cho điện thoại ----------
async function day() {
  can = true; luu();
  if (dangGui) return;
  dangGui = true;
  while (can && S) {
    can = false;
    try {
      const j = await goi(`/room/${S.code}/question`, { key: S.key, ...dongGoi({ k: S.k, t: S.t, n: S.n, d: S.d, c: S.c, h: S.h.map(x => x ? Math.round((x - S.t) / 1000) : 0), l: S.l, s: S.s }) });
      lech = j.ts - Date.now(); loiMang = false;
    } catch { can = true; loiMang = true; veLoi(); await nghi(3000); }
  }
  dangGui = false; veLoi();
}
// ---------- Nhận bài nộp ----------
async function nhan() {
  const v = ++vong, con = () => S && v === vong;
  while (con()) {
    try {
      const ma = S.code, j = await goi(`/room/${ma}/results?key=${S.key}&since=999999999&asince=999999999&fsince=${S.cuoi}`);
      if (!con()) return;
      for (const f of j.files) {
        if (f.note === 'bai' && f.mime === 'text/plain') {
          const r = await fetch(`${MAY}/room/${ma}/file/${f.id}`, { cache: 'no-store' });
          if (!r.ok && r.status !== 404) throw new Error('Chưa tải được bài');
          let b = null; try { b = JSON.parse(await r.text()); } catch {}
          if (!con()) return;
          if (b) nhanBai(b);
        }
        S.cuoi = f.seq; luu();
      }
      loiMang = can;
    } catch { loiMang = true; }
    veLoi(); await nghi(4000);
  }
}
function nhanBai(b) {
  const g = b.g;
  if (!Number.isInteger(g) || S.d[g] == null || S.s[g] || b.k !== `${S.d[g]}_${S.l[g]}` || !Array.isArray(b.a)) return;
  const cau = cauCua(S.c[g]), a = sachBai(cau, b.a);
  S.bai[g] = { a, roi: Array.isArray(b.roi) && b.roi.length === 2 && b.roi.every(x => Number.isInteger(x) && x >= 0) ? b.roi : [0, 0], tv: typeof b.tv === 'string' ? b.tv.slice(0, 200) : '', anh: (Array.isArray(b.anh) ? b.anh : []).filter(x => typeof x === 'string' && /^[0-9a-f]{24}$/.test(x)).slice(0, 3), ...chamBai(cau, a) };
  luu(); veThe(); tieng(880, .12);
  if (mo === g && hop.open && !$('.phieu .da', hop)) xem(g); // đang chấm dở thì không vẽ lại
}

// ---------- Mở phòng ----------
function veMo() {
  const c = { khoi: 8, nd: 'rieng', so: 6, phut: 15, ten: [], bo: {}, ...kho.get('vqn_cai') }, op = (a, v, ten = x => x) => a.map(x => `<option value="${x}" ${x === v ? 'selected' : ''}>${ten(x)}</option>`).join('');
  app.innerHTML = `<form class="mo" id="mo"><h1>Vòng quay gọi nhóm</h1><p>Quay trúng nhóm nào, nhóm đó nhận một đề 10 điểm trên điện thoại.</p>
  <div class="o"><label>Khối<select id="khoi">${op([6, 7, 8, 9], c.khoi)}</select></label><label>Số nhóm<input id="so" type="number" min="2" max="${TOI_DA}" required value="${c.so}"></label><label>Thời gian làm<select id="phut">${op([5, 8, 10, 12, 15, 20, 25, 30], c.phut, x => x + ' phút')}</select></label></div>
  <div id="noiDung"></div><b>Tên nhóm</b><div class="tens" id="tens"></div><button class="nut" type="button" id="themTen">Thêm nhóm</button><p class="loi" id="loi" role="alert"></p><button class="nut chinh" id="tao">Mở lượt chơi</button></form>`;
  // tên nhóm: đổi số, thêm, bớt đều được; nhóm chưa đặt tên thì lấy số thứ tự
  const doc = () => $$('#tens input').map(x => x.value), macDinh = x => /^(Nhóm \d+)?$/.test(x.trim());
  const ten = ds => {
    $('#tens').innerHTML = ds.map((t, i) => `<div><input maxlength="18" aria-label="Tên nhóm ${i + 1}" value="${esc(macDinh(t) ? 'Nhóm ' + (i + 1) : t)}"><button type="button" data-bo="${i}" aria-label="Bỏ nhóm ${i + 1}" ${ds.length < 3 ? 'disabled' : ''}>×</button></div>`).join('');
    $('#so').value = ds.length; $('#themTen').disabled = ds.length >= TOI_DA;
  };
  const chinh = n => { const cu = doc(); ten(Array.from({ length: Math.max(2, Math.min(TOI_DA, Math.round(n) || 2)) }, (_, i) => cu[i] ?? '')); };
  ten(Array.from({ length: c.so }, (_, i) => c.ten[i] ?? ''));
  $('#so').onchange = e => chinh(+e.target.value);
  $('#themTen').onclick = () => { chinh(doc().length + 1); const o = $$('#tens input').pop(); o.focus(); o.select(); };
  $('#tens').onclick = e => { const b = e.target.closest('[data-bo]'); if (b) ten(doc().filter((_, i) => i !== +b.dataset.bo)); };
  const khoi = () => +$('#khoi').value, rieng = () => khoi() === 8 && c.nd === 'rieng', chon = () => $$('[data-bai]').filter(x => x.checked).map(x => +x.dataset.bai);
  const xet = () => { // đủ câu để ra đề thì mới cho mở
    let loi = ''; if (!rieng()) { if (KHOI !== khoi()) loi = ' '; else { const k = gomCau(chon()); if (k.ngan.length < canNgan(k)) loi = 'Các bài đã chọn chưa đủ câu hỏi. Thầy chọn thêm bài.'; } }
    $('#loi').textContent = loi.trim(); $('#tao').disabled = !!loi;
  };
  const noiDung = async () => {
    const k = khoi(), o = $('#noiDung');
    const dau = k === 8 ? `<b>Nội dung</b><div class="nd2"><label><input type="radio" name="nd" value="rieng" ${c.nd === 'rieng' ? 'checked' : ''}> Bảo toàn khối lượng, phương trình hoá học, nồng độ mol</label><label><input type="radio" name="nd" value="bai" ${c.nd === 'rieng' ? '' : 'checked'}> Chọn theo bài ôn tập</label></div>` : '<b>Nội dung ôn tập</b>';
    o.innerHTML = dau; if (rieng()) return xet();
    xet();
    try { await taiBo(k); } catch { if (khoi() === k) $('#loi').textContent = 'Chưa tải được câu hỏi. Thầy kiểm tra mạng rồi chọn lại khối.'; return; }
    if (khoi() !== k || rieng()) return;
    const cu = c.bo[k]; o.innerHTML = dau + `<div class="cb">${KHO.bai.map((b, i) => `<label><input type="checkbox" data-bai="${i}" ${!cu || cu.includes(i) ? 'checked' : ''}> ${esc(b.ten)}</label>`).join('')}</div>`; xet();
  };
  $('#khoi').onchange = noiDung;
  $('#noiDung').onchange = e => { if (e.target.name === 'nd') { c.nd = e.target.value; noiDung(); } else { c.bo[khoi()] = chon(); xet(); } };
  noiDung();
  $('#mo').onsubmit = async e => {
    e.preventDefault();
    const n = $$('#tens input').map((x, i) => x.value.replace(/[<>¦]/g, '').trim() || 'Nhóm ' + (i + 1)), phut = +$('#phut').value, k = rieng() ? 0 : khoi(), bai = k ? chon() : [];
    $('#tao').disabled = true; $('#tao').textContent = 'Đang mở…'; $('#loi').textContent = '';
    try {
      const j = await goi('/room', {});
      kho.set('vqn_cai', { khoi: khoi(), nd: c.nd, so: n.length, phut, ten: n, bo: c.bo });
      S = { code: j.code, key: j.key, t: Date.now(), k, chon: bai, dung: {}, phut, n, d: n.map(() => null), c: n.map(() => ''), h: n.map(() => 0), l: n.map(() => 0), s: n.map(() => null), bai: {}, bc: {}, goi: [], cuoi: 0 };
      che = 'de'; goc = 0; veSan(); day(); nhan();
    } catch { $('#tao').disabled = false; $('#tao').textContent = 'Mở lượt chơi'; $('#loi').textContent = 'Chưa nối được máy chủ. Thầy kiểm tra mạng rồi bấm lại.'; }
  };
}

// ---------- Màn hình chính ----------
function qr(t) {
  const q = qrcode(0, 'M'); q.addData(t); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 2} ${y + 2}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n + 4} ${n + 4}" shape-rendering="crispEdges" role="img" aria-label="Mã QR vào phòng ${S.code}"><path fill="#fff" d="M0 0h${n + 4}v${n + 4}H0z"/><path d="${d}"/></svg>`;
}
function banh() {
  const n = S.n.length, r = 98, w = 2 * Math.PI / n, p = a => `${(100 + r * Math.sin(a)).toFixed(2)} ${(100 - r * Math.cos(a)).toFixed(2)}`;
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><g id="dia" transform="rotate(${goc} 100 100)">${S.n.map((t, i) => {
    const co = Math.min(13, 100 / t.length, 230 / n);
    return `<path d="M100 100L${p(i * w)}A${r} ${r} 0 0 1 ${p((i + 1) * w)}Z" fill="${mau(i)}" stroke="#fff" stroke-width="1.5"/><text transform="rotate(${(i + .5) * 360 / n} 100 100) translate(100 35) rotate(90)" text-anchor="middle" dominant-baseline="central" fill="#fff" font-weight="700" font-size="${co.toFixed(1)}">${esc(t)}</text>`;
  }).join('')}<circle cx="100" cy="100" r="98" fill="none" stroke="#fff" stroke-width="3"/></g></svg>`;
}
function veSan() {
  app.innerHTML = `<div class="dau"><h1>Vòng quay gọi nhóm</h1><button class="nut" data-v="to">Chiếu lên tivi</button><button class="nut" data-v="nhom">Thêm nhóm</button><button class="nut" data-v="csv">Tải bảng điểm</button><button class="nut do" data-v="moi">Lượt chơi mới</button></div>
  <div class="san"><div class="quay"><div class="che" role="group" aria-label="Quay để làm gì"><button data-che="de">Quay phát đề</button><button data-che="goi">Quay gọi trình bày</button></div>
  <div class="banh"><svg class="kim" viewBox="0 0 44 54" aria-hidden="true"><path d="M22 52L4 8Q22-4 40 8Z" fill="#1e1a3c" stroke="#fff" stroke-width="3"/></svg>${banh()}<button id="quay">QUAY</button></div><p id="bao" role="status"></p></div>
  <aside class="ben"><div class="qr"><button data-v="qr" aria-label="Phóng to mã QR">${qr(link())}</button><b>Quét mã, chọn nhóm</b><p>${esc(gon())}</p></div><button class="nut" data-v="het">Phát đề cho các nhóm còn lại</button><button class="nut" data-v="them">Thêm 2 phút cho cả lớp</button><p class="loi" id="mang" role="alert"></p></aside><div class="the${S.n.length > 10 ? ' day' : ''}" id="the" style="--cot:${S.n.length > 24 ? 4 : S.n.length > 10 ? 3 : 2}"></div></div><footer>Tống Phước Khải - GV Trường TH&amp;THCS Đa Phước - Vĩnh Hậu - An Giang</footer>`;
  veThe(); veLoi();
}
const trangThai = g => S.s[g] ? `<span class="to">${so(cong(S.s[g]))} điểm</span>` : S.bai[g] ? '<span class="moi">Chờ thầy chấm</span>' : S.d[g] == null ? '<span>Chưa có đề</span>' : S.h[g] > gio() ? `<span>Còn ${dh(S.h[g] - gio())}</span>` : '<span class="tre">Hết giờ, chưa nộp</span>';
function veThe() {
  const o = $('#the'); if (!o) return;
  if (!o.children.length) o.innerHTML = S.n.map((t, g) => `<button data-g="${g}" style="--m:${mau(g)}"><b><i></i>${esc(t)}</b><span class="de"></span><span class="tt"></span></button>`).join('');
  $$('button', o).forEach((b, g) => {
    const d = S.d[g] == null ? '' : 'Đề số ' + S.d[g], t = trangThai(g);
    if ($('.de', b).textContent !== d) $('.de', b).textContent = d;
    if (b.dataset.t !== t) { b.dataset.t = t; $('.tt', b).innerHTML = t; }
  });
  $$('[data-che]').forEach(b => b.setAttribute('aria-pressed', b.dataset.che === che));
  const con = ung().length;
  $('#quay').disabled = dangQuay || !con; $('[data-v=het]').disabled = dangQuay || !S.d.includes(null);
  if (dangQuay) return;
  const bao = che === 'de' ? con ? `Còn ${con} nhóm chưa nhận đề` : 'Các nhóm đã nhận đủ đề'
    : con ? `Còn ${con} nhóm đã nộp, chưa trình bày` : Object.keys(S.bai).length ? 'Các nhóm đã nộp bài đều đã trình bày.' : 'Chưa có nhóm nào nộp bài.';
  if ($('#bao').textContent !== bao) $('#bao').textContent = bao;
}
function veLoi() { const o = $('#mang'); if (o) o.textContent = loiMang ? 'Mất kết nối, đang tự thử lại…' : ''; }
setInterval(() => S && $('#the') && veThe(), 1000);

// ---------- Quay ----------
const ung = () => S.n.map((_, g) => g).filter(g => che === 'de' ? S.d[g] == null : S.bai[g] && !S.goi.includes(g));
function tieng(f, t, luc = 0) {
  try { am ||= new AudioContext(); const o = am.createOscillator(), v = am.createGain(), x = am.currentTime + luc; o.type = 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(.18, x); v.gain.exponentialRampToValueAtTime(.001, x + t); o.connect(v).connect(am.destination); o.start(x); o.stop(x + t); } catch {}
}
// Nhạc lúc quay, tự soạn và tự phát bằng máy: kèn và bass rộn ràng, 1,4 giây cuối trống dồn. Trả về hàm tắt nhạc.
function nhac(x, ra, t0, lau) {
  const tong = x.createGain(), nc = .2, n = Math.floor(lau / nc), don = Math.max(0, lau - 1.4);
  const ep = x.createDynamicsCompressor(), cuoi = x.createGain(); // ép cho nhạc to đều mà không rè loa tivi
  ep.threshold.value = -20; ep.ratio.value = 6; ep.attack.value = .002; ep.release.value = .12; cuoi.gain.value = .8;
  tong.gain.value = 1.2; tong.connect(ep).connect(cuoi).connect(ra);
  const on = x.createBuffer(1, x.sampleRate * .2, x.sampleRate), o = on.getChannelData(0); for (let i = 0; i < o.length; i++) o[i] = Math.random() * 2 - 1;
  const bao = (t, to, dai) => { const v = x.createGain(); v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(to, t + .01); v.gain.exponentialRampToValueAtTime(.0001, t + dai); v.connect(tong); return v; };
  const not = (m, t, dai, to, kieu, loc) => {
    const s = x.createOscillator(), f = x.createBiquadFilter(); s.type = kieu; s.frequency.value = 440 * 2 ** ((m - 69) / 12); f.type = 'lowpass'; f.frequency.value = loc;
    s.connect(f).connect(bao(t, to, dai)); s.start(t); s.stop(t + dai + .02);
  };
  const go = (t, to, dai, tan) => { const s = x.createBufferSource(), f = x.createBiquadFilter(); s.buffer = on; f.type = 'bandpass'; f.frequency.value = tan; s.connect(f).connect(bao(t, to, dai)); s.start(t); s.stop(t + dai + .02); };
  const trong = t => { const s = x.createOscillator(); s.frequency.setValueAtTime(150, t); s.frequency.exponentialRampToValueAtTime(45, t + .12); s.connect(bao(t, .7, .16)); s.start(t); s.stop(t + .2); };
  // mỗi ô nhịp 8 nốt móc đơn; 0 là nghỉ
  const GIAI = [[72, 0, 76, 79, 0, 76, 81, 79], [77, 0, 81, 84, 0, 81, 79, 77], [74, 79, 0, 83, 81, 0, 79, 83], [84, 0, 83, 81, 79, 0, 77, 74]], HOP = [[48, 64, 67], [53, 65, 69], [43, 62, 67], [43, 65, 71]];
  for (let i = 0; i < n; i++) {
    const t = t0 + i * nc, b = Math.floor(i / 8) % 4, k = i % 8, m = GIAI[b][k], [tram, h1, h2] = HOP[b];
    if (m) { not(m, t, .22, .3, 'sawtooth', 2600); not(m + 12, t, .12, .08, 'square', 4000); }
    not(tram + (k % 4 === 2 ? 7 : k % 2 ? 12 : 0), t, .18, .4, 'triangle', 900);
    if (k % 2) { not(h1, t, .1, .14, 'square', 1800); not(h2, t, .1, .14, 'square', 1800); go(t, .16, .05, 8000); } else trong(t);
    if (k % 4 === 2) go(t, .45, .13, 1800);
  }
  for (let t = don; t < lau; t += .05) go(t0 + t, .15 + 1.2 * (t - don) / 1.4, .07, 1500);
  return () => { const t = x.currentTime; tong.gain.cancelScheduledValues(t); tong.gain.setValueAtTime(1.2, t); tong.gain.linearRampToValueAtTime(0, t + .08); setTimeout(() => cuoi.disconnect(), 300); };
}
function phat(g) {
  if (S.k) { S.d[g] = S.d.filter(x => x != null).length + 1; S.c[g] = bocDe(S.chon, S.dung, ngau); }
  else { const lan = i => S.d.filter(x => x === i).length, so8 = DE8.map((_, i) => i + 1), it = Math.min(...so8.map(lan)), con = so8.filter(i => lan(i) === it); S.d[g] = con[ngau(con.length)]; S.c[g] = 'e' + (S.d[g] - 1); }
  S.l[g]++; S.h[g] = Math.round(gio()) + S.phut * 60000;
}
function quay() {
  const u = ung(); if (dangQuay || !u.length) return;
  dangQuay = true;
  // kim ở đỉnh: một điểm ngẫu nhiên trong ô của nhóm g phải dừng dưới kim
  const g = u[ngau(u.length)], viec = che, w = 360 / S.n.length, dia = $('#dia'), it = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const dich = 360 - (g + .15 + Math.random() * .7) * w, tu = goc, den = dich + 360 * (it ? 1 : 6), lau = it ? 900 : 6000, t0 = performance.now();
  let o = -1, xong = false, tat = () => {};
  try { am ||= new AudioContext(); am.resume(); tat = nhac(am, am.destination, am.currentTime + .03, lau / 1000); } catch {}
  veThe(); $('#bao').textContent = 'Đang quay…';
  const het = () => { if (xong) return; xong = true; tat(); goc = dich; dia.setAttribute('transform', `rotate(${goc} 100 100)`); dangQuay = false; ketQua(g, viec); };
  const b = t => {
    if (xong) return;
    const k = Math.min(1, Math.max(0, t - t0) / lau), a = tu + (den - tu) * (1 - (1 - k) ** 4);
    dia.setAttribute('transform', `rotate(${a} 100 100)`);
    const i = Math.floor(a / w); if (i !== o) { o = i; tieng(520, .04); }
    if (k < 1) requestAnimationFrame(b); else het();
  };
  requestAnimationFrame(b); setTimeout(het, lau + 400);
}
function ketQua(g, viec) {
  [523, 659, 784].forEach((f, i) => tieng(f, .2, i * .11)); [523, 659, 784, 1047].forEach(f => tieng(f, 1.4, .36));
  if (viec === 'de') { phat(g); day(); } else { S.goi.push(g); luu(); }
  veThe(); mo = null;
  hop.innerHTML = `<div class="trung"><h2 style="color:${mau(g)}">${esc(S.n[g])}</h2><p>${viec === 'de' ? `Nhận đề số ${S.d[g]}, làm trong ${S.phut} phút` : 'Mời nhóm lên trình bày bài làm'}</p><div class="hang">${viec === 'de' ? '<button class="nut chinh" data-v="dong">Quay tiếp</button>' : `<button class="nut chinh" data-g="${g}">Mở bài của nhóm</button>`}</div></div>`;
  if (!hop.open) hop.showModal();
}

// ---------- Xem và chấm một nhóm ----------
function xem(g, cham = false) {
  const k = S.d[g];
  if (k == null) { baoTin(S.n[g] + ' chưa có đề', 'Thầy quay vòng quay hoặc bấm “Phát đề cho các nhóm còn lại”.'); return; }
  mo = g;
  const cau = cauCua(S.c[g]), b = S.bai[g], a = b ? b.a : sachBai(cau, []), diem = S.s[g] || (b ? b.d : cau.map(() => 0)), dau = S.bc[g] || (b ? b.b : []);
  const chonDiem = (ten, max, v) => `<select ${ten}>${[...new Set([...Array.from({ length: Math.floor(max * 4) + 1 }, (_, x) => x / 4), max, v])].sort((p, q) => p - q).map(x => `<option value="${x}" ${x === v ? 'selected' : ''}>${so(x)}</option>`).join('')}</select>`;
  const lam = (x, v) => x.loai === 'pt' ? vietPT(v) : x.loai === 'bt' ? esc(v) + ' gam' : x.loai === 'tn' ? `${'ABCDEF'[v]}. ${fmt(x.q.options[v])}` : x.loai === 'ds' ? v.map((t, i) => `${'abcdef'[i]}) ${t === null ? 'bỏ trống' : t ? 'Đúng' : 'Sai'}`).join(' &nbsp; ') : hienCT(v);
  const de = x => (x.tach ? '' : `<p>${fmt(x.de)}</p>`) + (x.loai === 'pt' ? x.y.map(t => `<p>${fmt(t)}</p>`).join('') + `<p class="bang">${x.bang.map(c => `<span>${fmt(c)}</span>`).join('')}</p>` : x.loai === 'tn' ? `<ol class="pa">${x.q.options.map(t => `<li>${fmt(t)}</li>`).join('')}</ol>` : x.loai === 'ds' ? x.q.items.map((t, i) => `<p>${'abcdef'[i]}) ${fmt(t.t)}</p>`).join('') : x.loai === 'tl' ? x.y.map(t => `<p>${fmt(t)}</p>`).join('') : '');
  const anh = x => `${MAY}/room/${S.code}/file/${x}`, coAnh = b && b.anh.length;
  hop.innerHTML = `<div class="phieu"><header><h2>${esc(S.n[g])} · Đề số ${k}</h2>${cham ? '<span class="tg" id="tg"></span>' : ''}${b && b.tv ? `<p>${esc(b.tv)}</p>` : ''}${b && b.roi?.[0] ? `<p class="roi">Rời trang ${b.roi[0]} lần, ${b.roi[1] < 60 ? b.roi[1] + ' giây' : Math.round(b.roi[1] / 60) + ' phút'}</p>` : ''}</header>`
    + cau.map((x, i) => {
      const tl = x.loai === 'tl', co = b && coLam(x, a[i]), dap = dapAn(x);
      return `<section><h3>Câu ${i + 1}. ${x.ten}${cham && !tl ? `<label>Điểm ${chonDiem(`data-d="${i}"`, x.diem, diem[i])}</label>` : `<span>${so(x.diem)} điểm</span>`}</h3>${de(x)}`
        + (b ? `<p class="em ${cham && !tl ? b.d[i] === x.diem ? 'dung' : 'sai' : ''}">${co ? (tl ? '' : 'Nhóm trả lời: ') + lam(x, a[i]) : tl && coAnh ? '' : 'Nhóm bỏ trống câu này'}</p>` : '')
        + (tl && coAnh ? `<div class="anh">${b.anh.map((v, j) => `<a href="${anh(v)}" target="_blank" rel="noopener"><img src="${anh(v)}" alt="Ảnh bài làm ${j + 1}"></a>`).join('')}</div>` : '')
        + (cham ? `${dap ? `<div class="da">${dap}</div>` : ''}${tl ? `<div class="da">${yTL(x).map((v, j) => `<label class="buoc"><span>${fmt(v.giai)}</span>${chonDiem(`data-b="${j}"`, v.d, dau[j] || 0)}<b>/ ${so(v.d)} đ</b></label>`).join('')}</div>` : ''}` : '') + '</section>';
    }).join('')
    + `<div class="hang"><p>${!b ? cham ? 'Nhóm chưa nộp trên điện thoại. Thầy có thể chấm bài giấy ở đây.' : 'Nhóm chưa nộp bài.' : !cham ? '' : coAnh ? 'Bài có ảnh: thầy xem ảnh rồi cho điểm từng ý tự luận.' : cau.some(x => x.loai === 'tl') ? 'Máy đã chấm sẵn. Thầy xem lại câu tự luận trước khi trả điểm.' : 'Máy đã chấm sẵn.'}</p><button class="nut" data-v="dong">Đóng</button>${cham ? `<button class="nut chinh" data-v="tra">${S.s[g] ? 'Lưu điểm đã sửa' : 'Trả điểm cho nhóm'}</button>` : '<button class="nut chinh" data-v="cham">Chấm và hiện đáp án</button>'}</div></div>`;
  if (!hop.open) hop.showModal();
  hop.scrollTop = 0;
  if (cham) tong();
}
function docDiem() {
  const y = $$('[data-b]', hop), d = $$('[data-d]', hop).map(x => +x.value);
  return y.length ? [...d, y.reduce((s, x) => s + +x.value, 0)] : d;
}
const tong = () => { $('#tg').textContent = so(cong(docDiem())) + '/10'; };
hop.addEventListener('change', e => { if (e.target.matches('[data-d],[data-b]')) tong(); });
hop.addEventListener('close', () => { mo = null; });

// ---------- Chiếu lên tivi: toàn màn hình rồi xoay ngang ----------
// iPhone và vài trình duyệt không cho trang tự xoay thì nhắc thầy xoay tay
async function xoayNgang() {
  const g = document.documentElement, moTo = g.requestFullscreen || g.webkitRequestFullscreen;
  try { await moTo?.call(g); } catch {}
  if (!matchMedia('(pointer:coarse)').matches) return;
  try { await screen.orientation.lock('landscape'); $('#xoayLoi').textContent = ''; }
  catch { $('#xoayLoi').textContent = 'Máy này không cho trang tự xoay. Thầy bật "Tự động xoay" (iPhone: tắt khoá hướng dọc) rồi cầm ngang điện thoại. Nếu đang mở trong Zalo, thầy mở lại bằng Chrome.'; }
}
$('#xoay').onclick = e => { if (e.target.closest('[data-xoay]')) xoayNgang(); else if (e.target.closest('[data-doc]')) $('#xoay').hidden = true; };
// giữ màn hình luôn sáng trong lúc chiếu
let sang = null;
const giuSang = async () => { if (S && !document.hidden && !sang) try { sang = await navigator.wakeLock.request('screen'); sang.addEventListener('release', () => { sang = null; }); } catch {} };
document.addEventListener('visibilitychange', giuSang); document.addEventListener('click', giuSang);

// ---------- Nút bấm ----------
function hoiLai(h, nd, co, mot) {
  const d = $('#hoi');
  $('#hoiTen').textContent = h; $('#hoiND').textContent = nd; $('[data-co]').textContent = co; $('[data-khong]').hidden = !!mot;
  d.returnValue = ''; d.showModal();
  return new Promise(r => d.addEventListener('close', () => r(d.returnValue === 'co'), { once: true }));
}
// Thêm nhóm khi đang chơi: nhóm mới vào cuối, các nhóm cũ giữ nguyên đề và điểm
async function themNhom() {
  if (S.n.length >= TOI_DA) return baoTin('Đã đủ ' + TOI_DA + ' nhóm', 'Mỗi lượt chơi nhận nhiều nhất ' + TOI_DA + ' nhóm.');
  const cho = hoiLai('Thêm nhóm', '', 'Thêm nhóm');
  $('#hoiND').innerHTML = `<input id="tenMoi" maxlength="18" aria-label="Tên nhóm mới" value="Nhóm ${S.n.length + 1}">`; $('#tenMoi').select();
  $('#tenMoi').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('#hoi').close('co'); } };
  if (!await cho) return;
  S.n.push($('#tenMoi').value.replace(/[<>¦]/g, '').trim() || 'Nhóm ' + (S.n.length + 1));
  S.d.push(null); S.c.push(''); S.h.push(0); S.l.push(0); S.s.push(null);
  che = 'de'; veSan(); day();
}
const baoTin = (h, nd) => hoiLai(h, nd, 'Đã hiểu', true);
function csv() {
  const o = x => { x = String(x); if (/^[=+\-@]/.test(x)) x = "'" + x; return `"${x.replace(/"/g, '""')}"`; };
  const cot = S.c.filter(Boolean).map(cauCua).sort((a, b) => b.length - a.length)[0] || [];
  const dong = [['Khối', 'Nhóm', 'Thành viên', 'Đề số', ...cot.map((_, i) => 'Câu ' + (i + 1)), 'Tổng', 'Ghi chú'], ...S.n.map((t, g) => {
    const s = S.s[g];
    return [S.k || 8, t, S.bai[g]?.tv || '', S.d[g] ?? '', ...cot.map((_, i) => s ? so(s[i]) : ''), s ? so(cong(s)) : '', s ? '' : S.bai[g] ? 'Chưa chấm' : 'Chưa nộp'];
  })];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿sep=;\r\n' + dong.map(r => r.map(o).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = `Diem-nhom-khoi-${S.k || 8}.csv`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const x = b.dataset;
  if ('co' in x) return $('#hoi').close('co');
  if ('khong' in x) return $('#hoi').close('');
  if (b.id === 'quay') return quay();
  if (x.che) { if (!dangQuay) { che = x.che; veThe(); } return; }
  if (x.g !== undefined) return dangQuay ? undefined : xem(+x.g, !!S.s[+x.g]);
  switch (x.v) {
    case 'dong': hop.close(); break;
    case 'cham': xem(mo, true); break;
    case 'tra': S.s[mo] = docDiem(); S.bc[mo] = $$('[data-b]', hop).map(y => +y.value); day(); hop.close(); veThe(); break;
    case 'het': S.d.forEach((d, g) => { if (d == null) phat(g); }); day(); veThe(); break;
    case 'them': S.d.forEach((d, g) => { if (d != null && !S.s[g]) S.h[g] = Math.max(S.h[g], Math.round(gio())) + 120000; }); day(); veThe(); break;
    case 'qr': hop.innerHTML = `<div id="qrLon">${qr(link())}<p>${esc(gon())}</p><button class="nut" data-v="dong">Đóng</button></div>`; hop.showModal(); break;
    case 'to': if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else xoayNgang(); break;
    case 'csv': csv(); break;
    case 'nhom': if (!dangQuay) themNhom(); break;
    case 'moi': if (!dangQuay && await hoiLai('Mở lượt chơi mới?', 'Đề, bài nộp và điểm của lượt này sẽ bị xoá khỏi màn hình. Thầy tải bảng điểm trước nếu cần giữ.', 'Mở lượt mới')) { vong++; can = false; S = null; kho.bo(KP); veMo(); } break;
  }
});
const moLai = () => {
  veSan();
  goi(`/room/${S.code}/state?key=${S.key}`).then(j => { lech = j.now - Date.now(); day(); nhan(); }).catch(e => {
    if (e.ma === 404) baoTin('Phòng này đã hết hạn', 'Máy chủ chỉ giữ 2 ngày. Điểm vẫn còn ở đây để tải về; muốn chơi tiếp thì thầy mở lượt chơi mới.');
    else { loiMang = true; veLoi(); day(); nhan(); }
  });
};
if (S && S.code && Array.isArray(S.c)) {
  if (S.k) taiBo(S.k).then(moLai).catch(() => { app.innerHTML = '<div class="mo"><h1>Chưa tải được câu hỏi</h1><p>Thầy kiểm tra mạng rồi mở lại trang này. Điểm các nhóm vẫn còn lưu.</p></div>'; });
  else moLai();
} else veMo();
