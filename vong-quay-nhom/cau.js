'use strict';
// Một đề là một dãy câu. Đề ghi gọn thành chuỗi:
//   "e3"             -> đề thứ 4 trong 8 đề soạn riêng cho Hoá 8 (de.js)
//   "3,17,20,5,29,t4" -> câu số 3, 17… và bài tự luận số 4 trong bộ ôn tập (../on-tap/bo/hoa-9.txt)
let KHO = null, KHOI = 0;
async function taiBo(khoi) {
  if (khoi === KHOI) return KHO;
  const r = await fetch(`../on-tap/bo/hoa-${khoi}.txt`, { cache: 'no-cache' });
  if (!r.ok) throw new Error('Không tải được bộ câu hỏi');
  KHO = window.DE.parse(await r.text()).set; KHOI = khoi;
  return KHO;
}
const TEN = { tn: 'Nhiều lựa chọn', ds: 'Đúng hay sai', tln: 'Trả lời ngắn' };
// Công thức gây nhiễu thêm vào bảng của bài tự luận
const NHIEU = ['CO', 'H2', 'O', 'CH4', 'C2H6', 'C', 'H', 'HCl', 'C2H4', 'NaCl', 'CaO', 'Cl2'];
// Bài tự luận có ý a) là viết phương trình thì tách ý đó thành câu ghép bảng công thức
function tachTL(t) {
  const m = (t.giai[0] || '').match(/^a\)\s*(.*→.*?)(?:\s*\(điều kiện:?\s*(.*?)\))?$/);
  if (!m || t.y.length < 2) return [{ loai: 'tl', ten: 'Tự luận', diem: 4, de: t.de, y: t.y, t }];
  const pt = m[1].trim(), chat = pt.split(/ → | \+ /).map(c => c.replace(/^\d+/, '')), them = NHIEU.filter(c => !chat.includes(c)), d = t.y.length > 2 ? 1 : 2;
  const bang = [...chat, ...[0, 1, 2].map(i => them[(t.no * 2 + i * 3) % them.length])];
  return [{ loai: 'pt', ten: 'Lập phương trình hoá học', diem: d, de: t.de, y: [t.y[0]], bang: [...new Set(bang)].sort(), pt, dk: m[2] },
    { loai: 'tl', ten: 'Tự luận, tiếp câu trên', diem: 4 - d, de: t.de, y: t.y.slice(1), t, tach: true }];
}
function cauCua(c) {
  if (c[0] === 'e') {
    const i = +c.slice(1), d = DE8[i];
    return [
      ...d.pt.map((s, j) => ({ loai: 'pt', ten: 'Lập phương trình hoá học', diem: 1.5, de: s.de, y: [], bang: s.bang.split(' '), dk: s.dk, da: [i, j] })),
      ...d.bt.map((s, j) => ({ loai: 'bt', ten: 'Bảo toàn khối lượng', diem: 2, de: s, da: [i, j] })),
      { loai: 'tl', ten: 'Tự luận nồng độ mol', diem: 3, de: d.tl, y: [], nho: true, da: [i] },
    ];
  }
  const hoi = KHO.bai.flatMap(b => b.questions), tl = KHO.bai.flatMap(b => b.tl), ds = c.split(',').map(r => r[0] === 't' ? { t: tl.find(x => x.no === +r.slice(1)) } : { q: hoi[+r] });
  const ngan = ds.filter(x => x.q && x.q.type !== 'ds').length, con = 10 - ds.reduce((s, x) => s + (x.t ? 4 : x.q.type === 'ds' ? 2 : 0), 0);
  return ds.flatMap(x => x.t ? tachTL(x.t) : { loai: x.q.type, ten: TEN[x.q.type], diem: x.q.type === 'ds' ? 2 : con / ngan, de: x.q.q, q: x.q });
}
// Tách câu hỏi dùng được trong các bài đã chọn
function gomCau(chon) {
  const b = KHO.bai.filter((_, i) => chon.includes(i)), hoi = b.flatMap(x => x.questions);
  return { ngan: hoi.filter(q => q.type !== 'ds').map(q => String(q.id)), ds: hoi.filter(q => q.type === 'ds').map(q => String(q.id)), tl: b.flatMap(x => x.tl).map(t => 't' + t.no) };
}
const canNgan = k => k.tl.length || k.ds.length ? 4 : 5;
// Bốc đề: ưu tiên câu ít được dùng nhất để các nhóm ít trùng câu nhau
function bocDe(chon, dung, ngau) {
  const k = gomCau(chon), lay = (a, n) => a.map(x => [dung[x] || 0, ngau(1e9), x]).sort((p, q) => p[0] - q[0] || p[1] - q[1]).slice(0, n).map(x => x[2]);
  const de = [...lay(k.ngan, canNgan(k)).sort((a, b) => a - b), ...lay(k.ds, 1), ...lay(k.tl, 1)];
  de.forEach(x => { dung[x] = (dung[x] || 0) + 1; });
  return de.join(',');
}
// Bài ghép: { l: [[công thức, hệ số]…], r: […] }; chỉ nhận công thức có trong bảng, mỗi công thức dùng một lần
function sachPT(x, a) {
  const da = new Set(), ve = v => (Array.isArray(v) ? v : []).filter(p => Array.isArray(p) && x.bang.includes(p[0]) && !da.has(p[0]) && da.add(p[0])).map(p => [p[0], typeof p[1] === 'string' ? p[1].slice(0, 3) : '']);
  return { l: ve(a && a.l), r: ve(a && a.r) };
}
// Làm sạch bài làm theo từng dạng câu (bài nộp đến từ điện thoại học sinh)
function sachBai(cau, a) {
  const chu = (x, n) => typeof x === 'string' ? x.slice(0, n) : '';
  a = Array.isArray(a) ? a : [];
  return cau.map((x, i) => x.loai === 'pt' ? sachPT(x, a[i])
    : x.loai === 'ds' ? x.q.items.map((_, j) => Array.isArray(a[i]) && typeof a[i][j] === 'boolean' ? a[i][j] : null)
    : x.loai === 'tn' ? Number.isInteger(a[i]) && a[i] >= 0 && a[i] < x.q.options.length ? a[i] : null
    : chu(a[i], x.loai === 'tl' ? 2500 : 40));
}
const coLam = (x, a) => x.loai === 'pt' ? a.l.length + a.r.length > 0 : x.loai === 'ds' ? a.some(v => v !== null) : x.loai === 'tn' ? a !== null : !!a.trim();
