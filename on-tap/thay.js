'use strict';
const app = $('#app'), link = () => new URL('./?lop=' + khoi + (GH[khoi] ? '&lan=' + GH[khoi] : ''), location.href).href;
let khoiBo = 0, khoi = kho.get('otKhoi') || 8, bo = null, buoc = [], i = 0, hien = new Set(), man = 'dau', loc = '';
// Bảng điểm lưu trên máy này: {cuoi: id tin đã đọc, hs: {khoá: {name, lop, khoi, dau, cao, lan}}}
let D = kho.get('otDiem') || { cuoi: 0, hs: {} }, mangLoi = false;
const cong = a => a.reduce((s, x) => s + x, 0);

// ---------- Số lượt mỗi em được làm, riêng từng khối (0: không giới hạn) ----------
let GH = kho.get('otGhThay') || {}, ghCho = false, ghDoi = 0;
async function guiGH() {
  const d = ghDoi;
  try {
    const r = await fetch(MAY + KENH_CD, { method: 'POST', body: JSON.stringify({ gh: GH }) }), j = await r.json();
    if (!r.ok || !j.ok) throw 0; if (d === ghDoi) ghCho = false;
  } catch { ghCho = true; setTimeout(() => ghCho && d === ghDoi && guiGH(), 4000); }
  hienGH();
}
function doiGH(v) { GH = { ...GH, [khoi]: v }; kho.set('otGhThay', GH); ghDoi++; ghCho = true; ve(); guiGH(); }
// Lấy cài đặt mới nhất (thầy có thể đã đổi trên máy khác); máy chủ chỉ giữ tin 6 giờ nên gửi lại khi sắp cũ
async function docGH() {
  const d = ghDoi; let c; try { c = await docCD(); } catch { return; }
  if (d !== ghDoi || ghCho) return;
  if (c) { const doi = JSON.stringify(c.gh) !== JSON.stringify({ ...c.gh, ...GH }); GH = c.gh; kho.set('otGhThay', GH); if (doi && man === 'dau' && bo) ve(); }
  if (c ? Date.now() - c.ts > 3600e3 : Object.keys(GH).length) guiGH();
}
setInterval(docGH, 300e3);
function hienGH() { const t = $('#luotTT'); if (t) t.textContent = ghCho ? 'Chưa lưu được, đang gửi lại…' : ghDoi ? 'Đã lưu' : ''; }
const chonLuot = () => `<p class="b luot"><label>Mỗi em lớp ${khoi} được làm <select id="luot">${[0, 1, 2, 3, 4, 5, 6, 8, 10].concat([0, 1, 2, 3, 4, 5, 6, 8, 10].includes(GH[khoi] || 0) ? [] : GH[khoi]).map(x => `<option value="${x}" ${x === (GH[khoi] || 0) ? 'selected' : ''}>${x ? x + ' lượt' : 'không giới hạn'}</option>`).join('')}</select></label> <span id="luotTT" role="status"></span></p>`;

function qr(text) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 2} ${y + 2}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n + 4} ${n + 4}" shape-rendering="crispEdges" role="img" aria-label="Mã QR vào trang ôn tập lớp ${khoi}"><path fill="#fff" d="M0 0h${n + 4}v${n + 4}H0z"/><path d="${d}"/></svg>`;
}
const gonLink = () => link().replace(/^https?:\/\//, '');
const diem = (a) => Math.round(a.got / a.total * 100) / 10;

// ---------- Nhận bài ----------
function nhan(m) {
  if (!m || typeof m !== 'object' || !['vao', 'nop', 'tl', 'bai', 'roi'].includes(m.k)) return;
  const chu = (s, n) => typeof s === 'string' ? s.normalize('NFC').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '';
  const name = chu(m.name, 40), lop = chu(m.lop, 10).toUpperCase(), k = +m.khoi;
  if (name.length < 2 || !lop || !BO[k]) return;
  const key = lop + '|' + name.toLocaleLowerCase('vi'), h = D.hs[key] ||= { name, lop, khoi: k, dau: null, cao: null, lan: 0, mid: [] };
  if (m.k === 'vao' || h.mid.includes(m.mid)) return;
  if (m.k === 'roi') { // rời trang lúc đang làm: đếm số lần và tổng số giây
    if (!Number.isInteger(m.s) || m.s < 1) return;
    h.mid = [...h.mid, String(m.mid).slice(0, 40)].slice(-60); h.roi = { n: (h.roi?.n || 0) + 1, s: (h.roi?.s || 0) + Math.min(m.s, 86400) };
    return;
  }
  if (m.k === 'bai') { // đang làm tới đâu: [[đúng, tổng] | null] theo từng bài
    if (Array.isArray(m.ds) && m.ds.length <= 40 && m.ds.every(x => x === null || Array.isArray(x) && x.length === 2 && x.every(v => Number.isInteger(v) && v >= 0 && v < 1000))) h.dang = m.ds;
    return;
  }
  if (m.k === 'tl') {
    const { no, d } = m;
    if (!Number.isInteger(no) || no < 1 || no > 50 || typeof m.bai !== 'string' || !Array.isArray(d) || !d.length || d.length > 8 || !d.every(x => [0, .5, 1].includes(x))) return;
    h.mid = [...h.mid, String(m.mid).slice(0, 40)].slice(-60);
    const anh = Array.isArray(m.anh) ? m.anh.filter(maAnhOK).slice(0, 3) : [];
    const c = (h.tl ||= {})[no]; // giữ bài nộp lần đầu, các lần sau chỉ đếm
    if (c) c.n++; else h.tl[no] = { bai: m.bai.replace(/[\u0000-\u0009\u000b-\u001f\u202a-\u202e]/g, ' ').slice(0, 1500), d, n: 1, ...(anh.length ? { anh, moi: 1 } : {}) };
    if (!c) (D.taiAnh ||= []).push(...anh);
    return;
  }
  const { per, w } = m;
  if (!Array.isArray(per) || !Array.isArray(w) || per.length !== w.length || !w.length || w.length > 200) return;
  if (!w.every((x, j) => Number.isInteger(x) && x > 0 && x <= 10 && Number.isInteger(per[j]) && per[j] >= 0 && per[j] <= x)) return;
  const kq = { per, got: cong(per), total: cong(w) };
  h.mid = [...h.mid, String(m.mid).slice(0, 40)].slice(-60);
  if (GH[k] && h.lan >= GH[k]) { h.qua = (h.qua || 0) + 1; return; } // quá lượt (nộp bằng máy khác): không tính điểm
  h.lan++; h.khoi = k;
  h.dau ||= kq; if (!h.cao || kq.got / kq.total > h.cao.got / h.cao.total) h.cao = kq;
}
async function nghe() {
  let moi = false;
  try {
    for (;;) {
      const r = await fetch(`${MAY}${KENH}?since=${D.cuoi}`, { cache: 'no-store' }), j = await r.json();
      if (!r.ok || !j.ok) throw 0;
      for (const x of j.items) { let m = null; try { m = JSON.parse(x.m); } catch {} nhan(m); D.cuoi = Math.max(D.cuoi, x.id); moi = true; }
      if (j.items.length < 200) break;
    }
    if (mangLoi) { mangLoi = false; moi = true; }
  } catch { if (!mangLoi) { mangLoi = true; moi = true; } }
  if (moi) { kho.set('otDiem', D); soLieu(); }
  await taiAnh();
  setTimeout(nghe, document.hidden ? 20000 : 5000);
}
// Tải ảnh bài làm về cất trên máy thầy, vì máy chủ chỉ giữ khoảng 6 giờ
async function taiAnh() {
  while (D.taiAnh?.length) {
    const ma = D.taiAnh[0];
    try {
      const r = await fetch(`${MAY}${KENH_ANH}${ma}?since=0`, { cache: 'no-store' }), j = await r.json();
      if (!r.ok || !j.ok) throw 0;
      const s = j.items[0]?.m; if (anhOK(s)) await khoAnh.set(ma, s);
    } catch { return; } // mất mạng: lần nghe sau tải tiếp
    if (D.taiAnh[0] === ma) D.taiAnh.shift(); kho.set('otDiem', D);
    if ($('#tlTo').open) hienAnh($('#tlTo'));
  }
}
const boAnh = h => Object.values(h?.tl || {}).flatMap(x => x.anh || []).forEach(khoAnh.del);
const hocSinh = () => Object.entries(D.hs).map(([key, h]) => ({ key, ...h })).filter(h => h.khoi === khoi && (!loc || h.lop === loc));
const cacLop = () => [...new Set(Object.values(D.hs).filter(h => h.khoi === khoi).map(h => h.lop))].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
const tenSau = (a, b) => a.lop.localeCompare(b.lop, 'vi', { numeric: true }) || a.name.split(' ').pop().localeCompare(b.name.split(' ').pop(), 'vi') || a.name.localeCompare(b.name, 'vi');

// ---------- Màn hình ----------
async function chonKhoi(k) {
  khoi = k; kho.set('otKhoi', k);
  if (loc && !cacLop().includes(loc)) loc = '';
  bo = await taiBo(k); khoiBo = k; hien = new Set(); i = 0;
  buoc = bo.bai.flatMap((b, n) => [...b.slides.map(s => ({ n, bai: b.ten, s })), ...b.questions.map(q => ({ n, bai: b.ten, q })), ...(b.tl || []).map(t => ({ n, bai: b.ten, t }))]);
}
const nut = (a, t, on) => `<button data-a="${a}" ${on ? 'aria-current="page"' : ''}>${t}</button>`;
const khung = (san, chan) => `<div class="tc"><div class="thanh"><span class="ten">${esc(bo.name)}</span><span id="si"></span>${nut('qr', 'Mã QR')}${nut('dau', 'Trang đầu', man === 'dau')}${nut('noi', 'Nội dung', man === 'noi')}${nut('bang', 'Bảng điểm', man === 'bang')}${nut('full', 'Toàn màn hình')}</div><div class="san nen">${san}</div><div class="chan">${chan}</div></div>`;
function vua() {
  const s = $('.san'); if (!s || man === 'bang') return;
  let k = 1; s.style.setProperty('--k', k);
  while (s.scrollHeight > s.clientHeight + 1 && k > .5) s.style.setProperty('--k', k = +(k - .04).toFixed(2));
}
addEventListener('resize', vua);

function ve() {
  if (man === 'dau') app.innerHTML = khung(`<div class="pc"><div class="qr">${qr(link())}</div><div><h1>Lớp ${khoi} quét mã này</h1><p class="b">Wi-Fi nào hoặc 4G đều vào được. Hoặc gõ địa chỉ:</p><p class="dc">${esc(gonLink())}</p><p class="b">Nhập họ tên và lớp, đọc kiến thức, làm bài rồi bấm Nộp bài.</p><p class="b"><b id="so"></b></p>${chonLuot()}<div class="khoi" role="group" aria-label="Chọn khối lớp đang dạy">${[6, 7, 8, 9].map(k => `<button class="nut ${k === khoi ? 'chinh' : ''}" data-khoi="${k}" aria-pressed="${k === khoi}">Lớp ${k}</button>`).join('')}</div></div></div>`,
    `<span class="nhat">${bo.bai.length} bài, ${bo.count} câu hỏi${bo.countTl ? `, ${bo.countTl} bài tập tự luận` : ''}</span><div class="gian">${chuChay()}</div><button class="nut chinh" data-a="noi">Chiếu nội dung</button>`);
  else if (man === 'noi') noiDung(); else bang();
  soLieu(); hienGH(); vua();
}
function noiDung() {
  const b = buoc[i], x = hien.has(i), q = b.q;
  let san;
  if (b.s) san = `<div class="kt"><div class="dau"><b>${esc(b.bai)}</b></div><h1>${fmt(b.s.title)}</h1><ul>${b.s.points.map(p => `<li><span>${fmt(p)}</span></li>`).join('')}</ul></div>`;
  else if (b.t) san = `<div class="ch"><div class="dau"><b>Bài tập ${b.t.no}/${bo.countTl} · Tự luận</b></div><div class="tl ${x ? 'mo' : ''}"><div><p class="hoi">${fmt(b.t.de)}</p>${b.t.y.map(y => `<p>${fmt(y)}</p>`).join('')}</div>${x ? `<div class="loi"><b>Lời giải</b>${b.t.giai.map(y => `<p>${fmt(y)}</p>`).join('')}</div>` : ''}</div></div>`;
  else {
    let than;
    if (q.type === 'tn') than = `<div class="luoi">${q.options.map((o, j) => `<div class="o ${x && j === q.answer ? 'dung' : ''}">${chuCai(j, x && j === q.answer)}<span class="nd">${fmt(o)}</span></div>`).join('')}</div>`;
    else if (q.type === 'ds') than = `<div class="bang">${q.items.map((o, j) => `<div class="o">${x ? `<span class="kl ${o.v ? 'd' : 's'}">${o.v ? 'Đúng' : 'Sai'}</span>` : `<b class="kl nhat">${'abcdefgh'[j]})</b>`}<span>${fmt(o.t)}</span></div>`).join('')}</div>`;
    else than = x ? `<div class="da lo">Đáp án: <b>${fmt(q.accepts[0])}</b></div>` : '<div class="da">Câu trả lời ngắn: các em tự tính rồi ghi kết quả</div>';
    san = `<div class="ch"><div class="dau"><b>Câu ${q.id + 1}/${bo.count} · ${DANG[q.type]}</b><span class="nhat" id="tile"></span></div><p class="hoi">${fmt(q.q)}</p>${than}${x && q.explain ? `<p class="giai">${fmt(q.explain)}</p>` : ''}</div>`;
  }
  const cuoi = i === buoc.length - 1 && (x || b.s);
  app.innerHTML = khung(san, `<button class="nut" data-a="lui" ${i ? '' : 'disabled'}>Quay lại</button><select id="muc" aria-label="Chuyển đến bài">${bo.bai.map((y, n) => `<option value="${n}" ${n === b.n ? 'selected' : ''}>${esc(y.ten)}</option>`).join('')}</select><span class="nhat nho">Trang ${i + 1}/${buoc.length}</span><span class="gian"></span><button class="nut chinh" data-a="tiep">${b.t && !x ? 'Hiện lời giải' : q && !x ? 'Hiện đáp án' : cuoi ? 'Xem bảng điểm' : 'Tiếp theo'}</button>`);
}
function bang() {
  app.innerHTML = khung(`<div class="kq"><section><div class="loc"><h2>Bảng điểm</h2><select id="locLop" aria-label="Chọn lớp"></select></div><div class="cuon"><table><thead><tr><th class="s">STT<th>Họ và tên<th>Lớp<th class="s">Trắc nghiệm lần 1<th class="s">Cao nhất<th class="s">Số lần<th class="s">Tự luận<th></tr></thead><tbody></tbody></table></div></section><section><h2>Câu cần ôn lại</h2><div class="cuon" id="kho"></div></section></div>`,
    `<button class="nut do" data-a="xoa">Xoá bảng điểm</button><span class="gian"></span><button class="nut chinh" data-a="excel">Tải điểm (Excel)</button>`);
}
// Máy chấm lại một lần các bài tự luận đã nhận trước khi phần chấm được sửa; bài thầy đã sửa điểm (từ bản này) thì giữ nguyên
function chamLai() {
  let doi = false;
  if (khoiBo === khoi) for (const h of Object.values(D.hs)) if (h.khoi === khoi) for (const [no, x] of Object.entries(h.tl || {})) {
    const t = x.v !== CHAM.BAN && deTL(no); if (!t) continue;
    if (!x.sua) x.d = CHAM.nang(t, x.bai, x.d) || x.d; x.v = CHAM.BAN; doi = true;
  }
  if (doi) kho.set('otDiem', D);
}
function soLieu() {
  if (!bo || !$('#si')) return;
  chamLai();
  const hs = hocSinh(), nop = hs.filter(h => h.dau);
  $('#si').textContent = mangLoi ? 'Mất mạng, đang thử lại' : `${nop.length}/${hs.length} em đã nộp`;
  if ($('#so')) $('#so').textContent = hs.length ? `${hs.length} em đã vào, ${nop.length} em đã nộp bài` : '';
  if ($('#tile')) {
    const q = buoc[i].q, c = nop.filter(h => h.dau.per.length === bo.count);
    $('#tile').textContent = hien.has(i) && c.length ? `${c.filter(h => h.dau.per[q.id] === DE.weight(q)).length}/${c.length} em làm đúng` : '';
  }
  if (man !== 'bang') return;
  const ds = cacLop(); $('#locLop').innerHTML = `<option value="">Tất cả lớp ${khoi}</option>` + ds.map(l => `<option ${l === loc ? 'selected' : ''}>${esc(l)}</option>`).join('');
  hs.sort(tenSau);
  $('tbody').innerHTML = hs.map((h, n) => `<tr><td class="s">${n + 1}<td>${esc(h.name)}${h.roi ? `<span class="roi">Rời trang ${h.roi.n} lần, ${h.roi.s < 60 ? h.roi.s + ' giây' : Math.round(h.roi.s / 60) + ' phút'}</span>` : ''}<td>${esc(h.lop)}${h.dau ? `<td class="s d">${so(diem(h.dau))}<td class="s">${so(diem(h.cao))}<td class="s">${h.lan}${GH[khoi] ? '/' + GH[khoi] : ''}${h.qua ? ` <span class="qua">(quá ${h.qua})</span>` : ''}` : '<td class="s cho" colspan="3">' + dangLam(h)}<td class="s">${h.tl ? `<button class="xtl" data-tl="${esc(h.key)}" aria-label="Xem bài tự luận của ${esc(h.name)}">${so(diem10TL(h))} điểm (${diemTL(h)[2]} bài)${Object.values(h.tl).some(x => x.moi) ? ' · ảnh mới' : ''}</button>` : ''}<td><button data-bo="${esc(h.key)}" title="Bỏ em này khỏi bảng" aria-label="Bỏ ${esc(h.name)} khỏi bảng">✕</button></tr>`).join('') || '<tr><td colspan="8">Chưa có em nào vào.</tr>';
  $('#kho').innerHTML = kho_(nop).filter(x => x.pct < 100).slice(0, 10).map(x => `<button class="kho" data-cau="${x.q.id}"><b>${x.pct}%</b><span>Câu ${x.q.id + 1}. ${fmt(x.q.q)}</span></button>`).join('') || `<p style="padding:1em">${nop.length ? 'Các em làm đúng hết.' : 'Có bài nộp thì các câu nhiều em sai sẽ hiện ở đây.'}</p>`;
}
const dangLam = h => { const a = (h.dang || []).filter(Boolean); return a.length ? `Đã chấm ${a.length}/${h.dang.length} bài, đúng ${cong(a.map(x => x[0]))}/${cong(a.map(x => x[1]))} ý` : 'Đang làm bài'; };
const diemTungBai = kq => bo.bai.filter(b => b.questions.length).map(b => { const g = cong(b.questions.map(q => kq.per[q.id])), t = cong(b.questions.map(DE.weight)); return Math.round(g / t * 100) / 10; });
const kho_ = nop => { const c = nop.filter(h => h.dau.per.length === bo.count); return c.length ? tatCa(bo).map(q => ({ q, pct: Math.round(c.reduce((s, h) => s + h.dau.per[q.id], 0) / (c.length * DE.weight(q)) * 100) })).sort((a, b) => a.pct - b.pct) : []; };

// ---------- Bài tự luận của từng em: xem bài làm, sửa điểm máy chấm ----------
const diemTL = h => { const a = Object.values(h.tl || {}); return [cong(a.flatMap(x => x.d)), cong(a.map(x => x.d.length)), a.length]; };
const tongY = () => cong(bo.bai.flatMap(b => b.tl || []).map(t => CHAM.y(t).length)), diem10TL = h => thang10(diemTL(h)[0], tongY());
const deTL = no => bo.bai.flatMap(b => b.tl || []).find(t => t.no === +no);
let xemTL = '';
function moTL() {
  const h = D.hs[xemTL]; if (!h) return $('#tlTo').close();
  const [g] = diemTL(h);
  $('#tlTo').innerHTML = `<header><h2>${esc(h.name)} – ${esc(h.lop)}</h2><b>${so(diem10TL(h))} điểm, đúng ${so(g)}/${tongY()} ý</b><button class="nut" data-dong>Đóng</button></header><p class="nhat">Máy chỉ dò phương trình và đáp số. Thầy xem bài làm rồi sửa lại ý nào máy chấm chưa đúng. Máy không đọc được ảnh nên bài gửi ảnh thầy chọn điểm từng ý.</p>${Object.entries(h.tl).map(([no, x]) => {
    const t = deTL(no), y = t ? CHAM.y(t) : [];
    return `<section><h3>Bài tập ${no}: <span data-db="${no}">${so(thang10(cong(x.d), x.d.length))} điểm</span>${x.n > 1 ? ` <small>(bài nộp lần đầu, em đã nộp ${x.n} lần)</small>` : ''}</h3>${t ? `<p class="de">${fmt(t.de)}</p>` : ''}${x.bai ? `<div class="lam">${hienCT(x.bai)}</div>` : ''}${x.anh ? `<div class="anhs">${x.anh.map((a, j) => `<figure><button data-to aria-label="Phóng to ảnh ${j + 1}"><img data-anh="${a}" alt="Ảnh bài làm ${j + 1}"></button></figure>`).join('')}</div>${t ? `<details><summary>Lời giải</summary>${t.giai.map(g => `<p>${fmt(g)}</p>`).join('')}</details>` : ''}` : ''}${x.d.map((v, j) => `<label><span>${y[j] ? fmt(y[j].nhan + ' ' + y[j].can) : 'Ý ' + (j + 1)}</span><select data-no="${no}" data-j="${j}">${[[1, 'Đúng'], [.5, 'Nửa ý'], [0, 'Chưa đúng']].map(([a, b]) => `<option value="${a}" ${a === v ? 'selected' : ''}>${b}</option>`).join('')}</select></label>`).join('')}</section>`;
  }).join('')}`;
  if (!$('#tlTo').open) { $('#tlTo').showModal(); $('#tlTo').scrollTop = 0; }
  hienAnh($('#tlTo'));
  if (Object.values(h.tl).some(x => x.moi)) { Object.values(h.tl).forEach(x => delete x.moi); kho.set('otDiem', D); soLieu(); }
}
$('#tlTo').onclick = e => { e.target.closest('[data-to]')?.closest('figure').classList.toggle('to'); if (e.target.closest('[data-dong]')) $('#tlTo').close(); };
$('#tlTo').onchange = e => {
  const { no, j } = e.target.dataset, h = D.hs[xemTL]; if (!no || !h?.tl?.[no]) return;
  h.tl[no].d[j] = +e.target.value; h.tl[no].sua = 1; kho.set('otDiem', D); soLieu();
  const [g] = diemTL(h); $('#tlTo header b').textContent = `${so(diem10TL(h))} điểm, đúng ${so(g)}/${tongY()} ý`; $(`#tlTo [data-db="${no}"]`).textContent = so(thang10(cong(h.tl[no].d), h.tl[no].d.length)) + ' điểm';
};

function excel() {
  const hs = hocSinh().sort(tenSau), qs = tatCa(bo);
  if (!hs.length) return alert('Chưa có em nào để xuất điểm.');
  const f = taoExcel([
    { name: 'Điểm', head: 3, widths: [6, 28, 9, 19, 22, 10, 12, 12, 12, 12, 12, 12, ...qs.map(() => 7)], rows: [[bo.name + (loc ? ' – Lớp ' + loc : '')], ['Xuất lúc ' + new Date().toLocaleString('vi-VN')], ['STT', 'Họ và tên', 'Lớp', 'Trắc nghiệm lần 1', 'Trắc nghiệm cao nhất', 'Số lần nộp', 'Số ý đúng', 'Điểm tự luận', 'Số bài tự luận', 'Ý tự luận đúng', 'Ý tự luận đã nộp', 'Số lần rời trang', ...qs.map(q => 'Câu ' + (q.id + 1))], ...hs.map((h, n) => [n + 1, h.name, h.lop, ...(h.dau ? [diem(h.dau), diem(h.cao), h.lan, h.dau.got] : ['Chưa nộp', '', '', '']), ...(h.tl ? [diem10TL(h), diemTL(h)[2], diemTL(h)[0], diemTL(h)[1]] : ['', '', '', '']), h.roi ? h.roi.n : 0, ...(h.dau ? h.dau.per : [])])] },
    { name: 'Từng câu', head: 1, widths: [7, 90, 14], rows: [['Câu', 'Nội dung', 'Tỉ lệ đúng %'], ...kho_(hs.filter(h => h.dau)).sort((a, b) => a.q.id - b.q.id).map(x => [x.q.id + 1, x.q.q, x.pct])] },
    { name: 'Từng bài', head: 1, widths: [28, 9, ...bo.bai.map(() => 14)], rows: [['Họ và tên', 'Lớp', ...bo.bai.filter(b => b.questions.length).map(b => b.ten)], ...hs.filter(h => h.dau?.per.length === bo.count).map(h => [h.name, h.lop, ...diemTungBai(h.dau)])] },
    ...(hs.some(h => h.tl) ? [{ name: 'Tự luận', head: 1, widths: [28, 9, 10, 10, 12, 10, 18, 90], rows: [['Họ và tên', 'Lớp', 'Bài tập', 'Điểm', 'Số ý đúng', 'Tổng ý', 'Điểm từng ý', 'Bài làm'], ...hs.flatMap(h => Object.entries(h.tl || {}).map(([no, x]) => [h.name, h.lop, +no, thang10(cong(x.d), x.d.length), cong(x.d), x.d.length, x.d.map(so).join('; '), x.bai.replace(/\n+/g, ' | ') + (x.anh ? ` (${x.anh.length} ảnh)` : '')]))] }] : []),
  ]);
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = `diem-on-tap-hoa-${loc || khoi}.xlsx`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
// Điện thoại: mở toàn màn hình rồi khoá chiều ngang, tivi đang chiếu sẽ ngang theo.
// iPhone và vài trình duyệt không cho trang tự xoay thì nhắc thầy xoay tay.
const dienThoai = () => matchMedia('(pointer: coarse)').matches;
async function xoayNgang() {
  const g = document.documentElement, mo = g.requestFullscreen || g.webkitRequestFullscreen;
  try { await mo?.call(g, { navigationUI: 'hide' }); } catch {}
  if (!dienThoai()) return;
  try { await screen.orientation.lock('landscape'); $('#xoayLoi').textContent = ''; }
  catch { $('#xoayLoi').textContent = 'Máy này không cho trang tự xoay. Thầy bật "Tự động xoay" (iPhone: tắt khoá hướng dọc) rồi cầm ngang điện thoại. Nếu đang mở trong Zalo, thầy mở lại bằng Chrome.'; }
}
$('#xoay').onclick = e => {
  if (e.target.closest('[data-xoay]')) xoayNgang();
  else if (e.target.closest('[data-doc]')) $('#xoay').hidden = true;
};
const viec = {
  dau: () => { man = 'dau'; ve(); }, noi: () => { man = 'noi'; ve(); }, bang: () => { man = 'bang'; ve(); }, excel,
  full: () => document.fullscreenElement ? document.exitFullscreen() : xoayNgang(),
  qr: () => { $('#qrTo').innerHTML = `<p class="dai"><b>Mã của lớp ${khoi}</b><br>${esc(gonLink())}</p><div class="qr">${qr(link())}</div><button class="nut" style="margin-top:12px" autofocus>Đóng</button>`; $('#qrTo').showModal(); },
  tiep: () => {
    if (man === 'dau') man = 'noi'; else if (man !== 'noi') return;
    else if (!buoc[i].s && !hien.has(i)) hien.add(i); else if (i === buoc.length - 1) man = 'bang'; else i++;
    ve();
  },
  lui: () => { if (man === 'bang') man = 'noi'; else if (man === 'noi' && i) i--; else man = 'dau'; ve(); },
  xoa: () => { if (confirm('Xoá điểm của TẤT CẢ các lớp trên máy này? Thầy nhớ tải Excel trước, xoá rồi không lấy lại được.')) { D.hs = {}; D.taiAnh = []; khoAnh.xoaHet(); kho.set('otDiem', D); loc = ''; ve(); } },
};
$('#qrTo').onclick = () => $('#qrTo').close();
app.onclick = async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.a) viec[b.dataset.a]();
  else if (b.dataset.tl) { xemTL = b.dataset.tl; moTL(); }
  else if (b.dataset.khoi) { await chonKhoi(+b.dataset.khoi); ve(); }
  else if (b.dataset.cau) { i = buoc.findIndex(x => x.q?.id === +b.dataset.cau); hien.delete(i); man = 'noi'; ve(); }
  else if (b.dataset.bo && confirm('Bỏ em này khỏi bảng điểm?')) { boAnh(D.hs[b.dataset.bo]); delete D.hs[b.dataset.bo]; kho.set('otDiem', D); soLieu(); }
};
app.onchange = e => {
  if (e.target.id === 'luot') doiGH(+e.target.value);
  else if (e.target.id === 'muc') { i = buoc.findIndex(b => b.n === +e.target.value); ve(); }
  else if (e.target.id === 'locLop') { loc = e.target.value; soLieu(); }
};
addEventListener('keydown', e => {
  if (e.target.closest?.('#xoay') || document.querySelector('dialog[open]') || e.repeat || e.ctrlKey || e.altKey || e.target.tagName === 'SELECT') return;
  if ([' ', 'ArrowRight', 'PageDown'].includes(e.key)) { if (e.key === ' ' && e.target.tagName === 'BUTTON') return; e.preventDefault(); viec.tiep(); }
  else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); viec.lui(); }
});
chonKhoi(khoi).then(async () => { ve(); await docGH(); nghe(); }, () => { app.innerHTML = '<p style="padding:40px;font-size:20px">Không tải được nội dung. Thầy kiểm tra mạng rồi tải lại trang.</p>'; });
