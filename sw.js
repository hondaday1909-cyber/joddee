// ตัวเก็บไฟล์ของจอดดี (service worker) — ทำให้เปิดแอปได้แม้ไม่มีเน็ต
// - ไฟล์แอป + ข้อมูลจุดทั้งหมด: เก็บทั้งชุดตอนติดตั้ง แล้วใช้ชุดนั้นอย่างเดียว · ได้ของใหม่เมื่อเลขเวอร์ชันเปลี่ยนเท่านั้น (ทั้งชุดพร้อมกัน)
//   แชท 37: เดิม "ใช้ของในเครื่องก่อน แล้วแอบอัปเดตทีละไฟล์" + ติดตั้งผ่านแคชเบราว์เซอร์ (GitHub Pages สั่งจำไฟล์ 10 นาที)
//   → ไฟล์รุ่นเก่า/ใหม่ปนกัน แอปค้างหลังอัปเดต ต้องเปิด 2–3 ครั้ง (ทดสอบ _work\upd37\t-stale.js)
// - แผ่นแผนที่: เก็บเฉพาะที่เคยเปิดดู นับขนาดจริง ไม่เกิน 90 MB เก่าสุดถูกลบก่อน
//   (กติกา Stadia ข้อ 8: แอปมือถือเก็บไว้ใช้ออฟไลน์ได้ไม่เกิน 100 MB ต่อเครื่อง · ห้ามโหลดล่วงหน้าจำนวนมาก)
//   Stadia ตอบอีเมลแล้ว (9 ธ.ค. 2569 · จดใน เอกสาร\อีเมลถาม-Stadia.md): PWA บนมือถือ = แอปมือถือ ใช้ข้อยกเว้นได้ แต่
//   ① มีเน็ต → ต้องโหลดแผ่นจาก Stadia ตามปกติ ใช้ของที่เก็บไว้เฉพาะตอนไม่มีเน็ต (= โหลดจากเน็ตก่อน)
//   ② ข้อยกเว้นเป็นของอุปกรณ์มือถือเท่านั้น → บนคอมฯ ไม่เก็บแผ่นแผนที่เลย (ใช้แคชปกติของเบราว์เซอร์)
// - ฟอนต์: เก็บครั้งแรกที่โหลด
// แก้ไฟล์แอปแล้วต้องเปลี่ยนเลขใน version.js ทุกครั้ง ไม่งั้นเครื่องผู้ใช้จะได้ของเก่า
// (app.js สั่งลงทะเบียนแบบ updateViaCache:'none' → เบราว์เซอร์เช็ก sw.js + version.js จากเว็บทุกครั้ง ไม่ใช้ของที่จำไว้)
importScripts('version.js');
const VERSION = 'jd-' + self.JD_VER;
const APP = 'jd-app-' + VERSION, TILES = 'jd-tiles-v3', FONTS = 'jd-fonts-v1';
const MAX_BYTES = 90e6, TRIM_TO = 80e6; // เกิน 90 MB → ลบแผ่นเก่าสุดจนเหลือ 80 MB
// มือถือ/แท็บเล็ตหรือไม่ (iPad ที่แจ้งตัวเป็น Mac จะนับเป็นคอมฯ = ไม่เก็บ ฝั่งปลอดภัยตามกติกา)
const MOBILE = (self.navigator.userAgentData && self.navigator.userAgentData.mobile) || /Android|iPhone|iPad|iPod|Mobile/i.test(self.navigator.userAgent);
const NET_WAIT = 8000; // มือถือ: รอเน็ตนานสุด 8 วิ (สัญญาณอ่อนบนดอย) แล้วใช้แผ่นที่เก็บไว้ · โหลดต่อเบื้องหลังเพื่ออัปเดต
// ต้องตรงกับลิงก์ฟอนต์ใน index.html
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@600;700&family=IBM+Plex+Sans+Thai:wght@500;600&display=swap';
const FILES = [
  './', 'index.html', 'app.css', 'version.js', 'sub.js', 'app.js', 'lib/leaflet.js', 'lib/leaflet.css',
  'data/points.json', 'data/geo.json', 'data/th.json', 'data/close.json', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
];

// ติดตั้ง: โหลดทุกไฟล์จากเว็บจริง (cache:'reload' = ไม่ใช้ของที่เบราว์เซอร์จำไว้) → ชุดของรุ่นนี้ใหม่ครบทุกไฟล์
// ไฟล์ไหนโหลดไม่ได้ = ติดตั้งไม่สำเร็จ ใช้รุ่นเดิมต่อ แล้วลองใหม่ตอนเปิดครั้งหน้า (ไม่มีทางได้ชุดครึ่ง ๆ กลาง ๆ)
self.addEventListener('install', e => {
  e.waitUntil(caches.open(APP).then(c => Promise.all(FILES.map(f => fetch(f, { cache: 'reload' }).then(r => {
    if (!r.ok) throw new Error(f + ' ' + r.status);
    return c.put(f, r);
  })))).then(() => self.skipWaiting()).catch(err => caches.delete(APP).then(() => { throw err; })));
});
self.addEventListener('activate', e => {
  // คอมฯ: ลบแผ่นแผนที่ที่เคยเก็บไว้ (รุ่นก่อนเก็บทุกเครื่อง)
  // jd-tiles-v2 = แผ่นแบบ Alidade Smooth เดิม → เปลี่ยนเป็น Outdoors (แชท 33) ใช้ไม่ได้แล้ว ลบคืนที่ให้เครื่อง
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => (k.startsWith('jd-app-') && k !== APP) || k === 'jd-tiles-v1' || k === 'jd-tiles-v2' || (!MOBILE && k === TILES)).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
  // ฟอนต์ไม่อยู่ในงานที่ต้องรอ: ระหว่างเริ่มงาน หน้าแอปขออะไรต้องรอทั้งหมด (เน็ตช้า = แผนที่ค้าง · แชท 37)
  // ตรงนี้ลองเก็บแบบไม่รอ · ถ้ายังไม่ครบ ลองใหม่ทุกครั้งที่เปิดแอป (ดู fetch ด้านล่าง)
  cacheFonts().catch(() => null);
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

  // ไฟล์ของแอปเอง: ใช้จากชุดของรุ่นนี้อย่างเดียว (ไม่แอบอัปเดตทีละไฟล์ = ไม่มีทางได้ไฟล์ต่างรุ่นปนกัน)
  // ไม่มีในชุด (เช่น ชุดถูกเครื่องลบทิ้งเพราะที่เต็ม) → โหลดจากเว็บตามปกติ
  if (url.origin === self.location.origin) {
    const nav = req.mode === 'navigate';
    if (nav) e.waitUntil(cacheFonts().catch(() => null)); // เก็บแล้ว = เช็กเร็ว ไม่โหลดซ้ำ
    e.respondWith((async () => {
      const c = await caches.open(APP);
      const hit = nav ? await c.match('./') || await c.match('index.html') : await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      try { return await fetch(req); }
      catch (err) { return (nav && await c.match('index.html')) || new Response('', { status: 504 }); }
    })());
    return;
  }

  // แผ่นแผนที่ Stadia Maps (มือถือเท่านั้น · คอมฯ ปล่อยผ่านให้เบราว์เซอร์โหลดตามปกติ)
  // โหลดจากเน็ตก่อนเสมอ แล้วเก็บไว้ · ไม่มีเน็ต/เน็ตไม่ตอบใน 8 วิ → ใช้แผ่นที่เคยเก็บไว้
  if (url.hostname === 'tiles.stadiamaps.com' && MOBILE) {
    e.respondWith((async () => {
      const c = await caches.open(TILES);
      const net = fetch(req).then(r => {
        if (r.ok && r.type === 'cors') e.waitUntil(putTile(c, req, r.clone())); // แบบ opaque ไม่รู้ขนาด → ไม่เก็บ
        return r;
      });
      e.waitUntil(net.catch(() => null));
      const slow = new Promise(res => setTimeout(() => res('slow'), NET_WAIT));
      const first = await Promise.race([net.catch(() => 'fail'), slow]);
      if (first !== 'fail' && first !== 'slow' && first.ok) return first;
      const hit = await c.match(req);
      if (hit) return hit;
      if (first === 'slow') { try { return await net; } catch (err) { /* ตกลงไปแผ่นว่าง */ } }
      if (first !== 'fail' && first !== 'slow') return first; // เน็ตตอบแต่ไม่ ok และไม่มีของเก็บ → ส่งตามที่ได้
      return new Response('', { status: 504 }); // ไม่มีเน็ตและไม่เคยเปิดตรงนี้ → แผ่นว่าง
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
