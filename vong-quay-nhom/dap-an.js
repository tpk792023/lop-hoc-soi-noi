'use strict';
// s: hai phương trình đúng, pt: hệ số theo thứ tự các chất; bt: [đáp số (g), biểu thức, phép tính]; tl: chất, m (g), M, n, V (L), CM
const DA = [
  { pt: [[4, 3, 2], [1, 3, 2, 3]], s: ['Al + O2 → Al2O3', 'Fe2O3 + CO → Fe + CO2'], bt: [[3.2, 'm_{Mg} + m_{O2} = m_{MgO}', 'm_{O2} = 8 – 4,8 = 3,2 (g)'], [11.7, 'm_{BaCl2} + m_{Na2SO4} = m_{BaSO4} + m_{NaCl}', 'm = 20,8 + 14,2 – 23,3 = 11,7 (g)']],
    tl: { c: 'NaCl', m: 5.85, M: 58.5, tM: '23 + 35,5', n: 0.1, V: 0.2, CM: 0.5 } },
  { pt: [[4, 5, 2], [2, 6, 2, 3]], s: ['P + O2 → P2O5', 'Al + HCl → AlCl3 + H2'], bt: [[8, 'm_{Cu} + m_{O2} = m_{CuO}', 'm_{CuO} = 6,4 + 1,6 = 8 (g)'], [0.4, 'm_{Zn} + m_{HCl} = m_{ZnCl2} + m_{H2}', 'm_{H2} = 13 + 14,6 – 27,2 = 0,4 (g)']],
    tl: { c: 'NaOH', m: 8, M: 40, tM: '23 + 16 + 1', n: 0.2, V: 0.5, CM: 0.4 } },
  { pt: [[3, 2, 1], [1, 2, 1, 2]], s: ['Fe + O2 → Fe3O4', 'CH4 + O2 → CO2 + H2O'], bt: [[22, 'm_{C} + m_{O2} = m_{CO2}', 'm_{CO2} = 6 + 16 = 22 (g)'], [14, 'm_{CaCO3} = m_{CaO} + m_{CO2}', 'm_{CaO} = 25 – 11 = 14 (g)']],
    tl: { c: 'KNO3', m: 30.3, M: 101, tM: '39 + 14 + 3 . 16', n: 0.3, V: 0.5, CM: 0.6 } },
  { pt: [[4, 1, 2], [1, 3, 2, 3]], s: ['Na + O2 → Na2O', 'Fe2O3 + H2 → Fe + H2O'], bt: [[6.4, 'm_{S} + m_{O2} = m_{SO2}', 'm_{O2} = 12,8 – 6,4 = 6,4 (g)'], [10, 'm_{Na2CO3} + m_{CaCl2} = m_{CaCO3} + m_{NaCl}', 'm_{CaCO3} = 10,6 + 11,1 – 11,7 = 10 (g)']],
    tl: { c: 'Na2CO3', m: 21.2, M: 106, tM: '2 . 23 + 12 + 3 . 16', n: 0.2, V: 0.25, CM: 0.8 } },
  { pt: [[2, 3, 2], [1, 3, 2, 2]], s: ['Fe + Cl2 → FeCl3', 'C2H4 + O2 → CO2 + H2O'], bt: [[3.2, 'm_{H2} + m_{O2} = m_{H2O}', 'm_{O2} = 3,6 – 0,4 = 3,2 (g)'], [18, 'm_{CH4} + m_{O2} = m_{CO2} + m_{H2O}', 'm = 8 + 32 – 22 = 18 (g)']],
    tl: { c: 'CuSO4', m: 16, M: 160, tM: '64 + 32 + 4 . 16', n: 0.1, V: 0.2, CM: 0.5 } },
  { pt: [[1, 3, 2], [2, 1, 1, 1]], s: ['N2 + H2 → NH3', 'NaHCO3 → Na2CO3 + CO2 + H2O'], bt: [[17.6, 'm_{Fe} + m_{S} = m_{FeS}', 'm_{FeS} = 11,2 + 6,4 = 17,6 (g)'], [26.4, 'm_{Fe2O3} + m_{CO} = m_{Fe} + m_{CO2}', 'm_{CO2} = 32 + 16,8 – 22,4 = 26,4 (g)']],
    tl: { c: 'H2SO4', m: 19.6, M: 98, tM: '2 . 1 + 32 + 4 . 16', n: 0.2, V: 0.5, CM: 0.4 } },
  { pt: [[2, 1, 2], [2, 1, 3]], s: ['K + Cl2 → KCl', 'Fe(OH)3 → Fe2O3 + H2O'], bt: [[2.4, 'm_{Al} + m_{O2} = m_{Al2O3}', 'm_{O2} = 5,1 – 2,7 = 2,4 (g)'], [3.2, 'm_{KMnO4} = m_{K2MnO4} + m_{MnO2} + m_{O2}', 'm_{O2} = 31,6 – 19,7 – 8,7 = 3,2 (g)']],
    tl: { c: 'KCl', m: 22.35, M: 74.5, tM: '39 + 35,5', n: 0.3, V: 0.2, CM: 1.5 } },
  { pt: [[2, 1, 2], [2, 3, 1, 3]], s: ['Mg + O2 → MgO', 'Al + H2SO4 → Al2(SO4)3 + H2'], bt: [[14.2, 'm_{P} + m_{O2} = m_{P2O5}', 'm_{P2O5} = 6,2 + 8 = 14,2 (g)'], [9.8, 'm_{CuSO4} + m_{NaOH} = m_{Cu(OH)2} + m_{Na2SO4}', 'm_{Cu(OH)2} = 16 + 8 – 14,2 = 9,8 (g)']],
    tl: { c: 'MgCl2', m: 19, M: 95, tM: '24 + 2 . 35,5', n: 0.2, V: 0.25, CM: 0.8 } },
];
// Các bước của bài tự luận, đúng cách trình bày trong đề cương ôn tập
const BUOC = t => [
  { d: 0.5, nhan: 'Đổi thể tích ra lít', giai: `Đổi ${so(t.V * 1000)} mL = ${so(t.V)} L` },
  { d: 0.5, nhan: 'Tính khối lượng mol', giai: `M_{${t.c}} = ${t.tM} = ${so(t.M)} (g/mol)` },
  { d: 1, nhan: 'Tính số mol', giai: `n_{${t.c}} = ${so(t.m)} : ${so(t.M)} = ${so(t.n)} (mol)` },
  { d: 1, nhan: 'Tính nồng độ mol', giai: `C_{M} = ${so(t.n)} : ${so(t.V)} = ${so(t.CM)} (M)` },
];
const docSo = s => { const m = String(s ?? '').split(/[=:]/).pop().match(/(?<![\p{L}\d.,])-?\d+(?:\s?[.,]\s?\d+)?/u); return m ? parseFloat(m[0].replace(/\s/g, '').replace(',', '.')) : NaN; };
const gan = (a, b) => Math.abs(a - b) <= Math.abs(b) * 0.01 + 1e-9;
// Ghép bảng công thức: đúng chất ở cả hai vế được nửa điểm, cân bằng đúng được nửa còn lại
const tachPT = s => s.split(' → ').map(v => v.split(' + ').map(c => { const m = c.match(/^(\d*)(.+)$/); return [m[2], +m[1] || 1]; }));
function chamPT(dung, em, diem) {
  const D = tachPT(dung), E = [em.l, em.r], t = [];
  for (const v of [0, 1]) {
    if (E[v].length !== D[v].length) return 0;
    for (const [c, h] of D[v]) { const x = E[v].find(y => y[0] === c); if (!x) return 0; const s = x[1].trim(); t.push(s === '' ? 1 / h : /^\d{1,3}$/.test(s) ? +s / h : NaN); }
  }
  const nua = diem / 2;
  if (!(t[0] > 0) || t.some(x => Math.abs(x - t[0]) > 1e-9)) return nua;
  return t[0] === 1 ? diem : nua + (nua > .5 ? .5 : .25); // đúng tỉ lệ nhưng chưa tối giản
}
function chamTL(t, bai, de) {
  bai = String(bai || ''); const s = CHAM.sach(bai);
  const co = v => new RegExp(`(?<![\\d.,])${String(v).replace('.', '[.,]')}0*(?![\\d]|[.,]\\d)`).test(s);
  const cm = CHAM.coSo({ v: t.CM, dv: 'm' }, bai, de), n = CHAM.coSo({ v: t.n, dv: 'mol' }, bai, de);
  return [cm || co(t.V), n || CHAM.cacSo(bai).some(x => gan(x.v, t.M) && ['', 'g', 'gam', 'g/mol', 'gam/mol'].includes(x.dv)), n, cm];
}
// Các ý tự luận để thầy cho điểm: [{ d: điểm tối đa, giai: chữ hiện ra }], và lời giải đầy đủ nếu có
const CHIA = { 1: [4], 2: [2, 2], 3: [1, 1.5, 1.5], 4: [1, 1, 1, 1] };
function yTL(x) {
  if (!x.t) return BUOC(DA[x.da[0]].tl).map(b => ({ d: b.d, giai: b.giai }));
  const y = CHAM.y(x.t).map((v, i) => ({ ...v, i })).filter(v => !x.tach || v.i), c = x.diem === 3 ? { 1: [3], 2: [1.5, 1.5], 3: [1, 1, 1] }[y.length] : x.diem === 2 ? { 1: [2], 2: [1, 1] }[y.length] : CHIA[y.length];
  return y.map((v, j) => ({ d: c[j], i: v.i, giai: `${v.nhan} ${v.can}` }));
}
const tron = d => Math.round(d * 4) / 4;
// Chấm một câu, trả về { d: điểm, b: điểm từng ý nếu là tự luận }
function chamCau(x, a) {
  if (x.loai === 'pt') return { d: chamPT(dungPT(x), a, x.diem) };
  if (x.loai === 'bt') return { d: gan(docSo(a), DA[x.da[0]].bt[x.da[1]][0]) ? x.diem : 0 };
  if (x.loai !== 'tl') return { d: x.diem * window.DE.grade(x.q, a ?? undefined) / window.DE.weight(x.q) };
  const y = yTL(x), may = x.t ? CHAM.cham(x.t, a) : chamTL(DA[x.da[0]].tl, a, x.de).map(Number), b = y.map((v, i) => tron(v.d * may[v.i ?? i]));
  return { d: b.reduce((s, v) => s + v, 0), b };
}
function chamBai(cau, a) { const k = cau.map((x, i) => chamCau(x, a[i])); return { d: k.map(x => x.d), b: k.find(x => x.b)?.b || [] }; }
// Đáp án hiện cho cả lớp xem
function dapAn(x) {
  const D = x.da && DA[x.da[0]], them = x.q && x.q.explain ? '<br>' + fmt(x.q.explain) : '';
  if (x.loai === 'pt') return fmt(dungPT(x));
  if (x.loai === 'bt') return `Theo định luật bảo toàn khối lượng: ${fmt(D.bt[x.da[1]][1])}<br>Suy ra ${fmt(D.bt[x.da[1]][2])}`;
  if (x.loai === 'tn') return `<b>${'ABCDEF'[x.q.answer]}. ${fmt(x.q.options[x.q.answer])}</b>${them}`;
  if (x.loai === 'ds') return `<b>${x.q.items.map((t, i) => `${'abcdef'[i]}) ${t.v ? 'Đúng' : 'Sai'}`).join(' &nbsp; ')}</b>${them}`;
  if (x.loai === 'tln') return `<b>${fmt(x.q.accepts[0])}</b>${them}`;
  return x.t ? x.t.giai.slice(x.tach ? 1 : 0).map(fmt).join('<br>') : '';
}
// Phương trình đúng: đề soạn riêng ghép từ DA, đề ôn tập có sẵn trong lời giải
const dungPT = x => { if (x.pt) return x.pt; const h = DA[x.da[0]].pt[x.da[1]]; let i = 0; return DA[x.da[0]].s[x.da[1]].replace(/[^\s+→]+/g, c => (h[i] === 1 ? '' : h[i]) + (i++, c)); };
const vietPT = a => [a.l, a.r].map(v => v.length ? v.map(([c, h]) => (h.trim() === '' || h.trim() === '1' ? '' : esc(h)) + fmt(c)).join(' + ') : '…').join(' → ');
