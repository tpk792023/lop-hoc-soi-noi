'use strict';
// Chấm thử bài tự luận. Ý cần có lấy thẳng từ lời giải trong bộ đề:
// phương trình hoá học, tỉ lệ số phân tử, hoặc đáp số cuối của từng ý a), b), c).
// Máy chỉ dò ý đúng trong bài làm, thầy xem lại và sửa được.
const CHAM = (() => {
  const DOI = { kg: ['g', 1000], g: ['g', 1], gam: ['g', 1], gram: ['g', 1], gr: ['g', 1], dm3: ['l', 1], cm3: ['l', .001], 'mol/lít': ['M', 1], 'mol/lit': ['M', 1], l: ['l', 1], lít: ['l', 1], lit: ['l', 1], ml: ['l', .001], mol: ['mol', 1], m: ['M', 1], 'mol/l': ['M', 1], '%': ['%', 1] };
  const SO = '(\\d+(?:[.,]\\d+)?)', DV = '(g/mol|gam/mol|g/ml|mol/lít|mol/lit|mol/l|kg|gam|gram|gr|g|mol|ml|dm3|cm3|lít|lit|l|m|%)';
  const so_ = s => parseFloat(s.replace(',', '.'));
  // "23 000" viết tách hàng nghìn, ngoặc quanh đơn vị, chỉ số _{..}
  const sach = s => s.normalize('NFC').replace(/[₀-₉]/g, c => '₀₁₂₃₄₅₆₇₈₉'.indexOf(c)).replace(/[\u200b-\u200d\ufeff]/g, '').replace(/³/g, '3').replace(/_\{([^}]*)\}/g, '$1').replace(/(\d) (?=\d{3}(?!\d))/g, '$1').replace(/[−–—─]/g, '-').replace(/＋/g, '+').replace(/(mol|g|gam)\s*(?:\/|trên)\s*(?=lít|lit|l(?!\p{L})|mol|ml)/giu, '$1/');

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
  // Gõ nhầm số 0 với chữ O (C02, 2H20): đổi lại khi nhờ vậy thành đúng một chất của phương trình
  function chuO(s, chat) {
    return s.replace(/[A-Za-z0-9()]*0[A-Za-z0-9()]*/g, x => {
      const la = v => chat.some(c => v.endsWith(c) && /^\d*$/.test(v.slice(0, -c.length))); if (la(x)) return x;
      const o = [...x].flatMap((k, i) => k === '0' ? [i] : []); if (o.length > 4) return x;
      for (let b = 1; b < 1 << o.length; b++) { const v = [...x]; o.forEach((i, j) => { if (b >> j & 1) v[i] = 'O'; }); if (la(v.join(''))) return v.join(''); }
      return x;
    });
  }
  function docPT(dong, chat = []) {
    let s = sach(dong).replace(/[↑↓\ufe0f]/g, ' ').replace(/\((?:k|l|r|h|g|s|aq|dd|t|to|t°|t0)\)/gi, ' ').replace(/\s*(?:[⟶⇌⇄➔➜➝➞➡⇒⟹⇨►]|[-=~]*(?:-\s)?>+)\s*/g, ' → ');
    if (!/[→=]/.test(s)) s = s.replace(/(?<![\p{L}\d])t\s*\^?[°º˚ᵒ⁰o0](?:C(?![\p{L}\d]))?/u, ' → '); // chỉ ghi t° mà quên mũi tên
    s = s.replace(/t\s*\^?[°º˚ᵒ⁰o0](?=[-=~\s]*→)/g, ' ').replace(/(?<![\p{L}\d])t\s*\^?[°º˚ᵒ⁰o0](?:C(?![\p{L}\d]))?/gu, ' ')
      .replace(/\+\s*(?:Q(?![\p{L}\d])|nhiệt|năng lượng)/giu, ' ').replace(/(\p{Ll}{2})(?=\d)/gu, '$1 ').replace(/[⁰¹²³⁴-⁹]/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c));
    const ra = [], ghep = (a, b) => { for (const x of ve(a)) for (const y of ve(b)) ra.push([x, y]); };
    const nhan = s.replace(/(\d)\s*[x×*.]\s*(?=[A-Z(])/g, '$1'); // "2 x O2", "2.O2"
    for (const v of new Set([s, nhan, nhan.replace(/\s+/g, '')].map(v => chuO(v, chat)))) {
      if (v.includes('→')) { const p = v.split('→'); for (let i = 1; i < p.length; i++) ghep(p[i - 1], p[i]); }
      else for (const m of v.matchAll(/=|\s-+\s/g)) ghep(v.slice(0, m.index), v.slice(m.index + m[0].length));
    }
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
    const ra = [], r = new RegExp(`(?:^|[=≈~≃≅;>→]|\\p{L}[\\p{L}\\d]*\\s*:|\\s(?:là|được|bằng|khoảng)(?!\\p{L})|(?:^|\\s)[a-d]\\s*\\))\\s*(?=${SO})`, 'giu');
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
    const lien = bai.replace(/(\d) ?, ?(?=\d)/g, '$1,'); // "12, 395" gõ dư dấu cách
    if (lien !== bai && coSo(can, lien, de)) return true;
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
  // Tỉ lệ: ghi đúng thứ tự đề hỏi, ghi kèm tên chất theo thứ tự khác, hoặc tách từng cặp đều được
  const CTHH = /(\d*)\s*((?:[A-Z][a-z]?\d*|\([A-Z][A-Za-z0-9]*\)\d*)+)(?![\p{L}\d])/gu;
  function coTiLe(can, mau, bai) {
    const n = can.split(/\s*:\s*/).map(Number), ten = [...mau.split('=')[0].matchAll(CTHH)].map(m => m[2]), ucln = (a, b) => b ? ucln(b, a % b) : a;
    const dung = (chat, so) => { const g = chat.map(c => n[ten.indexOf(c)]), u = g.reduce(ucln); return so.every((x, i) => x === g[i] / u); };
    const cap = [], nhom = []; // cap: các cặp không ghi tên, nhom: các chất có tên đã nối đúng với nhau
    for (const d of sach(bai).split(/\n|;|,(?!\d)|\.(?=\s|$)/)) {
      const k = d.replace(/(\d)\s*\/\s*(?=\d)/g, '$1:'), so = k.match(/(?<![\p{L}\d.,:])\d+(?:\s*:\s*\d+)+(?!\s*:|[.,]?\d)/gu)?.pop();
      const kem = [...k.replace(/\p{L}{2,}(?<![A-Z][a-z]?)/gu, ' ').matchAll(CTHH)];
      let chat, tri;
      if (so) { tri = so.split(':').map(Number); chat = kem.map(m => m[2]).slice(-tri.length); if (chat.length < tri.length) chat = null; }
      else if (kem.length > 1 && k.includes(':') && kem.every(m => m[1])) { chat = kem.map(m => m[2]); tri = kem.map(m => +m[1]); }
      else continue;
      if (!chat) { if (tri.join() === n.join()) return true; if (tri.length === 2) cap.push(tri.join(':')); continue; }
      if (new Set(chat).size !== chat.length || !chat.every(c => ten.includes(c)) || !dung(chat, tri)) continue;
      const gop = new Set(chat); for (let i = nhom.length; i--;) if ([...nhom[i]].some(c => gop.has(c))) nhom.splice(i, 1)[0].forEach(c => gop.add(c));
      if (gop.size === n.length) return true; nhom.push(gop);
    }
    if (n.length < 3) return false;
    return n.slice(1).every((x, i) => cap[i] === n[0] / ucln(n[0], x) + ':' + x / ucln(n[0], x))
      || new RegExp(`(?<![\\p{L}\\d.,:-])${n.join('\\s*[-;,]\\s*')}(?!\\s*[-:]|[.,]?\\d)`, 'u').test(sach(bai));
  }
  function cham(t, bai) {
    bai = String(bai || '');
    const de = [t.de, ...t.y].join('\n');
    return y(t).map(c => {
      if (c.loai === 'pt') {
        const d = docPT(c.can)[0], chat = c.can.split(/ → | \+ /).map(x => x.replace(/^[\d\s]+/, '').trim());
        return Math.max(0, ...[...bai.split(/[\n;]/), bai.replace(/\s*\n\s*/g, ' ')].flatMap(x => docPT(x, chat)).map(e => soPT(d, e)));
      }
      if (c.loai === 'tl') return coTiLe(c.can, t.giai.find(g => g.includes(c.can)) || '', bai) ? 1 : 0;
      return c.loai === 'so' && coSo(c.so, bai, de) ? 1 : 0;
    });
  }
  // Bài đã nộp từ trước khi phần chấm được sửa: chỉ nâng ý bị báo sai oan, không hạ điểm. Trả về null nếu không đổi
  const BAN = 3;
  function nang(t, bai, cu) { const m = cham(t, bai); if (m.length !== cu.length) return null; const d = cu.map((x, i) => Math.max(x, m[i])); return d.some((x, i) => x !== cu[i]) ? d : null; }
  return { y, cham, coSo, cacSo, sach };
})();
