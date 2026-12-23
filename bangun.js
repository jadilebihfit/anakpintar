// Kumpulkan data semua modul -> sumber/katalog.json, lalu dienkripsi jadi app/platformlms/data/katalog.bin (+ poster tiap modul). Jalankan ulang setiap ada modul baru.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const AKAR = path.join(__dirname, '..'), MODUL = path.join(AKAR, 'modul'), OUT = path.join(__dirname, 'platformlms/data');
fs.mkdirSync(path.join(OUT, 'poster'), { recursive: true });
const DAFTAR = require(path.join(AKAR, 'cetak/modul.json'));
const durasi = f => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim();

// waktu mulai tiap sub-topik di materi.mp4 (dari data beat render)
function bab(id, naskah) {
  try {
    const html = fs.readFileSync(path.join(MODUL, id, '_proyek/materi/index.html'), 'utf8');
    const i = html.indexOf('"beats":['); let d = 0, k = i + 8;
    for (; k < html.length; k++) { const c = html[k]; if (c === '[') d++; else if (c === ']' && !--d) break; }
    const beats = JSON.parse(html.slice(i + 8, k + 1));
    let idx = 0; return naskah.video.map((v, vi) => { const mulai = beats[idx]?.at ?? 0; const s = v.beats.findIndex(b => b.v && b.v.jenis === 'selesai');
      idx += vi === naskah.video.length - 1 || s < 0 ? v.beats.length : s; return Math.max(0, +(mulai - 0.6).toFixed(1)); });
  } catch { return null; }
}

const katalog = [];
for (const m of DAFTAR) {
  const dir = path.join(MODUL, m.id), sf = path.join(dir, 'soal.json');
  if (!fs.existsSync(sf) || !fs.existsSync(path.join(dir, 'materi.mp4'))) { console.log('lewati', m.id); continue; }
  const soal = JSON.parse(fs.readFileSync(sf, 'utf8')), naskah = JSON.parse(fs.readFileSync(path.join(dir, 'naskah.json'), 'utf8'));
  let rk = null; try { rk = JSON.parse(fs.readFileSync(path.join(dir, 'rangkuman.json'), 'utf8')).bagian; } catch {}
  const poster = path.join(OUT, 'poster', m.id + '.jpg');
  if (!fs.existsSync(poster)) execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', '2.5', '-i', path.join(dir, 'materi.mp4'), '-frames:v', '1', '-vf', 'scale=640:-2', '-q:v', '4', poster]);
  const mulai = bab(m.id, naskah);
  katalog.push({ id: m.id, judul: m.judul, bagian: m.bagian, level: m.level, gaya: m.gaya, durasi: Math.round(durasi(path.join(dir, 'materi.mp4'))),
    subtopik: soal.subtopik.map((s, i) => ({ judul: s.judul, mulai: mulai ? mulai[i] : null, rangkuman: rk ? rk[i] : null, soal: s.soal })) });
}
const kode = require('../kode.js');   // di luar repo: katalog polos & kode akses nggak pernah ikut ke-push
fs.writeFileSync(kode.KATALOG, JSON.stringify(katalog)); kode.kunci();
console.log(katalog.length, 'modul ·', katalog.reduce((a, m) => a + m.subtopik.length, 0), 'sub-topik ·', katalog.filter(m => m.subtopik.every(s => s.rangkuman)).length, 'modul sudah ada rangkuman');
