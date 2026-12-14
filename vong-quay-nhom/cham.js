'use strict';
// Chấm thử bài tự luận. Ý cần có lấy thẳng từ lời giải trong bộ đề:
// phương trình hoá học, tỉ lệ số phân tử, hoặc đáp số cuối của từng ý a), b), c).
// Máy chỉ dò ý đúng trong bài làm, thầy xem lại và sửa được.
const CHAM = (() => {
  const DOI = { kg: ['g', 1000], g: ['g', 1], gam: ['g', 1], l: ['l', 1], lít: ['l', 1], lit: ['l', 1], ml: ['l', .001], mol: ['mol', 1], m: ['M', 1], 'mol/l': ['M', 1], '%': ['%', 1] };
  const SO = '(\\d+(?:[.,]\\d+)?)', DV = '(g/mol|gam/mol|g/ml|mol/l|kg|gam|g|mol|ml|lít|lit|l|m|%)';
  const so_ = s => parseFloat(s.replace(',', '.'));
  // "23 000" viết tách hàng nghìn, ngoặc quanh đơn vị, chỉ số _{..}
  const sach = s => s.normalize('NFC').replace(/_\{([^}]*)\}/g, '$1').replace(/(\d) (?=\d{3}(?!\d))/g, '$1').replace(/[−–—]/g, '-');

  // ---- Phương trình: so theo số nguyên tử nên CH3COOH hay C2H4O2 đều được ----
  function nguyenTu(f) {
    let i = 0;
    const doc = () => {
      const o = {};
      while (i < f.length && f[i] !== ')') {
        let x, m;
        if (f[i] === '(') { i++; x = doc(); if (!x || f[i] !== ')') return null; i++; }
        else if ((m = f.slice(i).match(/^[A-Z][a-z]?/))) { x = { [m[0]]: 1 }; i += m[0].length; }
        else if (f[i] === '-' || f[i] === '=') { i++; continue; } else return null;
        const n = (f.slice(i).match(/^\d+/) || [''])[0]; i += n.length;
        for (const k in x) o[k] = (o[k] || 0) + x[k] * (+n || 1);
      }
      return o;
    };
    const o = doc(); return o && i === f.length && Object.keys(o).length ? Object.keys(o).sort().map(k => k + o[k]).join('') : null;
  }
  const CHAT = '(\\d+(?:[.,]\\d+)?(?:/\\d+)?)?\\s*([A-Z(][A-Za-z0-9()-]*)';
  function ve(s, trai) {
    const p = s.split('+'), o = {};
    for (let j = 0; j < p.length; j++) {
      const m = p[j].match(new RegExp(trai && !j ? `(?:^|[\\s:;.)])${CHAT}\\s*$` : !trai && j === p.length - 1 ? `^\\s*${CHAT}(?![A-Za-z0-9])` : `^\\s*${CHAT}\\s*$`));
      if (!m) return null;
      const k = nguyenTu(m[2].replace(/^\(([^()]*)\)$/, '$1')); if (!k) return null;
      const [a, b] = (m[1] || '1').split('/'); o[k] = (o[k] || 0) + so_(a) / (b ? +b : 1);
    }
    return o;
  }
  function docPT(dong) {
    const s = sach(dong).replace(/[↑↓]/g, ' ').replace(/\((?:k|l|r|dd|t|to|t°|t0)\)/gi, ' ').replace(/\s*(?:⟶|⇌|=>|-+>)\s*/g, '→');
    const p = s.includes('→') ? s.split('→') : s.split('=');
    if (p.length !== 2) return null;
    const a = ve(p[0], true), b = ve(p[1], false); return a && b && [a, b];
  }
  function soPT(dung, em) {
    const t = [];
    for (const v of [0, 1]) {
      const a = Object.keys(dung[v]), b = Object.keys(em[v]);
      if (a.length !== b.length || a.some(k => !(k in em[v]))) return 0;
      a.forEach(k => t.push(em[v][k] / dung[v][k]));
    }
    return t.every(x => Math.abs(x - t[0]) < 1e-6) ? 1 : .5; // đúng chất nhưng chưa cân bằng: nửa ý
  }

  // ---- Đáp số: số đứng sau dấu =, không phải số đang tính dở ----
  function cacSo(bai) {
    const ra = [], r = new RegExp(`(?:^|[=≈~;]|\\p{L}\\s*:|\\s(?:là|được)(?!\\p{L})|(?:^|\\s)[a-d]\\s*\\))\\s*(?=${SO})`, 'giu');
    // bỏ các khối lượng nguyên tử chép từ đề (O = 16; C = 12)
    for (const d of sach(bai).replace(/(^|[^\p{L}\d])(?:H|C|O|N|S|K|Na|Cl|Ca|Cu|Fe|Al|Zn)\s*=\s*\d+(?:[.,]\d+)?(?=\s*(?:[;,)\n]|$))/gu, '$1').split(/\n/)) {
      let m; r.lastIndex = 0;
      while ((m = r.exec(d))) {
        const sau = d.slice(m.index + m[0].length), x = sau.match(new RegExp(`^${SO}\\s*(?:\\(\\s*)?${DV}?(?![\\p{L}/])\\s*\\)?`, 'iu'));
        if (!m[0]) r.lastIndex++;
        if (!x || /^\s*(?:[.,]?\d|[.+x×*:/-]\s*[\d(])/i.test(sau.slice(x[0].length))) continue;
        ra.push({ v: so_(x[1]), dv: x[2] ? x[2].toLowerCase() : '' });
      }
    }
    return ra;
  }
  const gan = (a, b) => Math.abs(a - b) <= Math.abs(b) * .01 + 1e-9;
  function coSo(can, bai) {
    const [loai, he] = DOI[can.dv], goc = can.v * he;
    return cacSo(bai).some(x => {
      if (x.dv) { const d = DOI[x.dv]; return !!d && d[0] === loai && gan(x.v * d[1], goc); }
      return Object.values(DOI).some(d => d[0] === loai && gan(x.v * d[1], goc)) && (gan(x.v, can.v) || gan(x.v, goc) || loai === 'l' && gan(x.v, goc * 1000));
    });
  }

  // ---- Các ý của một bài ----
  function y(t) {
    const phan = [];
    for (const d of t.giai) {
      const m = d.match(/^([a-d])\)\s*(.*)$/);
      if (m) phan.push({ nhan: m[1] + ')', dong: [m[2]] });
      else if (phan.length && phan[phan.length - 1].nhan) phan[phan.length - 1].dong.push(d);
      else if (!/^Đổi /.test(d)) phan.push({ nhan: '', dong: [d] });
    }
    return phan.map((p, i) => {
      const nhan = p.nhan || `Ý ${i + 1}:`, d = p.dong.join('\n');
      if (d.includes('→')) return { nhan, loai: 'pt', can: p.dong[0].replace(/\s*\(điều kiện.*$/, '') };
      const tl = d.match(/=\s*(\d+(?:\s*:\s*\d+)+)\s*$/);
      if (tl) return { nhan, loai: 'tl', can: tl[1] };
      const s = cacSo(d).filter(x => DOI[x.dv]).pop();
      return s ? { nhan, loai: 'so', can: `${String(s.v).replace('.', ',')} ${({ m: 'M', ml: 'mL', l: 'L' })[s.dv] || s.dv}`, so: s } : { nhan, loai: 'tay', can: 'Thầy chấm' };
    });
  }
  function cham(t, bai) {
    bai = String(bai || '');
    return y(t).map(c => {
      if (c.loai === 'pt') { const d = docPT(c.can); return Math.max(0, ...bai.split(/[\n;]/).map(docPT).filter(Boolean).map(e => soPT(d, e))); }
      if (c.loai === 'tl') { const n = c.can.split(/\s*:\s*/); return new RegExp(`(?:^|[^\\d.,:]|[^\\d:]\\s)\\s*${n.join('\\s*:\\s*')}(?!\\s*:|[.,]?\\d)`).test(bai.replace(/(\d)\s+:/g, '$1:').replace(/:\s+/g, ':')) ? 1 : 0; }
      return c.loai === 'so' && coSo(c.so, bai) ? 1 : 0;
    });
  }
  return { y, cham, coSo, cacSo, sach };
})();
