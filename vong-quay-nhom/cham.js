'use strict';
// Chấm thử bài tự luận. Ý cần có lấy thẳng từ lời giải trong bộ đề:
// phương trình hoá học, tỉ lệ số phân tử, hoặc đáp số cuối của từng ý a), b), c).
// Máy chỉ dò ý đúng trong bài làm, thầy xem lại và sửa được.
const CHAM = (() => {
  const DOI = { kg: ['g', 1000], g: ['g', 1], gam: ['g', 1], gram: ['g', 1], gr: ['g', 1], dm3: ['l', 1], cm3: ['l', .001], 'mol/lít': ['M', 1], 'mol/lit': ['M', 1], l: ['l', 1], lít: ['l', 1], lit: ['l', 1], ml: ['l', .001], mol: ['mol', 1], m: ['M', 1], 'mol/l': ['M', 1], '%': ['%', 1] };
  const SO = '(\\d+(?:[.,]\\d+)?)', DV = '(g/mol|gam/mol|g/ml|mol/lít|mol/lit|mol/l|kg|gam|gram|gr|g|mol|ml|dm3|cm3|lít|lit|l|m|%)';
  const so_ = s => parseFloat(s.replace(',', '.'));
  // "23 000" viết tách hàng nghìn, ngoặc quanh đơn vị, chỉ số _{..}
  const sach = s => s.normalize('NFC').replace(/[₀-₉]/g, c => '₀₁₂₃₄₅₆₇₈₉'.indexOf(c)).replace(/[\u200b-\u200d\ufeff]/g, '').replace(/³/g, '3').replace(/_\{([^}]*)\}/g, '$1').replace(/(\d) (?=\d{3}(?!\d))/g, '$1').replace(/[−–—]/g, '-');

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
  // Trong một dòng, lấy ra mọi dãy "chất + chất + …" ở hai bên mũi tên. Điều kiện phản ứng (t°, men rượu, 30-35°C…)
  // ghi trước, sau hay ngay trên mũi tên đều không ảnh hưởng.
  const HS = '\\d+(?:[.,]\\d+)?(?:/\\d+)?', CT = '(?:[A-Z][a-z]?\\d*|\\((?=[^()]*[A-Z])|\\)\\d*|[-=](?=[A-Z(]))+(?![\\p{L}\\d])';
  const DAY = new RegExp(`(?<![\\p{L}\\d.,/])(?:${HS})?\\s*${CT}(?:\\s*\\+\\s*(?:${HS})?\\s*${CT})*`, 'gu'), MOT = new RegExp(`^\\s*(${HS})?\\s*(\\S+)\\s*$`);
  function ve(s) {
    const ra = [];
    for (const m of s.matchAll(DAY)) {
      if (/\+\s*$/.test(s.slice(0, m.index)) || /^\s*\+/.test(s.slice(m.index + m[0].length))) continue; // còn chất viết sai ở cạnh
      const o = {}; let ok = true;
      for (const c of m[0].split('+')) {
        const x = c.match(MOT), k = x && nguyenTu(x[2].replace(/^\(([^()]*)\)$/, '$1')); if (!k) { ok = false; break; }
        const [a, b] = (x[1] || '1').split('/'); o[k] = (o[k] || 0) + so_(a) / (b ? +b : 1);
      }
      if (ok) ra.push(o);
    }
    return ra;
  }
  function docPT(dong) {
    const s = sach(dong).replace(/[↑↓]/g, ' ').replace(/\((?:k|l|r|h|g|s|aq|dd|t|to|t°|t0)\)/gi, ' ').replace(/\s*(?:⟶|⇌|⇄|[-=~]*>+)\s*/g, ' → ')
      .replace(/t\s*\^?[°º˚ᵒ⁰o0](?=[-=~\s]*→)/g, ' ').replace(/(?<![\p{L}\d])t\s*\^?[°º˚ᵒ⁰o0](?:C(?![\p{L}\d]))?/gu, ' ')
      .replace(/\+\s*(?:Q(?![\p{L}\d])|nhiệt|năng lượng)/giu, ' ').replace(/(\p{Ll}{2})(?=\d)/gu, '$1 ');
    const ra = [], ghep = (a, b) => { for (const x of ve(a)) for (const y of ve(b)) ra.push([x, y]); };
    if (s.includes('→')) { const p = s.split('→'); for (let i = 1; i < p.length; i++) ghep(p[i - 1], p[i]); }
    else for (let i = s.indexOf('='); i >= 0; i = s.indexOf('=', i + 1)) ghep(s.slice(0, i), s.slice(i + 1));
    return ra;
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
  // "18.000" có thể là 18 000 hoặc 18,000: giữ cả hai cách đọc
  const hai = s => /^[1-9]\d{0,2}\.\d{3}$/.test(s) ? { v: so_(s), v2: +s.replace('.', '') } : { v: so_(s) };
  function cacSo(bai) {
    const ra = [], r = new RegExp(`(?:^|[=≈~≃≅;>→]|\\p{L}\\s*:|\\s(?:là|được|bằng|khoảng)(?!\\p{L})|(?:^|\\s)[a-d]\\s*\\))\\s*(?=${SO})`, 'giu');
    // bỏ các khối lượng nguyên tử chép từ đề (O = 16; C = 12)
    for (const d of sach(bai).replace(/(^|[^\p{L}\d])(?:H\s*=\s*1|C\s*=\s*12|O\s*=\s*16|N\s*=\s*14|S\s*=\s*32|K\s*=\s*39|Na\s*=\s*23|Cl\s*=\s*35[.,]5|Ca\s*=\s*40|Cu\s*=\s*64|Fe\s*=\s*56|Al\s*=\s*27|Zn\s*=\s*65)(?=\s*(?:[;,)\n]|$))/gu, '$1').split(/\n/)) {
      let m; r.lastIndex = 0;
      while ((m = r.exec(d))) {
        const sau = d.slice(m.index + m[0].length), x = sau.match(new RegExp(`^${SO}\\s*(?:\\(\\s*)?${DV}?(?![\\p{L}/])\\s*\\)?`, 'iu'));
        if (!m[0]) r.lastIndex++;
        if (!x || /^\s*(?:[.,]?\d|[.+x×*:/-]\s*[\d(])/i.test(sau.slice(x[0].length))) continue;
        ra.push({ ...hai(x[1]), dv: x[2] ? x[2].toLowerCase() : '' });
      }
    }
    return ra;
  }
  const gan = (a, b) => Math.abs(a - b) <= Math.abs(b) * .01 + 1e-9;
  // Số có kèm đơn vị nằm giữa câu ("cần 12,395 lít oxygen"), trừ các số của đề bài
  function soTrongCau(bai, de) {
    const tim = s => [...sach(s).matchAll(new RegExp(`(?<![\\p{L}\\d.,]|[.+x×*:/-]\\s*)${SO}\\s*(?:\\(\\s*)?${DV}(?![\\p{L}/\\d])(?!\\s*\\)?\\s*[.+x×*:/-]\\s*[\\d(])`, 'giu'))].map(x => ({ ...hai(x[1]), dv: x[2].toLowerCase() }));
    const cho = tim(de); return tim(bai).filter(x => !cho.some(c => c.v === x.v && DOI[c.dv]?.[0] === DOI[x.dv]?.[0]));
  }
  function coSo(can, bai, de) {
    const [loai, he] = DOI[can.dv], goc = can.v * he, dung = (v, dv) => {
      if (dv) { const d = DOI[dv]; return !!d && d[0] === loai && gan(v * d[1], goc); }
      return Object.values(DOI).some(d => d[0] === loai && gan(v * d[1], goc)) && (gan(v, can.v) || gan(v, goc) || loai === 'l' && gan(v, goc * 1000));
    };
    return [...cacSo(bai), ...(de === undefined ? [] : soTrongCau(bai, de))].some(x => dung(x.v, x.dv) || x.v2 && dung(x.v2, x.dv));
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
    const de = [t.de, ...t.y].join('\n'), pt = [...bai.split(/[\n;]/), bai.replace(/\s*\n\s*/g, ' ')].flatMap(docPT);
    // bỏ chữ và công thức để còn "1 : 5 : 3 : 4"
    const tiLe = sach(bai).replace(/(\d)\s*\//g, '$1:').replace(/(\d*)((?:[A-Z][a-z]?\d*|\([A-Z][A-Za-z0-9]*\)\d*)+)(?![\p{L}\d])/gu, '$1 ').replace(/\p{L}+/gu, ' ').replace(/[ \t]*:[ \t]*/g, ':');
    return y(t).map(c => {
      if (c.loai === 'pt') { const d = docPT(c.can)[0]; return Math.max(0, ...pt.map(e => soPT(d, e))); }
      if (c.loai === 'tl') return new RegExp(`(?<![\\d.,:])${c.can.split(/\s*:\s*/).join(':')}(?!:|[.,]?\\d)`).test(tiLe) ? 1 : 0;
      return c.loai === 'so' && coSo(c.so, bai, de) ? 1 : 0;
    });
  }
  return { y, cham, coSo, cacSo, sach };
})();
