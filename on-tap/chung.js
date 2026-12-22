'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Tự hạ chỉ số công thức hoá học: H2SO4, Ca(OH)2, (CH3COO)2Ca; số mũ: 10^23, Na^{+}; chỉ số: C_{M}
const NT = '(?:He|Li|Be|Ne|Na|Mg|Al|Si|Cl|Ar|Ca|Cr|Mn|Fe|Ni|Cu|Co|Ti|Sr|Pt|Zn|Br|Ag|Ba|Hg|Pb|Sn|Au|H|B|C|N|O|F|P|S|K|I|R)';
const CT = new RegExp(`(?:${NT}\\d*|\\((?:${NT}\\d*|[–=-])+\\)\\d*)+(?![\\p{Ll}])`, 'gu');
// Điều kiện phản ứng viết trên mũi tên: "A –t°→ B", "A → B (điều kiện: t°)"
const DK = /\s*[-–]\s*((?:t°|t0|to(?![a-z])|nhiệt|men|lên men|xt|xúc tác)[^→<&\n]{0,40}?|\d[\d –-]*°\s?C)\s*→\s*/g;
const tenDK = (dk, kem = '') => ` <span class="mten"><small>${dk.replace(/^t[0o](?![a-z])/, 't°')}</small><i>${kem}→</i></span> `;
function fmt(s) {
  return esc(String(s ?? '').replace(/→([^→\n]*?)\s*\(điều kiện:\s*([^)\n]*)\)/g, '–$2→$1'))
    .replace(CT, (t, i, all) => /\p{L}/u.test(all[i - 1] || '') ? t : t.replace(/([A-Za-z)])(\d+)/g, '$1<sub>$2</sub>'))
    .replace(/\^\{([^}]*)\}/g, '<sup>$1</sup>').replace(/\^([+-]?\d+)/g, '<sup>$1</sup>')
    .replace(/_\{([^}]*)\}/g, '<sub>$1</sub>')
    .replace(DK, (_, d) => tenDK(d.trim()));
}
const so = x => String(x).replace('.', ',');
const thang10 = (dung, tong) => tong ? Math.round(dung / tong * 100) / 10 : 0;
const KHOANH = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M62 8C30 0 6 24 8 52c2 30 28 44 52 40 26-4 38-28 32-52C86 18 62 6 38 12"/></svg>';
const chuCai = (i, khoanh) => `<span class="chu-cai">${'ABCDEF'[i]}${khoanh ? KHOANH : ''}</span>`;

// Bài nộp đi qua máy chủ lớp học của thầy (kênh /tug), nên khác Wi-Fi hay 4G đều được
const MAY = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? '/tug/' : 'https://oxide-lop.phuockhai79.workers.dev/tug/';
const KENH = 'ontap-hk1-2627';
const BO = { 6: 'hoa-6', 7: 'hoa-7', 8: 'hoa-8', 9: 'hoa-9' };
async function taiBo(khoi) {
  const r = await fetch('bo/' + BO[khoi] + '.txt', { cache: 'no-cache' });
  if (!r.ok) throw new Error('Không tải được nội dung');
  return DE.parse(await r.text()).set;
}
const kho = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const maMoi = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), b => b.toString(36).padStart(2, '0')).join('');
const DANG = { tn: 'Nhiều lựa chọn', ds: 'Đúng/Sai', tln: 'Trả lời ngắn' };
const tatCa = set => set.bai.flatMap(b => b.questions);
// Dòng tên tác giả chạy liên tục: lặp 6 lần, trượt đúng nửa dải nên nối liền nhau
const TG = 'Tống Phước Khải - GV Trường TH&amp;THCS Đa Phước - Vĩnh Hậu - An Giang';
const chuChay = () => `<div class="chay" role="img" aria-label="${TG}"><div>${`<b>${TG}</b>`.repeat(6)}</div></div>`;
// Em gõ Na2CO3 thì hiện đúng công thức ngay bên dưới; gõ -> thành mũi tên; nCO2, mNaCl thì hạ công thức xuống làm chỉ số
// Em gõ nNa2CO3, n Na2CO3 =, M(NaOH), CM NaOH, mddNaOH, V kk... thì phần đứng sau đều hạ xuống làm chỉ số
const CSO = new RegExp(`(^|[^\\p{L}])([nmMV])_?(${CT.source})(?!\\p{L})`, 'gu');
const CSO2 = new RegExp(`(^|[^\\p{L}\\d ] *|\\p{L} +)([nmMV]) +(${CT.source})(?= *(?:[=:≈+.,;)–-]|$))`, 'gmu');
const CSO3 = new RegExp(`(^|[^\\p{L}])(?:C(M)|([mV]) ?(dd|ct))[ _]?(${CT.source})(?!\\p{L})`, 'gu');
const haCS = s => s.replace(CSO3, (_, t, M, x, y, c) => `${t}${M ? 'C' : x}_{${M || y} ${c}}`).replace(CSO, '$1$2_{$3}').replace(CSO2, '$1$2_{$3}')
  .replace(/(^|[^\p{L}\d])(?:C_?(M)|([mV])[ _]?(dd|ct|dm|kk|nước|không khí|dung dịch))(?![\p{L}\d])/gu, (_, t, M, x, y) => t + (M ? 'C_{M}' : `${x}_{${y}}`));
const hienCT = s => fmt(haCS(String(s).replace(/-+>/g, '→')))
  .replace(/(^|[^\p{L}])([nmMV])(?=<sub>[\p{L}(])/gu, '$1<i>$2</i>').replace(/\n/g, '<br>');
// Cài đặt của thầy (số lượt mỗi khối được làm) nằm ở kênh riêng, tin mới nhất là tin có hiệu lực
const KENH_CD = KENH + '-cd';
async function docCD() {
  const lay = async s => { const r = await Promise.race([fetch(`${MAY}${KENH_CD}?since=${s}`, { cache: 'no-store' }), new Promise((_, h) => setTimeout(h, 4000))]), j = await r.json(); if (!r.ok || !j.ok) throw new Error('Không đọc được cài đặt'); return j; };
  const { last } = await lay(-1); if (!last) return null;
  const x = (await lay(last - 1)).items.pop(); let o = null; try { o = JSON.parse(x.m).gh; } catch {}
  if (!o || typeof o !== 'object') return null;
  return { ts: x.ts, gh: Object.fromEntries(Object.keys(BO).map(k => [k, Number.isInteger(o[k]) && o[k] > 0 && o[k] < 100 ? o[k] : 0])) };
}
// Ảnh bài làm: cất trong IndexedDB của máy (localStorage quá nhỏ), gửi qua máy chủ, mỗi ảnh một kênh riêng có tên ngẫu nhiên
const KENH_ANH = 'ontapanh-', maAnhOK = x => typeof x === 'string' && /^[a-z0-9]{12,24}$/.test(x), anhOK = s => typeof s === 'string' && s.length < 950000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(s);
const khoAnh = (() => {
  const tam = new Map(); let db;
  const mo = () => db ||= new Promise((ok, loi) => { const q = indexedDB.open('ontap-anh', 1); q.onupgradeneeded = () => q.result.createObjectStore('anh'); q.onsuccess = () => ok(q.result); q.onerror = () => loi(q.error); });
  const lam = async (che, f) => { const d = await mo(); return new Promise((ok, loi) => { const t = d.transaction('anh', che), q = f(t.objectStore('anh')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => loi(t.error); }); };
  return { // trình duyệt không cho cất thì giữ tạm trong bộ nhớ tới khi tắt trang
    get: async k => tam.get(k) ?? await lam('readonly', s => s.get(k)).catch(() => undefined),
    set: async (k, v) => { try { await lam('readwrite', s => s.put(v, k)); } catch { tam.set(k, v); } },
    del: async k => { tam.delete(k); try { await lam('readwrite', s => s.delete(k)); } catch {} },
    xoaHet: async () => { tam.clear(); try { await lam('readwrite', s => s.clear()); } catch {} },
  };
})();
async function hienAnh(goc = document) {
  for (const o of $$('img[data-anh]:not([src])', goc)) { const s = await khoAnh.get(o.dataset.anh); if (s) o.src = s; else o.closest('figure')?.classList.add('mat'); }
}
