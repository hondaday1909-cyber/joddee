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
const CAT = {
  sleep: { t: 'นอน', l: 'จุดจอดนอน' },
  free: { t: 'ฟรี', l: 'จุดจอดฟรี' },
  tour: { t: 'เที่ยว', l: 'จุดเที่ยว' },
  eat: { t: 'กิน', l: 'จุดกิน' },
  pt: { t: 'ปั๊ม PT', l: 'ปั๊ม PT' },
};
const CATS = Object.keys(CAT);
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
let PTS = [], byK = new Map(), byPid = new Map(), TOTAL = 0, CNT = {}, SRC = '';
const st = { on: new Set(CATS), q: '', sel: null, view: 'map' };
const BKK = 'กรุงเทพมหานคร';
const admTxt = (a, v) => !v ? '' : v === BKK ? `เขต${a} กรุงเทพฯ` : `อ.${a} จ.${v}`;
const bareQ = s => s.replace(/^(จังหวัด|อำเภอ|จ\.|อ\.|เขต)\s*/, '');
const match = p => { const b = bareQ(st.q); return p.nl.includes(st.q) || (b && p.v && (p.a.includes(b) || p.v.includes(b))); };
const visible = () => PTS.filter(p => p.c.some(c => st.on.has(c)) && (!st.q || match(p)));
const pc = p => p.c.find(c => st.on.has(c)) || p.c[0];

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
const TILE = {
  light: 'https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}{r}.png',
  dark: 'https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}{r}.png',
};
const map = L.map('map', {
  zoomControl: false, minZoom: 5, maxZoom: 19, worldCopyJump: false,
  maxBounds: [[2, 92], [24, 110]], maxBoundsViscosity: 0.8, tapTolerance: 12,
}).setView([me.la, me.lo], me.src === 'sample' ? 9 : 11);
map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
const tiles = L.tileLayer(TILE.dark, {
  maxZoom: 19, crossOrigin: true, // crossOrigin: ให้ตัวเก็บไฟล์ (service worker) เก็บแผ่นแผนที่ไว้ใช้ตอนไม่มีเน็ตได้
  attribution: '© <a href="https://stadiamaps.com/" target="_blank" rel="noopener">Stadia Maps</a> · © <a href="https://openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
}).addTo(map);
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
    return `${esc(p.n)}<small>${CAT[pc(p)].l}${p.v ? ' · ' + esc(admTxt(p.a, p.v)) : ''}</small><small>${fmtKm(p.d)} กม. (เส้นตรง) · ขับราว ${fmtDrive(p.d)}</small>`;
  }
  return `${m.jd.n} จุด<small>กดเพื่อซูมเข้า</small>`;
}
function render() {
  raf = 0;
  if (!PTS.length) return;
  const size = map.getSize(), z = map.getZoom(), pad = 60;
  const onScr = [];
  let selO = null;
  for (const p of visible()) {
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
        ? `<span class="pin c-${pc(p)}">${ic(pc(p))}${p.no ? '<span class="dotnote"></span>' : ''}</span>`
        : `<span class="cl">${g.ps.length}</span>`;
      m = L.marker(ll, { pane: 'jdpins', icon: L.divIcon({ className: 'jdm', html, iconSize: null }), riseOnHover: true, keyboard: true });
      m.jd = { one, p, n: g.ps.length, ks: g.ps.map(q => q.k) };
      m.on('click', e => onMarker(m, e));
      if (canHover) m.bindTooltip(tipHtml, { direction: 'top', offset: [0, -24], className: 'jdtip', opacity: 1 });
      m.addTo(map);
      const el = m.getElement();
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', one ? p.n + ' (' + CAT[pc(p)].l + ')' : g.ps.length + ' จุด กดเพื่อซูมเข้า');
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onMarker(m, null); } });
      if (canHover && !one) m.on('tooltipopen', () => { const t = m.getTooltip().getElement(); if (t) t.style.removeProperty('--c'); });
      if (canHover && one) m.on('tooltipopen', () => { const t = m.getTooltip().getElement(); if (t) t.style.setProperty('--c', `var(--c-${pc(p)})`); });
      markers.set(key, m);
    } else m.setLatLng(ll);
    if (one) {
      const s = m.getElement().firstElementChild;
      s.classList.toggle('on', st.sel === p.k); s.classList.toggle('star', inTrip(p.k));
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
function updateWhere() {
  const z = map.getZoom(), c = map.getCenter();
  let t;
  if (z < 7) t = 'ประเทศไทย';
  else if (!GEO) t = whereTxt || '…';
  else { const d = whereIs(c.lat, c.lng); t = d ? admTxt(d.amp, d.pro) : 'นอกเขตไทย / ทะเล'; }
  if (t !== whereTxt) { whereTxt = t; $('#where').textContent = t; }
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
      if (fromButton || !userMoved) flyTo(la, lo, Math.max(map.getZoom(), 12));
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

// อ่านพิกัดจากข้อความ: "13.65, 100.61" · 13°39'31.4"N 100°37'05.8"E · ลิงก์ Google Maps (/dir/ · !3d!4d · q= · @)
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
  return null;
}
const inTH = (la, lo) => la > 5 && la < 21 && lo > 97 && lo < 106;
function openMeSheet(why) {
  const s = $('#mewhere');
  s.innerHTML = head('ตั้งตำแหน่งของฉัน', esc(why || 'ตั้งตำแหน่งเองได้ 2 วิธี แล้วระยะทางและเวลาขับของทุกจุดจะนับจากตรงนั้น')) +
    `<div class="acts"><button type="button" class="b go" id="mepick">${ic('nav')}<span>แตะบนแผนที่</span></button>` +
    `<button type="button" class="b" id="megps">${ic('nav')}<span>ลอง GPS อีกครั้ง</span></button>` +
    `<button type="button" class="b" id="mego">${ic('place')}<span>ไปที่ตำแหน่งตอนนี้</span></button></div>` +
    `<form id="mef" novalidate><label for="mell">หรือวางพิกัด / ลิงก์จาก Google Maps</label>` +
    `<input id="mell" autocomplete="off" inputmode="url" placeholder="เช่น 13.6588, 100.6182">` +
    `<p class="err" id="meerr" hidden></p><button class="b go" type="submit">${ic('place')}<span>ใช้ตำแหน่งนี้</span></button></form>` +
    `<p class="hint">เอาพิกัดจาก Google Maps: กดค้างตรงจุดที่คุณอยู่ แล้วแตะตัวเลขพิกัดเพื่อคัดลอก · ลิงก์ย่อ (maps.app.goo.gl) อ่านไม่ได้ ให้คัดลอกตัวเลขพิกัด หรือลิงก์จากช่องที่อยู่ด้านบนของเบราว์เซอร์แทน</p>`;
  openSheet('mewhere');
}
$('#mewhere').addEventListener('click', e => {
  if (e.target.closest('#mepick')) {
    closeSheet(); setView('map'); picking = true; map.getContainer().style.cursor = 'crosshair';
    toast('แตะบนแผนที่ตรงที่คุณอยู่ (ซูม/ลากหาได้ก่อน)');
  }
  if (e.target.closest('#megps')) { closeSheet(); gpsBlocked = false; firstFix = true; toast('กำลังหาตำแหน่งของคุณ…'); startGps(true); }
  if (e.target.closest('#mego')) { closeSheet(); setView('map'); flyTo(me.la, me.lo, Math.max(map.getZoom(), 12)); }
});
$('#mewhere').addEventListener('submit', e => {
  e.preventDefault();
  const v = $('#mell').value.trim(), err = $('#meerr'), ll = parseLL(v);
  err.hidden = false;
  if (!v) { err.textContent = 'ยังไม่ได้วางอะไร วางพิกัดหรือลิงก์จาก Google Maps'; return; }
  if (!ll) { err.textContent = /goo\.gl|g\.co/.test(v) ? 'ลิงก์ย่อแบบนี้อ่านพิกัดไม่ได้ ให้คัดลอกตัวเลขพิกัดมาวางแทน' : 'อ่านพิกัดไม่ได้ ตัวอย่างที่ใช้ได้: 13.6588, 100.6182'; return; }
  if (!inTH(ll[0], ll[1])) { err.textContent = 'พิกัดนี้ไม่ได้อยู่ในไทย ตรวจว่าไม่ได้สลับตัวเลข (ตัวแรกควรอยู่ราว 5–21)'; return; }
  err.hidden = true; closeSheet(); setView('map'); setMe(ll[0], ll[1], 'set');
  toast('ตั้งตำแหน่งแล้ว · ระยะและเวลาขับนับจากตรงนี้');
});
function pickAt(ll) {
  picking = false; map.getContainer().style.cursor = '';
  if (!inTH(ll.lat, ll.lng)) { toast('ตรงนั้นอยู่นอกไทย ลองแตะใหม่'); picking = true; map.getContainer().style.cursor = 'crosshair'; return; }
  setMe(ll.lat, ll.lng, 'set'); toast('ตั้งตำแหน่งแล้ว · ระยะและเวลาขับนับจากตรงนี้');
}
map.on('click', e => { if (picking) pickAt(e.latlng); });

// ---------- ปุ่มหมวด + ค้นหา ----------
function renderChips() {
  $('#chips').innerHTML = CATS.map(c => {
    const n = (CNT[c] || 0).toLocaleString('th-TH');
    return `<button type="button" class="chip c-${c}" data-cat="${c}" aria-pressed="${st.on.has(c)}" aria-label="${CAT[c].l} ${n} จุด">${ic(c)}<span class="lb">${CAT[c].t}</span><span class="n">${n}</span></button>`;
  }).join('');
}
$('#chips').addEventListener('click', e => {
  const b = e.target.closest('.chip'); if (!b) return;
  const c = b.dataset.cat;
  // กดครั้งแรกตอนเปิดทุกหมวด = ดูหมวดเดียว · กดหมวดที่เปิดอยู่หมวดเดียว = กลับมาเปิดทุกหมวด
  if (st.on.size === CATS.length) st.on = new Set([c]);
  else if (st.on.has(c)) { st.on.delete(c); if (!st.on.size) st.on = new Set(CATS); }
  else st.on.add(c);
  renderChips(); renderNear(); draw();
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
    const b = placeBounds(kind, kind === 'p' ? key : +key);
    return reduced ? map.fitBounds(b, { padding: [20, 20] }) : map.flyToBounds(b, { padding: [20, 20], duration: 0.7 });
  }
  const b = e.target.closest('[data-id]'); if (b) { results.hidden = true; q.blur(); setView('map'); select(+b.dataset.id, true); }
});

// ---------- แถวรายการ ----------
function row(p) {
  return `<button type="button" class="row" data-id="${p.k}"><span class="ri c-${pc(p)}">${ic(pc(p))}</span>` +
    `<span class="rn"><b>${esc(p.n)}</b><small>${p.c.map(c => CAT[c].l).join(' · ')}${p.v ? ' · ' + esc(admTxt(p.a, p.v)) : ''}${inTrip(p.k) ? ' · อยู่ในทริป' : ''}</small></span>` +
    `<span class="rd"><b>${fmtKm(p.d)}</b><small>กม.</small></span></button>`;
}
// ใกล้ฉัน: เฉพาะจุดในระยะ 50 กม. (บั๊ก 3 ในแบบ C: เดิมสร้างรายการทั้งประเทศ 3,344 จุด)
const NEAR_KM = 50;
let nearShown = 60;
function renderNearHead(n) {
  if (n != null) renderNearHead.n = n;
  $('#nearSub').textContent = `ใน ${NEAR_KM} กม. รอบ${meLabel()} · ${(renderNearHead.n || 0).toLocaleString('th-TH')} จุด`;
}
function renderNear() {
  if (!PTS.length) return;
  const all = visible().sort((a, b) => a.d - b.d), ps = all.filter(p => p.d <= NEAR_KM);
  renderNearHead(ps.length);
  let html = '';
  if (me.src === 'sample') html += `<p class="hint">ยังไม่รู้ตำแหน่งจริงของคุณ รายการนี้นับจาก${esc(SAMPLE.place)} (ตัวอย่าง) · <button type="button" class="lnk" data-locate>ใช้ตำแหน่งจริง</button></p>`;
  if (ps.length) {
    html += ps.slice(0, nearShown).map(row).join('');
    if (ps.length > nearShown) html += `<button type="button" class="b more" data-more>ดูเพิ่มอีก ${Math.min(60, ps.length - nearShown)} จุด (เหลือ ${ps.length - nearShown})</button>`;
  } else if (all.length) {
    html += `<p class="empty">ไม่มีจุดในหมวดที่เลือกภายใน ${NEAR_KM} กม. · จุดที่ใกล้ที่สุด:</p>` + all.slice(0, 10).map(row).join('');
  } else html += '<p class="empty">ไม่มีจุดในหมวดที่เลือก กดปุ่มหมวดด้านบนเพื่อเปิดเพิ่ม</p>';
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
const gmap = p => `https://www.google.com/maps?ftid=${encodeURIComponent(p.pid)}`;
// travelmode=driving: ให้ Google คิดเส้นทางแบบรถยนต์เสมอ (ไม่ใส่ Google อาจเลือกมอเตอร์ไซค์ให้ เวลาจะเร็วเกินจริงสำหรับรถบ้าน)
const gnav = p => `https://www.google.com/maps/dir/?api=1&destination=${p.la},${p.lo}&travelmode=driving`;
function select(k, fly, keepScroll) {
  const p = byK.get(k); if (!p) return;
  st.sel = k;
  const card = $('#card'), sc = card.scrollTop, c = pc(p);
  card.className = 'card c-' + c;
  const cached = routeCache[rKey(p)];
  const near = p.d < 0.3;
  card.innerHTML = `<div class="ch"><p class="cc">${ic(c)}<span>${p.c.map(x => CAT[x].l).join(' · ')}</span></p>` +
    `<button type="button" class="x" data-close aria-label="ปิดการ์ด">${ic('close')}</button></div>` +
    `<h2>${esc(p.n)}</h2>` + (p.v ? `<p class="adm">${ic('place')}<span>${esc(admTxt(p.a, p.v))}</span></p>` : '') +
    `<div id="drive">${near ? `<p class="cd"><b>อยู่ใกล้คุณมาก</b> (ไม่ถึง 300 ม.)</p>` : driveHtml(p, cached || (navigator.onLine ? undefined : null))}</div>` +
    (p.no ? `<blockquote class="note"><p>${esc(p.no).replace(/\n+/g, '<br>')}</p><cite>โน้ตจากเพจ Mitthai 1997</cite></blockquote>` : '') +
    `<div class="acts"><a class="b go" href="${gnav(p)}" target="_blank" rel="noopener">${ic('nav')}<span>นำทาง</span></a>` +
    `<a class="b gg" href="${gmap(p)}" target="_blank" rel="noopener">${ic('ext')}<span>ดูบน Google</span></a>` +
    `<button type="button" class="b st" data-star="${p.k}" aria-pressed="${inTrip(p.k)}">${ic('star')}<span>${inTrip(p.k) ? 'อยู่ในทริปแล้ว' : 'เก็บเข้าทริป'}</span></button></div>` +
    `<section class="rv"><h3>ข้อมูลสำหรับรถบ้าน</h3><p>ยังไม่มีใครเติมไฟ น้ำ ห้องน้ำ ทางเข้า ราคา ของจุดนี้ <button type="button" class="lnk" data-fix="fill">ช่วยเติม</button></p></section>` +
    `<p class="src">ที่มา: ${esc(SRC)} (${p.c.map(x => CAT[x].l).join(', ')})</p>` +
    `<p class="rep"><button type="button" class="lnk" data-fix="edit">แก้ข้อมูล</button> <button type="button" class="lnk" data-fix="closed">แจ้งว่าปิดแล้ว</button></p>`;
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
  return `<button type="button" class="row" data-id="${p.k}"><span class="ri c-${pc(p)}">${ic(pc(p))}</span>` +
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
  const h = $('#' + id).querySelector('h2'); if (h) h.focus();
}
function closeSheet() {
  document.querySelectorAll('.sheet').forEach(s => { s.hidden = true; });
  scrim.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus();
}
scrim.onclick = closeSheet;
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!scrim.hidden) closeSheet(); else if (st.sel !== null) closeCard(); } });
document.addEventListener('click', e => {
  if (e.target.closest('.sheet [data-x]')) return closeSheet();
  const o = e.target.closest('[data-open]'); if (o) openSheet(o.dataset.open);
});
const head = (t, sub) => `<div class="sh"><h2 tabindex="-1">${t}</h2><button type="button" class="x" data-x aria-label="ปิด">${ic('close')}</button></div>${sub ? `<p class="sub">${sub}</p>` : ''}`;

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
  `<button type="button" class="keyrow" data-key>${ic('key')}<span><b>ใส่รหัสครอบครัว</b><small>สำหรับคนในครอบครัว ใช้ AI ในแอปได้เลย (รุ่นถัดไป)</small></span></button>`;
function aiText() {
  if (!PTS.length) return '';
  const near = visible().sort((a, b) => a.d - b.d).slice(0, 12);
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

$('#key').innerHTML = head('รหัสครอบครัว', 'คนในครอบครัวใส่รหัสครั้งเดียว แอปจำไว้ แล้วถาม AI ในแอปได้เลยไม่ต้องสลับไปแอปอื่น') +
  `<form id="keyf" novalidate><label for="kc">รหัสครอบครัว</label><input id="kc" autocomplete="off" placeholder="เช่น ABCD-1234">` +
  `<p class="err" id="kerr" hidden></p><button class="b go" type="submit">${ic('key')}<span>ใช้รหัสนี้</span></button></form>` +
  `<p class="hint">ระบบ AI ครอบครัวจะเปิดในรุ่นถัดไป</p>`;
$('#keyf').addEventListener('submit', e => {
  e.preventDefault();
  const v = $('#kc').value.trim(), err = $('#kerr');
  err.hidden = false;
  err.textContent = !v ? 'ยังไม่ได้ใส่รหัส ใส่รหัสที่ได้จากเจ้าของแอป' : v.length < 6 ? 'รหัสสั้นเกินไป ต้องมีอย่างน้อย 6 ตัวอักษร' : 'รุ่นนี้ยังตรวจรหัสไม่ได้ ระบบนี้จะเปิดในรุ่นถัดไป';
});

function openFix(mode) {
  const p = byK.get(st.sel);
  const title = { fill: 'เติมข้อมูลรถบ้าน', edit: 'แก้ข้อมูลจุดนี้', closed: 'แจ้งว่าปิดแล้ว' }[mode];
  const yn = (id, l) => `<fieldset class="yn"><legend>${l}</legend>${['มี', 'ไม่มี', 'ไม่แน่ใจ'].map((o, k) => `<label><input type="radio" name="${id}" value="${o}" ${k === 2 ? 'checked' : ''}><span>${o}</span></label>`).join('')}</fieldset>`;
  $('#fix').innerHTML = head(title, esc(p.n)) + `<form id="fixf" novalidate>` +
    (mode === 'fill' ? yn('f1', 'ไฟ') + yn('f2', 'น้ำ') + yn('f3', 'ห้องน้ำ') + yn('f4', 'ที่ทิ้งน้ำเสีย') + yn('f5', 'สัตว์เลี้ยงเข้าได้') +
      `<label for="f6">ทางเข้า</label><select id="f6"><option value="">ไม่แน่ใจ</option><option>ลาดยาง/ปูน ไม่ชัน</option><option>ลาดยาง/ปูน ชัน</option><option>ดิน ไม่ชัน</option><option>ดิน ชัน</option></select>` +
      `<label for="f7">ราคา (บาทต่อคืน · ฟรีใส่ 0)</label><input id="f7" inputmode="numeric" placeholder="เช่น 100">` : '') +
    (mode !== 'fill' ? `<label for="f8">${mode === 'closed' ? 'รู้ได้อย่างไรว่าปิด' : 'อะไรไม่ถูกต้อง'}</label><textarea id="f8" rows="3"></textarea>` : '') +
    `<label for="f9">ชื่อเล่น (ไม่ใส่ก็ได้)</label><input id="f9" autocomplete="nickname" maxlength="40">` +
    `<p class="err" id="ferr" hidden></p><button class="b go" type="submit">${ic('send')}<span>ส่งให้ทีมงานตรวจ</span></button></form>` +
    `<p class="hint">ข้อมูลจะขึ้นแอปหลังเจ้าของอนุมัติ · รุ่นต้นแบบนี้ยังไม่ส่งจริง (ระบบรับข้อมูลทำในขั้นถัดไป)</p>`;
  openSheet('fix');
}
document.addEventListener('submit', e => {
  if (e.target.id !== 'fixf') return;
  e.preventDefault();
  const err = $('#ferr'), price = $('#f7'), why = $('#f8');
  let m = '';
  if (price && price.value.trim() && !/^\d{1,5}$/.test(price.value.trim())) m = 'ราคาใส่เป็นตัวเลขบาท เช่น 100 หรือ 0 ถ้าฟรี';
  if (why && why.value.trim().length < 5) m = 'เล่าเพิ่มอีกนิด อย่างน้อย 5 ตัวอักษร ทีมงานจะได้ตรวจถูก';
  if (m) { err.hidden = false; err.textContent = m; return; }
  closeSheet(); toast('รุ่นต้นแบบ: ยังไม่ส่งจริง ระบบรับข้อมูลจะเปิดในขั้นถัดไป');
});

// ติดตั้งเป็นแอป (Android/คอมฯ: ปุ่มของเบราว์เซอร์ · iPhone: แชร์ → เพิ่มไปยังหน้าจอโฮม)
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; renderAbout(); });
addEventListener('appinstalled', () => { installEvt = null; renderAbout(); toast('ติดตั้งแล้ว เปิดจอดดีจากไอคอนบนหน้าจอได้เลย'); });
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
function renderAbout() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  $('#about').innerHTML = head('เกี่ยวกับจอดดี') +
    `<p>จอดดีช่วยหาจุดจอดนอน จุดจอดฟรี ที่เที่ยว ที่กิน และปั๊ม PT สำหรับคนเดินทางด้วยรถบ้านและคาร์แคมป์ทั่วไทย ใช้ฟรี ไม่ต้องสมัครสมาชิก</p>` +
    `<p>ข้อมูลตั้งต้นจาก${esc(SRC || 'เพจ Mitthai 1997')} · ตอนนี้มี ${TOTAL.toLocaleString('th-TH')} จุด · ข้อมูลรถบ้านเติมโดยผู้ใช้ ขึ้นแอปหลังทีมงานตรวจ</p>` +
    (standalone() ? '<p class="hint">เปิดจากไอคอนบนหน้าจออยู่แล้ว</p>'
      : installEvt ? `<button type="button" class="b go" id="install">${ic('dl')}<span>ติดตั้งเป็นแอปบนเครื่องนี้</span></button>`
        : `<p class="hint">ติดตั้งเป็นไอคอนบนหน้าจอ: ${ios ? 'ใน Safari กดปุ่มแชร์ (สี่เหลี่ยมมีลูกศรขึ้น) → "เพิ่มไปยังหน้าจอโฮม"' : 'กดเมนู ⋮ ของเบราว์เซอร์ → "ติดตั้งแอป" หรือ "เพิ่มลงในหน้าจอหลัก"'}</p>`) +
    `<p class="hint">ใช้ได้แม้ไม่มีเน็ต: ข้อมูลจุดทั้งหมดเก็บในเครื่องแล้ว · แผนที่เห็นเฉพาะส่วนที่เคยเปิดดู · ระยะทางตามถนนต้องมีเน็ต</p>` +
    `<p class="hint">แผนที่ © ผู้ร่วมสร้าง OpenStreetMap · พื้นแผนที่ Stadia Maps / OpenMapTiles · ระยะทางตามถนน OSRM (FOSSGIS) · ตัวแผนที่ Leaflet` +
    (GEO ? ` · ${esc(GEO.src)}` : '') + `</p>`;
}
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
    li('<span class="lgpin c-sleep">' + ic('sleep') + '<span class="dotnote"></span></span>', 'สี่เหลี่ยมเหลือง = มีโน้ตจากเพจ Mitthai 1997 เปิดการ์ดเพื่ออ่าน') +
    li('<span class="lgpin c-sleep star">' + ic('sleep') + '</span>', 'จุดส้มมุมบน = อยู่ในทริปของฉัน') +
    li('<span class="lgme"></span>', 'ตำแหน่งของฉัน (กระพริบ = ใช้ GPS อยู่)') +
    li('<span class="lgring"></span>', 'วงระยะเส้นตรง 5 · 10 · 25 · 50 กม. จากตำแหน่งของฉัน') +
    li('<span class="lgroute"></span>', 'เส้นทางทริปของฉัน (ลากเส้นตรงตามลำดับ)') +
    `</ul><button type="button" class="b" data-open="about">${ic('info')}<span>เกี่ยวกับจอดดี</span></button>`;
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
addEventListener('online', () => { toast('กลับมามีเน็ตแล้ว'); if (st.sel != null) select(st.sel, false, true); });

// ---------- เริ่มแอป ----------
syncNight(); setView('map'); placeMe(); renderAbout();
fetch('data/points.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(J => {
  SRC = J.src; CNT = J.cnt;
  PTS = J.pts.map(([pid, n, la, lo, c, a, v, no], k) => ({ k, pid, n, nl: n.toLowerCase(), la, lo, c: c.map(i => J.cats[i]), a: a || '', v: v || '', no: no || '', d: 0 }));
  TOTAL = PTS.length;
  byK = new Map(PTS.map(p => [p.k, p])); byPid = new Map(PTS.map(p => [p.pid, p]));
  recalc(true);
  renderChips(); renderNear(); renderTrip(); renderAbout(); aiUpdate(); render();
  startGps(false); // ขอ GPS ตั้งแต่เปิดแอป (เบราว์เซอร์ถามครั้งแรกครั้งเดียว)
  // เส้นขอบอำเภอ (440 KB) โหลดทีหลัง ไม่ให้แอปเปิดช้า
  return fetch('data/geo.json').then(r => r.json()).then(G => {
    buildGeo(G); updateWhere(); refreshMeAdm(); renderAbout(); renderNear();
    if (q.value.trim()) doSearch();
  }).catch(() => { whereTxt = null; $('#where').textContent = 'ประเทศไทย'; });
}).catch(() => {
  $('#where').textContent = 'โหลดข้อมูลจุดไม่ได้';
  toast('โหลดข้อมูลจุดไม่ได้ ตรวจเน็ตแล้วเปิดแอปใหม่');
});
document.fonts && document.fonts.ready.then(draw);

// ตัวเก็บไฟล์สำหรับใช้ไม่มีเน็ต (service worker) — ใช้ได้เฉพาะเว็บจริง (https หรือ localhost)
if ('serviceWorker' in navigator && /^(https:|http:\/\/(localhost|127\.0\.0\.1))/.test(location.href)) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { /* ใช้ต่อได้ แค่ไม่มีโหมดไม่มีเน็ต */ }));
  // เปิดครั้งแรก: แผนที่โหลดไปก่อนที่ตัวเก็บไฟล์จะเริ่มทำงาน → พอเริ่มทำงานแล้ว ขอซ้ำอีกครั้งให้มันเก็บไว้
  // (ของซ้ำมาจากที่เบราว์เซอร์จำไว้ ไม่เปลืองเน็ต) · ฟอนต์ ตัวเก็บไฟล์โหลดเก็บเอง (sw.js cacheFonts)
  if (!navigator.serviceWorker.controller) {
    navigator.serviceWorker.addEventListener('controllerchange', () => tiles.redraw(), { once: true });
  }
}
})();
