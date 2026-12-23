// Server lokal web Anak Pinter. Jalankan: node serve.js  -> http://localhost:4325
// File aplikasi dari app/. Video TIDAK bisa diambil langsung: aplikasi minta link bertoken (/api/video, berlaku 3 jam,
// ditandatangani HMAC), dan /v/<token> hanya melayani permintaan dari pemutar <video> di halaman ini.
// Catatan jujur: ini mencegah unduh biasa (klik kanan / buka link / salin URL), bukan perekam layar.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const PORT = +process.env.PORT || 4325, APP = __dirname, MODUL = path.join(__dirname, '../modul'), LK = path.join(__dirname, '../lembar-kerja');
const RAHASIA = process.env.AP_RAHASIA || crypto.randomBytes(32).toString('hex'), BERLAKU = 3 * 3600e3;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.bin': 'application/octet-stream', '.mp4': 'video/mp4',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
// Halaman dari luar yang boleh memutar video (mis. GitHub Pages / domain sendiri), pisahkan koma: AP_ORIGIN=https://jadilebihfit.github.io
const IZIN = (process.env.AP_ORIGIN || '').split(',').map(s => s.trim().replace(/\/$/, '')).filter(Boolean);
const IZIN_HOST = IZIN.map(o => { try { return new URL(o).host; } catch { return ''; } });
const b64 = s =>Buffer.from(s).toString('base64url'), tanda = p => crypto.createHmac('sha256', RAHASIA).update(p).digest('base64url');
const json = (res, kode, o) => { res.writeHead(kode, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };

function kirimFile(req, res, f, head) {
  fs.stat(f, (e, st) => {
    if (e || !st.isFile()) { res.writeHead(404); return res.end('tidak ada'); }
    const range = req.headers.range;
    if (range) { const [a, b] = range.replace('bytes=', '').split('-'), s = +a || 0, en = Math.min(b ? +b : st.size - 1, st.size - 1);
      res.writeHead(206, { ...head, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${s}-${en}/${st.size}`, 'Content-Length': en - s + 1 }); return fs.createReadStream(f, { start: s, end: en }).pipe(res); }
    res.writeHead(200, { ...head, 'Accept-Ranges': 'bytes', 'Content-Length': st.size }); fs.createReadStream(f).pipe(res);
  });
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x'), u = decodeURIComponent(url.pathname);
  // 1) minta link video bertoken
  if (u === '/api/video') {
    const asal = req.headers.origin;
    if (asal && IZIN.includes(asal)) { res.setHeader('Access-Control-Allow-Origin', asal); res.setHeader('Vary', 'Origin'); }
    const f = url.searchParams.get('f') || '';
    if (!/^[\w-]+\/[\w.-]+\.mp4$/.test(f) || !fs.existsSync(path.join(MODUL, f))) return json(res, 404, { error: 'video tidak ada' });
    const p = b64(JSON.stringify({ f, exp: Date.now() + BERLAKU })); return json(res, 200, { url: `/v/${p}.${tanda(p)}` });
  }
  // 2) putar video lewat token
  if (u.startsWith('/v/')) {
    const [p, sig] = u.slice(3).split('.'); let d;
    try { if (!sig || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(tanda(p)))) throw 0; d = JSON.parse(Buffer.from(p, 'base64url')); } catch { res.writeHead(403); return res.end('link tidak sah'); }
    if (d.exp < Date.now()) { res.writeHead(403); return res.end('link kedaluwarsa'); }
    const dest = req.headers['sec-fetch-dest'], ref = req.headers.referer || '';
    let hostRef = ''; try { hostRef = new URL(ref).host; } catch {}
    if ((dest && dest !== 'video' && dest !== 'empty') || (hostRef !== req.headers.host && !IZIN_HOST.includes(hostRef))) { res.writeHead(403); return res.end('hanya bisa diputar di aplikasi'); }
    return kirimFile(req, res, path.join(MODUL, d.f), { 'Content-Type': 'video/mp4', 'Content-Disposition': 'inline', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
  }
  // 3) lembar kerja: /api/lk?id=<modul> atau ?gab=<file gabungan> -> {dasar:'/lk/<token>/'}; lalu <dasar>hal/<n> (pratinjau jpg) & <dasar>pdf
  if (u === '/api/lk') {
    const asal = req.headers.origin;
    if (asal && IZIN.includes(asal)) { res.setHeader('Access-Control-Allow-Origin', asal); res.setHeader('Vary', 'Origin'); }
    const id = url.searchParams.get('id') || '', gab = url.searchParams.get('gab') || '';
    const ok = id ? /^[a-z]+-\d+$/.test(id) && fs.existsSync(path.join(LK, 'pdf', id + '.pdf')) : /^[\w .-]+\.pdf$/.test(gab) && fs.existsSync(path.join(LK, 'gabungan', gab));
    if (!ok) return json(res, 404, { error: 'lembar kerja tidak ada' });
    const p = b64(JSON.stringify(id ? { id, exp: Date.now() + BERLAKU } : { gab, exp: Date.now() + BERLAKU })); return json(res, 200, { dasar: `/lk/${p}.${tanda(p)}/` });
  }
  if (u.startsWith('/lk/')) {
    const [tok, jenis, n] = u.slice(4).split('/'), [p, sig] = (tok || '').split('.'); let d;
    try { if (!sig || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(tanda(p)))) throw 0; d = JSON.parse(Buffer.from(p, 'base64url')); } catch { res.writeHead(403); return res.end('link tidak sah'); }
    if (d.exp < Date.now()) { res.writeHead(403); return res.end('link kedaluwarsa'); }
    const asal = req.headers.origin; if (asal && IZIN.includes(asal)) { res.setHeader('Access-Control-Allow-Origin', asal); res.setHeader('Vary', 'Origin'); }
    const dest = req.headers['sec-fetch-dest'], ref = req.headers.referer || ''; let hostRef = ''; try { hostRef = new URL(ref).host; } catch {}
    if ((dest && dest !== 'image' && dest !== 'empty') || (hostRef !== req.headers.host && !IZIN_HOST.includes(hostRef))) { res.writeHead(403); return res.end('hanya bisa dibuka di aplikasi'); }
    const priv = { 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' };
    if (jenis === 'hal' && d.id && /^\d{1,2}$/.test(n)) return kirimFile(req, res, path.join(LK, 'pratinjau', `${d.id}-${n}.jpg`), { ...priv, 'Content-Type': 'image/jpeg' });
    if (jenis === 'pdf') { const f = d.id ? path.join(LK, 'pdf', d.id + '.pdf') : path.join(LK, 'gabungan', d.gab), nama = d.id ? `Lembar Kerja Anak Pinter - ${d.id}.pdf` : d.gab;
      return kirimFile(req, res, f, { ...priv, 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${nama}"` }); }
    res.writeHead(404); return res.end();
  }
  // 4) file aplikasi (folder modul/ tidak dibuka sama sekali)
  const f = path.join(APP, u.endsWith('/') ? u + 'index.html' : u);
  if (!path.resolve(f).startsWith(path.resolve(APP) + path.sep) || /(^|[\\/])(serve|bangun)\.js$/.test(f)) { res.writeHead(403); return res.end(); }
  const type = MIME[path.extname(f).toLowerCase()]; if (!type) { res.writeHead(404); return res.end(); }
  kirimFile(req, res, f, { 'Content-Type': type, 'Cache-Control': type.startsWith('image') ? 'public, max-age=86400' : 'no-cache' });
}).listen(PORT, () => console.log('Anak Pinter: http://localhost:' + PORT));
