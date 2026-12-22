'use strict';
const app = $('#app'), khoa = k => 'otHk1-' + k;
// Mỗi khối một link riêng (?lop=8). Bài làm lưu riêng từng khối trên máy
const MA = (new URLSearchParams(location.search).get('lop') || '').match(/^[6-9]$/)?.[0] || '';
const cu = kho.get('otHk1'); // bài làm lưu theo kiểu cũ, chuyển sang chỗ của khối đó
if (cu?.id) { if (!kho.get(khoa(cu.khoi))) kho.set(khoa(cu.khoi), cu); kho.set('otLop', cu.khoi); kho.set('otHk1', null); }
// Số lượt thầy cho làm: đọc từ kênh cài đặt; không đọc được thì theo lần đọc trước hoặc theo link (&lan=2). 0 là không giới hạn
const LAN = +((new URLSearchParams(location.search).get('lan') || '').match(/^\d{1,2}$/)?.[0] || 0);
let ghMoi = false;
async function layGH() { try { const c = await docCD(); ghMoi = !!c; if (c) kho.set('otGh', c.gh); } catch { ghMoi = false; } }
const gioiHan = () => { const c = kho.get('otGh')?.[em.khoi]; return c == null ? LAN : ghMoi || !LAN || !c ? c : Math.max(c, LAN); };
const conLuot = () => !gioiHan() || em.lan < gioiHan();
// Số lượt đã nộp của từng tên, vẫn giữ khi em bấm Thoát
const khoaTen = () => em.lop + '|' + em.name.toLocaleLowerCase('vi');
const demLuot = () => { const o = kho.get('otLan') || {}; o[khoaTen()] = em.lan = Math.max(em.lan || 0, o[khoaTen()] || 0); kho.set('otLan', o); };
// Lượt đang làm dở mà đã chấm vài bài: bấm Thoát rồi vào lại đúng tên thì làm tiếp, không được làm lại bài đã chấm
const luuDo = v => { const o = kho.get('otDo') || {}; if (v) o[khoaTen()] = v; else delete o[khoaTen()]; kho.set('otDo', o); };
let em = kho.get(khoa(MA || kho.get('otLop'))), bo = null, dangGui = false;
const luu = () => { kho.set(khoa(em.khoi), em); kho.set('otLop', em.khoi); };
const khoiCua = lop => (String(lop).match(/^\s*(?:lớp\s*)?([6-9])/i) || [])[1];
const gon = s => s.normalize('NFC').replace(/\s+/g, ' ').trim();

function vao(loi = '') {
  $('#dau').hidden = $('#bai').hidden = true;
  app.innerHTML = `<form class="vao" novalidate><div><h1>Ôn tập cuối học kì I${MA ? ` – Lớp ${MA}` : ''}</h1><p class="phu">Khoa học tự nhiên, phân môn Hoá</p></div>
    <label>Họ và tên<input name="name" maxlength="40" autocomplete="name" value="${esc(em?.name || '')}"></label>
    <label>Lớp<input name="lop" maxlength="10" autocapitalize="characters" autocomplete="off" placeholder="Ví dụ: ${MA || 8}A1" value="${esc(em?.lop || '')}"></label>
    <p class="canhbao">Em tự làm bài, không mở ChatGPT hay ứng dụng khác. Trang ghi lại những lần em rời trang và báo cho thầy.</p><p class="loi" role="alert">${esc(loi)}</p><button class="nut chinh">Vào ôn tập</button></form>`;
  $('form').onsubmit = e => {
    e.preventDefault();
    const f = e.target, name = gon(f.name.value); let lop = gon(f.lop.value).toUpperCase().replace(/^LỚP\s*/, '').replace(/\s/g, '');
    if (MA && /^[A-Z]\d{0,2}$/.test(lop)) lop = MA + lop; // em chỉ gõ A1
    const khoi = khoiCua(lop);
    if (name.length < 2) return void ($('.loi').textContent = 'Em nhập họ và tên nhé.');
    if (!khoi) return void ($('.loi').textContent = MA ? `Em nhập lớp của mình, ví dụ ${MA}A1.` : 'Em nhập lớp từ 6 đến 9, ví dụ 8A1.');
    if (MA && khoi !== MA) return void ($('.loi').textContent = `Mã này dành cho lớp ${MA}. Em học lớp ${khoi} thì quét mã của lớp ${khoi} nhé.`);
    em = { id: maMoi(), name, lop, khoi, p: 0, ans: {}, lan: 0, kq: null, cho: kho.get(khoa(khoi))?.cho || [] };
    Object.assign(em, kho.get('otDo')?.[khoaTen()]); demLuot(); guiTin({ k: 'vao' }); mo();
  };
}

// Hàng chờ gửi: mất mạng thì giữ lại, có mạng gửi tiếp
function guiTin(m) { em.cho.push({ ...m, mid: maMoi(), id: em.id, name: em.name, lop: em.lop, khoi: em.khoi }); luu(); xaHang(); }
async function xaHang() {
  if (dangGui || !em?.cho.length) return;
  dangGui = true; const cua = em;
  while (cua.cho.length && cua === em) {
    try {
      const m = cua.cho[0], a = m.k === 'anh' ? await khoAnh.get(m.ma) : '';
      if (a !== undefined) {
        const r = await fetch(MAY + (a ? KENH_ANH + m.ma : KENH), { method: 'POST', body: a || JSON.stringify(m) }), j = await r.json();
        if (!r.ok || !j.ok) throw 0;
      }
      cua.cho.shift(); luu(); trangThai();
    } catch { trangThai(); await new Promise(r => setTimeout(r, 4000)); }
  }
  dangGui = false; if (em?.cho.length) xaHang();
}
addEventListener('online', xaHang);
function trangThai() {
  $$('[data-guianh]').forEach(o => { const c = o.dataset.guianh.split(',').some(x => em.cho.some(m => m.ma === x)); o.textContent = c ? 'Đang gửi ảnh cho thầy, em đừng tắt trang này…' : 'Đã gửi ảnh cho thầy.'; });
  const t = $('.luu'); if (!t) return;
  const con = em.cho.some(m => !['vao', 'bai', 'roi'].includes(m.k));
  t.textContent = con ? 'Đang gửi điểm cho thầy, em đừng tắt trang này…' : 'Đã gửi điểm cho thầy.'; t.classList.toggle('hong', con);
}

async function mo() {
  app.innerHTML = '<p class="cho">Đang mở nội dung ôn tập…</p>';
  try { [bo] = await Promise.all([taiBo(em.khoi), layGH()]); if (!em) return; } catch { app.innerHTML = '<div class="cho"><p>Không tải được nội dung. Em kiểm tra mạng nhé.</p><button class="nut" style="margin-top:16px">Thử lại</button></div>'; $('button', app).onclick = mo; return; }
  // Thầy đổi bộ câu hỏi thì bài làm dở bị lệch câu, nên làm lại từ đầu
  if ((em.n ?? { 6: 16, 7: 15, 8: 25, 9: 27 }[em.khoi]) !== bo.count) { em.ans = {}; em.kq = null; em.p = 0; em.tl = {}; em.cham = {}; }
  em.n = bo.count; demLuot();
  for (const t of tatTL()) { const x = tinh(t); if (x?.d) x.d = CHAM.nang(t, em.viet?.[maTL(t)] || '', x.d) || x.d; }
  luu();
  xaHang(); em.kq ? ketQua() : conLuot() ? trang() : hetLuot();
}
function hetLuot() {
  tienDo(); $('#bai').hidden = true; $('#tien').textContent = '';
  app.innerHTML = `<div class="cho"><h1>Em đã làm đủ ${gioiHan()} lượt</h1><p>Muốn làm thêm, em xin thầy mở thêm lượt rồi bấm nút bên dưới.</p><div class="nuts"><button class="nut chinh" data-xem>Kiểm tra lại</button></div></div>`;
  scrollTo(0, 0);
}

const daLam = q => { const v = em.ans[q.id]; return v != null && v !== '' && DE.complete(q, v); };
const daCham = i => !!em.cham?.[i] || !bo.bai[i].questions.length;
const diemBai = i => { const qs = bo.bai[i].questions, got = cong(qs.map(q => DE.grade(q, em.ans[q.id]))), total = cong(qs.map(DE.weight)); return { got, total, d: total ? Math.round(got / total * 100) / 10 : 0 }; };
const nhanBai = t => (t.match(/^Bài\s*[\d–\- ]*\d/) || [t.slice(0, 14)])[0];
function tienDo() {
  const qs = tatCa(bo);
  $('#dau').hidden = $('#bai').hidden = false;
  $('#ten').textContent = `${em.name} – ${em.lop}`; $('#tien').textContent = `Đã làm ${qs.filter(daLam).length}/${qs.length}`;
  bo.bai.forEach((b, i) => { const n = $(`#bai [data-p="${i}"]`); n?.classList.toggle('du', daCham(i) || b.questions.every(daLam)); });
}
const giai = s => s.explain ? `<p class="giai">${fmt(s.explain)}</p>` : '';
const coCT = s => /<su[bp]>|→|mten/.test(hienCT(s));
const maTL = t => t.de.slice(0, 60);
const tinh = t => em.tl?.[maTL(t)];
const cong = a => a.reduce((s, x) => s + x, 0);
const loiGiai = t => `<div class="lg"><b>Lời giải</b>${t.giai.map(x => `<p>${fmt(x)}</p>`).join('')}</div>`;
const kqTL = (t, d, anh, go) => (anh ? `<p class="kqtl" data-guianh="${anh.join()}" role="status"></p>` : '') + (anh && !go ? '<p class="phu">Thầy xem ảnh rồi chấm. Em so bài làm với lời giải bên dưới.</p>' : `<p class="kqtl">Máy chấm${anh ? ' phần em gõ' : ''}: ${so(thang10(cong(d), d.length))} điểm, đúng ${so(cong(d))}/${d.length} ý</p><ul class="cacy">${CHAM.y(t).map((c, i) => `<li class="${d[i] === 1 ? 'd' : d[i] || anh ? 'n' : 's'}"><b>${d[i] === 1 ? 'Đúng' : d[i] ? 'Nửa ý' : anh ? 'Thầy chấm theo ảnh:' : 'Chưa đúng'}</b> ${fmt(c.nhan + ' ' + c.can)}${d[i] === .5 ? ' (em chưa cân bằng)' : ''}</li>`).join('')}</ul><p class="phu">Máy chỉ dò phương trình và đáp số. Thầy sẽ xem lại cách trình bày.</p>`);
const hinh = (ds, bo) => ds.map((x, i) => `<figure><img data-anh="${x}" alt="Ảnh bài làm ${i + 1}">${bo ? `<button type="button" data-boanh="${x}" aria-label="Bỏ ảnh ${i + 1}">×</button>` : ''}</figure>`).join('');
const anhCua = t => em.anh?.[maTL(t)] || [];
const oAnh = t => { const a = anhCua(t); return `${hinh(a, true)}${a.length < 3 ? `<button type="button" class="nut" data-chup>${a.length ? 'Chụp thêm trang' : 'Chụp ảnh bài làm'}</button><input type="file" accept="image/*" hidden>` : ''}`; };
const dkCua = t => (t.giai.join('\n').match(/→[^\n]*\(điều kiện:\s*([^)]*)\)/) || [])[1] || '';
const oViet = t => {
  const v = em.viet?.[maTL(t)] || '', x = tinh(t), viet = v.trim() || x?.anh ? `<p class="nho">Bài làm của em</p>${v.trim() ? `<div class="ct">${hienCT(v)}</div>` : ''}${x?.anh ? `<div class="anhs">${hinh(x.anh)}</div>` : ''}` : '';
  if (x) return `<div class="viet">${viet}${x.d ? kqTL(t, x.d, x.anh, v.trim()) : '<p class="kqtl">Em đã xem lời giải nên bài này không chấm.</p>'}${loiGiai(t)}</div>`;
  return `<div class="viet" data-tl="${t.no}"><label>Bài làm của em<textarea rows="4" maxlength="1500" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="Ví dụ gõ: Na2CO3 + 2HCl -> 2NaCl + CO2 + H2O">${esc(v)}</textarea></label><button type="button" class="nut mt" data-mt="${esc(dkCua(t))}">${dkCua(t) ? 'Thêm mũi tên có điều kiện' + tenDK(dkCua(t)) : 'Thêm mũi tên →'}</button><div class="ct" ${v.trim() ? '' : 'hidden'}>${hienCT(v)}</div><p class="hoac">Hoặc làm ra giấy rồi chụp ảnh gửi thầy, tối đa 3 ảnh.</p><div class="anhs">${oAnh(t)}</div><p class="loi" role="alert"></p><button type="button" class="nut chinh" data-cham>Nộp bài tập này</button><button type="button" class="nut" data-lg>Em làm vào vở, xem lời giải</button></div>`;
};
const ketCau = q => { const g = DE.grade(q, em.ans[q.id]), w = DE.weight(q); return `<span class="kc ${g === w ? 'd' : 's'}">${g === w ? 'Đúng' : g ? `Đúng ${g}/${w} ý` : 'Chưa đúng'}</span>`; };
function phuongAn(q, m, xong) {
  if (q.type === 'tn') return q.options.map((o, i) => { const c = xong ? (i === q.answer ? 'dung' : i === m ? 'sai' : '') : i === m ? 'chon' : ''; return `<button type="button" class="pa ${c}" data-i="${i}" ${xong ? 'disabled' : `aria-pressed="${i === m}"`}>${chuCai(i, i === m || (xong && i === q.answer))}<span>${fmt(o)}</span></button>`; }).join('');
  if (q.type === 'ds') return q.items.map((o, i) => xong
    ? `<div class="y ${m && m[i] === o.v ? 'dung' : 'sai'}">${fmt(o.t)}<br>Đáp án: <b>${o.v ? 'Đúng' : 'Sai'}</b> · em chọn: ${!m || m[i] == null ? 'chưa chọn' : m[i] ? 'Đúng' : 'Sai'}</div>`
    : `<div class="y" role="group">${fmt(o.t)}<div class="hai"><button type="button" data-y="${i}" data-v="1" aria-pressed="${!!m && m[i] === true}">Đúng</button><button type="button" data-y="${i}" data-v="0" aria-pressed="${!!m && m[i] === false}">Sai</button></div></div>`).join('');
  return xong ? `<div class="y">Đáp án: <b>${fmt(q.accepts[0])}</b><br>Em trả lời: ${m ? hienCT(m) : 'chưa trả lời'}</div>`
    : `<input maxlength="80" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Câu trả lời" placeholder="Nhập câu trả lời" value="${esc(m || '')}"><div class="ct" ${coCT(m || '') ? '' : 'hidden'}>${hienCT(m || '')}</div>`;
}

function trang() {
  const p = em.p = Math.min(em.p, bo.bai.length - 1), b = bo.bai[p], cuoi = p === bo.bai.length - 1, xong = !!em.cham?.[p], het = bo.bai.every((_, i) => daCham(i)), k = diemBai(p);
  $('#bai').innerHTML = bo.bai.map((x, i) => `<button data-p="${i}" ${i === p ? 'aria-current="page"' : ''}>${esc(nhanBai(x.ten))}${em.cham?.[i] ? ` · ${diemBai(i).got}/${diemBai(i).total}` : ''}</button>`).join('');
  $('#bai').onclick = e => { const n = e.target.closest('button'); if (n) sang(+n.dataset.p); };
  app.innerHTML = `<h1>${esc(b.ten)}</h1>${b.slides.map(s => `<section class="the"><h2>${fmt(s.title)}</h2><ul>${s.points.map(x => `<li>${fmt(x)}</li>`).join('')}</ul></section>`).join('')}
    ${b.questions.map(q => `<section class="cau" data-q="${q.id}"><p class="dong">Câu ${q.id + 1} · ${DANG[q.type]}${xong ? ketCau(q) : ''}</p><p class="hoi">${fmt(q.q)}</p><div class="tl">${phuongAn(q, em.ans[q.id], xong)}${xong ? giai(q) : ''}</div></section>`).join('')}
    ${!b.questions.length ? '' : xong ? `<div class="kqbai" role="status"><p>Kết quả ${esc(nhanBai(b.ten))}</p><b>${so(k.d)} điểm</b><p>Đúng ${k.got}/${k.total} ý. Em kéo lên xem lại câu sai${cuoi ? '' : ', rồi sang bài tiếp theo'}.</p></div>` : `<div class="nuts"><button class="nut chinh" data-chambai>Chấm ${esc(nhanBai(b.ten))}</button></div>`}
    ${b.tl?.length ? `<h2 class="tltd">Bài tập tự luận</h2><p class="phu">Em gõ bài làm vào ô thì máy chấm ngay từng ý. Em cũng có thể chụp ảnh bài làm trên giấy để thầy chấm. Phần tự luận có điểm riêng, thang điểm 10.</p>${b.tl.map(t => `<section class="the tl" data-bt="${t.no}"><p class="dong">Bài tập ${t.no}</p><p class="hoi">${fmt(t.de)}</p>${t.y.map(x => `<p>${fmt(x)}</p>`).join('')}${oViet(t)}</section>`).join('')}` : ''}
    <div class="nuts">${gioiHan() ? `<p class="phu">Đây là lượt ${em.lan + 1}/${gioiHan()} của em.</p>` : ''}${cuoi ? '<button class="nut chinh" data-nop>Nộp bài, xem tổng kết</button>' : `<button class="nut ${xong || !b.questions.length ? 'chinh' : ''}" data-sang="1">Sang bài tiếp theo</button>`}${p ? '<button class="nut" data-sang="-1">Về bài trước</button>' : ''}${!cuoi && het ? '<button class="nut" data-nop>Nộp bài, xem tổng kết</button>' : ''}</div>`;
  tienDo(); scrollTo(0, 0); $('#bai [aria-current]').scrollIntoView({ inline: 'center', block: 'nearest' }); hienAnh(); trangThai();
}
const sang = p => { em.p = p; em.kq = null; luu(); trang(); };
app.addEventListener('click', e => {
  const n = e.target.closest('button'); if (!n || !bo) return;
  if (n.hasAttribute('data-mt')) { const o = $('textarea', n.closest('.viet')); o.focus(); o.setRangeText(n.dataset.mt ? ` –${n.dataset.mt}→ ` : ' → ', o.selectionStart, o.selectionEnd, 'end'); return void o.dispatchEvent(new Event('input', { bubbles: true })); }
  if (n.dataset.sang) return sang(em.p + +n.dataset.sang);
  if (n.hasAttribute('data-nop')) return nop();
  if (n.hasAttribute('data-chambai')) return chamBai();
  if (n.hasAttribute('data-lai')) return lamLai(n);
  if (n.hasAttribute('data-xem')) return mo();
  const bt = n.closest('[data-bt]');
  if (bt) {
    const t = bo.bai[em.p].tl.find(t => t.no === +bt.dataset.bt);
    if (n.hasAttribute('data-chup')) gac.chup();
    if (n.hasAttribute('data-chup')) return $('input[type=file]', bt).click();
    if (n.dataset.boanh) { em.anh[maTL(t)] = anhCua(t).filter(x => x !== n.dataset.boanh); khoAnh.del(n.dataset.boanh); luu(); return veAnh(t); }
    if (n.hasAttribute('data-cham')) {
      if (dangThu) return void ($('.loi', bt).textContent = 'Ảnh đang được xử lí, em đợi một chút nhé.');
      if (!coBai(t)) return void ($('.loi', bt).textContent = 'Em gõ bài làm hoặc chụp ảnh trước nhé.');
      if (!confirm('Nộp bài tập này? Nộp rồi thì không sửa được nữa.')) return;
      nopTL(t);
    } else if (n.hasAttribute('data-lg')) {
      if (!confirm('Xem lời giải thì bài này không được chấm nữa. Em vẫn xem?')) return;
      (em.tl ||= {})[maTL(t)] = { xem: 1 }; luu();
    } else return;
    $('.viet', bt).outerHTML = oViet(t); hienAnh(bt); return trangThai();
  }
  if (n.hasAttribute('data-doi')) return hoiXoa();
  const c = n.closest('.cau'); if (!c) return;
  const q = tatCa(bo)[+c.dataset.q];
  if (n.dataset.i) { em.ans[q.id] = +n.dataset.i; $('.tl', c).innerHTML = phuongAn(q, em.ans[q.id]); $(`[data-i="${n.dataset.i}"]`, c).focus(); }
  else if (n.dataset.y) { const m = em.ans[q.id] || q.items.map(() => null); m[+n.dataset.y] = n.dataset.v === '1'; em.ans[q.id] = m; $$('button', n.parentNode).forEach(x => x.setAttribute('aria-pressed', x === n)); }
  luu(); tienDo();
});
app.addEventListener('input', e => {
  const v = e.target.value, c = e.target.closest('.cau'), b = e.target.closest('.viet');
  if (c) { em.ans[+c.dataset.q] = v.trim(); luu(); tienDo(); const x = $('.ct', c); x.innerHTML = hienCT(v); x.hidden = !coCT(v); }
  else if (b) {
    const t = bo.bai[em.p].tl.find(t => t.no === +b.dataset.tl), x = $('.ct', b);
    (em.viet ||= {})[maTL(t)] = v; luu(); x.innerHTML = hienCT(v); x.hidden = !v.trim();
    e.target.style.height = 'auto'; e.target.style.height = e.target.scrollHeight + 4 + 'px';
  }
});
// Ảnh chụp: thu nhỏ rồi cất trên máy, bấm nộp mới gửi
let dangThu = 0;
const coBai = t => !!(em.viet?.[maTL(t)] || '').trim() || anhCua(t).length > 0;
function veAnh(t) { const o = $(`[data-tl="${t.no}"] .anhs`); if (o) { o.innerHTML = oAnh(t); hienAnh(o); } }
async function thuNho(f) {
  const u = URL.createObjectURL(f);
  try {
    const im = new Image(); im.src = u; await im.decode();
    for (const [c, q] of [[1500, .75], [1300, .65], [1000, .6], [800, .5]]) {
      const k = Math.min(1, c / Math.max(im.naturalWidth, im.naturalHeight)), v = document.createElement('canvas');
      v.width = Math.round(im.naturalWidth * k); v.height = Math.round(im.naturalHeight * k);
      const x = v.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, v.width, v.height); x.drawImage(im, 0, 0, v.width, v.height);
      const s = v.toDataURL('image/jpeg', q); if (s.length < 700000 && anhOK(s)) return s;
    }
    throw new Error('Ảnh quá lớn');
  } finally { URL.revokeObjectURL(u); }
}
app.addEventListener('change', async e => {
  const f = e.target.type === 'file' && e.target.files[0], b = e.target.closest('[data-tl]'); if (!f || !b) return;
  const cua = em, p = em.p, t = bo.bai[p].tl.find(t => t.no === +b.dataset.tl), bao = s => { const o = $(`[data-tl="${t.no}"] .loi`); if (o) o.textContent = s; };
  dangThu++; bao('');
  try {
    const s = await thuNho(f), ma = maMoi(); await khoAnh.set(ma, s);
    if (cua !== em || tinh(t) || anhCua(t).length >= 3) return khoAnh.del(ma);
    (em.anh ||= {})[maTL(t)] = [...anhCua(t), ma]; luu();
  } catch { bao('Không đọc được ảnh này, em chụp lại nhé.'); } finally { dangThu--; }
  if (cua === em) veAnh(t);
});
// Bấm nút mũi tên mà không làm ẩn bàn phím
app.addEventListener('pointerdown', e => { if (e.target.closest('[data-mt]')) e.preventDefault(); });

// Chấm trắc nghiệm của bài đang mở, chấm rồi thì khoá lại và báo cho thầy biết đã làm tới đâu
function chamBai() {
  const con = bo.bai[em.p].questions.filter(q => !daLam(q));
  if (con.length && !confirm(`Bài này em còn ${con.length} câu chưa làm xong (câu ${con.map(q => q.id + 1).join(', ')}). Chấm rồi thì không sửa được nữa. Vẫn chấm?`)) return;
  (em.cham ||= {})[em.p] = 1;
  guiTin({ k: 'bai', ds: bo.bai.map((b, i) => em.cham[i] ? [diemBai(i).got, diemBai(i).total] : null) });
  trang(); $('.kqbai').scrollIntoView({ block: 'center' });
}
// Máy chấm một bài tập tự luận rồi gửi cho thầy
function nopTL(t) {
  const bai = (em.viet?.[maTL(t)] || '').trim(), d = CHAM.cham(t, bai), ds = anhCua(t), a = ds.length ? { anh: ds } : {};
  (em.tl ||= {})[maTL(t)] = { d, ...a }; if (em.anh) delete em.anh[maTL(t)];
  ds.forEach(ma => guiTin({ k: 'anh', ma })); guiTin({ k: 'tl', no: t.no, bai, d, ...a });
}
async function lamLai(n) {
  n.disabled = true; await layGH(); if (!em?.kq) return;
  if (!conLuot()) return ketQua();
  Object.values(em.tl || {}).flatMap(x => x.anh || []).forEach(x => { if (!em.cho.some(m => m.ma === x)) khoAnh.del(x); });
  em.ans = {}; em.p = 0; em.kq = null; em.tl = {}; em.cham = {}; luu(); trang();
}
const tatTL = () => bo.bai.flatMap(b => b.tl || []);
let dangNop = false;
async function nop() {
  if (dangNop) return; dangNop = true; await layGH(); dangNop = false;
  if (!em || em.kq) return;
  if (!conLuot()) return hetLuot();
  const chuaTL = tatTL().filter(t => !tinh(t) && !coBai(t));
  const qs = tatCa(bo), con = qs.filter(q => !daLam(q));
  const nhac = [con.length && `${con.length} câu chưa làm xong (câu ${con.slice(0, 8).map(q => q.id + 1).join(', ')}${con.length > 8 ? '…' : ''})`, chuaTL.length && `${chuaTL.length} bài tập tự luận chưa làm`].filter(Boolean).join(' và ');
  if (nhac && !confirm(`Em còn ${nhac}. Vẫn nộp bài?`)) return;
  tatTL().forEach(t => { if (!tinh(t) && coBai(t)) nopTL(t); }); // gõ rồi mà quên nộp
  const per = qs.map(q => DE.grade(q, em.ans[q.id])), w = qs.map(DE.weight), lan = em.lan + 1;
  em.lan = lan; em.kq = { per, got: cong(per), total: cong(w) }; demLuot(); luuDo(null);
  guiTin({ k: 'nop', lan: em.lan, per, w }); ketQua();
}
function ketQua() {
  const { per, got, total } = em.kq, qs = tatCa(bo), tl = tatTL(), daTL = tl.map(tinh).filter(x => x?.d), gh = gioiHan();
  tienDo(); $('#bai').hidden = true;
  const dTL = cong(daTL.flatMap(x => x.d)), yTL = cong(tl.map(t => CHAM.y(t).length));
  app.innerHTML = `<div class="diem"><div class="hai2"><div><p>Điểm trắc nghiệm lần ${em.lan}</p><b>${so(thang10(got, total))}</b><p>Đúng ${got}/${total} ý</p></div>${tl.length ? `<div><p>Điểm tự luận</p><b>${so(thang10(dTL, yTL))}</b><p>Nộp ${daTL.length}/${tl.length} bài, đúng ${so(dTL)}/${yTL} ý</p></div>` : ''}</div>${daTL.some(x => x.anh) ? '<p>Điểm tự luận này chưa tính bài gửi ảnh, thầy sẽ chấm thêm.</p>' : ''}<p class="luu" role="status"></p></div>
    <h2>Tổng kết từng bài</h2><div class="tk">${bo.bai.map((b, i) => { if (!b.questions.length) return ''; const k = diemBai(i); return `<div class="${k.d >= 8 ? 'tot' : k.d < 5 ? 'yeu' : ''}"><span>${esc(b.ten)}</span><b>${so(k.d)}</b><small>Đúng ${k.got}/${k.total} ý${k.d < 5 ? ', cần ôn lại' : ''}</small></div>`; }).join('')}</div>
    <h2>Xem lại bài làm</h2>${bo.bai.map(b => b.questions.length ? `<h3>${esc(b.ten)}</h3>` + b.questions.map(q => { const i = q.id; const w = DE.weight(q); return `<details class="${per[i] === w ? 'dat' : ''}"><summary>Câu ${i + 1}: <span>${per[i] === w ? 'Đúng' : per[i] ? `Đúng ${per[i]}/${w} ý` : 'Chưa đúng'}</span></summary><div><p class="hoi">${fmt(q.q)}</p>${phuongAn(q, em.ans[i], true)}${giai(q)}</div></details>`; }).join('') : '').join('')}
    ${tl.length ? '<h3>Bài tập tự luận</h3>' : ''}
    ${tl.map(t => { const d = tinh(t)?.d; return `<details class="${d && cong(d) === d.length ? 'dat' : ''}"><summary>Bài tập ${t.no}: <span>${d ? tinh(t).anh ? 'Đã gửi ảnh cho thầy' : `${so(thang10(cong(d), d.length))} điểm, đúng ${so(cong(d))}/${d.length} ý` : 'Không nộp'}</span></summary><div class="tl"><p class="hoi">${fmt(t.de)}</p>${t.y.map(x => `<p>${fmt(x)}</p>`).join('')}${d ? oViet(t) : loiGiai(t)}</div></details>`; }).join('')}
    <div class="nuts">${gh ? `<p class="phu">${conLuot() ? `Em còn ${gh - em.lan} lượt làm lại.` : `Em đã làm đủ ${gh} lượt. Muốn làm thêm, em xin thầy mở thêm lượt.`}</p>` : ''}<button class="nut ${conLuot() ? 'chinh' : ''}" data-lai>${conLuot() ? 'Làm lại từ đầu' : 'Kiểm tra lại lượt'}</button><button class="nut" data-doi>Bạn khác dùng máy này</button></div>`;
  hienAnh(); trangThai(); scrollTo(0, 0);
}
// Xoá tài khoản trên máy này để nhập lại tên, lớp
function hoiXoa() {
  $('#hoiND').textContent = `Tên ${em.name}, lớp ${em.lop} và bài đang làm trên máy này sẽ mất.` + (!em.kq && Object.keys(em.cham || {}).length ? ' Các bài đã chấm vẫn giữ: vào lại đúng tên này thì làm tiếp.' : '') + (em.cho.some(m => m.k !== 'vao') ? ' Bài vừa nộp chưa gửi xong cho thầy, em nên chờ có mạng rồi hãy xoá.' : em.lan ? ' Điểm và số lượt đã nộp vẫn còn.' : '');
  $('#hoiXoa').showModal();
}
$('#thoat').onclick = hoiXoa;
$('#hoiXoa').onclick = e => {
  if (e.target.closest('[data-xoa]')) { if (!em.kq && Object.keys(em.cham || {}).length) luuDo({ ans: em.ans, cham: em.cham, tl: em.tl, viet: em.viet, anh: em.anh, p: em.p, n: em.n }); kho.set(khoa(em.khoi), null); em = null; $('#hoiXoa').close(); vao(); scrollTo(0, 0); }
  else if (e.target.closest('[data-giu]')) $('#hoiXoa').close();
};
const gac = gacTrang(() => !!(em?.id && bo && !em.kq && $('#app .cau, #app .tl')), s => guiTin({ k: 'roi', s }));
em?.id ? mo() : vao();
$('footer').innerHTML = chuChay();
