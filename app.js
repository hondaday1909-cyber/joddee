// จอดดี แอปต้นแบบ — ย้ายจากตัวอย่างแบบ C (design/core.js) มาบนแผนที่ Leaflet + พื้นแผนที่ Stadia Maps (ข้อมูล OpenStreetMap)
// ข้อมูล: data/points.json (จุดทั้งหมด) · data/geo.json (เส้นขอบอำเภอ ใช้บอก "อ.__ จ.__" และค้นหาจังหวัด — โหลดทีหลัง)
'use strict';
(() => {
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* เครื่องไม่ให้เก็บ ก็ใช้ต่อได้ */ } },
};
// หมวดหลัก 4 ปุ่ม (เจ้าของตอบ "ผ่าน" 9 ธ.ค. 2569 แชท 16): รวม "นอน" + "ฟรี" เดิมเป็น "ที่นอน" (ฟรีเป็นราคา ไม่ใช่ประเภทสถานที่)
// ข้อมูล (points.json · ตาราง Sheets · จุดส่วนตัว) ยังเก็บ 5 หมวดเดิม (sleep free tour eat pt) → แอปแปลงตอนรวมข้อมูล (mainCats ใน rebuild)
// "เติมพลัง" = ปั๊ม PT เดิม · ชื่อเต็ม "แวะปั๊มเติมพลัง" ใช้ในการ์ด/คำอธิบาย ไม่ใส่บนปุ่ม (ยาวเกินจอมือถือ)
const CAT = {
  sleep: { t: 'ที่นอน', l: 'ที่นอน' },
  tour: { t: 'ที่เที่ยว', l: 'ที่เที่ยว' },
  eat: { t: 'ที่กิน', l: 'ที่กิน' },
  pt: { t: 'เติมพลัง', l: 'แวะปั๊มเติมพลัง' },
};
const CATS = Object.keys(CAT);
const RAW_CATS = ['sleep', 'free', 'tour', 'eat', 'pt']; // หมวดในข้อมูล
const ICONS = {
  sleep: '<path d="M5.6 19.5 12.7 4.6M18.4 19.5 11.3 4.6M3.6 19.5h16.8"/><path d="M12 12.6 9.6 19.5h4.8z" fill="currentColor" stroke-width="1.2"/><path d="M18.9 2.6a2.7 2.7 0 1 0 2.2 4 2.2 2.2 0 0 1-2.2-4z" fill="currentColor" stroke="none"/>',
  place: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  free: '<rect x="4" y="3.5" width="16" height="17" rx="3"/><path d="M10 17V8h3.2a2.6 2.6 0 0 1 0 5.2H10"/>',
  tour: '<path d="m2.5 19 6-9 4 5.5 2.5-3 6.5 6.5z"/><circle cx="17" cy="6.5" r="2"/>',
  eat: '<path d="M3.5 12h17a8.5 8.5 0 0 1-17 0zM8 9c0-1.6 1.2-1.6 1.2-3.2M12 9c0-1.6 1.2-1.6 1.2-3.2M16 9c0-1.6 1.2-1.6 1.2-3.2"/>',
  pt: '<rect x="4" y="4" width="10" height="16.5" rx="1.5"/><path d="M4 10h10M14 8l3.5 3v6.5a1.5 1.5 0 0 0 3 0V9.5L18 7"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  nav: '<path d="M4 11.5 20 4l-7.5 16-1.8-6.7z"/>',
  map: '<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M14.5 8.5l2 2"/>',
  send: '<path d="M4 12 20 4l-4 16-4-7z"/><path d="m12 13 8-9"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  dl: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  moon: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  priv: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', // จุดส่วนตัว = กุญแจ
  pinadd: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><path d="M12 7v6M9 10h6"/>',
  ok: '<path d="M5 12.5 10 17 19 7"/>',
  gas: '<path d="M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-2.5 4-2.5 5.5C10 9 9 7.5 9 6c-2 2-3 5-3 9a6 6 0 0 0 6 6z"/><path d="M12 21a2.5 2.5 0 0 0 2.5-2.5c0-1.8-1.3-2.8-2.5-4.5-1.2 1.7-2.5 2.7-2.5 4.5A2.5 2.5 0 0 0 12 21z"/>', // มีแก๊ส LPG
  // ไอคอนปุ่มย่อย
  tree: '<path d="M12 2.5 6.5 10h3L5 16.5h14L14.5 10h3z"/><path d="M12 16.5v5"/>',
  temple: '<path d="M12 2.5v3M8.8 9.5a3.2 3.5 0 0 1 6.4 0M6.5 13c0-2 2.5-3.5 5.5-3.5s5.5 1.5 5.5 3.5M4.5 20.5h15M6.5 20.5V13h11v7.5M10.5 20.5v-4h3v4"/>',
  shop: '<path d="M4 9.5 5.5 4h13L20 9.5M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0M5.5 12v8.5h13V12M10 20.5V15h4v5.5"/>',
  sprout: '<path d="M12 21v-9M12 12C12 8 9 5.5 5 5.5c0 4 3 6.5 7 6.5zM12 14.5c0-3.5 2.6-5.5 6.5-5.5 0 3.5-2.6 5.5-6.5 5.5z"/>',
  food: '<path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10M17 21V3c-2.5 1.5-3.5 4-3.5 8h3.5"/>',
  noodle: '<path d="M3.5 12h17a8.5 8.5 0 0 1-17 0z"/><path d="m9 10 10-7M12.5 10l8-5"/>',
  cup: '<path d="M4.5 9h12v5.5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM16.5 10.5h1.5a2.5 2.5 0 0 1 0 5h-1.5M8 3.5c0 1.5 1.2 1.5 1.2 3M12 3.5c0 1.5 1.2 1.5 1.2 3"/>',
  like: '<path d="M7 10.5v10H4v-10zM7 10.5 11 3c1.7 0 2.7 1.2 2.4 2.9L12.8 9H19a2 2 0 0 1 2 2.3l-1.2 7a2 2 0 0 1-2 1.7H7"/>', // ร้านน่าลอง (ไม่ใช้ดาว เพราะดาว = เก็บเข้าทริป)
  cart: '<path d="M3 4h2.5l2.2 10.5h10.6L20.5 7H6.6"/><circle cx="9.5" cy="19" r="1.6"/><circle cx="16.5" cy="19" r="1.6"/>',
};
const ic = (k, cls) => `<svg class="${cls || 'i'}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k] || ''}</svg>`;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = matchMedia('(hover: hover)').matches;

// ---------- ระยะ / เวลา ----------
function km(a, b, c, d) {
  const k = Math.PI / 180;
  return 6371 * Math.hypot((d - b) * k * Math.cos(((a + c) / 2) * k), (c - a) * k);
}
const fmtKm = d => d < 10 ? d.toFixed(1) : Math.round(d).toLocaleString('th-TH');
// เวลาขับจากเส้นตรง (ใช้ตอนไม่มีเน็ต) แสดงเป็นช่วง: ถนนจริงยาวกว่าเส้นตรง 1.15–1.45 เท่า · เฉลี่ย 75 กม./ชม.
const ROAD_LO = 1.15, ROAD_HI = 1.45, SPEED = 75;
function fmtHr(m, up) { const h = (up ? Math.ceil(m / 30) : Math.floor(m / 30)) / 2; return Math.floor(h) + (h % 1 ? '½' : ''); }
function fmtDrive(d) {
  const lo = d * ROAD_LO / SPEED * 60, hi = d * ROAD_HI / SPEED * 60;
  if (hi < 5) return 'ไม่ถึง 5 นาที';
  if (hi < 60) { const a = Math.max(5, Math.floor(lo / 5) * 5), b = Math.ceil(hi / 5) * 5; return (a === b ? a : a + '–' + b) + ' นาที'; }
  if (lo < 60) return Math.max(5, Math.floor(lo / 5) * 5) + ' นาที–' + fmtHr(hi, true) + ' ชม.';
  const a = fmtHr(lo, false), b = fmtHr(hi, true);
  return (a === b ? a : a + '–' + b) + ' ชม.';
}
// เวลาขับ = ค่าที่นานกว่าระหว่าง (ระยะถนนจริง ÷ 75 กม./ชม.) กับเวลาของ OSRM
// ทางไกล: ÷ 75 ตรง Google (8 ธ.ค.: 705 กม. → 9:24 = Google 9:24 · 643 กม. → 8:34 vs Google 8:35) · OSRM มองโลกสวย
// ทางใกล้ในเมือง: ÷ 75 เร็วเกินจริง → ใช้เวลาของ OSRM (รู้ว่าถนนเล็กวิ่งช้า)
const driveMin = r => Math.max(r.km / SPEED * 60, (r.s || 0) / 60);
// แสดงเป็นช่วง (เจ้าของเลือก 8 ธ.ค. แชท 10): ตัวน้อย = ถนนโล่ง (สูตรเดิม) · ตัวมาก = รถเยอะ (÷ 65 กม./ชม. หรือ +15%)
// เหตุผล: Google ไป MaxCamp หางดง 8 ธ.ค. เช้า 9:24 · เย็น 18:27 ได้ 10:14 (รถติด+ถนนปิด) → ตัวเลขเดียวผิดได้ทั้งสองทาง
const SPEED_SLOW = 65;
const halfH = m => Math.round(m / 30) / 2;
const fmtHalf = h => Math.floor(h) + (h % 1 ? '½' : '');
function fmtHM(r) {
  const lo = driveMin(r), hi = Math.max(lo * 1.15, r.km / SPEED_SLOW * 60);
  if (hi < 60) {
    const a = Math.max(5, Math.round(lo / 5) * 5), b = Math.max(a + 5, Math.round(hi / 5) * 5);
    return a + '–' + b + ' นาที';
  }
  if (lo < 60) return Math.max(5, Math.round(lo / 5) * 5) + ' นาที–' + fmtHalf(Math.max(1, halfH(hi))) + ' ชม.';
  const a = Math.floor(lo / 30) / 2, b = Math.max(a + 0.5, halfH(hi));
  return fmtHalf(a) + '–' + fmtHalf(b) + ' ชม.';
}

// ---------- สถานะ ----------
// BASE = จุดตั้งต้นจาก points.json · PTS = BASE + ข้อมูลจากตาราง (อนุมัติแล้ว) + จุดส่วนตัว (rebuild)
// p.by: ไม่มี = จากเพจ · 'user' = ผู้ใช้ส่งเข้ามา (อนุมัติแล้ว) · 'priv' = จุดส่วนตัว (เห็นเฉพาะคนมีรหัส)
let BASE = [], PTS = [], byK = new Map(), byPid = new Map(), TOTAL = 0, CNT = {};
let fsOn = false; // โหมดเต็มจอ (ดูหัวข้อ "เต็มจอ" ท้ายไฟล์)
const st = { on: new Set(CATS), q: '', sel: null, view: 'map', sub: 'all', tr: false, subCat: null, place: null }; // place = อำเภอ/จังหวัดที่ค้นแล้วกดเลือก {name, b} — จำไว้ตอนเปลี่ยนหมวด
const BKK = 'กรุงเทพมหานคร';
const admTxt = (a, v) => !v ? '' : v === BKK ? `เขต${a} กรุงเทพฯ` : `อ.${a} จ.${v}`;
const bareQ = s => s.replace(/^(จังหวัด|อำเภอ|จ\.|อ\.|เขต)\s*/, '');
const GAS_Q = /^(แก๊ส|แก็ส|แกส|ก๊าซ|lpg|ปั๊มแก๊ส|ปั้มแก๊ส)$/; // พิมพ์ "แก๊ส" = ปั๊มที่มีป้าย LPG ทุกจุด (ชื่อบางจุดไม่มีคำนี้)
// ค้นคำว่าแก๊ส = ดูป้าย LPG อย่างเดียว ไม่ดูชื่อ (ชื่อบางจุดเขียนว่า "ไม่มีแก๊ส" เช่น PT เชียงคำ)
const match = p => { if (GAS_Q.test(st.q)) return !!p.g; const b = bareQ(st.q); return p.nl.includes(st.q) || (b && p.v && (p.a.includes(b) || p.v.includes(b))); };
// ---------- ปุ่มย่อยทุกหมวด (เจ้าของตอบ "ผ่าน" 9 ธ.ค. 2569 แชท 16 · สเปก หัวข้อ "หมวดหลัก + ปุ่มย่อย") ----------
// โชว์เมื่อเปิดหมวดหลักหมวดเดียว · [คีย์, ชื่อบนปุ่ม, ไอคอน]
// จัดจุดเข้าปุ่มจากคำในชื่อ (app/sub.js) → ป้ายตัวอักษร p.tg · ผิดได้ราว 1 ใน 10
const SUBS = {
  // อุทยาน = ป่ารัฐ · แคมป์·ที่พัก = รับที่เหลือ (รวมจุดที่นอนที่ส่งเข้ามาใหม่) · จอดฟรี/ปั๊ม = จุดจากลิสต์ฟรีเดิม แยกปั๊มออก
  // Max Camp อยู่ทั้ง "ปั๊ม" ที่นี่ และในเติมพลัง (ตั้งใจ) · ปั๊ม PT ที่ไม่อยู่ลิสต์ฟรี (แก๊ส/น้ำมันเฉย ๆ) ไม่อยู่หมวดที่นอน
  sleep: [['all', 'ทั้งหมด', 'sleep'], ['park', 'อุทยาน', 'tree'], ['camp', 'แคมป์·ที่พัก', 'sleep'], ['free', 'จอดฟรี', 'free'], ['pump', 'ปั๊ม', 'pt']],
  // จุดที่แยกไม่ได้ โผล่เฉพาะ "ทั้งหมด" (ไม่มีปุ่ม "อื่น ๆ")
  tour: [['all', 'ทั้งหมด', 'tour'], ['nature', 'ธรรมชาติ', 'tour'], ['temple', 'วัด·ประวัติศาสตร์', 'temple'], ['market', 'ตลาด·ชุมชน', 'shop'], ['farm', 'ฟาร์ม·สวน', 'sprout']],
  // ร้านอาหาร = รับที่เหลือ · น่าลอง = ร้านที่ทีมคัด (ป้าย y จาก data/food_add.json) ไม่บอกที่มา (เจ้าของสั่ง 9 ธ.ค. แชท 21) · แสดง/กรอง 2 ชั้น ดู eatSubHtml + subOk (แชท 31)
  eat: [['all', 'ทั้งหมด', 'eat'], ['try', 'น่าลอง', 'like'], ['food', 'ร้านอาหาร', 'food'], ['noodle', 'ก๋วยเตี๋ยว', 'noodle'], ['cafe', 'คาเฟ่', 'cup'], ['supply', 'ตุนเสบียง', 'cart']],
  // Max Camp ที่มีแก๊สด้วย อยู่ทั้งแก๊สและ Max Camp (เจ้าของสั่ง 9 ธ.ค. แชท 16) · ปั๊ม EV อยู่กลุ่มน้ำมัน (ไม่มีปั๊ม EV อย่างเดียว)
  pt: [['all', 'ทั้งหมด', 'pt'], ['oil', 'น้ำมัน', 'pt'], ['lpg', 'แก๊ส LPG', 'gas'], ['mc', 'Max Camp', 'sleep']],
};
const TOUR_TG = { N: 'nature', W: 'temple', K: 'market', F: 'farm' }, EAT_TG = { S: 'supply', O: 'noodle', C: 'cafe' };
// ปุ่มย่อยของจุดในหมวดหลัก c (คำนวณครั้งเดียวตอนรวมข้อมูล เก็บใน p.sk)
function subKeys(p, c) {
  const tg = p.tg || '';
  if (c === 'sleep') {
    const park = tg.includes('P'), pump = tg.includes('U') || p.m || p.raw.includes('pt');
    return [park && 'park', !park && !p.fr && 'camp', p.fr && !pump && 'free', p.fr && pump && 'pump'].filter(Boolean);
  }
  if (c === 'tour') { const t = [...tg].find(x => TOUR_TG[x]); return t ? [TOUR_TG[t]] : []; }
  if (c === 'eat') { const t = [...tg].find(x => EAT_TG[x]); return [t ? EAT_TG[t] : 'food', p.y && 'try'].filter(Boolean); }
  if (c === 'pt') return [p.m && 'mc', p.g && 'lpg', !p.m && !p.g && 'oil'].filter(Boolean);
  return [];
}
const subName = (c, k) => (SUBS[c].find(x => x[0] === k) || [])[1] || '';
// ชื่อหมวด + ปุ่มย่อย เช่น "ที่นอน (ปั๊ม) · แวะปั๊มเติมพลัง (Max Camp)" — ใช้บนการ์ด
const catLine = p => p.c.map(c => CAT[c].l + (p.sk[c].length ? ' (' + p.sk[c].map(k => subName(c, k)).join(', ') + ')' : '')).join(' · ');
const oneCat = () => st.on.size === 1 ? [...st.on][0] : null;
// ที่กิน 2 ชั้น (เจ้าของออกแบบ 10 ธ.ค. แชท 31): ปุ่มประเภทอย่างเดียว = ร้านปกติ · น่าลอง + ประเภท = ร้านน่าลองประเภทนั้น · น่าลองอย่างเดียว = น่าลองทุกประเภท · ทั้งหมด = ทุกร้าน
const subOk = p => {
  const c = oneCat(); if (!c) return true;
  if (c === 'eat') {
    const y = p.sk.eat.includes('try');
    if (st.tr ? !y : (st.sub !== 'all' && y)) return false;
  }
  return st.sub === 'all' || p.sk[c].includes(st.sub);
};
// พื้นที่ที่เลือกจากช่องค้นหา (อำเภอ/จังหวัด) = กรองหมุด ตัวเลขปุ่ม และรายการใกล้ฉัน ให้เหลือเฉพาะในพื้นที่ (เจ้าของขอ 9 ธ.ค. แชท 18)
const inArea = p => !st.place || (p.v === st.place.pro && (!st.place.amp || p.a === st.place.amp));
const visibleAll = () => PTS.filter(p => p.c.some(c => st.on.has(c)) && subOk(p) && (!st.q || match(p))); // ไม่สนพื้นที่ (ใช้หาจุดใกล้สุดนอกพื้นที่)
const visible = () => visibleAll().filter(inArea);
const pc = p => p.c.find(c => st.on.has(c)) || p.c[0];
const pk = p => p.by === 'priv' ? 'priv' : pc(p); // สี/ไอคอนหมุด: จุดส่วนตัวใช้กุญแจทองเสมอ

// ตำแหน่งของฉัน · src: sample (ตัวอย่าง ยังไม่รู้ตำแหน่งจริง) | gps | set (ตั้งเอง) | last (ตำแหน่งล่าสุดที่จำไว้)
const SAMPLE = { la: 14.7055, lo: 101.4167, place: 'ปากช่อง นครราชสีมา' };
const MK = 'jd_me_v1';
const me = { la: SAMPLE.la, lo: SAMPLE.lo, src: 'sample', acc: 0, adm: '' };
{
  const s = store.get(MK);
  if (s && s.la && s.lo) Object.assign(me, { la: s.la, lo: s.lo, src: s.src === 'set' ? 'set' : 'last', adm: s.adm || '' });
}
const meLabel = () => me.src === 'sample' ? 'ตำแหน่งตัวอย่าง (' + SAMPLE.place + ')' : (me.src === 'gps' ? 'ตำแหน่งของฉัน' : me.src === 'set' ? 'ตำแหน่งที่ตั้งเอง' : 'ตำแหน่งล่าสุด') + (me.adm ? ' (' + me.adm + ')' : '');
const meShort = () => me.adm || (me.src === 'sample' ? SAMPLE.place : '');

// ทริปเก็บรหัสจุด (pid) ในเครื่อง
const TK = 'jd_trip_v1';
let trip = store.get(TK);
if (!trip || !Array.isArray(trip.days) || !trip.days.length) trip = { days: [[]] };
let undoTrip = null;
const saveTrip = () => store.set(TK, trip);
const tripIds = () => trip.days.map(d => d.map(pid => byPid.get(pid)).filter(Boolean).map(p => p.k));
const inTrip = k => { const p = byK.get(k); return !!p && trip.days.some(d => d.includes(p.pid)); };

// ---------- แผนที่ ----------
// พื้นแผนที่ Stadia Maps (เจ้าของเลือก 8 ธ.ค. 2569 หลัง CARTO เปลี่ยนเป็นต้องมีรหัส)
// ในเครื่อง (localhost) ใช้ได้เลย · บนเว็บจริงต้องลงทะเบียนชื่อเว็บไว้ในบัญชี Stadia — ไม่ต้องใส่รหัสในโค้ด
// แบบ Outdoors ทั้ง 2 โหมด (เจ้าของเลือก ③+④ 10 ธ.ค. 2569 แชท 33 · เดิม Alidade Smooth เทาเกินในโหมดมืด)
// โหมดมืด = แผ่นเดียวกัน กลับสีด้วย filter ใน app.css → สลับโหมดไม่ต้องโหลดแผ่นใหม่ ใช้แผ่นที่เก็บไว้ชุดเดียว
const TILE = {
  light: 'https://tiles.stadiamaps.com/tiles/outdoors/{z}/{x}/{y}{r}.png',
  dark: 'https://tiles.stadiamaps.com/tiles/outdoors/{z}/{x}/{y}{r}.png',
};
// มือถือ/แท็บเล็ต (ไม่มีเมาส์): เปิดแอปทุกครั้ง = เห็นทั้งประเทศไทยพอดีจอ · คอมฯ = ซูมที่ตำแหน่งของฉันเหมือนเดิม (เจ้าของสั่ง แชท 33)
const START_TH = !matchMedia('(hover: hover) and (pointer: fine)').matches;
const TH_BOX = L.latLngBounds([5.6, 97.3], [20.5, 105.65]);
const map = L.map('map', {
  zoomControl: false, minZoom: 5, maxZoom: 19, worldCopyJump: false,
  maxBounds: [[2, 92], [27, 110]], // เหนือ 27 (เดิม 24): จอเล็กซูมออกมาก กรอบเดิมดันไทยขึ้นไปใต้ป้ายตัวอย่าง (แชท 36) maxBoundsViscosity: 0.8, tapTolerance: 12,
});
// ซูมแบบทศนิยมครั้งเดียว ให้ประเทศไทยเต็มจอที่สุด (ซูมปกติขยับทีละ 1 → ได้แค่เล็กไป/ล้นจอ) แล้วกลับเป็นทีละ 1
function fitTH() {
  map.invalidateSize();
  // ป้าย "ตำแหน่งตัวอย่าง" ขึ้นอยู่ → เว้นที่ด้านบนเท่าป้าย ไม่ให้บังภาคเหนือ (เจ้าของเลือก แชท 36)
  const s = $('#sample'), top = s.hidden ? 6 : s.offsetTop + s.offsetHeight + 6;
  map.options.zoomSnap = 0;
  // จอเล็กมาก (เช่น 360×640) ซูม 5 ยังใส่ทั้งประเทศไม่พอ → ยอมให้ซูมออกได้เท่าที่ต้องใช้ (ปกติต่ำสุด 5)
  map.setMinZoom(3); map.setMinZoom(Math.min(5, map.getBoundsZoom(TH_BOX, false, L.point(12, top + 6))));
  map.fitBounds(TH_BOX, { paddingTopLeft: [6, top], paddingBottomRight: [6, 6], animate: false }); map.options.zoomSnap = 1;
}
if (START_TH) fitTH(); else map.setView([me.la, me.lo], me.src === 'sample' ? 9 : 11);
map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
// ชั้นแผ่นแผนที่: ปัดเลขซูมเป็นจำนวนเต็มเสมอ — แผนที่มือถือเปิดที่ซูมทศนิยม (ทั้งประเทศพอดีจอ) และ redraw() ของ Leaflet 1.9.4
// ใช้ซูมทศนิยมตรง ๆ → ขอแผ่นที่ไม่มีจริง (เช่น /outdoors/5.93/47/28) = พื้นว่าง (เจอตอนทดสอบ แชท 33)
const JdTiles = L.TileLayer.extend({ _clampZoom(z) { return L.TileLayer.prototype._clampZoom.call(this, Math.round(z)); } });
const tiles = new JdTiles(TILE.dark, {
  maxZoom: 19, crossOrigin: true, // crossOrigin: ให้ตัวเก็บไฟล์ (service worker) เก็บแผ่นแผนที่ไว้ใช้ตอนไม่มีเน็ตได้
  attribution: '© <a href="https://stadiamaps.com/" target="_blank" rel="noopener">Stadia Maps</a> · © <a href="https://openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
}).addTo(map);
// นอกประเทศไทยจางลง ให้ไทยไม่กลืนกับประเทศรอบข้าง (เจ้าของขอ แชท 33)
// data/th.json = เส้นขอบประเทศ (ทำจาก geo.json ด้วย tools/build-th-outline.js) · กรอบใหญ่ลบรูไทย = ทาสีเฉพาะนอกประเทศ
// ซูมใกล้ (≥ 10) ซ่อน: เส้นขอบละเอียดแค่ ~100 ม. ซูมใกล้แล้วจะเห็นแถบจางเหลื่อมชายหาด
map.createPane('jdmask').style.zIndex = 350;
map.getPane('jdmask').style.pointerEvents = 'none';
fetch('data/th.json').then(r => r.json()).then(T => {
  const rings = T.R.map(r => { const o = []; let la = 0, lo = 0; for (let i = 0; i < r.length; i += 2) { la += r[i]; lo += r[i + 1]; o.push([la / T.q, lo / T.q]); } return o; });
  const mask = L.polygon([[[-20, 60], [-20, 150], [45, 150], [45, 60]], ...rings], { pane: 'jdmask', className: 'thmask', interactive: false, smoothFactor: 1.5 });
  const sync = () => { if (map.getZoom() < 10) mask.addTo(map); else mask.remove(); };
  map.on('zoomend', sync); sync();
}).catch(() => { /* ไม่มีไฟล์ = แผนที่ปกติ ไม่จาง */ });
map.createPane('jdring').style.zIndex = 450;
map.createPane('jdpins').style.zIndex = 620;
map.createPane('jdme').style.zIndex = 650;
map.getPane('jdme').style.pointerEvents = 'none';

// วงระยะ 5/10/25/50 กม. รอบตำแหน่งของฉัน (เหมือนจอนำทาง)
const RINGS = [5, 10, 25, 50].map(k => ({
  k,
  c: L.circle([me.la, me.lo], { radius: k * 1000, className: 'ring' + (k === 5 ? '' : ' d'), interactive: false, pane: 'jdring' }),
  l: L.marker([me.la, me.lo], { pane: 'jdring', interactive: false, keyboard: false, icon: L.divIcon({ className: '', html: `<span class="ringlbl">${k} กม.</span>`, iconSize: null }) }),
}));
const accC = L.circle([me.la, me.lo], { radius: 1, className: 'acc', interactive: false, pane: 'jdring' });
const meM = L.marker([me.la, me.lo], { pane: 'jdme', interactive: false, keyboard: false, icon: L.divIcon({ className: '', html: '<span class="me"></span>', iconSize: null }) }).addTo(map);
const routeL = L.polyline([], { className: 'route', interactive: false, pane: 'jdring' }).addTo(map);
function placeMe() {
  const ll = [me.la, me.lo];
  meM.setLatLng(ll);
  const el = meM.getElement() && meM.getElement().querySelector('.me');
  if (el) el.classList.toggle('gps', me.src === 'gps');
  const mpp = 40075016.686 * Math.cos(me.la * Math.PI / 180) / 2 ** (map.getZoom() + 8); // เมตรต่อพิกเซล
  for (const r of RINGS) {
    const px = r.k * 1000 / mpp, show = px >= 26 && px < 4000;
    r.c.setLatLng(ll); r.l.setLatLng([me.la + r.k / 111.2, me.lo]);
    if (show) { r.c.addTo(map); if (px >= 40) r.l.addTo(map); else r.l.remove(); } else { r.c.remove(); r.l.remove(); }
  }
  if (me.src === 'gps' && me.acc > 30 && me.acc < 3000) accC.setLatLng(ll).setRadius(me.acc).addTo(map); else accC.remove();
  $('#sample').hidden = me.src !== 'sample';
}

// ---------- หมุด: รวมหมุดที่ชิดกันบนจอเป็นวงตัวเลข ----------
const CELL = 56;
function groupPins(list, zoom) {
  if (zoom >= 16) return list.map(o => ({ ps: [o.p], x: o.x, y: o.y }));
  const R = CELL, out = [], grid = new Map();
  for (const o of list) {
    const cx = Math.floor(o.x / R), cy = Math.floor(o.y / R);
    let best = null, bd = R;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const g of grid.get((cx + i) + ':' + (cy + j)) || []) {
      const d = Math.hypot(g.x - o.x, g.y - o.y); if (d < bd) { bd = d; best = g; }
    }
    if (best) { best.ps.push(o.p); best.sx += o.x; best.sy += o.y; best.x = best.sx / best.ps.length; best.y = best.sy / best.ps.length; continue; }
    const g = { ps: [o.p], sx: o.x, sy: o.y, x: o.x, y: o.y }, k = cx + ':' + cy;
    out.push(g); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(g);
  }
  for (let changed = true; changed;) {
    changed = false;
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
      const a = out[i], b = out[j];
      if (Math.hypot(a.x - b.x, a.y - b.y) >= R) continue;
      a.ps.push(...b.ps); a.sx += b.sx; a.sy += b.sy; a.x = a.sx / a.ps.length; a.y = a.sy / a.ps.length;
      out.splice(j, 1); j--; changed = true;
    }
  }
  return out;
}
const markers = new Map();
let raf = 0;
const draw = () => { if (!raf) raf = requestAnimationFrame(render); };
function tipHtml(m) {
  if (m.jd.one) {
    const p = m.jd.p;
    return `${esc(p.n)}<small>${p.by === 'priv' ? 'จุดส่วนตัว · ' : ''}${CAT[pc(p)].l}${p.v ? ' · ' + esc(admTxt(p.a, p.v)) : ''}</small><small>${fmtKm(p.d)} กม. (เส้นตรง) · ขับราว ${fmtDrive(p.d)}</small>`;
  }
  return `${m.jd.n} จุด<small>กดเพื่อซูมเข้า</small>`;
}
// ป้ายชื่อหมุด (จอคอมฯ): ปกติขึ้นเหนือหมุด · ถ้าที่ไม่พอ (ชิดขอบบน/ซ้าย/ขวาของแผนที่) ให้ย้ายไปด้านที่มีที่ ไม่ให้ถูกตัด
function placeTip(m) {
  const tip = m.getTooltip(), el = tip && tip.getElement();
  if (!el) return;
  const pt = map.latLngToContainerPoint(m.getLatLng()), size = map.getSize();
  const w = el.offsetWidth, h = el.offsetHeight, gap = 28, edge = 8;
  let dir = 'top';
  if (pt.y - gap - h < edge) dir = 'bottom';
  if (pt.x - w / 2 < edge) dir = 'right';
  else if (pt.x + w / 2 > size.x - edge) dir = 'left';
  if ((dir === 'left' || dir === 'right') && pt.y - h / 2 < edge) dir = 'bottom';
  const off = { top: [0, -24], bottom: [0, 24], left: [-24, 0], right: [24, 0] }[dir];
  if (tip.options.direction === dir) return;
  tip.options.direction = dir; tip.options.offset = off;
  tip.update();
}
function render() {
  raf = 0;
  if (!PTS.length) return;
  const size = map.getSize(), z = map.getZoom(), pad = 60;
  const onScr = [];
  let selO = null;
  const vis = visible();
  if (fsOn) fsPillUpd(vis.length); // ป้ายหมวดตอนเต็มจอ: ชื่อหมวด/ประเภท + จำนวนจุดที่แสดง
  for (const p of vis) {
    const pt = map.latLngToContainerPoint([p.la, p.lo]);
    if (pt.x < -pad || pt.y < -pad || pt.x > size.x + pad || pt.y > size.y + pad) continue;
    if (p.k === st.sel) selO = { p, x: pt.x, y: pt.y }; else onScr.push({ p, x: pt.x, y: pt.y });
  }
  const groups = groupPins(onScr, z);
  if (selO) groups.push({ ps: [selO.p], x: selO.x, y: selO.y });
  // วงตัวเลขที่ชนจุดส้ม (ตำแหน่งของฉัน) → ขยับออกข้าง ไม่ให้จมใต้จุดส้ม
  const mp = map.latLngToContainerPoint([me.la, me.lo]), RM = CELL * 0.85;
  for (const g of groups) {
    if (g.ps.length < 2) continue;
    const dx = g.x - mp.x, dy = g.y - mp.y, d = Math.hypot(dx, dy);
    if (d >= RM) continue;
    const ux = d > 2 ? dx / d : 0.7, uy = d > 2 ? dy / d : -0.7;
    g.x = mp.x + ux * RM; g.y = mp.y + uy * RM;
  }
  const keep = new Set();
  for (const g of groups) {
    const one = g.ps.length === 1, p = g.ps[0];
    const key = one ? 'p' + p.k + pc(p) : 'c' + g.ps.map(q => q.k).sort((a, b) => a - b).join('-');
    keep.add(key);
    const ll = map.containerPointToLatLng([g.x, g.y]);
    let m = markers.get(key);
    if (!m) {
      const html = one
        ? `<span class="pin c-${pk(p)}${pk(p) === 'eat' && p.y ? ' try' : ''}">${ic(pk(p))}${p.no ? '<span class="dotnote"></span>' : ''}</span>`
        : `<span class="cl">${g.ps.length}</span>`;
      m = L.marker(ll, { pane: 'jdpins', icon: L.divIcon({ className: 'jdm', html, iconSize: null }), riseOnHover: true, keyboard: true });
      m.jd = { one, p, n: g.ps.length, ks: g.ps.map(q => q.k) };
      m.on('click', e => onMarker(m, e));
      if (canHover) m.bindTooltip(tipHtml, { direction: 'top', offset: [0, -24], className: 'jdtip', opacity: 1 });
      m.addTo(map);
      const el = m.getElement();
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', one ? p.n + ' (' + (p.by === 'priv' ? 'จุดส่วนตัว · ' : '') + CAT[pc(p)].l + ')' : g.ps.length + ' จุด กดเพื่อซูมเข้า');
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onMarker(m, null); } });
      if (canHover && !one) m.on('tooltipopen', () => { const t = m.getTooltip().getElement(); if (t) t.style.removeProperty('--c'); });
      if (canHover && one) m.on('tooltipopen', () => { const t = m.getTooltip().getElement(); if (t) t.style.setProperty('--c', `var(--c-${pk(p)})`); });
      if (canHover) m.on('tooltipopen', () => placeTip(m));
      markers.set(key, m);
    } else m.setLatLng(ll);
    if (one) {
      const s = m.getElement().firstElementChild;
      s.classList.toggle('on', st.sel === p.k); s.classList.toggle('star', inTrip(p.k));
      if (s.classList.toggle('shut', shutNow(p)) !== (m.jd.shut || false)) { // อุทยานปิดทั้งแห่งตอนนี้ → วงแดง + บอกโปรแกรมอ่านจอ
        m.jd.shut = !m.jd.shut;
        const el = m.getElement(), lb = el.getAttribute('aria-label').replace(' · ปิดอยู่ตอนนี้', '');
        el.setAttribute('aria-label', m.jd.shut ? lb + ' · ปิดอยู่ตอนนี้' : lb);
      }
      m.setZIndexOffset(st.sel === p.k ? 1000 : 0);
    }
  }
  for (const [k, m] of markers) if (!keep.has(k)) { m.remove(); markers.delete(k); }
  updateWhere();
}
function onMarker(m, e) {
  if (picking && e) { pickAt(e.latlng); return; }
  if (m.jd.one) return select(m.jd.p.k, false);
  const ps = m.jd.ks.map(k => byK.get(k));
  const b = L.latLngBounds(ps.map(p => [p.la, p.lo]));
  if (b.getNorthEast().equals(b.getSouthWest())) map.flyTo(b.getCenter(), Math.min(18, map.getZoom() + 3));
  else map.flyToBounds(b, { padding: [70, 70], maxZoom: 17, duration: reduced ? 0 : 0.5, animate: !reduced });
}
// ระหว่างซูม หมุดถูกซ่อนไว้ แล้ววางใหม่เมื่อซูมเสร็จ (จำนวนวงเปลี่ยนตามระดับซูม)
map.on('zoomstart', () => { map.getPane('jdpins').style.opacity = 0; });
map.on('zoomend', () => { placeMe(); render(); map.getPane('jdpins').style.opacity = 1; });
map.on('moveend', draw);
map.on('resize', draw);
function flyTo(la, lo, z, ox = 0, oy = 0) { // ox/oy = ให้จุดไปอยู่ห่างจากกลางจอกี่ px (หลบการ์ด)
  const zz = z == null ? map.getZoom() : z;
  const c = map.unproject(map.project([la, lo], zz).subtract([ox, oy]), zz);
  if (reduced) map.setView(c, zz, { animate: false }); else map.flyTo(c, zz, { duration: 0.6 });
}
$('#zin').onclick = () => map.zoomIn();
$('#zout').onclick = () => map.zoomOut();

// ---------- เส้นขอบอำเภอ: บอก "อ.__ จ.__" + ค้นหาจังหวัด/อำเภอ ----------
// geo.json: เส้นเก็บชุดเดียว (A) · อำเภอ (D) ชี้มาที่เส้น · พิกัด 1/q องศา เก็บเป็นส่วนต่าง
const K = Math.cos(13.5 * Math.PI / 180);
let GEO = null;
function buildGeo(G) {
  const q = G.q;
  const arcs = G.A.map(a => {
    const n = (a.length - 1) / 2, p = new Float32Array(n * 2);
    let x = 0, y = 0;
    for (let i = 0; i < n; i++) { x += a[1 + 2 * i]; y += a[2 + 2 * i]; p[2 * i] = x / q * K; p[2 * i + 1] = -y / q; }
    return p;
  });
  const dist = G.D.map(([amp, pro, la, lo, rings]) => {
    const bb = [1e9, 1e9, -1e9, -1e9];
    const rs = rings.map(r => {
      const pts = [];
      r.forEach((id, j) => {
        const a = arcs[id < 0 ? ~id : id], n = a.length / 2;
        for (let k = j ? 1 : 0; k < n; k++) { const kk = id < 0 ? n - 1 - k : k; pts.push(a[2 * kk], a[2 * kk + 1]); }
      });
      for (let i = 0; i < pts.length; i += 2) {
        bb[0] = Math.min(bb[0], pts[i]); bb[1] = Math.min(bb[1], pts[i + 1]); bb[2] = Math.max(bb[2], pts[i]); bb[3] = Math.max(bb[3], pts[i + 1]);
      }
      return pts;
    });
    return { amp, pro, la, lo, rs, bb };
  });
  GEO = { dist, src: G.src };
}
function whereIs(la, lo) {
  if (!GEO) return null;
  const x = lo * K, y = -la;
  for (const d of GEO.dist) {
    if (x < d.bb[0] || x > d.bb[2] || y < d.bb[1] || y > d.bb[3]) continue;
    let c = false;
    for (const r of d.rs) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      const xi = r[i], yi = r[i + 1], xj = r[j], yj = r[j + 1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
    }
    if (c) return d;
  }
  return null;
}
function placeBounds(kind, key) {
  const ds = kind === 'p' ? GEO.dist.filter(d => d.pro === key) : [GEO.dist[key]];
  const bb = ds.reduce((b, d) => [Math.min(b[0], d.bb[0]), Math.min(b[1], d.bb[1]), Math.max(b[2], d.bb[2]), Math.max(b[3], d.bb[3])], [1e9, 1e9, -1e9, -1e9]);
  return L.latLngBounds([-bb[3], bb[0] / K], [-bb[1], bb[2] / K]);
}
let whereTxt = null;
// ป้ายอำเภอมุมล่าง (เจ้าของเลือก แชท 32): คอม = อำเภอตรงที่เมาส์ชี้ · มือถือ = อำเภอตรงที่นิ้วแตะ (มีวงเล็กบอกจุด)
// ยังไม่ได้ชี้/แตะ · เมาส์ออกนอกแผนที่ · จุดที่แตะหลุดจอ = อำเภอตรงกลางแผนที่ (แบบเดิม)
const HOVER = matchMedia('(hover: hover) and (pointer: fine)').matches;
let whereAt = null, whereRaf = 0, tapDot = null;
function updateWhere() {
  if (whereAt && !HOVER && !map.getBounds().contains(whereAt)) clearWhereAt();
  const z = map.getZoom(), c = whereAt || map.getCenter();
  let t;
  if (z < 7 && !whereAt) t = 'ประเทศไทย';
  else if (!GEO) t = whereTxt || '…';
  else { const d = whereIs(c.lat, c.lng); t = d ? admTxt(d.amp, d.pro) : 'นอกเขตไทย / ทะเล'; }
  if (t !== whereTxt) { whereTxt = t; $('#where').textContent = t; }
}
function clearWhereAt() { whereAt = null; if (tapDot) { tapDot.remove(); tapDot = null; } }
if (HOVER) {
  map.on('mousemove', e => { whereAt = e.latlng; if (!whereRaf) whereRaf = requestAnimationFrame(() => { whereRaf = 0; updateWhere(); }); });
  map.on('mouseout', () => { clearWhereAt(); updateWhere(); });
} else {
  map.on('click', e => {
    if (picking) return; // กำลังเลือกตำแหน่ง (ตั้งตำแหน่งของฉัน/เพิ่มจุด) ไม่ใช่ถามอำเภอ
    whereAt = e.latlng;
    if (tapDot) tapDot.setLatLng(e.latlng); else tapDot = L.circleMarker(e.latlng, { radius: 9, weight: 3, className: 'tapdot', interactive: false }).addTo(map);
    updateWhere();
  });
}
function refreshMeAdm() {
  if (!GEO || me.src === 'sample') return;
  const d = whereIs(me.la, me.lo), t = d ? admTxt(d.amp, d.pro) : '';
  if (t !== me.adm) { me.adm = t; saveMe(); renderNearHead(); }
}

// ---------- ตำแหน่งของฉัน (GPS) ----------
// เปิดแอป → ขอใช้ GPS (ใช้ในเครื่องเท่านั้น ไม่ส่งไปไหน) แล้วจุดส้มขยับตามรถ
// ไม่ได้รับอนุญาต → ใช้ตำแหน่งล่าสุดที่จำไว้ หรือตำแหน่งตัวอย่าง (มีป้ายบอกชัด) · ตั้งเองได้ที่แผ่น "ตั้งตำแหน่งของฉัน"
let watchId = null, gpsBlocked = false, picking = false, firstFix = true, userMoved = false, lastCalc = null;
map.on('dragstart', () => { userMoved = true; });
function saveMe() { if (me.src !== 'sample') store.set(MK, { la: me.la, lo: me.lo, src: me.src === 'set' ? 'set' : 'gps', adm: me.adm, t: Date.now() }); }
function recalc(force) {
  // คำนวณระยะใหม่เมื่อขยับเกิน 300 ม. (ไม่ต้องทำทุกครั้งที่ GPS ส่งค่า)
  if (!force && lastCalc && km(lastCalc[0], lastCalc[1], me.la, me.lo) < 0.3) return false;
  lastCalc = [me.la, me.lo];
  for (const p of PTS) p.d = km(me.la, me.lo, p.la, p.lo);
  return true;
}
function meChanged(force) {
  placeMe();
  if (recalc(force)) {
    renderNear(); renderTrip(); aiUpdate();
    if (st.sel != null) select(st.sel, false, true);
  }
  draw();
}
function setMe(la, lo, src) {
  if (src === 'set') stopWatch();
  Object.assign(me, { la, lo, src, acc: 0 });
  const d = whereIs(la, lo); me.adm = d ? admTxt(d.amp, d.pro) : '';
  saveMe(); meChanged(true);
  flyTo(la, lo, Math.max(map.getZoom(), 12));
}
function stopWatch() { if (watchId != null) navigator.geolocation.clearWatch(watchId); watchId = null; $('#locate').classList.remove('live'); }
function startGps(fromButton) {
  if (!navigator.geolocation) { if (fromButton) openMeSheet('เครื่องนี้ไม่มี GPS'); return; }
  if (watchId != null) return;
  $('#locate').classList.add('live');
  watchId = navigator.geolocation.watchPosition(pos => {
    const { latitude: la, longitude: lo, accuracy } = pos.coords;
    gpsBlocked = false;
    Object.assign(me, { la, lo, src: 'gps', acc: accuracy || 0 });
    if (GEO) { const d = whereIs(la, lo); me.adm = d ? admTxt(d.amp, d.pro) : ''; }
    saveMe(); meChanged(firstFix);
    if (firstFix) {
      firstFix = false;
      // มือถือตอนเปิดแอป: คงภาพทั้งประเทศไว้ จุดส้มขยับไปตำแหน่งจริงเอง (ไม่บินไปซูม) · กดปุ่มนำทาง = บินไปเหมือนเดิม
      if (fromButton || (!userMoved && !START_TH)) flyTo(la, lo, Math.max(map.getZoom(), 12));
      if (fromButton) toast('ใช้ตำแหน่งจริงแล้ว · จุดส้มขยับตามรถ');
    }
  }, err => {
    if (err.code === 1) {
      stopWatch();
      gpsBlocked = true; // ไม่อนุญาต → ครั้งต่อไปเปิดแผ่นตั้งเองเลย
      if (fromButton) openMeSheet('เครื่องไม่อนุญาตให้แอปใช้ตำแหน่ง เปิดสิทธิ์ "ตำแหน่ง" ให้เว็บนี้ในการตั้งค่าเบราว์เซอร์ หรือตั้งตำแหน่งเองด้านล่าง');
      return;
    }
    // สัญญาณอ่อน/หมดเวลา (เช่น ลอดอุโมงค์) → ไม่หยุดติดตาม เดี๋ยวสัญญาณกลับมาจุดส้มขยับต่อเอง
    // บอกผู้ใช้ครั้งเดียว เฉพาะตอนกดปุ่มแล้วยังหาตำแหน่งแรกไม่เจอ
    if (fromButton && firstFix) { fromButton = false; openMeSheet('หาตำแหน่งไม่เจอ (สัญญาณ GPS อ่อน) แอปยังหาต่อให้อยู่ หรือตั้งตำแหน่งเองด้านล่าง'); }
  }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 15000 });
}
$('#locate').onclick = () => {
  if (picking) { picking = false; map.getContainer().style.cursor = ''; }
  if (gpsBlocked) return openMeSheet('เครื่องไม่อนุญาตให้แอปใช้ตำแหน่ง เปิดสิทธิ์ "ตำแหน่ง" ให้เว็บนี้ในการตั้งค่าเบราว์เซอร์ หรือตั้งตำแหน่งเองด้านล่าง');
  if (watchId != null && me.src === 'gps') return flyTo(me.la, me.lo, Math.max(map.getZoom(), 13));
  firstFix = true;
  toast('กำลังหาตำแหน่งของคุณ…');
  startGps(true);
};
$('#sample').innerHTML = `<span>ตำแหน่งตัวอย่าง: ${SAMPLE.place}</span><small>กดเพื่อใช้ตำแหน่งจริง หรือตั้งเอง</small>`;
$('#sample').onclick = () => $('#locate').click();

// ---------- Plus Code (Open Location Code) · เขียนเองตามสเปกของ Google ไม่ใช้ไลบรารี (เจ้าของขอ แชท 40) ----------
// มือถือ: แตะร้านใน Google Maps → "เกี่ยวกับ" มีบรรทัด "F47Q+PP ตำบล เขาชัยสน อำเภอ เขาชัยสน พัทลุง" คัดลอกมาวางได้เลย
// รหัสสั้น (4 ตัวหน้า +) บอกตำแหน่งในช่องกว้าง 1 องศา → ต้องมีจุดอ้างอิงใกล้ ๆ = จุดกลางอำเภอ/จังหวัดที่เขียนต่อท้าย
const OLC = '23456789CFGHJMPQRVWX';
function olcDecode(code) { // รหัสเต็ม → จุดกลางช่อง [la, lo]
  const c = code.replace('+', '');
  let la = -90, lo = -180, rla = 400, rlo = 400;
  for (let i = 0; i < c.length; i++) {
    const v = OLC.indexOf(c[i]);
    if (i < 10) { if (i % 2 === 0) { rla /= 20; la += v * rla; } else { rlo /= 20; lo += v * rlo; } }
    else { rla /= 5; rlo /= 4; la += Math.floor(v / 4) * rla; lo += (v % 4) * rlo; }
  }
  return [la + rla / 2, lo + rlo / 2];
}
function olcPrefix(la, lo, n) { // n ตัวแรกของรหัสเต็มของจุดอ้างอิง
  let a = la + 90, b = lo + 180, r = 20, s = '';
  while (s.length < n) { const x = Math.floor(a / r), y = Math.floor(b / r); s += OLC[x] + OLC[y]; a -= x * r; b -= y * r; r /= 20; }
  return s;
}
// หาอำเภอ/จังหวัดจากข้อความท้ายรหัส · ชื่อหลังคำว่า "อำเภอ/เขต/อ." มาก่อน (ชื่อตำบลอาจซ้ำชื่ออำเภออื่น)
function olcPlace(txt) {
  if (!GEO) return null;
  const t = txt.replace(/\s+/g, '');
  const pros = new Set(GEO.dist.filter(d => t.includes(d.pro)).map(d => d.pro));
  const ds = GEO.dist.filter(d => (!pros.size || pros.has(d.pro)) && t.includes(d.amp));
  const tagged = ds.filter(d => ['อำเภอ', 'เขต', 'อ.'].some(w => t.includes(w + d.amp)));
  const d = (tagged.length ? tagged : ds).sort((a, b) => b.amp.length - a.amp.length)[0];
  if (d) return { la: d.la, lo: d.lo, in: x => !!x && x.amp === d.amp && x.pro === d.pro };
  if (pros.size !== 1) return null;
  const pd = GEO.dist.filter(x => pros.has(x.pro));
  return { la: pd.reduce((s, x) => s + x.la, 0) / pd.length, lo: pd.reduce((s, x) => s + x.lo, 0) / pd.length, in: x => !!x && pros.has(x.pro) };
}
// คืน [la, lo] + .how: 'plus' (รหัสเต็ม หรือเจอชื่ออำเภอ/จังหวัด) · 'plus?' (ไม่เจอชื่อ → เทียบกับกลางแผนที่ ผู้ใช้ต้องดูชื่ออำเภอเอง)
function parsePlus(s) {
  const m = s.toUpperCase().match(/(?:^|[^0-9A-Z])([2-9CFGHJMPQRVWX]{4,8})\+([2-9CFGHJMPQRVWX]{2,5})?(?![0-9A-Z])/);
  if (!m || m[1].length % 2) return null;
  const code = m[1] + '+' + (m[2] || '');
  if (m[1].length === 8) return Object.assign(olcDecode(code), { how: 'plus' });
  const pad = 8 - m[1].length, res = Math.pow(20, 2 - pad / 2);
  const pl = olcPlace(s.slice(m.index + m[0].length));
  const c = map.getCenter(), ref = pl || { la: c.lat, lo: c.lng };
  let [la, lo] = olcDecode(olcPrefix(ref.la, ref.lo, pad) + code);
  if (ref.la + res / 2 < la) la -= res; else if (ref.la - res / 2 > la) la += res;
  if (ref.lo + res / 2 < lo) lo -= res; else if (ref.lo - res / 2 > lo) lo += res;
  // อำเภอ/จังหวัดใหญ่: จุดกลางอาจห่างเกินครึ่งช่อง → ลองช่องข้าง ๆ ที่ตกในอำเภอ/จังหวัดนั้นจริง
  if (pl && !pl.in(whereIs(la, lo))) {
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]])
      if (pl.in(whereIs(la + a * res, lo + b * res))) { la += a * res; lo += b * res; break; }
  }
  return Object.assign([la, lo], { how: pl ? 'plus' : 'plus?' });
}

// อ่านพิกัดจากข้อความ: "13.65, 100.61" · 13°39'31.4"N 100°37'05.8"E · ลิงก์ Google Maps (/dir/ · !3d!4d · q= · @) · ไม่เจอ → Plus Code
function parseLL(s) {
  const dms = s.match(/(\d{1,3})\s*°\s*(?:(\d{1,2})\s*['′]\s*)?(?:([\d.]+)\s*["″]\s*)?([NS])[\s,]*(\d{1,3})\s*°\s*(?:(\d{1,2})\s*['′]\s*)?(?:([\d.]+)\s*["″]\s*)?([EW])/i);
  if (dms) {
    const deg = (d, m, x, h) => (+d + (+m || 0) / 60 + (+x || 0) / 3600) * (/[SW]/i.test(h) ? -1 : 1);
    return [deg(dms[1], dms[2], dms[3], dms[4]), deg(dms[5], dms[6], dms[7], dms[8])];
  }
  const dd = s.match(/(\d{1,3}\.\d+)\s*°?\s*([NS])[\s,]*(\d{1,3}\.\d+)\s*°?\s*([EW])/i);
  if (dd) return [+dd[1] * (/S/i.test(dd[2]) ? -1 : 1), +dd[3] * (/W/i.test(dd[4]) ? -1 : 1)];
  const n = '(-?\\d{1,3}\\.\\d+)', sep = '\\s*(?:,|%2C)\\s*';
  for (const p of ['/dir/' + n + sep + n, '!3d' + n + '!4d' + n, '[?&](?:q|query|ll|destination)=' + n + sep + n, '@' + n + sep + n, n + sep + n]) {
    const m = s.match(new RegExp(p));
    if (m) return [+m[1], +m[2]];
  }
  return parsePlus(s.replace(/%2B/gi, '+'));
}
const inTH = (la, lo) => la > 5 && la < 21 && lo > 97 && lo < 106;
// ข้อความช่องวางตำแหน่ง ใช้ทั้งแผ่นตั้งตำแหน่งของฉันและแผ่นเพิ่มจุด (แก้ที่นี่ที่เดียว)
const PASTE_LBL = 'หรือวาง Plus Code / พิกัด / ลิงก์จาก Google Maps', PASTE_PH = 'เช่น F47Q+PP เขาชัยสน พัทลุง';
const PASTE_HINT = 'ง่ายสุด: ค้นหาที่นั้นใน Google Maps → เลื่อนลงล่างสุดถึงกล่อง "เกี่ยวกับ" → กดลูกศรที่บรรทัดที่อยู่ให้เปิด → กดค้างบรรทัดรหัสที่มีเครื่องหมาย\u00a0+ (เช่น F47Q+PP ตำบล… อำเภอ…) แล้วกดคัดลอก → วางที่นี่ทั้งบรรทัด · ลิงก์ย่อ (maps.app.goo.gl) อ่านไม่ได้';
const pasteErr = v => /goo\.gl|g\.co/.test(v) ? 'ลิงก์ย่อแบบนี้อ่านตำแหน่งไม่ได้ ให้คัดลอกบรรทัด Plus Code (เช่น F47Q+PP …) มาวางแทน' : 'อ่านตำแหน่งไม่ได้ ตัวอย่างที่ใช้ได้: F47Q+PP เขาชัยสน พัทลุง หรือ 13.6588, 100.6182';
function openMeSheet(why) {
  const s = $('#mewhere');
  s.innerHTML = head('ตั้งตำแหน่งของฉัน', esc(why || 'ตั้งตำแหน่งเองได้ 2 วิธี แล้วระยะทางและเวลาขับของทุกจุดจะนับจากตรงนั้น')) +
    `<div class="acts"><button type="button" class="b go" id="mepick">${ic('nav')}<span>แตะบนแผนที่</span></button>` +
    `<button type="button" class="b" id="megps">${ic('nav')}<span>ลอง GPS อีกครั้ง</span></button>` +
    `<button type="button" class="b" id="mego">${ic('place')}<span>ไปที่ตำแหน่งตอนนี้</span></button></div>` +
    `<form id="mef" novalidate><label for="mell">${PASTE_LBL}</label>` +
    `<input id="mell" autocomplete="off" placeholder="${PASTE_PH}">` +
    `<p class="err" id="meerr" hidden></p><button class="b go" type="submit">${ic('place')}<span>ใช้ตำแหน่งนี้</span></button></form>` +
    `<p class="hint">${esc(PASTE_HINT)}</p>`;
  openSheet('mewhere');
}
$('#mewhere').addEventListener('click', e => {
  if (e.target.closest('#mepick')) {
    closeSheet(); setView('map'); picking = 'me'; map.getContainer().style.cursor = 'crosshair';
    toast('แตะบนแผนที่ตรงที่คุณอยู่ (ซูม/ลากหาได้ก่อน)');
  }
  if (e.target.closest('#megps')) { closeSheet(); gpsBlocked = false; firstFix = true; toast('กำลังหาตำแหน่งของคุณ…'); startGps(true); }
  if (e.target.closest('#mego')) { closeSheet(); setView('map'); flyTo(me.la, me.lo, Math.max(map.getZoom(), 12)); }
});
$('#mewhere').addEventListener('submit', e => {
  e.preventDefault();
  const v = $('#mell').value.trim(), err = $('#meerr'), ll = parseLL(v);
  err.hidden = false;
  if (!v) { err.textContent = 'ยังไม่ได้วางอะไร วาง Plus Code พิกัด หรือลิงก์จาก Google Maps'; return; }
  if (!ll) { err.textContent = pasteErr(v); return; }
  if (!inTH(ll[0], ll[1])) { err.textContent = 'พิกัดนี้ไม่ได้อยู่ในไทย ตรวจว่าไม่ได้สลับตัวเลข (ตัวแรกควรอยู่ราว 5–21)'; return; }
  err.hidden = true; closeSheet(); setView('map'); setMe(ll[0], ll[1], 'set');
  const d = ll.how === 'plus?' && whereIs(ll[0], ll[1]); // Plus Code ไม่มีชื่ออำเภอ → บอกว่าได้ที่ไหน ให้ผู้ใช้ตรวจ
  toast(d ? `ตั้งตำแหน่งแล้วที่ ${admTxt(d.amp, d.pro)} · ถ้าไม่ใช่ ให้วางบรรทัด Plus Code พร้อมชื่ออำเภอ` : 'ตั้งตำแหน่งแล้ว · ระยะและเวลาขับนับจากตรงนี้');
});
// picking: 'me' = ตั้งตำแหน่งของฉัน · 'add' = เลือกตำแหน่งจุดใหม่ (แผ่นเพิ่มจุด)
function pickAt(ll) {
  const mode = picking;
  picking = false; map.getContainer().style.cursor = '';
  if (!inTH(ll.lat, ll.lng)) { toast('ตรงนั้นอยู่นอกไทย ลองแตะใหม่'); picking = mode; map.getContainer().style.cursor = 'crosshair'; return; }
  if (mode === 'add') { setAddLL(ll.lat, ll.lng, 'tap'); openAdd(true); return; }
  setMe(ll.lat, ll.lng, 'set'); toast('ตั้งตำแหน่งแล้ว · ระยะและเวลาขับนับจากตรงนี้');
}
map.on('click', e => { if (picking) pickAt(e.latlng); });

// ---------- ปุ่มหมวด + ค้นหา ----------
function renderChips() {
  $('#chips').innerHTML = CATS.map(c => {
    const n = (st.place ? PTS.filter(p => inArea(p) && p.c.includes(c)).length : (CNT[c] || 0)).toLocaleString('th-TH');
    return `<button type="button" class="chip c-${c}" data-cat="${c}" aria-pressed="${st.on.has(c)}" aria-label="${CAT[c].l} ${n} จุด">${ic(c)}<span class="lb">${CAT[c].t}</span><span class="n">${n}</span></button>`;
  }).join('');
  // ปุ่มย่อย: โชว์เมื่อเปิดหมวดหลักหมวดเดียว · เปลี่ยนหมวด = กลับไป "ทั้งหมด"
  const sub = $('#sub'), c = oneCat(), show = !!c;
  if (c !== st.subCat) { st.sub = 'all'; st.tr = false; st.subCat = c; }
  if (sub.hidden === show) { sub.hidden = !show; map.invalidateSize(); } // แถวปุ่มย่อยโผล่/หาย → แผนที่สูงเปลี่ยน
  const note = $('#subnote'), showNote = c === 'eat'; // บรรทัด "แผนที่แสดง: …" ใต้ปุ่มย่อยที่กิน (เจ้าของขอ แชท 31)
  if (note.hidden === showNote) { note.hidden = !showNote; map.invalidateSize(); }
  if (!show) return;
  const ps = PTS.filter(p => p.c.includes(c) && inArea(p)), cnt = { all: ps.length };
  for (const p of ps) for (const k of p.sk[c]) cnt[k] = (cnt[k] || 0) + 1;
  sub.className = 'sub c-' + c;
  sub.setAttribute('aria-label', 'เลือกประเภทใน' + CAT[c].l);
  if (c === 'eat') { sub.className += ' sub-eat'; sub.innerHTML = eatSubHtml(ps, note); return; }
  // ชื่อที่มี · ตัดบรรทัดหลัง · ได้ (ปุ่มแคบบนมือถือ)
  sub.innerHTML = SUBS[c].map(([k, t, i]) => `<button type="button" class="sb sb-${k}" data-sub="${k}" aria-pressed="${st.sub === k}">${ic(i)}<span>${t.replace('·', '·<wbr>')}</span><b>${(cnt[k] || 0).toLocaleString('th-TH')}</b></button>`).join('');
}
// ปุ่มย่อยที่กิน: ตัวเลขอยู่แถวเดียวกับไอคอน · ซ้าย (สีปกติ) = ร้านปกติ · ขวา (สีม่วง) = ร้านน่าลอง · ปุ่มทั้งหมด = ปกติ (รวม) น่าลอง
function eatSubHtml(ps, note) {
  const n = {}, add = (k, y) => { n[k] = n[k] || [0, 0]; n[k][y ? 1 : 0]++; };
  for (const p of ps) { const y = p.sk.eat.includes('try'); add('all', y); for (const k of p.sk.eat) if (k !== 'try') add(k, y); }
  const f = x => String(x); // ไม่ใส่ลูกน้ำ (ดูทั้งประเทศเลข 4 หลัก ปุ่มแคบบนมือถือ)
  // บรรทัดบอกว่าหมุดบนแผนที่ตอนนี้คืออะไร (เปลี่ยนทุกครั้งที่กด)
  const [a0, b0] = n[st.sub] || [0, 0], nm = subName('eat', st.sub), all = n.all || [0, 0];
  note.innerHTML = 'แผนที่แสดง: ' + (st.sub === 'all'
    ? (st.tr ? `<em>ร้านน่าลอง</em> ทุกประเภท · ${f(all[1])} ร้าน` : `ที่กินทั้งหมด ทั้งร้านปกติและ<em>น่าลอง</em> · ${f(all[0] + all[1])} ร้าน`)
    : (st.tr ? `${nm} · เฉพาะ<em>ร้านน่าลอง</em> · ${f(b0)} ร้าน` : `${nm} · เฉพาะร้านปกติ · ${f(a0)} ร้าน`));
  return SUBS.eat.map(([k, t, i]) => {
    const [a, b] = n[k] || [0, 0];
    const pressed = k === 'try' ? st.tr : k === 'all' ? (st.sub === 'all' && !st.tr) : st.sub === k;
    // ปุ่มทั้งหมดก็ใช้ไอคอนตรงกลาง (เลขรวมมีบนปุ่มหมวดหลักแล้ว · เจ้าของขอ แชท 31)
    const row = k === 'try' ? `${ic(i)}<b class="n1">${f(n.all ? n.all[1] : 0)}</b>`
      : `<b class="n0">${f(a)}</b>${ic(i)}<b class="n1">${f(b)}</b>`;
    const lab = k === 'try' ? `${t} ${f(n.all ? n.all[1] : 0)} ร้าน` : k === 'all' ? `${t} ${f(a + b)} ร้าน · ร้านปกติ ${f(a)} · น่าลอง ${f(b)}` : `${t} · ร้านปกติ ${f(a)} · น่าลอง ${f(b)}`;
    return `<button type="button" class="sb sb2 sb-${k}" data-sub="${k}" aria-pressed="${pressed}" aria-label="${lab}"><span class="nr">${row}</span><span>${t}</span></button>`;
  }).join('');
}
$('#chips').addEventListener('click', e => {
  const b = e.target.closest('.chip'); if (!b) return;
  const c = b.dataset.cat;
  // กดหมวดไหน = ดูหมวดนั้นหมวดเดียว (สลับ ไม่ใช่เพิ่ม) · กดหมวดที่เปิดอยู่ซ้ำ = กลับไปเปิดทั้ง 4 หมวด (เจ้าของขอ 9 ธ.ค. แชท 18)
  st.on = (st.on.size === 1 && st.on.has(c)) ? new Set(CATS) : new Set([c]);
  renderChips(); renderNear(); draw();
  placeHintNow();
});
$('#sub').addEventListener('click', e => {
  const b = e.target.closest('[data-sub]'); if (!b) return;
  const k = b.dataset.sub;
  const eat = oneCat() === 'eat';
  if (eat && k === 'try') st.tr = !st.tr; // น่าลอง = เปิด/ปิด ใช้คู่กับปุ่มประเภท
  // กดประเภทที่เลือกอยู่ซ้ำ (เจ้าของขอ แชท 31 · เดิมกดแล้วไม่เกิดอะไร ดูเหมือนค้าง): น่าลอง+คาเฟ่ → คาเฟ่ปกติ · คาเฟ่ปกติ → ทั้งหมด
  else if (eat && k !== 'all' && st.sub === k) { if (st.tr) st.tr = false; else st.sub = 'all'; }
  else { st.sub = k; if (k === 'all') st.tr = false; }    // ทั้งหมด = ล้างน่าลองด้วย
  renderChips(); renderNear(); draw();
  if (q.value.trim()) doSearch();
  placeHintNow();
});
const q = $('#q'), results = $('#results');
function findPlaces(s) {
  const b = bareQ(s);
  if (!GEO || b.length < 2) return [];
  const pro = [...new Set(GEO.dist.map(d => d.pro))].filter(n => n.includes(b)).slice(0, 2).map(n => ({ k: 'p:' + n, t: n === BKK ? 'กรุงเทพฯ' : 'จ.' + n, s: 'ไปดูจังหวัดนี้บนแผนที่' }));
  const amp = GEO.dist.map((d, i) => [d, i]).filter(([d]) => d.amp.includes(b)).slice(0, 4 - pro.length).map(([d, i]) => ({ k: 'd:' + i, t: admTxt(d.amp, d.pro), s: 'ไปดูอำเภอนี้บนแผนที่' }));
  return pro.concat(amp);
}
const placeRow = o => `<button type="button" class="row place" data-place="${esc(o.k)}"><span class="ri c-pl">${ic('place')}</span><span class="rn"><b>${esc(o.t)}</b><small>${o.s}</small></span></button>`;
let qT = 0;
q.addEventListener('input', () => { clearTimeout(qT); qT = setTimeout(doSearch, 120); });
function doSearch() {
  // ช่องค้นหาแสดงชื่อพื้นที่ที่เลือกไว้ (เช่น "อ.เมืองขอนแก่น จ.ขอนแก่น") = ป้ายบอกพื้นที่ ไม่ใช่คำกรองหมุด · พิมพ์อย่างอื่น/กด × = เลิกจำพื้นที่
  if (st.place && q.value.trim() !== st.place.name) { st.place = null; renderChips(); }
  if (st.place) { st.q = ''; results.hidden = true; results.innerHTML = ''; renderNear(); draw(); return; }
  st.q = q.value.trim().toLowerCase();
  const places = st.q ? findPlaces(st.q) : [];
  const hits = st.q ? visible().sort((a, b) => a.d - b.d).slice(0, 6) : [];
  results.hidden = !st.q;
  results.innerHTML = !st.q ? '' : (places.length || hits.length) ? places.map(placeRow).join('') + hits.map(row).join('')
    : `<p class="empty">ไม่เจอจุดหรือจังหวัดชื่อ "${esc(q.value.trim())}" ในหมวดที่เปิดอยู่ ลองพิมพ์สั้นลง หรือเปิดทุกหมวด</p>`;
  renderNear(); draw();
}
results.addEventListener('click', e => {
  const pl = e.target.closest('[data-place]');
  if (pl) {
    const [kind, key] = pl.dataset.place.split(':');
    results.hidden = true; closeCard(); setView('map'); q.blur();
    if (fsQ) fsSearch(false); // เต็มจอ: เลือกแล้วเก็บช่องค้นหา เห็นแผนที่เต็มอีกครั้ง
    const b = placeBounds(kind, kind === 'p' ? key : +key);
    // ล้างคำค้นหลังเลือกอำเภอ/จังหวัด — ไม่งั้นคำที่พิมพ์ (เช่น "โพธา") ยังกรองหมุดอยู่ เห็นแค่จุดที่ชื่อตรงคำนั้น (บั๊กที่เจ้าของเจอ 9 ธ.ค. แชท 18)
    const placeName = pl.querySelector('b').textContent;
    const d = kind === 'd' ? GEO.dist[+key] : null;
    st.place = { name: placeName, b, pro: d ? d.pro : key, amp: d ? d.amp : '' };
    renderChips();
    q.value = placeName; doSearch();
    if (reduced) map.fitBounds(b, { padding: [20, 20] }); else map.flyToBounds(b, { padding: [20, 20], duration: 0.7 });
    return placeHintNow(); // ปิดข้อความเตือนของพื้นที่ก่อนหน้าก่อน (เลือกพื้นที่ใหม่ภายใน 6 วิ เคยเห็นคำเตือนของที่เก่าค้าง · แชท 23)
  }
  const b = e.target.closest('[data-id]'); if (b) { results.hidden = true; $('#toast').hidden = true; q.blur(); if (fsQ) fsSearch(false); setView('map'); select(+b.dataset.id, true); } // เลือกจุดจากผลค้นหา = เลิกดูพื้นที่เดิม → ปิดคำเตือนของพื้นที่เดิม (แชท 23)
});

// อำเภอ/จังหวัดที่เลือกไม่มีจุดในหมวดที่เปิดอยู่ → บอกตรง ๆ + ปุ่มไปดูจุดที่ใกล้ที่สุด (แผนที่ว่างเฉย ๆ ดูเหมือนแอปเสีย)
function placeEmptyHint(b, placeName) {
  if (visible().length) return;
  const ps = visibleAll();
  if (!ps.length) return;
  const c = b.getCenter();
  let best = null, bd = 1e9;
  for (const p of ps) { const d = km(c.lat, c.lng, p.la, p.lo); if (d < bd) { bd = d; best = p; } }
  const oc = oneCat();
  const what = oc ? CAT[oc].l + (oc === 'eat' && st.tr ? ' · น่าลอง' : '') + (st.sub !== 'all' ? ' · ' + subName(oc, st.sub) + (oc === 'eat' && !st.tr ? ' (ร้านปกติ)' : '') : '') : 'หมวดที่เปิดอยู่';
  toast(`${placeName} ยังไม่มีจุด${what} · ใกล้สุดห่างราว ${fmtKm(bd)} กม.`, 'ไปดู', () => select(best.k, true));
}

function placeHintNow() {
  $('#toast').hidden = true;
  if (st.place) placeEmptyHint(st.place.b, st.place.name);
}
// กดช่องค้นหาตอนมีชื่อพื้นที่อยู่ → เลือกข้อความทั้งหมด พิมพ์ทับได้ทันที
q.addEventListener('focus', () => { if (st.place) setTimeout(() => q.select(), 0); });

// ---------- แถวรายการ ----------
function row(p) {
  return `<button type="button" class="row" data-id="${p.k}"><span class="ri c-${pk(p)}">${ic(pk(p))}</span>` +
    `<span class="rn"><b>${esc(p.n)}</b><small>${p.by === 'priv' ? 'จุดส่วนตัว · ' : ''}${p.c.map(c => CAT[c].l).join(' · ')}${p.v ? ' · ' + esc(admTxt(p.a, p.v)) : ''}${inTrip(p.k) ? ' · อยู่ในทริป' : ''}</small></span>` +
    `<span class="rd"><b>${fmtKm(p.d)}</b><small>กม.</small></span></button>`;
}
// ใกล้ฉัน: เฉพาะจุดในระยะ 50 กม. (บั๊ก 3 ในแบบ C: เดิมสร้างรายการทั้งประเทศ 3,344 จุด)
const NEAR_KM = 50;
let nearShown = 60;
function renderNearHead(n) {
  if (n != null) renderNearHead.n = n;
  const n2 = (renderNearHead.n || 0).toLocaleString('th-TH');
  // เลือกพื้นที่ไว้ = รายการทั้งพื้นที่ เรียงจากใกล้ตัวไปไกล
  $('#nearSub').textContent = st.place ? `ใน ${st.place.name} · ${n2} จุด · เรียงจากใกล้${meLabel()}` : `ใน ${NEAR_KM} กม. รอบ${meLabel()} · ${n2} จุด`;
}
function renderNear() {
  if (!PTS.length) return;
  const all = visible().sort((a, b) => a.d - b.d), ps = st.place ? all : all.filter(p => p.d <= NEAR_KM);
  renderNearHead(ps.length);
  let html = '';
  if (me.src === 'sample') html += `<p class="hint">ยังไม่รู้ตำแหน่งจริงของคุณ รายการนี้นับจาก${esc(SAMPLE.place)} (ตัวอย่าง) · <button type="button" class="lnk" data-locate>ใช้ตำแหน่งจริง</button></p>`;
  if (ps.length) {
    html += ps.slice(0, nearShown).map(row).join('');
    if (ps.length > nearShown) html += `<button type="button" class="b more" data-more>ดูเพิ่มอีก ${Math.min(60, ps.length - nearShown)} จุด (เหลือ ${ps.length - nearShown})</button>`;
  } else if (all.length) {
    html += `<p class="empty">ไม่มีจุดในหมวดที่เลือกภายใน ${NEAR_KM} กม. · จุดที่ใกล้ที่สุด:</p>` + all.slice(0, 10).map(row).join('');
  } else html += st.place ? `<p class="empty">${esc(st.place.name)} ยังไม่มีจุดในหมวดที่เลือก · ลองหมวดอื่น หรือกด × ในช่องค้นหาเพื่อดูทั้งประเทศ</p>`
    : '<p class="empty">ไม่มีจุดในหมวดที่เลือก กดปุ่มหมวดด้านบนเพื่อเปิดเพิ่ม</p>';
  $('#nearList').innerHTML = html;
}
$('#nearList').addEventListener('click', e => {
  if (e.target.closest('[data-more]')) { nearShown += 60; return renderNear(); }
  if (e.target.closest('[data-locate]')) { setView('map'); return $('#locate').click(); }
  const b = e.target.closest('[data-id]'); if (b) { setView('map'); select(+b.dataset.id, true); }
});

// ---------- ระยะทาง/เวลาตามถนนจริง (OSRM · ถามทีละจุดที่เปิดการ์ด · ต้องมีเน็ต) ----------
// บริการฟรี ห้ามใช้หนัก → ไม่เกิน 1 ครั้งต่อวินาที และจำผลไว้ในเครื่อง (ตำแหน่งปัดราว 1 กม.)
const RK = 'jd_route_v2', OSRM = ['https://routing.openstreetmap.de/routed-car/route/v1/driving/', 'https://router.project-osrm.org/route/v1/driving/'];
const routeCache = store.get(RK) || {};
let lastAsk = 0, askChain = Promise.resolve();
const rKey = p => me.la.toFixed(2) + ',' + me.lo.toFixed(2) + '>' + p.pid;
function askRoad(p) {
  const key = rKey(p);
  if (routeCache[key]) return Promise.resolve(routeCache[key]);
  if (!navigator.onLine) return Promise.resolve(null);
  const from = [me.lo, me.la], to = [p.lo, p.la];
  askChain = askChain.then(async () => {
    if (routeCache[key]) return routeCache[key];
    const wait = 1100 - (Date.now() - lastAsk); if (wait > 0) await new Promise(r => setTimeout(r, wait));
    for (const base of OSRM) {
      lastAsk = Date.now();
      try {
        const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 9000);
        const r = await fetch(`${base}${from.join(',')};${to.join(',')}?overview=false&alternatives=false&steps=false`, { signal: ctl.signal });
        clearTimeout(t);
        if (!r.ok) continue;
        const j = await r.json();
        if (j.code !== 'Ok' || !j.routes || !j.routes[0]) return { none: 1 };
        const v = { km: j.routes[0].distance / 1000, s: j.routes[0].duration, t: Date.now() };
        routeCache[key] = v;
        const ks = Object.keys(routeCache); if (ks.length > 400) ks.sort((a, b) => routeCache[a].t - routeCache[b].t).slice(0, ks.length - 400).forEach(k => delete routeCache[k]);
        store.set(RK, routeCache);
        return v;
      } catch (e) { /* ลองเครื่องถัดไป */ }
    }
    return null;
  });
  return askChain;
}
function driveHtml(p, road) {
  const straight = `<p class="cd"><b>${fmtKm(p.d)} กม.</b> จาก${esc(meLabel())} <small>(เส้นตรง)</small></p>`;
  if (road && road.km) return straight +
    `<p class="cd">ตามถนน <b>${fmtKm(road.km)} กม.</b> · ขับราว <b>${fmtHM(road)}</b></p>` +
    `<p class="cdr">ตัวเลขน้อย = ถนนโล่ง · ตัวเลขมาก = รถเยอะ (ไม่รวมแวะพัก) · เวลาจริงตอนนี้ กด "นำทาง" เพื่อเปิด Google Maps</p>`;
  return straight + `<p class="cd">ขับราว <b>${fmtDrive(p.d)}</b> <small>(ประมาณจากเส้นตรง)</small></p>` +
    `<p class="cdr">${road === undefined ? 'กำลังถามระยะทางตามถนน…' : navigator.onLine ? 'ถามระยะทางตามถนนไม่สำเร็จ' : 'ไม่มีเน็ต จึงประมาณจากเส้นตรง'} · ระยะทางและเวลาจริง กด "นำทาง" เพื่อเปิด Google Maps</p>`;
}

// ---------- การ์ดรายละเอียด ----------
// จุดจากเพจมีรหัสสถานที่ของ Google (ftid) · จุดที่ผู้ใช้เพิ่ม/จุดส่วนตัวไม่มี → เปิดด้วยพิกัด
// ป้าย t: pid = gpid:รหัสสถานที่ Google → เปิดร้านนั้นตรง ๆ
const gmap = p => p.sT ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.n)}&query_place_id=${p.pid.slice(5)}` : p.by || p.sL || p.sO ? `https://www.google.com/maps/search/?api=1&query=${p.la},${p.lo}` : `https://www.google.com/maps?ftid=${encodeURIComponent(p.pid)}`;
const RV_KEYS = ['ไฟ', 'น้ำ', 'ห้องน้ำ', 'ที่ทิ้งน้ำเสีย', 'สัตว์เลี้ยงเข้าได้', 'ทางเข้า', 'ราคา']; // ต้องตรงกับ backend/Code.gs
const rvVal = (k, v) => k === 'ราคา' && /^\d+$/.test(v) ? (+v ? (+v).toLocaleString('th-TH') + ' บาท/คืน' : 'ฟรี') : v;
function rvHtml(p) {
  if (p.by === 'priv') return '';
  const ks = p.rv ? RV_KEYS.filter(k => p.rv[k]) : [];
  if (!ks.length) return `<section class="rv"><h3>ข้อมูลสำหรับรถบ้าน</h3><p>ยังไม่มีใครเติมไฟ น้ำ ห้องน้ำ ทางเข้า ราคา ของจุดนี้ <button type="button" class="lnk" data-fix="fill">ช่วยเติม</button></p></section>`;
  return `<section class="rv"><h3>ข้อมูลสำหรับรถบ้าน</h3><dl class="rvl">${ks.map(k => `<dt>${k}</dt><dd>${esc(rvVal(k, p.rv[k]))}</dd>`).join('')}</dl>` +
    `<p>ผู้ใช้ช่วยกันเติม${p.rt ? ' · ตรวจแล้ว ' + fmtDay(p.rt) : ''} <button type="button" class="lnk" data-fix="fill">เติม/แก้</button></p></section>`;
}
// การ์ดไม่โชว์ "ที่มา" ของจุดที่รวบรวมมา (เจ้าของสั่ง 9 ธ.ค. 2569 แชท 20: พิกัดร้านใส่เองใน Google Maps · ผู้รวบรวมไม่ใช่เจ้าของ)
// ไม่ใส่ชื่อผู้รวบรวมที่ไหนในแอป (เจ้าของสั่งเพิ่ม แชท 20) · เหลือเครดิตที่สัญญาบังคับในหน้า "เกี่ยวกับ": OpenStreetMap (ODbL) · พื้นแผนที่ · OSRM · Leaflet
// เหลือเฉพาะบรรทัดที่บอกสถานะจุด: จุดส่วนตัว (เห็นเฉพาะคนมีรหัส) · จุดที่ผู้ใช้ส่ง (วันที่ตรวจ)
function srcHtml(p) {
  if (p.by === 'priv') return '<p class="src">จุดส่วนตัวจากเจ้าของแอป · เห็นเฉพาะคนที่มีรหัส</p>';
  if (p.by === 'user') return `<p class="src">ที่มา: ผู้ใช้จอดดีส่งเข้ามา${p.t ? ' · ตรวจแล้ว ' + fmtDay(p.t) : ''}</p>`;
  return '';
}
// ประกาศปิดอุทยาน (แชท 36 · เจ้าของเลือก: ปิดทั้งอุทยาน + ปิดลาน/บ้านพัก) · data/close.json จาก tools/build-park-close.js
// ไม่มีไฟล์/โหลดไม่ได้ = การ์ดไม่มีช่องนี้ แอปใช้ได้ปกติ
let CLOSE = null;
fetch('data/close.json').then(r => r.ok ? r.json() : null).then(J => { CLOSE = J; if (J) render(); if (J && st.sel != null) select(st.sel, false, true); }).catch(() => { });
const todayStr = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
const WHOLE = /^ปิดทั้งอุทยาน|^ปิดอุทยาน/; // ปิดทั้งอุทยาน (ไม่ใช่ปิดแค่ลาน/บ้านพัก)
// หมุดวงแดง (เจ้าของเลือก แชท 38): เฉพาะอุทยานที่ปิดทั้งแห่ง "วันนี้" · หายเองเมื่อพ้นวันปิด · คำนวณใหม่วันละครั้ง
let shutDay = '', shutSet = new Set();
function shutNow(p) {
  if (!CLOSE || !p.pid) return false;
  const today = todayStr();
  if (today !== shutDay) {
    shutDay = today; shutSet = new Set();
    for (const [pid, ix] of Object.entries(CLOSE.P)) if (ix.some(i => { const [, what, , from, to] = CLOSE.L[i]; return WHOLE.test(what) && (!from || from <= today) && (!to || today <= to); })) shutSet.add(pid);
  }
  return shutSet.has(p.pid);
}
function closeHtml(p) {
  const ix = CLOSE && p.pid && CLOSE.P[p.pid]; if (!ix) return '';
  const today = todayStr();
  const it = ix.map(i => { const [park, what, when, from, to, src, url] = CLOSE.L[i];
    const now = (!from || from <= today) && (!to || today <= to), past = !!to && to < today;
    return { park, what, when, from, now, past, src, url }; })
    .sort((a, b) => (b.now - a.now) || (a.past - b.past) || String(a.from || '').localeCompare(String(b.from || '')));
  const li = x => `<li class="${x.now ? 'now' : x.past ? 'past' : ''}">${x.now ? '<b>ปิดอยู่ตอนนี้</b> ' : x.past ? '<small>ผ่านไปแล้ว</small> ' : ''}${esc(x.what)}<span class="when">${esc(x.when)}</span>` +
    (x.url ? ` <a href="${esc(x.url)}" target="_blank" rel="noopener">ข่าว</a>` : '') + '</li>';
  const srcs = [...new Set(it.map(x => CLOSE.src[x.src]))].join(' · ');
  // ปิดบางจุด (ไม่ใช่ทั้งอุทยาน) → บอกให้ดูว่าตรงกับที่จะไปไหม ไม่ให้เข้าใจว่าจุดนี้ปิดทั้งหมด
  const part = !it.some(x => x.now && WHOLE.test(x.what));
  return `<section class="pclose${it.some(x => x.now) ? ' isnow' : ''}"><h3>ประกาศปิดใน อช.${esc(it[0].park)}</h3>` +
    (part ? '<p class="part">ปิดเฉพาะจุดที่เขียนไว้ ดูว่าตรงกับที่คุณจะไปไหม</p>' : '') + `<ul>${it.map(li).join('')}</ul>` +
    `<p>ที่มา: ${esc(srcs)} · ช่วงปิดอาจเปลี่ยน โทรถามอุทยานก่อนไป</p></section>`;
}
const noteBy = p => p.by === 'priv' ? 'โน้ตจากเจ้าของแอป' : p.by === 'user' ? 'โน้ตจากผู้ส่ง' : ''; // โน้ตจากข้อมูลตั้งต้น ไม่ใส่ชื่อผู้รวบรวม
// travelmode=driving: ให้ Google คิดเส้นทางแบบรถยนต์เสมอ (ไม่ใส่ Google อาจเลือกมอเตอร์ไซค์ให้ เวลาจะเร็วเกินจริงสำหรับรถบ้าน)
const gnav = p => `https://www.google.com/maps/dir/?api=1&destination=${p.la},${p.lo}&travelmode=driving`;
function select(k, fly, keepScroll) {
  const p = byK.get(k); if (!p) return;
  st.sel = k;
  const card = $('#card'), sc = card.scrollTop, c = pc(p);
  card.className = 'card c-' + pk(p);
  const cached = routeCache[rKey(p)];
  const near = p.d < 0.3, priv = p.by === 'priv';
  card.innerHTML = `<div class="ch"><p class="cc">${ic(pk(p))}<span>${priv ? 'จุดส่วนตัว · ' : ''}${esc(catLine(p))}${priv ? ' · เห็นเฉพาะคนมีรหัส' : ''}</span></p>` +
    `<button type="button" class="x" data-close aria-label="ปิดการ์ด">${ic('close')}</button></div>` +
    `<h2>${esc(p.n)}</h2>` + (p.v ? `<p class="adm">${ic('place')}<span>${esc(admTxt(p.a, p.v))}</span></p>` : '') +
    (p.m ? `<p class="adm mc">${ic('sleep')}<span>PT Max Camp · ปั๊มใหญ่ จอดนอนได้</span></p>` : '') +
    (p.g ? `<p class="adm lpg">${ic('gas')}<span>มีแก๊ส LPG</span></p>` : '') +
    (p.c.includes('eat') && p.y ? `<p class="adm try">${ic('like')}<span>ร้านน่าลอง</span></p>` : '') +
    closeHtml(p) +
    `<div id="drive">${near ? `<p class="cd"><b>อยู่ใกล้คุณมาก</b> (ไม่ถึง 300 ม.)</p>` : driveHtml(p, cached || (navigator.onLine ? undefined : null))}</div>` +
    (p.no ? `<blockquote class="note"><p>${esc(p.no).replace(/\n+/g, '<br>')}</p>${noteBy(p) ? `<cite>${noteBy(p)}</cite>` : ''}</blockquote>` : '') +
    `<div class="acts"><a class="b go" href="${gnav(p)}" target="_blank" rel="noopener">${ic('nav')}<span>นำทาง</span></a>` +
    `<a class="b gg" href="${gmap(p)}" target="_blank" rel="noopener">${ic('ext')}<span>ดูบน Google</span></a>` +
    `<button type="button" class="b st" data-star="${p.k}" aria-pressed="${inTrip(p.k)}">${ic('star')}<span>${inTrip(p.k) ? 'อยู่ในทริปแล้ว' : 'เก็บเข้าทริป'}</span></button></div>` +
    rvHtml(p) + srcHtml(p) +
    (priv ? '' : `<p class="rep"><button type="button" class="lnk" data-fix="edit">แก้ข้อมูล</button> <button type="button" class="lnk" data-fix="closed">แจ้งว่าปิดแล้ว</button></p>`);
  card.hidden = false; document.body.classList.add('carded');
  if (keepScroll) card.scrollTop = sc; else card.scrollTop = 0;
  if (!near && !cached && navigator.onLine) askRoad(p).then(v => { if (st.sel === k && $('#drive')) $('#drive').innerHTML = driveHtml(p, v && v.km ? v : null); });
  const W = map.getSize().x, H = map.getSize().y;
  // จอแคบ: การ์ดอยู่ล่าง → ดันจุดขึ้นบน · จอกว้าง: การ์ดอยู่ซ้าย → ดันจุดไปขวา
  if (fly) flyTo(p.la, p.lo, Math.max(map.getZoom(), 15), W >= 900 ? 220 : 0, W >= 900 ? 0 : -Math.min(card.offsetHeight, H * 0.72) / 2);
  else draw();
}
function closeCard() { $('#card').hidden = true; st.sel = null; document.body.classList.remove('carded'); draw(); }
$('#card').addEventListener('click', e => {
  if (e.target.closest('[data-close]')) return closeCard();
  const s = e.target.closest('[data-star]');
  if (s) {
    const k = +s.dataset.star, p = byK.get(k);
    if (inTrip(k)) { removeFromTrip(p.pid); }
    else { trip.days[trip.days.length - 1].push(p.pid); saveTrip(); toast('เก็บเข้าทริป วันที่ ' + trip.days.length + ' แล้ว'); }
    select(k, false, true); renderTrip(); renderNear();
  }
  const f = e.target.closest('[data-fix]'); if (f) openFix(f.dataset.fix);
});

// ---------- ทริปของฉัน ----------
function removeFromTrip(pid) {
  undoTrip = JSON.parse(JSON.stringify(trip));
  trip.days = trip.days.map(d => d.filter(x => x !== pid));
  saveTrip(); toast('เอาออกจากทริปแล้ว', 'เอากลับคืน', () => { trip = undoTrip; undoTrip = null; saveTrip(); renderTrip(); renderNear(); if (st.sel != null) select(st.sel, false, true); });
}
function segDist(p, a, b) { // ระยะจากจุด p ถึงเส้นตรง a–b (กม.) และตำแหน่งตามแนว 0..1
  const k = Math.cos(a.la * Math.PI / 180), ax = a.lo * k, ay = a.la, bx = b.lo * k - ax, by = b.la - ay, px = p.lo * k - ax, py = p.la - ay;
  const L2 = bx * bx + by * by, t = L2 ? Math.max(0, Math.min(1, (px * bx + py * by) / L2)) : 0;
  return { d: Math.hypot(px - t * bx, py - t * by) * 111.2, t };
}
function navLinks(ks) {
  const ps = ks.map(k => byK.get(k)), out = [];
  for (let s = 0; s < ps.length - 1; s += 9) {
    const part = ps.slice(s, s + 10), ll = p => p.la + ',' + p.lo;
    out.push(`https://www.google.com/maps/dir/?api=1&origin=${ll(part[0])}&destination=${ll(part[part.length - 1])}` +
      (part.length > 2 ? '&waypoints=' + part.slice(1, -1).map(ll).join('%7C') : '') + '&travelmode=driving');
  }
  return out;
}
// แถวในทริป: ไม่โชว์ระยะจากฉัน (สับสนกับระยะระหว่างจุด) — โชว์ระยะจากจุดก่อนหน้าแทน
function tripRow(p) {
  return `<button type="button" class="row" data-id="${p.k}"><span class="ri c-${pk(p)}">${ic(pk(p))}</span>` +
    `<span class="rn"><b>${esc(p.n)}</b><small>${p.c.map(c => CAT[c].l).join(' · ')}${p.v ? ' · ' + esc(admTxt(p.a, p.v)) : ''}</small></span></button>`;
}
function renderTrip() {
  if (!PTS.length) return;
  const days = tripIds(), all = days.flat();
  let tot = 0;
  const html = days.map((d, di) => {
    let sum = 0;
    const items = d.map((k, j) => {
      const p = byK.get(k), prev = j ? byK.get(d[j - 1]) : null;
      const leg = prev ? km(prev.la, prev.lo, p.la, p.lo) : 0; sum += leg;
      return (prev ? `<li class="leg">ประมาณ ${fmtKm(leg)} กม. (เส้นตรง)</li>` : '') +
        `<li class="ts">${tripRow(p)}<span class="tc">` +
        `<button type="button" data-mv="up" data-d="${di}" data-k="${j}" aria-label="เลื่อนขึ้น" ${j || di ? '' : 'disabled'}>${ic('up')}</button>` +
        `<button type="button" data-mv="down" data-d="${di}" data-k="${j}" aria-label="เลื่อนลง" ${j < d.length - 1 || di < days.length - 1 ? '' : 'disabled'}>${ic('down')}</button>` +
        `<button type="button" data-mv="rm" data-d="${di}" data-k="${j}" aria-label="เอาออกจากทริป">${ic('close')}</button></span></li>`;
    }).join('');
    tot += sum;
    return `<section class="tday"><header><h3>วันที่ ${di + 1}</h3><p>${d.length} จุด${d.length > 1 ? ' · ประมาณ ' + fmtKm(sum) + ' กม.' : ''}</p>` +
      (days.length > 1 && !d.length ? `<button type="button" class="lnk" data-rmday="${di}">ลบวันนี้</button>` : '') + `</header>` +
      (d.length ? `<ol>${items}</ol>` : `<p class="empty">วันนี้ยังว่าง เปิดการ์ดจุดไหนก็ได้ แล้วกด "เก็บเข้าทริป"</p>`) + `</section>`;
  }).join('');
  const links = navLinks(all);
  let sug = '';
  if (all.length > 1) {
    const a = byK.get(all[0]), b = byK.get(all[all.length - 1]);
    const near = PTS.filter(p => p.c.includes('sleep') && !inTrip(p.k)).map(p => ({ p, ...segDist(p, a, b) }))
      .filter(o => o.d < 12).sort((x, y) => x.t - y.t).slice(0, 4);
    sug = `<section class="tsug"><h3>จุดนอนใกล้เส้นทาง</h3><p class="hint">ห่างจากแนวเส้นตรง${esc(a.n.slice(0, 18))}… ถึง${esc(b.n.slice(0, 18))}… ไม่เกิน 12 กม.</p>` +
      (near.length ? near.map(o => `<div class="sg">${tripRow(o.p)}<button type="button" class="b sm" data-add="${o.p.k}">${ic('plus')}<span>เพิ่ม</span></button></div>`).join('')
        : '<p class="empty">ไม่มีจุดนอนใกล้แนวเส้นทางนี้</p>') + `</section>`;
  }
  $('#tripSum').textContent = all.length ? `${all.length} จุด · ${days.length} วัน${all.length > 1 ? ` · ประมาณ ${fmtKm(tot)} กม.` : ""}` : 'ยังไม่มีจุดในทริป';
  $('#tripBody').innerHTML = html +
    `<div class="tact"><button type="button" class="b" data-addday>${ic('plus')}<span>เพิ่มวัน</span></button>` +
    links.map((u, k) => `<a class="b go" href="${u}" target="_blank" rel="noopener">${ic('nav')}<span>นำทางทั้งทริป${links.length > 1 ? ' ช่วง ' + (k + 1) : ''}</span></a>`).join('') + `</div>` +
    (links.length > 1 ? '<p class="hint">Google Maps รับได้ครั้งละ 10 จุด จึงแบ่งเป็นช่วง</p>' : '') +
    (all.length ? '<p class="hint">ระยะเป็นเส้นตรงโดยประมาณ ถนนจริงไกลกว่านี้ · ทริปเก็บในเครื่องนี้เท่านั้น</p>' : '') +
    // เตือนเก็บแผนที่ (เจ้าของขอ 8 ธ.ค.) — แอปเก็บพื้นแผนที่เฉพาะส่วนที่เคยเปิดดูตอนมีเน็ต โหลดล่วงหน้าทั้งเส้นทางไม่ได้ (กติกา Stadia)
    (all.length ? '<p class="tnote">' + ic('map') + '<span><b>ก่อนออกเดินทาง</b> เปิดดูแผนที่รอบจุดในทริปตอนมีเน็ต แอปจะเก็บแผนที่ส่วนนั้นไว้ใช้ตอนไม่มีสัญญาณ (หมุดและข้อมูลจุดใช้ได้เสมออยู่แล้ว)</span></p>' : '') + sug;
  routeL.setLatLngs(all.length > 1 ? all.map(k => { const p = byK.get(k); return [p.la, p.lo]; }) : []);
  draw();
}
$('#tripBody').addEventListener('click', e => {
  const mv = e.target.closest('[data-mv]');
  if (mv) {
    const di = +mv.dataset.d, j = +mv.dataset.k, days = trip.days;
    // ตำแหน่งในรายการที่เห็น อาจต่างจากที่เก็บ ถ้ามีจุดที่หายไปจากข้อมูล → ทำงานกับรายการที่กรองแล้ว
    days[di] = days[di].filter(pid => byPid.has(pid));
    const id = days[di][j];
    if (mv.dataset.mv === 'rm') { removeFromTrip(id); renderTrip(); renderNear(); return; }
    days[di].splice(j, 1);
    if (mv.dataset.mv === 'up') { if (j) days[di].splice(j - 1, 0, id); else days[di - 1].push(id); }
    if (mv.dataset.mv === 'down') { if (j < days[di].length) days[di].splice(j + 1, 0, id); else days[di + 1].unshift(id); }
    saveTrip(); renderTrip(); renderNear(); return;
  }
  const add = e.target.closest('[data-add]');
  if (add) { trip.days[trip.days.length - 1].push(byK.get(+add.dataset.add).pid); saveTrip(); renderTrip(); toast('เพิ่มเข้าวันสุดท้ายของทริปแล้ว'); return; }
  if (e.target.closest('[data-addday]')) { trip.days.push([]); saveTrip(); renderTrip(); return; }
  const rd = e.target.closest('[data-rmday]');
  if (rd) { trip.days.splice(+rd.dataset.rmday, 1); saveTrip(); renderTrip(); return; }
  const r = e.target.closest('.row');
  if (r) { setView('map'); select(+r.dataset.id, true); }
});

// ---------- แท็บ ----------
function setView(v) {
  st.view = v; document.body.dataset.view = v;
  document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-current', b.dataset.tab === v ? 'page' : 'false'));
  if (v !== 'map') results.hidden = true;
  if (v === 'map') requestAnimationFrame(() => map.invalidateSize());
}
document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => setView(b.dataset.tab)));

// ---------- แผ่นเลื่อนขึ้น ----------
const scrim = $('#scrim');
let lastFocus = null;
function openSheet(id) {
  document.querySelectorAll('.sheet').forEach(s => { s.hidden = s.id !== id; });
  scrim.hidden = false; lastFocus = document.activeElement;
  if (id === 'ai') aiUpdate();
  if (id === 'key') { renderKey(); refreshKey(true); } // เปิดแผ่นรหัส = ถามตารางทันที (เจ้าของเพิ่ง ลบ/แก้ จุดส่วนตัวในตาราง)
  const h = $('#' + id).querySelector('h2'); if (h) h.focus();
}
function closeSheet() {
  document.querySelectorAll('.sheet').forEach(s => { s.hidden = true; });
  scrim.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus();
}
scrim.onclick = closeSheet;
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!scrim.hidden) closeSheet(); else if (st.sel !== null) closeCard(); else if (fsOn) fsQ ? fsSearch(false) : fsOpen ? fsMenu(false) : setFs(false); } });

// ---------- เต็มจอ (เจ้าของเลือกแบบ A แชท 32) ----------
// ซ่อนแถบบน (ค้นหา · หมวด · ประเภท) + แถบล่าง (แท็บ) → แผนที่เต็มจอ · คอม/Android ซ่อนแถบเบราว์เซอร์ด้วย (iPhone Safari ไม่ยอม → ซ่อนได้แค่แถบของแอป)
// มุมซ้ายบนมีป้ายหมวด กดแล้วแถบหมวด/ประเภทโผล่ทับแผนที่ · เลือกประเภทแล้วพับเก็บเอง (ยกเว้นปุ่มน่าลองที่ต้องกดคู่กับประเภท)
const appEl = document.querySelector('.app'), fsBtn = $('#fs'), fsPill = $('#fsPill');
const FS_IN = '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>', FS_OUT = '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/>';
let fsOpen = false;
function fsBtnUpd() {
  fsBtn.innerHTML = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${fsOn ? FS_OUT : FS_IN}</svg>`;
  fsBtn.setAttribute('aria-pressed', fsOn); fsBtn.setAttribute('aria-label', fsOn ? 'ออกจากเต็มจอ' : 'เต็มจอ');
}
// ค้นหาตอนเต็มจอ (เจ้าของเลือกแบบ ก แชท 37): ปุ่มแว่นขยายมุมซ้ายบน → ช่องค้นหาเดิมโผล่ทับแผนที่ · เลือกผลแล้วเก็บเอง
const fsFind = $('#fsFind');
let fsQ = false;
function fsSearch(open) {
  fsQ = open; appEl.classList.toggle('fsq', open);
  if (open) {
    if (fsOpen) fsMenu(false);
    q.focus();
    if (q.value.trim() && !st.place) doSearch(); // คำที่ค้างอยู่ → โชว์ผลเดิมต่อ
  } else { results.hidden = true; if (document.activeElement === q) q.blur(); if (fsOn) fsFind.focus(); }
}
function fsMenu(open) {
  if (open && fsQ) fsSearch(false);
  fsOpen = open; appEl.classList.toggle('fsopen', open); fsPill.setAttribute('aria-expanded', open);
  if (open) { const b = $('#chips [aria-pressed=true]'); if (b) b.focus(); } else if (fsOn) fsPill.focus();
}
function setFs(on) {
  if (!on && fsQ) fsSearch(false);
  fsOn = on; appEl.classList.toggle('fs', on); fsPill.hidden = !on; fsFind.hidden = !on; fsMenu(false); fsBtnUpd();
  if (on) {
    setView('map'); results.hidden = true;
    const d = document.documentElement; // เต็มจอจริงของเบราว์เซอร์ (ถ้าเครื่องยอม) · ไม่ยอมก็ใช้แบบซ่อนแถบอย่างเดียว
    if (d.requestFullscreen && !document.fullscreenElement) d.requestFullscreen({ navigationUI: 'hide' }).catch(() => { });
  } else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => { });
  requestAnimationFrame(() => { map.invalidateSize(); draw(); });
}
function fsPillUpd(n) {
  const c = oneCat();
  let t = c ? CAT[c].t : 'ทุกหมวด';
  if (c && st.sub !== 'all') t += ' · ' + subName(c, st.sub);
  if (c === 'eat' && st.tr) t += ' · น่าลอง';
  if (st.place) t += ' · ' + st.place.name;
  fsPill.className = 'fspill' + (c ? ' c-' + c : '');
  fsPill.innerHTML = `${ic(c || 'map')}<span>${esc(t)}</span><b>${n.toLocaleString('th-TH')}</b>${ic('down', 'i dn')}`;
  fsPill.setAttribute('aria-label', `แผนที่แสดง ${t} ${n} จุด · กดเพื่อเลือกหมวดและประเภท`);
}
fsBtn.addEventListener('click', () => setFs(!fsOn));
fsPill.addEventListener('click', () => fsMenu(true));
fsFind.addEventListener('click', () => fsSearch(!fsQ));
$('#fsqX').addEventListener('click', () => fsSearch(false));
$('#fsDone').addEventListener('click', () => fsMenu(false));
$('#sub').addEventListener('click', e => { const b = e.target.closest('[data-sub]'); if (fsOn && b && b.dataset.sub !== 'try') fsMenu(false); });
map.on('click', () => { if (fsOpen) fsMenu(false); if (fsQ) fsSearch(false); });
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && fsOn) setFs(false); }); // กด Esc / ปุ่มย้อนกลับของเบราว์เซอร์ = ออกจากเต็มจอทั้งหมด
fsBtnUpd();
document.addEventListener('click', e => {
  if (e.target.closest('.sheet [data-x]')) return closeSheet();
  if (e.target.closest('[data-addpt]')) return openAdd(false);
  const o = e.target.closest('[data-open]'); if (o) openSheet(o.dataset.open);
});
const head = (t, sub) => `<div class="sh"><h2 tabindex="-1">${t}</h2><button type="button" class="x" data-x aria-label="ปิด">${ic('close')}</button></div>${sub ? `<p class="shsub">${sub}</p>` : ''}`;

// ถาม AI: ส่งชื่อพื้นที่ (อ./จ.) เป็นค่าเริ่มต้น · พิกัดละเอียดแนบเมื่อผู้ใช้เลือกเอง
const PRESET = ['คืนนี้จอดนอนที่ไหนดี', 'มีที่เที่ยวใกล้ ๆ ที่รถบ้านเข้าได้ไหม', 'แวะกินอะไรดีระหว่างทาง'];
$('#ai').innerHTML = head('ถาม AI', 'แอปเตรียมคำถามพร้อมรายชื่อจุดใกล้คุณให้ แล้วส่งไปถามใน AI ที่คุณใช้อยู่') +
  `<div class="pre">${PRESET.map(p => `<button type="button" class="chip2">${p}</button>`).join('')}</div>` +
  `<label for="aiq">อยากถามอะไร</label><textarea id="aiq" rows="2">${PRESET[0]}</textarea>` +
  `<label class="ck"><input type="checkbox" id="aill"> แนบพิกัดละเอียดของฉันไปด้วย (ปกติส่งแค่ชื่ออำเภอ/จังหวัด)</label>` +
  `<details><summary>ดูข้อความที่จะส่ง</summary><pre id="aiprev"></pre></details>` +
  `<div class="acts"><button type="button" class="b go" id="aicopy">${ic('copy')}<span>คัดลอกคำถาม</span></button>` +
  `<a class="b" id="aigpt" target="_blank" rel="noopener">${ic('ext')}<span>เปิด ChatGPT</span></a>` +
  `<a class="b" href="https://gemini.google.com/app" target="_blank" rel="noopener">${ic('ext')}<span>เปิด Gemini</span></a></div>` +
  `<p class="hint">Gemini ยังรับคำถามจากลิงก์ไม่ได้ ให้กดคัดลอกก่อน แล้ววางในช่องแชท</p>` +
  `<button type="button" class="keyrow" data-key>${ic('key')}<span><b>รหัสของฉัน</b><small>คนที่ได้รหัสจากเจ้าของแอป เห็นจุดส่วนตัว · ถาม AI ในแอปได้เลย (รุ่นถัดไป)</small></span></button>`;
function aiText() {
  if (!PTS.length) return '';
  // จุดส่วนตัว (เช่น บ้านเพื่อน) ไม่ส่งออกไปให้ AI ภายนอก
  const near = visible().filter(p => p.by !== 'priv').sort((a, b) => a.d - b.d).slice(0, 12);
  const area = meShort() || (near[0] && near[0].v ? admTxt(near[0].a, near[0].v) : 'ประเทศไทย');
  const ll = $('#aill').checked ? ` (พิกัด ${me.la.toFixed(5)}, ${me.lo.toFixed(5)})` : '';
  return `ฉันเดินทางด้วยรถบ้าน/คาร์แคมป์ ตอนนี้อยู่แถว${area}${ll}\n` +
    `คำถาม: ${$('#aiq').value.trim() || PRESET[0]}\n\nจุดใกล้ฉันจากแอปจอดดี:\n` +
    near.map((p, k) => `${k + 1}. ${p.n} — ${p.c.map(c => CAT[c].l).join('/')}${p.v ? ' · ' + admTxt(p.a, p.v) : ''} · ${fmtKm(p.d)} กม.`).join('\n') +
    `\n\nช่วยตอบเป็นภาษาไทย สั้น ๆ และบอกข้อควรระวังสำหรับรถบ้าน`;
}
function aiUpdate() { const t = aiText(); $('#aiprev').textContent = t; $('#aigpt').href = 'https://chatgpt.com/?q=' + encodeURIComponent(t); }
$('#ai').addEventListener('click', e => {
  const c = e.target.closest('.chip2'); if (c) { $('#aiq').value = c.textContent; aiUpdate(); }
  if (e.target.closest('#aicopy')) {
    aiUpdate();
    Promise.resolve().then(() => navigator.clipboard.writeText(aiText())).then(() => toast('คัดลอกแล้ว วางในแชท AI ได้เลย'), () => toast('คัดลอกไม่ได้ เปิด "ดูข้อความที่จะส่ง" แล้วคัดลอกเอง'));
  }
  if (e.target.closest('[data-key]')) openSheet('key');
});
$('#ai').addEventListener('input', aiUpdate);
$('#ai').addEventListener('change', aiUpdate);

// ---------- ตัวรับข้อมูล: ตาราง Google Sheets "จอดดี ข้อมูล" ผ่าน Apps Script (backend/Code.gs) ----------
// GET ?a=pub = ข้อมูลที่เจ้าของอนุมัติแล้ว (ทุกคนเห็น) · POST {a:'me'} ตรวจรหัส + ส่งจุดส่วนตัว · POST {a:'send'} รับฟอร์ม
// รหัสส่งในเนื้อข้อความ ไม่อยู่ในลิงก์ · ผลทั้งหมดเก็บไว้ในเครื่อง ใช้ตอนไม่มีเน็ตได้
const API_URL = 'https://script.google.com/macros/s/AKfycbx4Es2jdvZw3TiiC8XgvZmN0h-QI2IFCguXZrfECIkCR96pUue4V40cc8Vif8MEHWbtYg/exec';
// ทดสอบในเครื่อง: ตั้ง localStorage jd_api_test = ลิงก์ตัวรับข้อมูลจำลอง (tools/gas-local.js) — ใช้ได้เฉพาะ 127.0.0.1/localhost
const API = (/^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(location.href) && localStorage.getItem('jd_api_test')) || API_URL;
const PK = 'jd_pub_v1', KK = 'jd_key_v1', KGONE = 'jd_key_gone_v1', NICK = 'jd_nick';
const OV = { pub: store.get(PK), key: store.get(KK) };
const isOwner = () => !!(OV.key && OV.key.role === 'owner');
const ymdDate = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
const fmtDay = s => ymdDate(s).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
const daysLeft = s => { const t = new Date(); t.setHours(0, 0, 0, 0); return Math.round((ymdDate(s) - t) / 864e5); };
async function api(body) {
  if (!API) throw new Error('noapi');
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 25000); // Apps Script ตื่นช้าได้หลายวินาที
  try {
    // ส่งเป็นข้อความธรรมดา (text/plain) → เบราว์เซอร์ส่งได้เลย ไม่ต้องขออนุญาตข้ามเว็บก่อน (Apps Script ตอบขั้นนั้นไม่ได้)
    const r = body ? await fetch(API, { method: 'POST', body: JSON.stringify(body), signal: ctl.signal })
      : await fetch(API + '?a=pub', { signal: ctl.signal });
    if (!r.ok) throw new Error('http ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}
function busy(btn, txt) {
  if (txt) { btn.dataset.t = btn.innerHTML; btn.disabled = true; btn.innerHTML = `<span>${txt}</span>`; }
  else if (btn.dataset.t) { btn.disabled = false; btn.innerHTML = btn.dataset.t; }
}

// ปั๊ม PT ที่คนส่งเข้ามา: ชื่อหรือโน้ตบอกแก๊ส (แก๊ส/LPG) = ติดป้าย LPG (เจ้าของบอก 9 ธ.ค. แชท 16) · ไม่ดูคำอังกฤษ "Gas" เพราะ Google ตั้งชื่อปั๊มน้ำมันว่า "PT Gas Station" เยอะ · "ไม่มีแก๊ส" ไม่ติด
const hasGas = s => /lpg|แอลพีจี|แก๊ส|แก็ส|ก๊าซ/i.test(s) && !/ไม่มี\s*(ปั[๊้]ม)?\s*(แก๊ส|แก็ส|ก๊าซ|lpg|แอลพีจี)/i.test(s);
// รวมข้อมูล: จุดตั้งต้น + ที่อนุมัติแล้ว (จุดใหม่ / เติม / แก้ / ปิด) + จุดส่วนตัว → PTS ใหม่ แล้ววาดทุกหน้าใหม่
function rebuild() {
  const pub = OV.pub || {}, key = OV.key, closed = new Set(pub.closed || []), fix = new Map();
  for (const f of pub.fix || []) { // เรียงตามเวลาในตาราง → อันหลังทับอันก่อน
    const o = fix.get(f.id) || {};
    if (f.rv && Object.keys(f.rv).length) { o.rv = Object.assign(o.rv || {}, f.rv); o.rt = f.t; }
    if (f.n) o.n = f.n;
    if (f.la != null && f.lo != null) { o.la = f.la; o.lo = f.lo; o.moved = 1; }
    if (f.c && RAW_CATS.includes(f.c)) o.c = [f.c];
    fix.set(f.id, o);
  }
  const list = BASE.slice();
  for (const a of pub.add || []) if (RAW_CATS.includes(a.c)) list.push({ pid: a.id, n: a.n, la: a.la, lo: a.lo, c: [a.c], a: '', v: '', no: a.no || '', by: 'user', t: a.t, rv: a.rv && Object.keys(a.rv).length ? a.rv : null, rt: a.t, g: a.c === 'pt' && hasGas(a.n + ' ' + (a.no || '')) ? 1 : 0 });
  if (key && key.priv) for (const x of key.priv) list.push({ pid: 'pv-' + x.id, n: x.n, la: x.la, lo: x.lo, c: [RAW_CATS.includes(x.c) ? x.c : 'sleep'], a: '', v: '', no: x.no || '', by: 'priv' });
  const selPid = st.sel != null && byK.get(st.sel) ? byK.get(st.sel).pid : null;
  PTS = list.filter(b => !closed.has(b.pid)).map((b, k) => {
    const f = fix.get(b.pid), p = Object.assign({}, b, f || {}, { k, d: 0 });
    if (f && f.rv && b.rv) p.rv = Object.assign({}, b.rv, f.rv);
    if (GEO && (!p.v || p.moved)) { const d = whereIs(p.la, p.lo); p.a = d ? d.amp : ''; p.v = d ? d.pro : ''; }
    p.nl = p.n.toLowerCase();
    // หมวดเดิม (5 หมวด) → หมวดหลัก 4 ปุ่ม: sleep หรือ free = ที่นอน · p.fr = มาจากลิสต์ฟรี (ปุ่มย่อย จอดฟรี/ปั๊ม)
    p.raw = p.c; p.fr = p.c.includes('free');
    p.c = CATS.filter(c => p.raw.includes(c) || (c === 'sleep' && p.fr));
    if (p.tg == null) p.tg = jdSubTags(p.n + ' ' + p.no); // จุดจากตาราง/จุดส่วนตัว: จัดปุ่มย่อยจากชื่อ + โน้ต
    p.sk = {}; for (const c of p.c) p.sk[c] = subKeys(p, c);
    return p;
  });
  byK = new Map(PTS.map(p => [p.k, p])); byPid = new Map(PTS.map(p => [p.pid, p]));
  const pubPts = PTS.filter(p => p.by !== 'priv');
  TOTAL = pubPts.length; CNT = {};
  for (const p of pubPts) for (const c of p.c) CNT[c] = (CNT[c] || 0) + 1;
  for (const m of markers.values()) m.remove();
  markers.clear();
  recalc(true);
  st.sel = selPid && byPid.has(selPid) ? byPid.get(selPid).k : null;
  renderChips(); renderNear(); renderTrip(); renderAbout(); aiUpdate();
  if (st.sel != null) select(st.sel, false, true); else if (!$('#card').hidden) closeCard();
  draw();
}

// ข้อมูลที่อนุมัติแล้ว: ถามใหม่เมื่อเปิดแอป/กลับมามีเน็ต (ไม่เกินทุก 2 นาที) · ไม่มีเน็ต = ใช้ชุดที่เก็บไว้
let pubBusy = false;
async function syncPub(force) {
  if (!API || !navigator.onLine || pubBusy) return;
  if (!force && OV.pub && Date.now() - (OV.pub.got || 0) < 120e3) return;
  pubBusy = true;
  try {
    const j = await api(null);
    if (!j || !j.ok) return;
    const sig = o => JSON.stringify(o ? [o.add, o.fix, o.closed] : null), changed = sig(j) !== sig(OV.pub);
    j.got = Date.now(); OV.pub = j; store.set(PK, j);
    if (changed && BASE.length) rebuild();
  } catch (e) { /* ไม่มีเน็ต/ระบบช้า → ใช้ของในเครื่องต่อ */ } finally { pubBusy = false; }
}

// ---------- รหัสของฉัน ----------
// เก็บในเครื่อง: { code, who, until, role, priv, t } · เช็กใหม่ทุกครั้งที่มีเน็ต (ไม่เกินทุก 2 นาที)
// รหัสหมดอายุ/ถูกลบจากตาราง → ลบจุดส่วนตัวออกจากเครื่องนี้ทันทีที่เช็กได้
const normCode = s => { let v = s.toUpperCase().replace(/\s+/g, ''); if (/^[A-Z0-9]{8}$|^[A-Z0-9]{12}$/.test(v)) v = v.match(/.{4}/g).join('-'); return v; };
async function checkKey(code, manual) {
  if (!API) return { r: 'noapi' };
  if (!navigator.onLine) return { r: 'net' };
  let j;
  try { j = await api({ a: 'me', code }); } catch (e) { return { r: 'net' }; }
  if (j && j.ok) {
    OV.key = { code, who: j.who || '', until: j.until || '', role: j.role === 'owner' ? 'owner' : 'view', priv: Array.isArray(j.priv) ? j.priv : [], t: Date.now(),
      wait: Math.max(0, j.wait | 0), sheet: /^https:\/\/docs\.google\.com\//.test(j.sheet || '') ? j.sheet : '' }; // wait/sheet: ตารางส่งมาเฉพาะรหัสเจ้าของ
    store.set(KK, OV.key); store.set(KGONE, null);
    rebuild();
    return { r: 'ok' };
  }
  const why = j && ['bad', 'expired', 'busy'].includes(j.why) ? j.why : 'net';
  if (!manual && (why === 'bad' || why === 'expired')) dropKey(why, j.until);
  return { r: why, until: j && j.until };
}
function dropKey(why, until) {
  store.set(KGONE, { code: OV.key ? OV.key.code : '', why, until: until || '' });
  OV.key = null; store.set(KK, null);
  rebuild(); renderKey();
  toast(why === 'expired' ? 'รหัสหมดอายุแล้ว ลบจุดส่วนตัวออกจากเครื่องนี้แล้ว' : 'รหัสใช้ไม่ได้แล้ว ลบจุดส่วนตัวออกจากเครื่องนี้แล้ว');
}
let keyBusy = false;
async function refreshKey(force) {
  if (!OV.key || keyBusy || (!force && Date.now() - (OV.key.t || 0) < 120e3)) return;
  keyBusy = true;
  try {
    const r = await checkKey(OV.key.code, false);
    if (r.r === 'ok') { if (!$('#key').hidden) renderKey(); else ownerWait(); }
  } finally { keyBusy = false; }
}
// เจ้าของ: มีรายการ "รอ" ในตาราง (คนอื่นส่งเข้ามา) → บอกครั้งเดียว บอกใหม่เมื่อจำนวนเพิ่ม (เจ้าของเลือก แชท 40 · คู่กับอีเมลเตือนใน Code.gs)
let waitShown = 0;
function ownerWait() {
  const k = OV.key;
  if (!k || k.role !== 'owner' || !k.wait) { waitShown = 0; return; }
  if (k.wait <= waitShown) return;
  waitShown = k.wait;
  toast(`มี ${k.wait} รายการรอคุณตรวจในตาราง`, k.sheet ? 'เปิดตาราง' : '', () => open(k.sheet, '_blank', 'noopener'));
}
function renderKey() {
  const k = OV.key, gone = store.get(KGONE);
  let box = '';
  if (k) {
    const left = k.until ? daysLeft(k.until) : null, ps = PTS.filter(p => p.by === 'priv');
    box = `<div class="kok"><p class="kh">${ic('ok')}<span>ใช้รหัสนี้อยู่</span></p><dl class="kv">` +
      `<dt>รหัส</dt><dd>${esc(k.code)}</dd><dt>รหัสของ</dt><dd>${esc(k.who)}</dd>` +
      `<dt>ใช้ได้ถึง</dt><dd>${k.until ? fmtDay(k.until) + ` <small>(${left > 0 ? 'อีก ' + left + ' วัน' : 'วันสุดท้าย'})</small>` : 'ไม่หมดอายุ'}</dd>` +
      `<dt>เปิดให้เห็น</dt><dd>จุดส่วนตัว ${ps.length} จุด</dd>` +
      (k.role === 'owner' ? `<dt>สิทธิ์</dt><dd>เจ้าของแอป · เพิ่มจุดขึ้นแอปทันที</dd>` +
        `<dt>รอตรวจ</dt><dd>${k.wait ? k.wait + ' รายการ' : 'ไม่มี'}${k.sheet ? ` <a class="lnk" href="${esc(k.sheet)}" target="_blank" rel="noopener">เปิดตาราง</a>` : ''}</dd>` : '') + `</dl>` +
      (ps.length ? `<ul class="kp">${ps.map(p => `<li><button type="button" class="lnk" data-go="${p.k}">${esc(p.n)}</button><small>${p.v ? esc(admTxt(p.a, p.v)) : ''}</small></li>`).join('')}</ul>` : '') + `</div>`;
  } else if (gone) {
    box = `<div class="kgone"><b>รหัส ${esc(gone.code || '')} ${gone.why === 'expired' ? 'หมดอายุแล้ว' + (gone.until ? ' (' + fmtDay(gone.until) + ')' : '') : 'ใช้ไม่ได้แล้ว'}</b>` +
      `<span>ลบจุดส่วนตัวออกจากเครื่องนี้แล้ว ถ้าต้องใช้ต่อ ขอรหัสใหม่จากเจ้าของแอป</span></div>`;
  }
  $('#key').innerHTML = head('รหัสของฉัน', k ? '' : 'ใส่รหัสที่ได้จากเจ้าของแอปครั้งเดียว แอปจำไว้ แล้วจะเห็นจุดส่วนตัวบนแผนที่ (หมุดกุญแจทอง)') + box +
    `<form id="keyf" novalidate><label for="kc">${k ? 'เปลี่ยนเป็นรหัสอื่น' : 'รหัส'}</label>` +
    `<input id="kc" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="เช่น ABCD-1234">` +
    `<p class="err" id="kerr" hidden></p><button class="b go" type="submit">${ic('key')}<span>ใช้รหัสนี้</span></button></form>` +
    (k ? `<button type="button" class="b kout" id="kout">${ic('close')}<span>เอารหัสออกจากเครื่องนี้</span></button>` : '') +
    `<p class="hint">รหัสส่งไปตรวจที่ระบบของเจ้าของแอปเท่านั้น · จุดส่วนตัวเก็บในเครื่องนี้ ใช้ได้แม้ไม่มีเน็ต · ถาม AI ในแอปด้วยรหัส จะเปิดในรุ่นถัดไป</p>`;
}
$('#key').addEventListener('submit', async e => {
  e.preventDefault();
  const err = $('#kerr'), btn = e.target.querySelector('[type=submit]'), v = normCode($('#kc').value.trim());
  const say = m => { err.hidden = false; err.textContent = m; };
  if (!v) return say('ยังไม่ได้ใส่รหัส ใส่รหัสที่ได้จากเจ้าของแอป');
  if (v.replace(/-/g, '').length < 6) return say('รหัสสั้นเกินไป ต้องมีอย่างน้อย 6 ตัวอักษร');
  if (!API) return say('ระบบตรวจรหัสยังไม่เปิด ลองใหม่ภายหลัง');
  if (!navigator.onLine) return say('ไม่มีเน็ต ต้องมีเน็ตตอนใส่รหัสครั้งแรก');
  err.hidden = true; busy(btn, 'กำลังตรวจรหัส…');
  const r = await checkKey(v, true);
  busy(btn);
  if (r.r === 'ok') { renderKey(); $('#key h2').focus(); return toast(`ใช้รหัสได้ · เห็นจุดส่วนตัว ${OV.key.priv.length} จุด`); }
  say(r.r === 'bad' ? 'ไม่พบรหัสนี้ ตรวจตัวอักษรอีกครั้ง (พิมพ์เล็กหรือใหญ่ก็ได้)'
    : r.r === 'expired' ? `รหัสนี้หมดอายุแล้ว${r.until ? ' (' + fmtDay(r.until) + ')' : ''} ขอรหัสใหม่จากเจ้าของแอป`
      : r.r === 'busy' ? 'มีการลองรหัสผิดหลายครั้งเกินไป รอ 10 นาทีแล้วลองใหม่'
        : 'ติดต่อระบบไม่ได้ ลองใหม่อีกครั้ง');
});
$('#key').addEventListener('click', e => {
  const g = e.target.closest('[data-go]');
  if (g) { closeSheet(); setView('map'); return select(+g.dataset.go, true); }
  if (e.target.closest('#kout')) {
    const old = OV.key;
    OV.key = null; store.set(KK, null); rebuild(); renderKey(); $('#key h2').focus();
    toast('เอารหัสออกแล้ว · จุดส่วนตัวหายจากเครื่องนี้', 'เอากลับคืน', () => { OV.key = old; store.set(KK, old); rebuild(); if (!$('#key').hidden) renderKey(); });
  }
});

// ส่งฟอร์มเข้าตาราง · คืนผลเมื่อสำเร็จ ไม่สำเร็จ = เขียนเหตุผลในช่อง err แล้วคืน null (ข้อมูลที่กรอกยังอยู่ในแผ่น)
async function send(q, btn, err) {
  const say = m => { err.hidden = false; err.textContent = m; return null; };
  err.hidden = true;
  if (!API) return say('ระบบรับข้อมูลยังไม่เปิด ลองใหม่ภายหลัง');
  if (!navigator.onLine) return say('ไม่มีเน็ต ส่งตอนนี้ไม่ได้ ข้อมูลที่กรอกยังอยู่ ลองส่งใหม่เมื่อมีสัญญาณ');
  const body = Object.assign({ a: 'send' }, q);
  if (isOwner()) body.code = OV.key.code; // รหัสส่งเฉพาะของเจ้าของ (ขึ้นทันที) · รหัสดูอย่างเดียวไม่ต้องส่ง
  if (q.nick) store.set(NICK, q.nick);
  busy(btn, 'กำลังส่ง…');
  let j = null;
  try { j = await api(body); } catch (x) { j = null; }
  busy(btn);
  if (j && j.ok) return j;
  return say(!j ? 'ส่งไม่สำเร็จ ติดต่อระบบไม่ได้ ลองใหม่อีกครั้ง' : j.why === 'fields' ? 'ข้อมูลไม่ครบหรือไม่ถูกต้อง ตรวจชื่อ ตำแหน่ง และหมวดอีกครั้ง' : 'ส่งไม่สำเร็จ ลองใหม่อีกครั้ง');
}
const hpInput = id => `<input class="vh" id="${id}" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">`; // ช่องดักบอท คนไม่เห็น
const nickInput = id => `<label for="${id}">ชื่อเล่น (ไม่ใส่ก็ได้)</label><input id="${id}" autocomplete="nickname" maxlength="40" value="${esc(store.get(NICK) || '')}">`;

// ---------- เติม / แก้ / แจ้งปิด ----------
let fixP = null, fixMode = '';
function openFix(mode) {
  const p = byK.get(st.sel); if (!p) return;
  fixP = p; fixMode = mode;
  const own = isOwner(), rv = p.rv || {};
  const title = { fill: 'เติมข้อมูลรถบ้าน', edit: 'แก้ข้อมูลจุดนี้', closed: 'แจ้งว่าปิดแล้ว' }[mode];
  const yn = (id, l) => `<fieldset class="yn"><legend>${l}</legend>${['มี', 'ไม่มี', 'ไม่แน่ใจ'].map(o => `<label><input type="radio" name="${id}" value="${o}" ${(rv[l] || 'ไม่แน่ใจ') === o ? 'checked' : ''}><span>${o}</span></label>`).join('')}</fieldset>`;
  const ways = ['ลาดยาง/ปูน ไม่ชัน', 'ลาดยาง/ปูน ชัน', 'ดิน ไม่ชัน', 'ดิน ชัน'];
  const btnTxt = !own ? 'ส่งให้เจ้าของแอปตรวจ' : mode === 'edit' ? 'ส่งเข้าตาราง' : mode === 'closed' ? 'ซ่อนจุดนี้จากแอป' : 'บันทึก ขึ้นแอปเลย';
  $('#fix').innerHTML = head(title, esc(p.n)) +
    (own && mode !== 'edit' ? `<p class="owner">${ic('key')}<span>โหมดเจ้าของ · บันทึกแล้วขึ้นแอปทันที ไม่ต้องอนุมัติ</span></p>` : '') +
    `<form id="fixf" novalidate>` +
    (mode === 'fill' ? yn('f1', 'ไฟ') + yn('f2', 'น้ำ') + yn('f3', 'ห้องน้ำ') + yn('f4', 'ที่ทิ้งน้ำเสีย') + yn('f5', 'สัตว์เลี้ยงเข้าได้') +
      `<label for="f6">ทางเข้า</label><select id="f6"><option value="">ไม่แน่ใจ</option>${ways.map(w => `<option ${rv['ทางเข้า'] === w ? 'selected' : ''}>${w}</option>`).join('')}</select>` +
      `<label for="f7">ราคา (บาทต่อคืน · ฟรีใส่ 0)</label><input id="f7" inputmode="numeric" placeholder="เช่น 100" value="${esc(rv['ราคา'] || '')}">` : '') +
    (mode !== 'fill' ? `<label for="f8">${mode === 'closed' ? 'รู้ได้อย่างไรว่าปิด' : 'อะไรไม่ถูกต้อง ควรแก้เป็นอะไร'}</label><textarea id="f8" rows="3" maxlength="500"></textarea>` : '') +
    (own ? '' : nickInput('f9')) + hpInput('fhp') +
    `<p class="err" id="ferr" hidden></p><button class="b go" type="submit">${ic(own && mode !== 'edit' ? 'ok' : 'send')}<span>${btnTxt}</span></button></form>` +
    `<p class="hint">${!own ? 'ข้อมูลจะขึ้นแอปหลังเจ้าของแอปตรวจแล้ว · ไม่ต้องสมัครสมาชิก'
      : mode === 'edit' ? 'เจ้าของ: เรื่องนี้ไปอยู่แท็บ "ส่งเข้ามา" สถานะ "รอ" — แก้ชื่อ/ตำแหน่ง/หมวดในแถวนั้นของตาราง แล้วเปลี่ยนสถานะเป็น "อนุมัติ"'
        : mode === 'closed' ? 'จุดนี้จะหายจากแอปของทุกคน · เอากลับคืนได้ในตาราง (เปลี่ยนสถานะแถวนั้นเป็น "ไม่อนุมัติ")' : 'ขึ้นแอปของทุกคนทันที'}</p>`;
  openSheet('fix');
}
$('#fix').addEventListener('submit', async e => {
  e.preventDefault();
  const p = fixP, mode = fixMode, err = $('#ferr'), price = $('#f7'), why = $('#f8');
  const say = m => { err.hidden = false; err.textContent = m; };
  const rv = {};
  if (mode === 'fill') {
    ['ไฟ', 'น้ำ', 'ห้องน้ำ', 'ที่ทิ้งน้ำเสีย', 'สัตว์เลี้ยงเข้าได้'].forEach((l, i) => { const o = $(`#fixf input[name=f${i + 1}]:checked`); if (o && o.value !== 'ไม่แน่ใจ') rv[l] = o.value; });
    if ($('#f6').value) rv['ทางเข้า'] = $('#f6').value;
    if (price.value.trim()) rv['ราคา'] = price.value.trim();
  }
  if (price && price.value.trim() && !/^\d{1,5}$/.test(price.value.trim())) return say('ราคาใส่เป็นตัวเลขบาท เช่น 100 หรือ 0 ถ้าฟรี');
  if (mode === 'fill' && !Object.keys(rv).length) return say('ยังไม่ได้เลือกอะไร เลือกอย่างน้อย 1 ข้อ (ข้อที่ไม่รู้ปล่อยเป็น "ไม่แน่ใจ" ได้)');
  if (why && why.value.trim().length < 5) return say('เล่าเพิ่มอีกนิด อย่างน้อย 5 ตัวอักษร เจ้าของแอปจะได้ตรวจถูก');
  const r = await send({ kind: mode, id: p.pid, n: p.n, rv, no: why ? why.value.trim() : '', nick: $('#f9') ? $('#f9').value.trim() : '', hp: $('#fhp').value }, e.target.querySelector('[type=submit]'), err);
  if (!r) return;
  closeSheet();
  if (r.live) { await syncPub(true); toast(mode === 'closed' ? 'ซ่อนจุดนี้จากแอปแล้ว' : 'บันทึกแล้ว ขึ้นแอปแล้ว'); }
  else toast(isOwner() ? 'ส่งเข้าตารางแล้ว · แก้ในตารางแล้วกดอนุมัติ' : 'ส่งแล้ว ขอบคุณที่ช่วยกัน · ขึ้นแอปหลังเจ้าของแอปตรวจ');
});

// ---------- เพิ่มจุดใหม่ ----------
// เลือกตำแหน่ง 3 ทาง: ตำแหน่งของฉัน · แตะบนแผนที่ · วางพิกัด/ลิงก์ Google Maps
// เจ้าของ (รหัสเจ้าของ) = ขึ้นทันที + เลือกได้ว่า "ทุกคน" หรือ "เฉพาะคนมีรหัส" (จุดส่วนตัว)
const add = { la: null, lo: null, how: '', n: '', c: '', no: '', vis: '' };
function setAddLL(la, lo, how) { Object.assign(add, { la: +la.toFixed(6), lo: +lo.toFixed(6), how }); if (!$('#add').hidden) $('#aloc').innerHTML = addLocHtml(); }
function openAdd(keep) {
  if (!keep) {
    Object.assign(add, { la: null, lo: null, how: '', n: '', no: '', vis: '', c: st.on.size === 1 ? [...st.on][0] : 'sleep' });
    if (me.src === 'gps') setAddLL(me.la, me.lo, 'me');
  }
  renderAdd(); openSheet('add');
}
function addLocHtml() {
  if (add.la == null) return '<p class="aloc none">ยังไม่ได้เลือกตำแหน่ง</p>';
  const d = whereIs(add.la, add.lo);
  const near = PTS.map(p => [p, km(add.la, add.lo, p.la, p.lo)]).filter(x => x[1] < 0.15).sort((a, b) => a[1] - b[1])[0];
  return `<p class="aloc"><b>${add.la.toFixed(5)}, ${add.lo.toFixed(5)}</b><span>${d ? esc(admTxt(d.amp, d.pro)) : ''}</span>` +
    `<small>${{ me: 'ตำแหน่งของฉันตอนนี้', tap: 'แตะบนแผนที่', paste: 'จากพิกัด/ลิงก์ที่วาง', plus: 'จาก Plus Code', 'plus?': 'จาก Plus Code ที่ไม่มีชื่ออำเภอ · ตรวจชื่ออำเภอด้านบนว่าถูกไหม' }[add.how] || ''}</small></p>` +
    (near ? `<p class="hint">ใกล้ ๆ มี "${esc(near[0].n)}" อยู่แล้ว (${Math.round(near[1] * 1000)} ม.) ถ้าเป็นที่เดียวกัน ใช้ "แก้ข้อมูล" หรือ "ช่วยเติม" ในการ์ดของจุดนั้นแทน</p>` : '');
}
const addBtnTxt = () => !isOwner() ? 'ส่งให้เจ้าของแอปตรวจ' : add.vis === 'priv' ? 'บันทึกเป็นจุดส่วนตัว' : 'บันทึก ขึ้นแอปเลย';
function renderAdd() {
  const own = isOwner();
  $('#add').innerHTML = head('เพิ่มจุดใหม่', own ? '' : 'บอกจุดที่คุณรู้จักให้คนเดินทางด้วยกัน เจ้าของแอปตรวจแล้วจะขึ้นแอปให้ทุกคน') +
    (own ? `<p class="owner">${ic('key')}<span>โหมดเจ้าของ · บันทึกแล้วขึ้นแอปทันที ไม่ต้องอนุมัติ</span></p>` : '') +
    `<form id="addf" novalidate><fieldset class="fs"><legend>ตำแหน่ง</legend><div id="aloc">${addLocHtml()}</div>` +
    `<div class="acts al"><button type="button" class="b" id="aame" ${me.src === 'sample' ? 'disabled' : ''}>${ic('nav')}<span>ตำแหน่งของฉัน</span></button>` +
    `<button type="button" class="b" id="aatap">${ic('place')}<span>แตะบนแผนที่</span></button></div>` +
    `<label for="aall">${PASTE_LBL}</label><input id="aall" autocomplete="off" placeholder="${PASTE_PH}"><p class="hint">${esc(PASTE_HINT)}</p></fieldset>` +
    `<label for="aan">ชื่อจุด</label><input id="aan" maxlength="120" autocomplete="off" value="${esc(add.n)}">` +
    `<fieldset class="yn"><legend>หมวด</legend>${CATS.map(c => `<label><input type="radio" name="aac" value="${c}" ${add.c === c ? 'checked' : ''}><span>${CAT[c].t}</span></label>`).join('')}</fieldset>` +
    (own ? `<fieldset class="vis"><legend>ใครเห็นจุดนี้</legend>` +
      `<label><input type="radio" name="aav" value="pub" ${add.vis === 'pub' ? 'checked' : ''}><span><b>ทุกคน</b><small>ขึ้นแผนที่สาธารณะ</small></span></label>` +
      `<label><input type="radio" name="aav" value="priv" ${add.vis === 'priv' ? 'checked' : ''}><span><b>เฉพาะคนมีรหัส</b><small>จุดส่วนตัว</small></span></label></fieldset>` : '') +
    `<label for="aano">รายละเอียด (ไม่ใส่ก็ได้)</label><textarea id="aano" rows="3" maxlength="500" placeholder="เช่น จอดได้กี่คัน มีไฟ น้ำ ห้องน้ำไหม ค่าจอดเท่าไร">${esc(add.no)}</textarea>` +
    (own ? '' : nickInput('aank')) + hpInput('aahp') +
    `<p class="err" id="aerr" hidden></p><button class="b go" type="submit">${ic(own ? 'ok' : 'send')}<span id="aabt">${addBtnTxt()}</span></button></form>` +
    (own ? '' : `<p class="hint">ไม่ต้องสมัครสมาชิก · ข้อมูลที่ส่ง (ชื่อจุด ตำแหน่ง รายละเอียด ชื่อเล่น) ไปเก็บในตารางของเจ้าของแอป และจะเปิดให้ทุกคนเห็นเมื่อตรวจแล้ว</p>`);
}
$('#add').addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'aan') add.n = t.value;
  if (t.id === 'aano') add.no = t.value;
  if (t.name === 'aac') add.c = t.value;
  if (t.name === 'aav') { add.vis = t.value; $('#aabt').textContent = addBtnTxt(); }
  if (t.id === 'aall') { const ll = parseLL(t.value.trim()); if (ll && inTH(ll[0], ll[1])) setAddLL(ll[0], ll[1], ll.how || 'paste'); }
});
$('#add').addEventListener('click', e => {
  if (e.target.closest('#aame')) setAddLL(me.la, me.lo, 'me');
  if (e.target.closest('#aatap')) {
    closeSheet(); setView('map'); closeCard(); picking = 'add'; map.getContainer().style.cursor = 'crosshair';
    toast('แตะบนแผนที่ตรงจุดที่จะเพิ่ม (ซูม/ลากหาได้ก่อน)');
  }
});
$('#add').addEventListener('submit', async e => {
  e.preventDefault();
  const err = $('#aerr'), own = isOwner(), raw = $('#aall').value.trim();
  const say = m => { err.hidden = false; err.textContent = m; };
  if (raw) {
    const ll = parseLL(raw);
    if (!ll) return say(pasteErr(raw));
    if (!inTH(ll[0], ll[1])) return say('พิกัดที่วางไม่ได้อยู่ในไทย ตรวจว่าไม่ได้สลับตัวเลข (ตัวแรกควรอยู่ราว 5–21)');
  }
  if (add.la == null) return say('ยังไม่ได้เลือกตำแหน่ง กด "ตำแหน่งของฉัน" หรือ "แตะบนแผนที่" หรือวางพิกัด');
  if (add.n.trim().length < 3) return say('ใส่ชื่อจุดอย่างน้อย 3 ตัวอักษร');
  if (!add.c) return say('เลือกหมวดของจุดนี้');
  if (own && !add.vis) return say('เลือกว่าใครเห็นจุดนี้: ทุกคน หรือ เฉพาะคนมีรหัส');
  const r = await send({ kind: 'add', n: add.n.trim(), la: add.la, lo: add.lo, c: add.c, no: add.no.trim(), nick: $('#aank') ? $('#aank').value.trim() : '', priv: own && add.vis === 'priv', hp: $('#aahp').value },
    e.target.querySelector('[type=submit]'), err);
  if (!r) return;
  closeSheet(); Object.assign(add, { la: null, lo: null, n: '', no: '', vis: '' });
  if (r.priv) { await refreshKey(true); toast('บันทึกเป็นจุดส่วนตัวแล้ว · เห็นเฉพาะคนมีรหัส'); }
  else if (r.live) { await syncPub(true); toast('บันทึกแล้ว ขึ้นแอปแล้ว'); }
  else toast('ส่งแล้ว ขอบคุณที่ช่วยกัน · ขึ้นแอปหลังเจ้าของแอปตรวจ');
});
$('#addpt').onclick = () => openAdd(false);

// ติดตั้งเป็นแอป (Android/คอมฯ: ปุ่มของเบราว์เซอร์ · iPhone: แชร์ → เพิ่มไปยังหน้าจอโฮม)
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; renderAbout(); });
addEventListener('appinstalled', () => { installEvt = null; renderAbout(); toast('ติดตั้งแล้ว เปิดจอดดีจากไอคอนบนหน้าจอได้เลย'); });
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
function renderAbout() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  $('#about').innerHTML = head('เกี่ยวกับจอดดี') +
    `<p>จอดดีช่วยหาที่นอน (อุทยาน ลานแคมป์ จุดจอดฟรี ปั๊มที่นอนได้) ที่เที่ยว ที่กิน และปั๊มเติมพลัง สำหรับคนเดินทางด้วยรถบ้านและคาร์แคมป์ทั่วไทย ใช้ฟรี ไม่ต้องสมัครสมาชิก</p>` +
    `<p>ตอนนี้มี ${TOTAL.toLocaleString('th-TH')} จุด · จุดใหม่และข้อมูลรถบ้านเติมโดยผู้ใช้ ขึ้นแอปหลังเจ้าของแอปตรวจ</p>` +
    `<div class="acts"><button type="button" class="b" data-addpt>${ic('pinadd')}<span>เพิ่มจุดใหม่</span></button>` +
    `<button type="button" class="b" data-open="key">${ic('key')}<span>${OV.key ? 'รหัสของฉัน' : 'ใส่รหัส'}</span></button></div>` +
    (OV.key ? `<p class="hint">ใช้รหัสของ ${esc(OV.key.who)}${OV.key.until ? ' · ถึง ' + fmtDay(OV.key.until) : ''}${OV.key.role === 'owner' ? ' · โหมดเจ้าของ' : ''}</p>` : '') +
    (standalone() ? '<p class="hint">เปิดจากไอคอนบนหน้าจออยู่แล้ว</p>'
      : installEvt ? `<button type="button" class="b go" id="install">${ic('dl')}<span>ติดตั้งเป็นแอปบนเครื่องนี้</span></button>`
        : `<p class="hint">ติดตั้งเป็นไอคอนบนหน้าจอ: ${ios ? 'ใน Safari กดปุ่มแชร์ (สี่เหลี่ยมมีลูกศรขึ้น) → "เพิ่มไปยังหน้าจอโฮม"' : 'กดเมนู ⋮ ของเบราว์เซอร์ → "ติดตั้งแอป" หรือ "เพิ่มลงในหน้าจอหลัก"'}</p>`) +
    `<p class="hint">ใช้ได้แม้ไม่มีเน็ต: ข้อมูลจุดทั้งหมดเก็บในเครื่องแล้ว · แผนที่เห็นเฉพาะส่วนที่เคยเปิดดู · ระยะทางตามถนนต้องมีเน็ต</p>` +
    `<p class="hint">แผนที่และพิกัดที่กินบางร้าน © ผู้ร่วมสร้าง OpenStreetMap (ODbL) · พื้นแผนที่ Stadia Maps / OpenMapTiles · ระยะทางตามถนน OSRM (FOSSGIS) · ตัวแผนที่ Leaflet` +
    (GEO ? ` · ${esc(GEO.src)}` : '') + `</p>` +
    `<button type="button" class="b" data-open="help">${ic('info')}<span>วิธีใช้แอป</span></button>` + verHtml();
}
// เลขเวอร์ชัน (มาจาก version.js · เจ้าของขอ แชท 37) — โชว์ท้ายแผ่น "เกี่ยวกับ" และ "วิธีใช้" ให้ผู้ใช้เช็กได้ว่าเครื่องตัวเองเป็นรุ่นไหน
// เลขแบบวันที่ '2026-12-11c' → "จอดดี รุ่นทดลอง 11 ธ.ค. 2569 (c)" · เลขแบบอื่น (เช่น 1.0.0 ในอนาคต) โชว์ตามที่เขียน
const verTxt = () => {
  const v = String(self.JD_VER || '?'), m = v.match(/^(\d{4}-\d{2}-\d{2})([a-z]*)$/);
  return m ? 'จอดดี รุ่นทดลอง ' + fmtDay(m[1]) + (m[2] ? ' (' + m[2] + ')' : '') : 'จอดดี เวอร์ชัน ' + v;
};
const verHtml = () => `<p class="ver">${esc(verTxt())}</p>`;
$('#about').addEventListener('click', async e => {
  if (!e.target.closest('#install') || !installEvt) return;
  installEvt.prompt();
  await installEvt.userChoice.catch(() => null);
  installEvt = null; renderAbout();
});

// ความหมายสัญลักษณ์
{
  const li = (k, t) => `<li><span class="lgk">${k}</span><span>${t}</span></li>`;
  $('#legend').innerHTML = head('สัญลักษณ์บนแผนที่') + `<ul class="lg">` +
    CATS.map(c => li(`<span class="lgpin c-${c}">${ic(c)}</span>`, CAT[c].l)).join('') +
    li('<span class="lgcl">12</span>', 'หลายจุดอยู่ใกล้กัน กดเพื่อซูมเข้า') +
    li('<span class="lgpin c-sleep">' + ic('sleep') + '<span class="dotnote"></span></span>', 'สี่เหลี่ยมเหลือง = มีโน้ต เปิดการ์ดเพื่ออ่าน') +
    li('<span class="lgpin c-sleep shut">' + ic('sleep') + '</span>', 'วงแดงกากบาท = อุทยานประกาศปิดทั้งแห่งอยู่ตอนนี้ เปิดการ์ดดูช่วงวันปิด') +
    li('<span class="lgpin c-eat try">' + ic('eat') + '</span>', 'ที่กินสีม่วง = ร้านน่าลอง') +
    li('<span class="lgpin c-priv">' + ic('priv') + '</span>', 'กุญแจทอง = จุดส่วนตัว เห็นเฉพาะคนที่มีรหัส') +
    li('<span class="lgpin c-sleep star">' + ic('sleep') + '</span>', 'จุดส้มมุมบน = อยู่ในทริปของฉัน') +
    li('<span class="lgme"></span>', 'ตำแหน่งของฉัน (กระพริบ = ใช้ GPS อยู่)') +
    li('<span class="lgring"></span>', 'วงระยะเส้นตรง 5 · 10 · 25 · 50 กม. จากตำแหน่งของฉัน') +
    li('<span class="lgroute"></span>', 'เส้นทางทริปของฉัน (ลากเส้นตรงตามลำดับ)') +
    `</ul><div class="acts"><button type="button" class="b" data-open="help">${ic('info')}<span>วิธีใช้แอป</span></button>` +
    `<button type="button" class="b" data-open="about">${ic('info')}<span>เกี่ยวกับจอดดี</span></button></div>`;
}

// วิธีใช้แอปเบื้องต้น (เจ้าของขอ แชท 37) — เปิดจากปุ่ม ? บนแผนที่ · แต่ละหัวข้อกดเปิด/ปิดได้ · "เพิ่มจุดใหม่" เปิดไว้ก่อน (เจ้าของเน้น)
{
  const sec = (title, body, open) => `<details class="hp"${open ? ' open' : ''}><summary>${title}</summary>${body}</details>`;
  const ol = items => `<ol>${items.map(t => `<li>${t}</li>`).join('')}</ol>`;
  const ul = items => `<ul>${items.map(t => `<li>${t}</li>`).join('')}</ul>`;
  $('#help').innerHTML = head('วิธีใช้จอดดี') +
    sec('หาที่นอน ที่เที่ยว ที่กิน บนแผนที่', ul([
      'กดปุ่มหมวดด้านบน (<b>ที่นอน · ที่เที่ยว · ที่กิน · เติมพลัง</b>) แผนที่จะโชว์เฉพาะหมวดนั้น แล้วเลือกประเภทย่อยได้ เช่น อุทยาน จอดฟรี ก๋วยเตี๋ยว แก๊ส LPG',
      'กดหมวดเดิมซ้ำ = กลับไปเห็นทุกหมวด',
      'วงกลมมีตัวเลข = หลายจุดอยู่ใกล้กัน กดเพื่อซูมเข้า',
      'กดหมุด = เปิดการ์ดรายละเอียด (ระยะทาง เวลาขับ โน้ต ข้อมูลรถบ้าน)',
      'หมุดมี <b>วงแดงกากบาท</b> = อุทยานประกาศปิดทั้งแห่งอยู่ตอนนี้ (ความหมายเครื่องหมายอื่น ดูปุ่ม "สัญลักษณ์" ท้ายแผ่นนี้)',
    ])) +
    sec('ค้นหา', ul([
      'พิมพ์ชื่อจุด อำเภอ หรือจังหวัด ในช่องค้นหาด้านบน',
      'เลือกอำเภอ/จังหวัด = แผนที่ไปที่นั่น และตัวเลขบนปุ่มนับเฉพาะจุดในพื้นที่นั้น · ลบคำในช่องค้นหาเพื่อกลับไปดูทั้งประเทศ',
      'พิมพ์ "แก๊ส" = ปั๊มที่มีแก๊ส LPG ทุกปั๊ม',
    ])) +
    sec('ในการ์ดของแต่ละจุด', ul([
      '<b>นำทาง</b> = เปิด Google Maps นำทางไปจุดนั้น',
      '<b>ดูบน Google</b> = ดูรูป รีวิว เวลาเปิด',
      '<b>เก็บเข้าทริป</b> = เก็บไว้ในแท็บทริป',
      '<b>แก้ข้อมูล</b> / <b>แจ้งว่าปิดแล้ว</b> (ท้ายการ์ด) = บอกเจ้าของแอปเมื่อข้อมูลไม่ตรง',
    ])) +
    sec('ตำแหน่งของฉัน และ "ใกล้ฉัน"', ul([
      'ปุ่มลูกศรด้านขวาของแผนที่ = ใช้ GPS หาตำแหน่งของคุณ (ครั้งแรกเบราว์เซอร์จะถามอนุญาต)',
      'GPS ใช้ไม่ได้ ตั้งตำแหน่งเองได้: แตะบนแผนที่ หรือวางพิกัดจาก Google Maps',
      'แท็บ <b>ใกล้ฉัน</b> (ด้านล่าง) = รายชื่อจุดเรียงจากใกล้ไปไกล',
    ])) +
    sec('ทริปของฉัน', ul([
      'กด "เก็บเข้าทริป" ในการ์ด แล้วไปดูที่แท็บ <b>ทริป</b> (ด้านล่าง)',
      'เลื่อนลำดับขึ้น/ลง เพิ่มวัน และกด <b>นำทางทั้งทริป</b> เพื่อเปิดใน Google Maps',
      'มีจุดนอนใกล้เส้นทางให้เลือกเพิ่ม · ทริปเก็บไว้ในเครื่องนี้เท่านั้น',
    ])) +
    sec('เพิ่มจุดใหม่ (จุดที่คุณรู้จัก)', ol([
      'กดปุ่ม <b>หมุดพิกัดมีเครื่องหมายบวก</b> ด้านขวาของแผนที่ (หรือในแผ่น "เกี่ยวกับจอดดี")',
      'เลือกตำแหน่ง 1 ใน 3 วิธี:' + ul([
        '<b>ตำแหน่งของฉัน</b> — ใช้เมื่อยืนอยู่ตรงจุดนั้น (ต้องเปิด GPS)',
        '<b>แตะบนแผนที่</b> — ซูม/เลื่อนหาก่อน แล้วแตะตรงจุดนั้น',
        '<b>วาง Plus Code จาก Google Maps</b> (ง่ายสุด ไม่ต้องอยู่ที่นั่น):' + ol([
          'ค้นหาที่นั้นใน Google Maps จนขึ้นหน้าของสถานที่',
          'เลื่อนลงล่างสุด ถึงกล่อง <b>"เกี่ยวกับ"</b>',
          'กด<b>ลูกศร</b>ที่บรรทัดที่อยู่ ให้เปิดออก จะเห็นบรรทัดรหัส เช่น <b>F47Q+PP ตำบล เขาชัยสน อำเภอ เขาชัยสน พัทลุง</b>',
          '<b>กดค้าง</b>ที่บรรทัดรหัสนั้น แล้วกด<b>คัดลอก</b>',
          'กลับมาจอดดี วางในช่อง "หรือวาง Plus Code" ทั้งบรรทัด แอปจะบอกชื่ออำเภอให้ตรวจ',
        ]) + 'วางตัวเลขพิกัด หรือลิงก์เต็มจากเบราว์เซอร์ก็ได้ (ลิงก์ย่อ maps.app.goo.gl ใช้ไม่ได้)',
      ]),
      'ใส่ <b>ชื่อจุด</b> (อย่างน้อย 3 ตัวอักษร) และเลือก <b>หมวด</b>',
      'เขียนรายละเอียดได้ เช่น จอดได้กี่คัน มีไฟ น้ำ ห้องน้ำไหม ค่าจอดเท่าไร (ไม่ใส่ก็ได้)',
      'กด <b>ส่งให้เจ้าของแอปตรวจ</b> — ตรวจแล้วจะขึ้นแอปให้ทุกคนเห็น ไม่ต้องสมัครสมาชิก',
    ]) + '<p class="hint">ถ้าแอปบอกว่าใกล้ ๆ มีจุดนั้นอยู่แล้ว ให้เปิดการ์ดของจุดนั้นแล้วกด "แก้ข้อมูล" แทน</p>', true) +
    sec('แผนที่เต็มจอ', ul([
      'ปุ่มสี่มุมด้านขวาของแผนที่ = เต็มจอ · กดอีกครั้งเพื่อออก',
      'ตอนเต็มจอ มุมซ้ายบน: <b>แว่นขยาย</b> = ค้นหา · <b>ป้ายหมวด</b> = เปลี่ยนหมวด/ประเภท',
    ])) +
    sec('ใช้ตอนไม่มีเน็ต / ติดตั้งเป็นแอป', ul([
      'ข้อมูลจุดทั้งหมดเก็บในเครื่องแล้ว ไม่มีเน็ตก็ค้นและดูการ์ดได้',
      'พื้นแผนที่เห็นเฉพาะส่วนที่เคยเปิดดูตอนมีเน็ต → ก่อนออกเดินทาง เปิดดูแผนที่รอบจุดที่จะไปไว้ก่อน',
      'ติดตั้งเป็นไอคอนบนหน้าจอ: ดูวิธีในแผ่น "เกี่ยวกับจอดดี"',
      'แอปอัปเดตเองเมื่อมีรุ่นใหม่ · เช็กรุ่นที่ใช้อยู่ได้ท้ายแผ่นนี้',
    ])) +
    // รหัส (เจ้าของขอ แชท 37) — ไม่ใส่เรื่องรหัสเจ้าของ (เป็นของเจ้าของแอปคนเดียว)
    sec('รหัส (ไม่มีก็ใช้ได้ครบ)', ul([
      '<b>ไม่มีรหัสก็ใช้ได้ครบทุกอย่าง ไม่ต้องสมัคร</b>',
      'รหัสมีไว้ให้ครอบครัว/เพื่อนของเจ้าของแอป เห็น <b>จุดส่วนตัว</b> (หมุดกุญแจทอง เช่น บ้านเพื่อนที่จอดได้) ที่ไม่เปิดให้ทุกคน · รุ่นหน้า: ถาม AI ในแอปได้เลย',
      'วิธีใส่: แผ่น "เกี่ยวกับจอดดี" → กด <b>ใส่รหัส</b> (หรือแท็บ <b>ถาม AI</b> → "รหัสของฉัน") → พิมพ์รหัส เช่น ABCD-1234 → กด <b>ใช้รหัสนี้</b>',
      'ใส่ครั้งเดียว (ต้องมีเน็ตตอนใส่) แอปจำไว้ · ดูวันหมดอายุ และจุดที่เปิดให้เห็น ได้ในแผ่น "รหัสของฉัน"',
      'รหัสหมดอายุ = จุดส่วนตัวหายจากเครื่อง ขอรหัสใหม่จากเจ้าของแอป',
    ])) +
    sec('ปุ่มอื่น ๆ', ul([
      '<b>ถาม AI</b> (ด้านล่าง) = แอปเตรียมคำถามพร้อมรายชื่อจุดใกล้คุณ ไปถามใน ChatGPT หรือ Gemini',
      'ปุ่มพระอาทิตย์/พระจันทร์ มุมขวาบน = สลับโหมดกลางวัน/กลางคืน',
      'แตะบนแผนที่ = ป้ายมุมล่างบอกว่าตรงนั้นคืออำเภอ/จังหวัดอะไร',
    ])) +
    `<div class="acts"><button type="button" class="b" data-open="legend">${ic('map')}<span>สัญลักษณ์</span></button>` +
    `<button type="button" class="b" data-open="about">${ic('info')}<span>เกี่ยวกับจอดดี</span></button></div>` + verHtml();
}

// ---------- โหมดกลางคืน ----------
const THK = 'jd_theme';
function isDark() { return document.documentElement.dataset.theme !== 'light'; }
function syncNight() {
  const d = isDark();
  $('#night').innerHTML = ic(d ? 'sun' : 'moon');
  $('#night').setAttribute('aria-label', d ? 'เปลี่ยนเป็นโหมดกลางวัน' : 'เปลี่ยนเป็นโหมดกลางคืน');
  tiles.setUrl(d ? TILE.dark : TILE.light);
  document.querySelector('meta[name=theme-color]').content = d ? '#0b1712' : '#f7f5ee';
}
document.documentElement.dataset.theme = store.get(THK) === 'light' ? 'light' : 'dark';
$('#night').onclick = () => { document.documentElement.dataset.theme = isDark() ? 'light' : 'dark'; store.set(THK, document.documentElement.dataset.theme); syncNight(); };

// ---------- แจ้งเตือนสั้น (มีปุ่มกดได้ เช่น "เอากลับคืน") ----------
let tt = 0;
function toast(m, act, fn) {
  const t = $('#toast');
  t.innerHTML = esc(m) + (act ? ` <button type="button" class="lnk" style="color:inherit;min-height:40px">${esc(act)}</button>` : '');
  t.hidden = false; clearTimeout(tt);
  if (act) t.querySelector('button').onclick = () => { t.hidden = true; fn(); };
  tt = setTimeout(() => { t.hidden = true; }, act ? 6000 : 2600);
}
addEventListener('offline', () => toast('ไม่มีเน็ต — ใช้ข้อมูลในเครื่อง · แผนที่เห็นเฉพาะส่วนที่เคยเปิด'));
// กลับมาที่แอป (สลับแอป/เปิดจอ) → ถามตารางใหม่ (ไม่เกินทุก 2 นาที) · แอปที่ติดตั้งไว้มักเปิดค้าง ไม่ได้เริ่มใหม่
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { syncPub(); refreshKey(); } });
addEventListener('online', () => { toast('กลับมามีเน็ตแล้ว'); if (st.sel != null) select(st.sel, false, true); syncPub(); refreshKey(); });

// ---------- เริ่มแอป ----------
syncNight(); setView('map'); placeMe(); renderAbout();
fetch('data/points.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(J => {
  // fl (ป้าย): g = มีแก๊ส LPG · L = จุดจากแผนที่ปั๊ม PT LPG (ไม่มีรหัส Google → เปิดด้วยพิกัด) · m = PT Max Camp · ที่เหลือ = ป้ายปุ่มย่อย (app/sub.js)
  BASE = J.pts.map(([pid, n, la, lo, c, a, v, no, fl]) => ({ pid, n, la, lo, c: c.map(i => J.cats[i]), a: a || '', v: v || '', no: no || '', g: !!fl && fl.includes('g'), sL: !!fl && fl.includes('L'), sO: !!fl && fl.includes('o'), sT: !!fl && fl.includes('t'), m: !!fl && fl.includes('m'), y: !!fl && fl.includes('y'), tg: (fl || '').replace(/[gLmoty]/g, '') }));
  rebuild(); // + ข้อมูลจากตารางที่เก็บไว้ในเครื่อง (ใช้ได้แม้ไม่มีเน็ต)
  // มือถือ: แถวปุ่มหมวดเพิ่งขึ้น → กรอบแผนที่เตี้ยลง → จัดทั้งประเทศพอดีจออีกรอบ (ถ้ายังไม่ได้เลื่อนแผนที่)
  if (START_TH) requestAnimationFrame(() => { if (!userMoved) fitTH(); });
  startGps(false); // ขอ GPS ตั้งแต่เปิดแอป (เบราว์เซอร์ถามครั้งแรกครั้งเดียว)
  syncPub(); refreshKey(); // มีเน็ต → ถามตารางว่ามีอะไรใหม่ / รหัสยังใช้ได้ไหม
  // เส้นขอบอำเภอ (440 KB) โหลดทีหลัง ไม่ให้แอปเปิดช้า
  return fetch('data/geo.json').then(r => r.json()).then(G => {
    buildGeo(G);
    if (PTS.some(p => p.by && !p.v)) rebuild(); // จุดจากตาราง/จุดส่วนตัว ยังไม่รู้ อ./จ.
    updateWhere(); refreshMeAdm(); renderAbout(); renderNear();
    if (q.value.trim()) doSearch();
  }).catch(() => { whereTxt = null; $('#where').textContent = 'ประเทศไทย'; });
}).catch(() => {
  $('#where').textContent = 'โหลดข้อมูลจุดไม่ได้';
  toast('โหลดข้อมูลจุดไม่ได้ ตรวจเน็ตแล้วเปิดแอปใหม่');
});
document.fonts && document.fonts.ready.then(draw);

// ตัวเก็บไฟล์สำหรับใช้ไม่มีเน็ต (service worker) — ใช้ได้เฉพาะเว็บจริง (https หรือ localhost)
if ('serviceWorker' in navigator && /^(https:|http:\/\/(localhost|127\.0\.0\.1))/.test(location.href)) {
  // updateViaCache:'none' = เช็กรุ่นใหม่ (sw.js + version.js) จากเว็บจริงทุกครั้ง ไม่ใช้ของที่เบราว์เซอร์จำไว้ 10 นาที (แชท 37)
  addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => { /* ใช้ต่อได้ แค่ไม่มีโหมดไม่มีเน็ต */ }));
  const hadSw = !!navigator.serviceWorker.controller;
  let newVer = false;
  // ว่างพอจะโหลดหน้าใหม่ไหม: ไม่มีแผ่นเปิดอยู่ (ฟอร์มเพิ่มจุด/แก้ข้อมูลที่พิมพ์ค้างจะหาย) · ไม่ได้กำลังแตะเลือกตำแหน่ง · ไม่ได้พิมพ์ค้นหา
  const idle = () => scrim.hidden && !picking && document.activeElement !== q;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // เปิดครั้งแรก: แผนที่โหลดไปก่อนที่ตัวเก็บไฟล์จะเริ่มทำงาน → พอเริ่มทำงานแล้ว ขอซ้ำอีกครั้งให้มันเก็บไว้
    // (ของซ้ำมาจากที่เบราว์เซอร์จำไว้ ไม่เปลืองเน็ต) · ฟอนต์ ตัวเก็บไฟล์โหลดเก็บเอง (sw.js cacheFonts)
    if (!hadSw) return tiles.redraw();
    // มีรุ่นใหม่ติดตั้งเสร็จ (แชท 37): หน้าที่เปิดอยู่ยังเป็นรุ่นเก่า → โหลดหน้าใหม่ให้เอง 1 ครั้ง ผู้ใช้ไม่ต้องปิดเปิดแอปเอง
    // เพิ่งเปิดแอป (ไม่เกิน 30 วิ) และว่าง → โหลดเลย · ไม่งั้นบอกด้วยป้าย แล้วโหลดตอนกลับมาที่แอปครั้งหน้า
    if (newVer) return; newVer = true;
    if (performance.now() < 30000 && idle() && st.sel == null) return location.reload();
    toast('มีจอดดีรุ่นใหม่แล้ว', 'เปิดรุ่นใหม่', () => location.reload());
  });
  document.addEventListener('visibilitychange', () => { if (newVer && document.visibilityState === 'visible' && idle()) location.reload(); });
}
})();
