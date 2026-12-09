// ตัวเก็บไฟล์ของจอดดี (service worker) — ทำให้เปิดแอปได้แม้ไม่มีเน็ต
// - ไฟล์แอป + ข้อมูลจุดทั้งหมด: เก็บตั้งแต่ติดตั้ง · ใช้ของในเครื่องก่อน แล้วแอบอัปเดตเบื้องหลัง
// - แผ่นแผนที่: เก็บเฉพาะที่เคยเปิดดู นับขนาดจริง ไม่เกิน 90 MB เก่าสุดถูกลบก่อน
//   (กติกา Stadia ข้อ 8: แอปมือถือเก็บไว้ใช้ออฟไลน์ได้ไม่เกิน 100 MB ต่อเครื่อง · ห้ามโหลดล่วงหน้าจำนวนมาก
//    เจ้าของเลือก 8 ธ.ค. 2569 ให้ถือว่าเป็นแอปมือถือ + ส่งอีเมลถาม Stadia · ถ้าเขาตอบว่าไม่ได้ → เปลี่ยนเป็นเก็บตาม cache-control 6 ชม.)
// - ฟอนต์: เก็บครั้งแรกที่โหลด
// แก้ไฟล์แอปแล้วต้องเปลี่ยนเลข VERSION ทุกครั้ง ไม่งั้นเครื่องผู้ใช้จะได้ของเก่า
const VERSION = 'jd-2026-12-09k';
const APP = 'jd-app-' + VERSION, TILES = 'jd-tiles-v2', FONTS = 'jd-fonts-v1';
const MAX_BYTES = 90e6, TRIM_TO = 80e6; // เกิน 90 MB → ลบแผ่นเก่าสุดจนเหลือ 80 MB
// ต้องตรงกับลิงก์ฟอนต์ใน index.html
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@600;700&family=IBM+Plex+Sans+Thai:wght@500;600&display=swap';
const FILES = [
  './', 'index.html', 'app.css', 'sub.js', 'app.js', 'lib/leaflet.js', 'lib/leaflet.css',
  'data/points.json', 'data/geo.json', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(APP).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => (k.startsWith('jd-app-') && k !== APP) || k === 'jd-tiles-v1').map(k => caches.delete(k))))
    .then(() => self.clients.claim())
    .then(() => cacheFonts().catch(() => null))); // ไม่มีเน็ตตอนนี้ก็ไม่เป็นไร ลองใหม่รอบหน้า
});

// เก็บฟอนต์ไว้ใช้ไม่มีเน็ต: ตัวเก็บไฟล์โหลดเองเลย ไม่รอหน้าแอป
// (เดิมรอหน้าแอปขอซ้ำ แต่ไม่ถูกเก็บ) · เอาเฉพาะชุดตัวไทย + อังกฤษ ไม่เอาเวียดนาม/ยุโรปตะวันออก
async function cacheFonts() {
  const c = await caches.open(FONTS);
  if (await c.match(FONT_CSS)) return;
  const r = await fetch(FONT_CSS);
  if (!r.ok) return;
  const css = await r.clone().text();
  const urls = [];
  for (const m of css.matchAll(/\/\*\s*([\w-]+)\s*\*\/\s*@font-face\s*{[^}]*?url\((https:[^)]+)\)/g))
    if (m[1] === 'thai' || m[1] === 'latin') urls.push(m[2]);
  await Promise.all(urls.map(u => fetch(u).then(f => { if (f.ok) return c.put(u, f); })));
  await c.put(FONT_CSS, r); // ใส่ CSS ทีหลังสุด = เป็นเครื่องหมายว่าเก็บครบแล้ว
}

// ขนาดรวมของแผ่นแผนที่: นับครั้งแรกจากป้าย x-jd-size ของทุกแผ่น แล้วบวก/ลบต่อในหน่วยความจำ
let tileBytes = null, trimming = false;
const sizeOf = r => +(r && r.headers.get('x-jd-size')) || 90000; // ไม่มีป้าย → คิดแบบหนักสุดไว้ก่อน
async function tileTotal(c) {
  if (tileBytes == null) {
    let t = 0;
    for (const k of await c.keys()) t += sizeOf(await c.match(k));
    if (tileBytes == null) tileBytes = t;
  }
  return tileBytes;
}
async function trimTiles() {
  if (trimming) return; trimming = true;
  try {
    const c = await caches.open(TILES);
    if (await tileTotal(c) <= MAX_BYTES) return;
    for (const k of await c.keys()) { // keys() เรียงตามลำดับที่เก็บ = เก่าสุดก่อน
      if (tileBytes <= TRIM_TO) break;
      tileBytes -= sizeOf(await c.match(k));
      await c.delete(k);
    }
  } finally { trimming = false; }
}
async function putTile(c, req, r) {
  const b = await r.blob(); // แผ่นแผนที่โหลดแบบ cors (crossOrigin ใน app.js) จึงอ่านขนาดได้
  await c.put(req, new Response(b, { headers: { 'Content-Type': r.headers.get('Content-Type') || 'image/png', 'x-jd-size': String(b.size) } }));
  if (tileBytes != null) tileBytes += b.size;
  await trimTiles();
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // ไฟล์ของแอปเอง: ใช้ของในเครื่องก่อน + อัปเดตเบื้องหลัง
  if (url.origin === self.location.origin) {
    e.respondWith((async () => {
      const c = await caches.open(APP);
      const hit = await c.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' ? await c.match('index.html') : null);
      const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; });
      if (hit) { e.waitUntil(net.catch(() => null)); return hit; }
      return net.catch(() => c.match('index.html'));
    })());
    return;
  }

  // แผ่นแผนที่ Stadia Maps: เคยเก็บไว้ใช้เลย · ไม่เคยเก็บ → โหลดแล้วเก็บ
  if (url.hostname === 'tiles.stadiamaps.com') {
    e.respondWith((async () => {
      const c = await caches.open(TILES), hit = await c.match(req);
      if (hit) return hit;
      try {
        const r = await fetch(req);
        if (r.ok && r.type === 'cors') e.waitUntil(putTile(c, req, r.clone())); // แบบ opaque ไม่รู้ขนาด → ไม่เก็บ
        return r;
      } catch (err) { return new Response('', { status: 504 }); } // ไม่มีเน็ตและไม่เคยเปิดตรงนี้ → แผ่นว่าง
    })());
    return;
  }

  // ฟอนต์ Google
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith((async () => {
      const c = await caches.open(FONTS), hit = await c.match(req);
      if (hit) return hit;
      try { const r = await fetch(req); if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }
      catch (err) { return new Response('', { status: 504 }); }
    })());
  }
  // อื่น ๆ (ระบบหาเส้นทาง ลิงก์ภายนอก) ปล่อยผ่าน ไม่เก็บ
});
