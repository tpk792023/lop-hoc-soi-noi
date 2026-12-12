(function () {
// Đọc bộ đề dạng chữ (file trong thư mục bo-de) thành dữ liệu, và chấm từng câu.

const LABEL = { tn: 'Nhiều lựa chọn', ds: 'Đúng/Sai', tln: 'Trả lời ngắn' };

function parse(text) {
  const set = { name: '', bai: [] }, errors = [];
  let bai = null, slide = null, q = null, tl = null, giai = false;
  const err = (line, msg) => errors.push({ line, msg });
  const needBai = () => bai || (set.bai.push(bai = { ten: 'Ôn tập', slides: [], questions: [], tl: [] }), bai);

  const closeQ = () => {
    tl = null;
    if (!q) return;
    const { line, opts, items, ans } = q;
    const out = { q: q.q.trim(), explain: q.explain.trim() };
    const label = 'Câu "' + (out.q.slice(0, 40) || '…') + (out.q.length > 40 ? '…' : '') + '"';
    if (!out.q) err(line, 'Câu hỏi chưa có nội dung');
    else if (items.length && opts.length) err(line, label + ': chỉ dùng một dạng, hoặc A B C D, hoặc [Đ] [S]');
    else if (items.length) { out.type = 'ds'; out.items = items; }
    else if (opts.length) {
      let right = opts.findIndex(o => o.right);
      if (opts.filter(o => o.right).length > 1) err(line, label + ': có nhiều hơn một đáp án đánh dấu *');
      if (right < 0 && /^[A-F]\.?$/i.test(ans)) right = ans.toUpperCase().charCodeAt(0) - 65;
      if (opts.length < 2) err(line, label + ': cần ít nhất 2 phương án');
      else if (opts.some(o => !o.t)) err(line, label + ': có phương án để trống');
      else if (right < 0 || right >= opts.length) err(line, label + ': chưa có đáp án đúng (thêm dấu * trước phương án đúng)');
      else { out.type = 'tn'; out.options = opts.map(o => o.t); out.answer = right; }
    } else if (ans) {
      const accepts = ans.split('|').map(s => s.trim()).filter(Boolean);
      if (accepts.length) { out.type = 'tln'; out.accepts = accepts; } else err(line, label + ': đáp án để trống');
    } else err(line, label + ': chưa có phương án hoặc đáp án');
    if (out.type) needBai().questions.push(out);
    q = null;
  };

  String(text).replace(/^﻿/, '').normalize('NFC').split(/\r?\n/).forEach((raw, i) => {
    const s = raw.replace(/[\t ]+/g, ' ').trim(), n = i + 1;
    let m;
    if (!s) return;
    if ((m = s.match(/^TÊN\s*:\s*(.+)$/i)) && !bai && !q) { set.name = m[1]; return; }
    if ((m = s.match(/^==\s*(.+)$/))) {
      closeQ(); needBai().slides.push(slide = { title: m[1].replace(/\s*=+$/, ''), points: [] }); return;
    }
    if ((m = s.match(/^#\s*(.+)$/))) {
      closeQ(); slide = null; set.bai.push(bai = { ten: m[1], slides: [], questions: [], tl: [] }); return;
    }
    if ((m = s.match(/^Câu(?:\s+hỏi)?(?:\s*\d+)?\s*[.:)]\s*(.*)$/i))) {
      closeQ(); slide = null; q = { line: n, q: m[1], opts: [], items: [], ans: '', explain: '' }; return;
    }
    // Bài tập tự luận: làm vào vở, có lời giải, không chấm máy
    if ((m = s.match(/^Bài tập(?:\s*\d+)?\s*[.:]\s*(.+)$/i))) {
      closeQ(); slide = null; giai = false; needBai().tl.push(tl = { de: m[1], y: [], giai: [] }); return;
    }
    if (tl) { if (/^Lời giải\s*:?$/i.test(s)) giai = true; else (giai ? tl.giai : tl.y).push(s); return; }
    if (q) {
      if ((m = s.match(/^\[\s*([ĐDS])\s*\]\s*(.+)$/i))) { q.items.push({ t: m[2], v: m[1].toUpperCase() !== 'S' }); return; }
      if ((m = s.match(/^(\*?)\s*([A-F])\s*[.)]\s*(.*)$/)) && m[2].charCodeAt(0) - 65 === q.opts.length) {
        // Các phương án có thể nằm chung một dòng (dán từ Word)
        let rest = (m[1] || '') + m[2] + '. ' + m[3];
        for (;;) {
          const cur = rest.match(/^(\*?)([A-F])\. (.*)$/), next = String.fromCharCode(cur[2].charCodeAt(0) + 1);
          const cut = cur[3].match(new RegExp('^(.*?)\\s+(\\*?)' + next + '[.)]\\s*(.+)$'));
          q.opts.push({ t: (cut ? cut[1] : cur[3]).trim(), right: !!cur[1] });
          if (!cut) break;
          rest = cut[2] + next + '. ' + cut[3];
        }
        return;
      }
      if ((m = s.match(/^(?:Đáp án|ĐA)\s*:\s*(.*)$/i))) { q.ans = m[1]; return; }
      if ((m = s.match(/^(?:=>|Giải thích\s*:)\s*(.*)$/i))) { q.explain += (q.explain ? ' ' : '') + m[1]; return; }
      if (q.explain) q.explain += ' ' + s;
      else if (q.items.length) q.items[q.items.length - 1].t += ' ' + s;
      else if (q.opts.length) q.opts[q.opts.length - 1].t += ' ' + s;
      else q.q += ' ' + s;
      return;
    }
    if (slide) { slide.points.push(s.replace(/^[-•+–]\s*/, '')); return; }
    err(n, 'Không hiểu dòng: "' + s.slice(0, 50) + '"');
  });
  closeQ();
  if (!set.name) set.name = 'Bộ câu hỏi chưa đặt tên';
  let id = 0;
  set.bai.forEach(b => b.questions.forEach(x => { x.id = id++; }));
  set.count = id; let t = 0;
  set.bai.forEach(b => b.tl.forEach(x => { x.no = ++t; }));
  set.countTl = t;
  return { set, errors };
}

const SUBS = '₀₁₂₃₄₅₆₇₈₉';
const norm = s => String(s).replace(/[₀-₉]/g, c => SUBS.indexOf(c)).toLowerCase().replace(/đ/g, 'd')
  .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[\s.;!_{}]+$/g, '').replace(/[\s_{}]+/g, '').replace(/[−–]/g, '-');
const num = s => {
  const m = norm(s).match(/^([+-]?\d+(?:[.,]\d+)?)(.*)$/);
  return m && { v: parseFloat(m[1].replace(',', '.')), unit: m[2] };
};

function matchShort(q, val) {
  const a = norm(val);
  if (!a) return false;
  const units = q.accepts.map(num).filter(Boolean).map(n => n.unit);
  return q.accepts.some(x => {
    if (norm(x) === a) return true;
    const n = num(x), m = num(val);
    // Đúng số là được; đơn vị có thể bỏ trống nhưng không được ghi sai
    return !!(n && m && /^[^\d]*$/.test(n.unit) && Math.abs(n.v - m.v) < 1e-9 && (m.unit === '' || units.includes(m.unit)));
  });
}

// Số ý của câu: mỗi nhận định Đúng/Sai tính như một câu (theo cách chấm của trường)
const weight = q => q.type === 'ds' ? q.items.length : 1;

function grade(q, val) {
  if (val === undefined || val === null) return 0;
  if (q.type === 'tn') return val === q.answer ? 1 : 0;
  if (q.type === 'ds') return q.items.reduce((s, it, i) => s + (val[i] === it.v ? 1 : 0), 0);
  return matchShort(q, val) ? 1 : 0;
}

const complete = (q, val) => q.type === 'ds' ? q.items.every((_, i) => typeof val[i] === 'boolean') : true;

function cleanAnswer(q, val) {
  if (q.type === 'tn') return Number.isInteger(val) && val >= 0 && val < q.options.length ? val : undefined;
  if (q.type === 'ds') return Array.isArray(val) ? q.items.map((_, i) => typeof val[i] === 'boolean' ? val[i] : null) : undefined;
  return typeof val === 'string' ? (val.trim().slice(0, 80) || null) : undefined;
}

window.DE = { parse, grade, weight, complete };
})();
