'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Hạ chỉ số công thức hoá học: H2SO4, Ca(OH)2; chỉ số dưới: m_{O2}, C_{M}
const NT = '(?:He|Li|Be|Ne|Na|Mg|Al|Si|Cl|Ar|Ca|Cr|Mn|Fe|Ni|Cu|Co|Zn|Br|Ag|Ba|Hg|Pb|Ti|Sr|Pt|Sn|Au|H|B|C|N|O|F|P|S|K|I|R)';
const CT = new RegExp(`(?:${NT}\\d*|\\((?:${NT}\\d*|[–=-])+\\)\\d*)+(?![\\p{Ll}])`, 'gu');
const ha = t => t.replace(/([A-Za-z)])(\d+)/g, '$1<sub>$2</sub>');
const fmt = s => esc(s).split(/(_\{[^}]*\})/).map(p => p.startsWith('_{') ? `<sub class="cs">${ha(p.slice(2, -1))}</sub>`
  : p.replace(CT, (t, i, all) => /\p{L}/u.test(all[i - 1] || '') ? t : ha(t))).join('').replace(/\^\{([^}]*)\}/g, '<sup>$1</sup>').replace(/\^([+-]?\d+)/g, '<sup>$1</sup>');
// Học sinh gõ Na2CO3 -> Na₂CO₃; gõ nNa2CO3, mNaCl, MNaOH, VCO2 -> công thức nằm ở chỉ số dưới; CM, mdd, mct, Cdd -> chỉ số; -> thành mũi tên
// Em gõ nNa2CO3, n Na2CO3 =, M(NaOH), CM NaOH, mddNaOH, V kk... thì phần đứng sau đều hạ xuống làm chỉ số
const CSO = new RegExp(`(^|[^\\p{L}])([nmMV])_?(${CT.source})(?!\\p{L})`, 'gu');
const CSO2 = new RegExp(`(^|[^\\p{L}\\d ] *|\\p{L} +)([nmMV]) +(${CT.source})(?= *(?:[=:≈+.,;)–-]|$))`, 'gmu');
const CSO3 = new RegExp(`(^|[^\\p{L}])(?:C(M)|([mV]) ?(dd|ct))[ _]?(${CT.source})(?!\\p{L})`, 'gu');
const haCS = s => s.replace(CSO3, (_, t, M, x, y, c) => `${t}${M ? 'C' : x}_{${M || y} ${c}}`).replace(CSO, '$1$2_{$3}').replace(CSO2, '$1$2_{$3}')
  .replace(/(^|[^\p{L}\d])(?:C_?(M)|([mV])[ _]?(dd|ct|dm|kk|nước|không khí|dung dịch))(?![\p{L}\d])/gu, (_, t, M, x, y) => t + (M ? 'C_{M}' : `${x}_{${y}}`));
const hienCT = s => fmt(haCS(String(s).replace(/[-=]+>/g, '→'))).replace(/\n/g, '<br>');
const KHOANH = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M62 8C30 0 6 24 8 52c2 30 28 44 52 40 26-4 38-28 32-52C86 18 62 6 38 12"/></svg>';
const chuCai = (i, khoanh) => `<span class="chu-cai">${'ABCDEF'[i]}${khoanh ? KHOANH : ''}</span>`;
const so = x => String(Math.round(x * 1e6) / 1e6).replace('.', ',');
const dh = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const kho = {
  get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  bo: k => { try { localStorage.removeItem(k); } catch {} },
};

// Bài nộp đi qua "phòng" của máy chủ lớp học: khác Wi-Fi hay 4G đều được, máy chủ giữ 2 ngày
const MAY = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? '' : 'https://oxide-lop.phuockhai79.workers.dev';
async function goi(duong, gui) {
  const t = new AbortController(), h = setTimeout(() => t.abort(), gui instanceof FormData ? 45000 : 12000);
  try {
    const r = await fetch(MAY + duong, gui === undefined ? { cache: 'no-store', signal: t.signal } : { method: 'POST', signal: t.signal, body: gui instanceof FormData ? gui : JSON.stringify(gui) });
    const j = await r.json();
    if (!r.ok || !j.ok) { const e = new Error(j.error || 'Máy chủ báo lỗi'); e.ma = r.status; throw e; }
    return j;
  } finally { clearTimeout(h); }
}

// Trạng thái lượt chơi gửi qua ô câu hỏi của phòng. Mỗi ô có giới hạn chữ nên cắt khúc: 1500 + 6 x 400.
// Máy chủ cắt khoảng trắng ở đầu, cuối mỗi ô, nên thay khoảng trắng bằng dấu ¦ trước khi cắt.
const TOI_DA = 40; // số nhóm nhiều nhất
function dongGoi(o) {
  const s = JSON.stringify(o).replace(/ /g, '¦'), options = [];
  for (let i = 1500; i < s.length; i += 400) options.push(s.slice(i, i + 400));
  return { type: 'mcq', prompt: s.slice(0, 1500), options };
}
const moGoi = q => JSON.parse([q.prompt, ...(q.options || [])].join('').replace(/¦/g, ' '));
