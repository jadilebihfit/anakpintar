/* Anak Pinter — web belajar (SPA tanpa framework). Progres disimpan di localStorage perangkat ini.
   ALUR (permintaan user 11 Des 2026), berurutan & terkunci:
   1) tonton video modul → 2) per bagian: Rangkuman (orang tua membacakan + membimbing latihan, lalu menilai)
   → 3) Soal anak (berilustrasi) → 4) Pembahasan semua soal (video) → 5) Nilai & peringkat → bagian/modul berikutnya.
   Antar pelajaran (Berhitung, Menulis, Membaca, Ngaji, Doa, Surat) bebas dipilih, tapi di dalam satu pelajaran
   level berikutnya terkunci sampai level sebelumnya selesai. */
const $ = s => document.querySelector(s), isi = $('#isi');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const BAGIAN = { Berhitung: ['🔢', '#FFC93C', 'hitung'], Menulis: ['✏️', '#6EC1EE', 'tulis'], Membaca: ['📚', '#FF8FAB', 'baca'], Ngaji: ['📗', '#2BB39A', 'ngaji'], Doa: ['🤲', '#A98BEA', 'doa'], Surat: ['📖', '#F2A65A', 'ngaji'], Inggris: ['🔤', '#7A5BD6', 'baca'] };
const BENDA = { bola: '⚽', bintang: '⭐', balon: '🎈', pensil: '✏️', apel: '🍎', ikan: '🐟', bunga: '🌸', permen: '🍬', kotak: '📦', buku: '📕', kucing: '🐱', rumah: '🏠', susu: '🥛', kue: '🍪', matahari: '☀️' };
const WARNA = { merah: '#F26B5B', biru: '#6EC1EE', kuning: '#FFC93C', hijau: '#2BB39A', pink: '#FF8FAB', ungu: '#A98BEA', oranye: '#F2A65A' };
const NILAI_ORTU = [['Belum bisa', 0, '😅'], ['Dengan bantuan', 1, '🙂'], ['Bisa sendiri', 2, '🤩']];
const ilus = n => `ilus/${n}.png`;
let K = [];

/* ---------------- progres, skor, peringkat ---------------- */
const KUNCI = 'anakpinter.v1';
let P = (() => { try { return JSON.parse(localStorage.getItem(KUNCI)) || {}; } catch { return {}; } })();
P.m ||= {};
const simpan = () => localStorage.setItem(KUNCI, JSON.stringify(P));
const pm = id => (P.m[id] ||= { rk: {}, lt: {} });
const cari = id => K.find(m => m.id === id);
function skorRk(id, i) {
  const r = P.m[id]?.rk?.[i]; if (!r?.selesai) return null;
  const n = cari(id).subtopik[i].rangkuman?.latihan?.length || 0; if (!n) return 100;
  return Math.round((r.nilai || []).reduce((a, b) => a + (b || 0), 0) / (2 * n) * 100);
}
const skorLt = (id, i) => { const r = P.m[id]?.lt?.[i]; return r ? Math.round(r.terbaik / r.total * 100) : null; };
function infoModul(m) {
  const n = m.subtopik.length, rk = m.subtopik.map((_, i) => skorRk(m.id, i)), lt = m.subtopik.map((_, i) => skorLt(m.id, i));
  const semua = [...rk, ...lt], tonton = !!P.m[m.id]?.tonton, langkah = (tonton ? 1 : 0) + semua.filter(x => x != null).length, total = 1 + 2 * n;
  const rata = a => a.some(x => x != null) ? Math.round(a.reduce((s, x) => s + (x || 0), 0) / n) : null;
  return { rk, lt, tonton, persen: Math.round(langkah / total * 100), selesai: langkah === total, mulai: langkah > 0,
    skor: Math.round(semua.reduce((a, b) => a + (b || 0), 0) / semua.length), rataRk: rata(rk), rataLt: rata(lt) };
}
const sebelum = m => { const s = K.filter(x => x.bagian === m.bagian); return s[s.indexOf(m) - 1]; };
const terkunci = m => { const s = sebelum(m); return !!s && !infoModul(s).selesai; };
const berikutnya = m => { const s = K.filter(x => x.bagian === m.bagian); return s[s.indexOf(m) + 1]; };
const bintangDari = s => s == null ? 0 : s >= 85 ? 3 : s >= 60 ? 2 : s > 0 ? 1 : 0;
const bintangHTML = (n, maks = 3) => `<span class="bintang">${'★'.repeat(n)}<span class="mati">${'★'.repeat(maks - n)}</span></span>`;
const medali = s => s == null ? null : s >= 85 ? ['🥇', 'Juara Emas'] : s >= 60 ? ['🥈', 'Juara Perak'] : s > 0 ? ['🥉', 'Juara Perunggu'] : ['🎗️', 'Pejuang Hebat'];
function totalBintang() { let t = 0; for (const m of K) m.subtopik.forEach((_, i) => { t += bintangDari(skorRk(m.id, i)) + bintangDari(skorLt(m.id, i)); }); return t; }
const GELAR = [[0, 'Bintang Pemula'], [20, 'Bintang Rajin'], [60, 'Bintang Pinter'], [120, 'Bintang Juara'], [200, 'Bintang Bersinar']];
const gelar = () => { const t = totalBintang(); let g = GELAR[0], nx = null; for (const x of GELAR) { if (t >= x[0]) g = x; else { nx = x; break; } } return { t, nama: g[1], nx }; };
const menit = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const poster = id => `data/poster/${id}.jpg`;

/* ---------------- video (link bertoken, tanpa tombol unduh) ---------------- */
// Video & lembar kerja diambil dari Cloudflare (Worker anakpinter-video + R2, sumber: ../r2).
// Cuma kalau dibuka lewat serve.js lokal (port 4325) pakai server yang sama.
const SERVER_VIDEO = 'https://anakpinter-video.anakpinter-r2.workers.dev/';
const SERVER = location.port === '4325' ? location.origin + '/' : SERVER_VIDEO;
async function pasangSrc(v, id, file) {
  try { const r = await fetch(SERVER + 'api/video?f=' + encodeURIComponent(id + '/' + file)); const j = await r.json(); if (j.url) { v.src = SERVER ? new URL(j.url, SERVER).href : j.url; return; } } catch {}
  v.outerHTML = '<p class="kosong">Video belum bisa diputar. Pastikan aplikasi dibuka lewat server Anak Pinter.</p>';
}
const tagVideo = (idEl, extra = '') => bungkusVideo(`<video id="${idEl}" controls playsinline preload="metadata" controlslist="nodownload noremoteplayback" disablepictureinpicture disableremoteplayback ${extra}></video>`);

/* ---------------- kecepatan video (kayak YouTube), berlaku & diingat untuk semua video ---------------- */
const LAJU = [.5, .75, 1, 1.25, 1.5, 1.75, 2], KUNCI_LAJU = 'anakpinter.laju';
let laju = (() => { try { const x = +localStorage.getItem(KUNCI_LAJU); return LAJU.includes(x) ? x : 1; } catch { return 1; } })();
const teksLaju = x => String(x).replace('.', ',') + 'x';
const isiLaju = () => LAJU.map(x => `<button type="button" data-laju="${x}" aria-pressed="${x === laju}">${x === 1 ? 'Normal' : teksLaju(x)}</button>`).join('');
function bungkusVideo(video) {
  return `<div class="vid-laju">${video}<div class="laju"><b class="laju-judul"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 18a9 9 0 1 1 15 0M12 14l4-5"/><circle cx="12" cy="14" r="1.6"/></svg>Kecepatan video</b><button type="button" class="laju-buka" aria-expanded="false" aria-label="Ubah kecepatan video"><span>${teksLaju(laju)}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><div class="laju-menu" role="group" aria-label="Pilih kecepatan video" hidden>${isiLaju()}</div></div></div>`;
}
function terapkanLaju(v) { v.defaultPlaybackRate = laju; if (v.playbackRate !== laju) v.playbackRate = laju; }
function tutupLaju(kecuali) { document.querySelectorAll('.laju-menu:not([hidden])').forEach(m => { if (m !== kecuali) { m.hidden = true; m.previousElementSibling.setAttribute('aria-expanded', 'false'); } }); }
function setLaju(x) {
  laju = x; try { localStorage.setItem(KUNCI_LAJU, x); } catch {}
  document.querySelectorAll('.vid-laju video').forEach(terapkanLaju);
  document.querySelectorAll('.laju-buka span').forEach(s => { s.textContent = teksLaju(x); });
  document.querySelectorAll('[data-laju]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.laju === x)));
}
document.addEventListener('click', e => {
  const buka = e.target.closest('.laju-buka'), pilih = e.target.closest('[data-laju]');
  if (buka) { const m = buka.nextElementSibling; tutupLaju(m); m.hidden = !m.hidden; buka.setAttribute('aria-expanded', String(!m.hidden)); return; }
  if (pilih) setLaju(+pilih.dataset.laju);
  tutupLaju();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') tutupLaju(); });
// event video tidak menggelembung, jadi ditangkap di fase capture (video dibuat belakangan pun kena)
for (const ev of ['loadstart', 'loadedmetadata', 'play']) document.addEventListener(ev, e => { if (e.target.closest?.('.vid-laju')) terapkanLaju(e.target); }, true);
// kecepatan diganti dari menu bawaan browser (misal waktu layar penuh) -> ikut disimpan
document.addEventListener('ratechange', e => { const v = e.target; if (v.closest?.('.vid-laju') && v.readyState > 0 && v.playbackRate !== laju && LAJU.includes(v.playbackRate)) setLaju(v.playbackRate); }, true);
document.addEventListener('contextmenu', e => { if (e.target.closest('video')) e.preventDefault(); });

/* ---------------- tampilan umum ---------------- */
function kartuAnak() { const g = gelar(); $('#kartuAnak').innerHTML = `<small>${esc(g.nama.toUpperCase())}</small><b>${esc(P.nama || 'Belum diisi')}</b><span>⭐ ${g.t} bintang</span>`; }
function modal(html) { $('#modalKotak').innerHTML = html; $('#modal').hidden = false; }
function tutupModal() { $('#modal').querySelectorAll('video').forEach(v => v.pause()); $('#modal').hidden = true; }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal' || e.target.closest('[data-tutup]')) tutupModal(); });
function sapa() { const j = new Date().getHours(); return j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam'; }
function kartuModul(m) {
  const f = infoModul(m), [ik] = BAGIAN[m.bagian] || ['📘'], kunci = terkunci(m), md = f.selesai ? medali(f.skor) : null;
  return `<a class="kartu km ${kunci ? 'terkunci' : ''}" href="#/m/${m.id}">
    <div class="gb" style="background-image:url(${poster(m.id)})"><span class="lencana lv">${ik} ${esc(m.bagian)} · ${esc(m.level)}</span>${md ? `<span class="lencana ok">${md[0]} Selesai</span>` : ''}
      ${kunci ? `<div class="gembok"><img src="${ilus('gembok')}" alt=""><span>Selesaikan level ${esc(sebelum(m).level)} dulu</span></div>` : ''}</div>
    <div class="tx"><h3>${esc(m.judul)}</h3>
      <div class="meta"><span>▶ ${menit(m.durasi)} · ${m.subtopik.length} bagian</span>${f.mulai ? bintangHTML(bintangDari(f.skor)) : `<span class="kosong">${kunci ? '🔒 Terkunci' : 'Belum mulai'}</span>`}</div>
      <div class="bar"><i style="width:${f.persen}%"></i></div></div></a>`;
}

/* ---------------- beranda & daftar ---------------- */
function beranda() {
  const bag = Object.keys(BAGIAN).filter(b => K.some(m => m.bagian === b));
  const aktif = bag.map(b => K.filter(m => m.bagian === b).find(m => !infoModul(m).selesai)).filter(Boolean);
  const lanjutM = aktif.find(m => infoModul(m).mulai) || aktif[0] || K[0], f = infoModul(lanjutM), g = gelar();
  const sel = K.filter(m => infoModul(m).selesai).length, rkSel = K.reduce((a, m) => a + infoModul(m).rk.filter(x => x != null).length, 0);
  const totPersen = Math.round(K.reduce((a, m) => a + infoModul(m).persen, 0) / K.length);
  return `
  <div class="judul-hal"><div><h1>${sapa()}, ${esc(P.nama || 'Anak Pinter')}!</h1><p>Yuk lanjut belajar bareng Andi dan Intan. Ayah/Bunda dampingi, ya.</p></div>
    <div class="cincin" style="--p:${totPersen}"><b>${totPersen}%</b></div></div>
  ${kartuPasang()}
  ${typeof kartuMain === 'function' ? kartuMain() : ''}
  <section class="lanjut">
    <div class="vid-tut">${bungkusVideo('<video controls playsinline preload="none" poster="data/tutorial.jpg" src="data/tutorial.mp4"></video>')}</div>
    <div><small>VIDEO TUTORIAL · TONTON DULU, YA</small><h3>Cara pakai Anak Pinter</h3>
      <span class="lencana">🎬 Bareng Andi & Intan · 3:56</span>
      <ol class="alur-mini"><li>Tonton video</li><li>Rangkuman bersama Ayah/Bunda</li><li>Kerjakan soal</li><li>Lihat pembahasan</li><li>Dapat nilai & medali</li><li>Main 10 menit, belajar 30 menit, main lagi</li></ol>
      <a class="tombol" href="#/m/${lanjutM.id}">▶ ${f.mulai ? 'Lanjut belajar' : 'Mulai belajar'}: ${esc(lanjutM.judul)}</a></div>
  </section>
  <a class="kartu lk-beranda" href="#/lembar"><span class="lk-ik">🖨️</span><div style="flex:1"><b>Lembar Kerja Cetak</b><small>${LKK ? LKK.modul.reduce((a, m) => a + m.lembar.length, 0) + ' lembar latihan dari ' + LKK.modul.length + ' modul' : 'Lembar latihan tiap modul'} + kunci jawaban. Lihat dulu, lalu unduh &amp; print.</small></div><span class="tombol">Buka →</span></a>
  <div class="stat">
    <div class="kartu"><img class="ik-img" src="${ilus('piala')}" alt=""><div><b>${g.t} ⭐</b><span>${esc(g.nama)}${g.nx ? ` · ${g.nx[0] - g.t} lagi jadi ${esc(g.nx[1])}` : ''}</span></div></div>
    <div class="kartu"><img class="ik-img" src="${ilus('hore')}" alt=""><div><b>${sel}/${K.length}</b><span>modul selesai</span></div></div>
    <div class="kartu"><img class="ik-img" src="${ilus('ortu')}" alt=""><div><b>${rkSel}</b><span>rangkuman bersama orang tua</span></div></div>
  </div>
  <h2 class="bag">Pilih pelajaran <a href="#/rapor">Lihat rapor →</a></h2>
  <div class="grid-modul">${bag.map(b => { const ms = K.filter(m => m.bagian === b), p = Math.round(ms.reduce((a, m) => a + infoModul(m).persen, 0) / ms.length), kini = ms.find(m => !infoModul(m).selesai);
    return `<a class="kartu pel" href="#/m/${(kini || ms[0]).id}" style="--w:${BAGIAN[b][1]}"><img src="${ilus(BAGIAN[b][2])}" alt="">
      <div style="flex:1"><b>${b}</b><small>${kini ? 'Sekarang: level ' + esc(kini.level) + ' · ' + esc(kini.judul) : '✓ Semua level selesai'}</small><small>${ms.filter(m => infoModul(m).selesai).length}/${ms.length} level</small><div class="bar"><i style="width:${p}%;background:${BAGIAN[b][1]}"></i></div></div></a>`; }).join('')}</div>`;
}
function daftarModul(q) {
  const b = q.get('b') || 'Semua', bag = ['Semua', ...Object.keys(BAGIAN).filter(x => K.some(m => m.bagian === x))];
  const ms = b === 'Semua' ? K : K.filter(m => m.bagian === b);
  return `<div class="judul-hal"><div><h1>Semua Modul</h1><p>Pilih pelajaran mana saja. Di tiap pelajaran, selesaikan level demi level ya.</p></div></div>
  <div class="tab-bag">${bag.map(x => `<button class="${x === b ? 'aktif' : ''}" onclick="location.hash='#/modul?b=${encodeURIComponent(x)}'">${x === 'Semua' ? 'Semua' : BAGIAN[x][0] + ' ' + x}</button>`).join('')}</div>
  <div class="grid-modul">${ms.map(kartuModul).join('')}</div>`;
}

/* ---------------- halaman modul ---------------- */
function halKunci(m) {
  const s = sebelum(m);
  return `<div class="jejak"><a class="kembali" href="#/modul?b=${encodeURIComponent(m.bagian)}">‹ ${esc(m.bagian)}</a></div>
  <div class="kartu hasil"><img class="ilus-besar" src="${ilus('gembok')}" alt=""><h1>Level ${esc(m.level)} masih terkunci</h1>
  <p style="font-size:18px;color:var(--tinta2)">Selesaikan dulu <b>${esc(s.level)} · ${esc(s.judul)}</b> sampai semua langkahnya beres, ya.</p>
  <a class="tombol toska" href="#/m/${s.id}">Buka level ${esc(s.level)} →</a></div>`;
}
function halModul(id) {
  const m = cari(id); if (!m) return '<p class="kosong">Modul tidak ditemukan.</p>';
  if (terkunci(m)) return halKunci(m);
  const f = infoModul(m), adaBab = m.subtopik.every(s => s.mulai != null), md = f.selesai ? medali(f.skor) : null, nx = berikutnya(m);
  setTimeout(() => pasangVideo(m), 0);
  const langkahKartu = (href, ik, judul, ket, skor, kunci, pesan) => `<a class="th ${skor != null ? 'selesai' : ''} ${kunci ? 'kunci' : ''}" href="${kunci ? 'javascript:void(0)' : href}" ${kunci ? `onclick="alert('${pesan}')"` : ''}>
    <span class="ik">${kunci ? '🔒' : ik}</span><div><b>${judul}</b><span>${ket}</span></div><span class="nilai">${skor != null ? skor + '<small>%</small><br>' + bintangHTML(bintangDari(skor)) : ''}</span></a>`;
  return `<div class="jejak"><a class="kembali" href="#/modul?b=${encodeURIComponent(m.bagian)}">‹ ${esc(m.bagian)}</a><span>Level ${esc(m.level)}</span></div>
  <div class="modul-lay"><div>
    <div class="vid">${tagVideo('vMateri', `poster="${poster(id)}"`)}</div>
    ${adaBab ? `<div class="babbar" id="babbar">${m.subtopik.map((s, i) => `<button data-t="${s.mulai}" title="${esc(s.judul)}">${i + 1}. ${esc(s.judul)}</button>`).join('')}</div>` : ''}
    <h1 style="font-size:32px;margin:16px 0 4px">${esc(m.judul)}</h1>
    <span class="lencana">${BAGIAN[m.bagian][0]} ${esc(m.bagian)} · video ${menit(m.durasi)}</span>
    ${f.tonton ? `<div class="bawah-aksi" style="justify-content:flex-end;margin-top:14px"><a class="tombol toska" href="#/m/${id}/rk/${Math.max(0, f.rk.findIndex(x => x == null))}">Lanjut ⏭</a></div>` : `<div class="info-tonton"><img src="${ilus('tanya')}" alt=""><div style="flex:1"><b>Langkah 1: tonton videonya dulu, ya!</b><br>Sudah selesai atau mau lanjut? Tekan tombol Lanjut.</div><button class="tombol toska" id="lewatVideo">Lanjut ⏭</button></div>`}
    <div class="langkah">${m.subtopik.map((s, i) => `<div class="kartu sub"><h3><span class="no">${i + 1}</span>${esc(s.judul)}</h3><div class="tahap">
        ${langkahKartu(`#/m/${id}/rk/${i}`, '👨‍👩‍👧', 'Rangkuman bersama orang tua', `Dibacakan + ${s.rangkuman?.latihan?.length || 0} latihan dibimbing`, f.rk[i], !f.tonton, 'Tonton video modul dulu, atau tekan tombol Lanjut di bawah video.')}
        ${langkahKartu(`#/m/${id}/lt/${i}`, '🧒', 'Soal anak + pembahasan', `${s.soal.length} soal bergambar`, f.lt[i], f.rk[i] == null, 'Selesaikan rangkuman bersama Ayah/Bunda dulu, ya.')}
      </div></div>`).join('')}</div>
    ${f.selesai && !nx ? `<div class="kartu selesai-modul"><img src="${ilus('piala')}" alt=""><div><h3>Semua level ${esc(m.bagian)} selesai! ${md[0]}</h3><p>Sertifikatmu sudah siap.</p></div><a class="tombol" href="#/sertifikat/${encodeURIComponent(m.bagian)}">🎓 Ambil sertifikat</a></div>` : ''}
    ${f.selesai && nx ? `<div class="kartu selesai-modul"><img src="${ilus('hore')}" alt=""><div><h3>Modul selesai! ${md[0]} ${md[1]}</h3><p>Level ${esc(nx.level)} sudah terbuka.</p></div><a class="tombol" href="#/m/${nx.id}">Lanjut: ${esc(nx.judul)} →</a></div>` : ''}
  </div>
  <aside class="panel">
    <div class="kartu"><h3>Nilai modul</h3>${md ? `<div class="medali">${md[0]} <span>${md[1]}</span></div>` : ''}<div class="skor-besar">${f.mulai ? f.skor : '–'}</div>${bintangHTML(bintangDari(f.mulai ? f.skor : null))}
      <div style="display:flex;gap:16px;margin-top:12px;font-size:13px;font-weight:700;color:var(--tinta2)"><span>Rangkuman: <b>${f.rataRk ?? '–'}</b></span><span>Soal: <b>${f.rataLt ?? '–'}</b></span></div>
      <div class="bar" style="margin-top:12px"><i style="width:${f.persen}%"></i></div><small style="font-weight:700;color:var(--tinta2)">${f.persen}% langkah selesai</small></div>
    <div class="kartu"><h3>Langkah belajar</h3><div class="cek">
      <div class="${f.tonton ? 'ya' : ''}"><span class="bul">✓</span>Tonton video modul</div>
      ${m.subtopik.map((s, i) => `<div class="${f.rk[i] != null ? 'ya' : ''}"><span class="bul">✓</span>Rangkuman ${i + 1} bersama orang tua</div><div class="${f.lt[i] != null ? 'ya' : ''}"><span class="bul">✓</span>Soal & pembahasan ${i + 1}</div>`).join('')}
    </div></div>
  </aside></div>`;
}
function pasangVideo(m) {
  const v = $('#vMateri'); if (!v) return; const d = pm(m.id); pasangSrc(v, m.id, 'materi.mp4');
  v.addEventListener('loadedmetadata', () => { if (d.posisi && d.posisi < v.duration - 5) v.currentTime = d.posisi; }, { once: true });
  // "sudah ditonton" = benar-benar diputar ≥ 85% durasi (lompat ke akhir tidak dihitung)
  let t0 = 0, akhir = 0; d.detik ||= 0;
  v.addEventListener('timeupdate', () => {
    const dt = v.currentTime - akhir; akhir = v.currentTime; if (dt > 0 && dt < 1.5 * Math.max(1, v.playbackRate) && !v.paused) d.detik += dt;
    if (!d.tonton && v.duration && d.detik >= v.duration * .85) { d.tonton = true; d.posisi = v.currentTime; simpan(); render(); return; }
    if (Date.now() - t0 > 3000) { t0 = Date.now(); d.posisi = v.currentTime; simpan(); }
    $('#babbar')?.querySelectorAll('button').forEach((b, i, a) => b.classList.toggle('aktif', v.currentTime >= +b.dataset.t && (i === a.length - 1 || v.currentTime < +a[i + 1].dataset.t)));
  });
  v.addEventListener('seeking', () => { akhir = v.currentTime; });
  v.addEventListener('ended', () => { d.posisi = 0; simpan(); });
  $('#babbar')?.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { v.currentTime = +b.dataset.t; v.play(); } });
  // Tombol Lanjut (permintaan user): video boleh dilewati; yang tidak bisa dilewati = soal & nilai rangkuman.
  $('#lewatVideo')?.addEventListener('click', () => { v.pause(); d.tonton = true; d.posisi = v.currentTime || 0; simpan(); location.hash = `#/m/${m.id}/rk/0`; });
}

/* ---------------- rangkuman (orang tua) ---------------- */
function halRangkuman(id, i) {
  const m = cari(id), s = m?.subtopik[i], r = s?.rangkuman; if (!r) return '<p class="kosong">Rangkuman belum tersedia.</p>';
  if (terkunci(m)) return halKunci(m);
  if (!P.m[id]?.tonton) return `<div class="kartu hasil"><img class="ilus-besar" src="${ilus('tanya')}" alt=""><h1>Tonton videonya dulu, yuk!</h1><a class="tombol toska" href="#/m/${id}">▶ Ke video modul</a></div>`;
  const d = pm(id).rk[i] ||= { nilai: [] };
  return `<div class="jejak"><a class="kembali" href="#/m/${id}">‹ ${esc(m.judul)}</a><span>Bagian ${+i + 1} · Langkah 2: Rangkuman</span></div>
  <div class="ortu-head"><img src="${ilus('ortu')}" alt=""><div><small>UNTUK AYAH / BUNDA</small><h1>${esc(s.judul)}</h1><p>${esc(r.tujuan)}</p></div></div>
  <section class="bacakan"><h2>📣 Bacakan ke anak</h2><ol>${r.bacakan.map(x => `<li>${esc(x)}</li>`).join('')}</ol></section>
  <h2 class="bag" style="margin-top:8px">🤝 Latihan bersama <span class="lencana">beri nilai setelah anak mencoba</span></h2>
  <div class="lat-grid">${r.latihan.map((l, k) => `<div class="kartu lat"><h3>${k + 1}. ${esc(l.judul)}</h3>${l.alat && l.alat !== '-' ? `<div class="alat">🧺 ${esc(l.alat)}</div>` : ''}
    <ol>${l.langkah.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
    <div class="nilai-ortu" data-k="${k}">${NILAI_ORTU.map(([t, v, e]) => `<button data-v="${v}" class="${d.nilai[k] === v ? 'pilih' : ''}">${e} ${t}</button>`).join('')}</div></div>`).join('')}</div>
  <h2 class="bag" style="margin-top:8px">💬 Tanya anak</h2>
  <div class="tanya">${r.tanya.map(t => `<details><summary>${esc(t.q)}</summary><p>Jawaban: ${esc(t.jawab)}</p></details>`).join('')}</div>
  ${r.tips ? `<div class="tips">💡 ${esc(r.tips)}</div>` : ''}
  <div class="bawah-aksi"><a class="tombol garis" href="#/m/${id}">Nanti saja</a>
    <button class="tombol toska" id="rkSelesai" ${d.nilai.filter(x => x != null).length < r.latihan.length ? 'disabled' : ''}>✓ Selesai — anak kerjakan soal</button></div>
  <p class="kosong" style="text-align:right;font-size:13px">Beri nilai semua latihan bersama dulu untuk lanjut.</p>`;
}
function pasangRangkuman(id, i) {
  const d = P.m[id]?.rk?.[i]; if (!d || !$('#rkSelesai')) return; const n = cari(id).subtopik[i].rangkuman.latihan.length;
  isi.querySelectorAll('.nilai-ortu').forEach(g => g.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    d.nilai[+g.dataset.k] = +b.dataset.v; simpan(); g.querySelectorAll('button').forEach(x => x.classList.toggle('pilih', x === b));
    $('#rkSelesai').disabled = d.nilai.filter(x => x != null).length < n; }));
  $('#rkSelesai').addEventListener('click', () => { d.selesai = true; d.waktu = Date.now(); simpan(); location.hash = `#/m/${id}/lt/${i}`; });
}

/* ---------------- soal anak → pembahasan → nilai ---------------- */
let L = null;
function halLatihan(id, i) {
  const m = cari(id), s = m?.subtopik[i]; if (!s) return '';
  if (terkunci(m)) return halKunci(m);
  if (!P.m[id]?.rk?.[i]?.selesai) return `<div class="jejak"><a class="kembali" href="#/m/${id}">‹ ${esc(m.judul)}</a></div>
    <div class="kartu hasil"><img class="ilus-besar" src="${ilus('ortu')}" alt=""><h1>Rangkuman dulu, yuk!</h1><p style="font-size:18px;color:var(--tinta2)">Ayah/Bunda bacakan rangkuman dan bimbing latihan bersama dulu, baru anak mengerjakan soal.</p>
    <a class="tombol toska" href="#/m/${id}/rk/${i}">👨‍👩‍👧 Buka rangkuman</a></div>`;
  if (!L || L.id !== id || L.i !== i) L = { id, i, fase: 'soal', q: 0, jawab: [], tonton: [] };
  if (L.fase === 'bahas') return halBahas(m, s);
  if (L.fase === 'nilai') return halNilai(m, s);
  const q = s.soal[L.q], ilusSoal = q.gambar ? gambar(q.gambar) : `<img class="ilus-soal" src="${ilus(BAGIAN[m.bagian][2])}" alt="">`;
  return `<div class="lt"><div class="lt-atas"><a class="kembali-bulat" href="#/m/${id}">‹</a>
    <div class="titik">${s.soal.map((_, k) => `<i class="${k < L.q ? (L.jawab[k] === s.soal[k].benar ? 'ok' : 'salah') : k === L.q ? 'kini' : ''}"></i>`).join('')}</div><b>${L.q + 1}/${s.soal.length}</b></div>
    <div class="soal pop"><div class="soal-kepala"><img id="maskot" src="${ilus(L.q % 2 ? 'mikir' : 'tanya')}" alt=""><div class="gelembung"><span class="lencana">Soal ${L.q + 1} · ${esc(s.judul)}</span><div class="tanya-anak">${esc(q.tanya)}</div></div></div>
      <div class="gambar">${ilusSoal}</div>
      <div class="pilihan" id="pilihan">${q.pilihan.map((p, k) => `<button data-k="${k}"><span class="huruf-pil">${'ABC'[k] || k + 1}</span>${esc(p)}</button>`).join('')}</div>
      <div class="umpan" id="umpan"></div></div></div>`;
}
function pasangLatihan() {
  const p = $('#pilihan'); if (!p) return pasangBahas(); const s = cari(L.id).subtopik[L.i], q = s.soal[L.q];
  p.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || p.dataset.kunci) return; p.dataset.kunci = 1;
    const k = +b.dataset.k, ok = k === q.benar; L.jawab[L.q] = k;
    p.querySelectorAll('button').forEach((x, j) => { x.disabled = true; if (j === q.benar) x.classList.add('benar'); });
    if (!ok) b.classList.add('salah');
    $('#maskot').src = ilus(ok ? 'hore' : 'semangat'); $('#maskot').classList.add('lompat');
    $('#umpan').innerHTML = ok ? ['Hebat! 🎉', 'Pintar sekali! ⭐', 'Betul! 👏'][L.q % 3] : 'Belum tepat, tidak apa-apa! Nanti kita lihat pembahasannya 💪';
    setTimeout(() => { L.q++; if (L.q >= s.soal.length) L.fase = 'bahas'; render(); }, ok ? 1400 : 2200);
  });
}
function halBahas(m, s) {
  const semua = true;   // video pembahasan boleh dilewati (tombol Lanjut selalu aktif)
  return `<div class="lt"><div class="jejak"><a class="kembali" href="#/m/${m.id}">‹ ${esc(m.judul)}</a><span>Langkah 4: Pembahasan</span></div>
    <div class="ortu-head" style="background:var(--toska)"><img src="${ilus('baca')}" alt=""><div><small style="color:#fff">PEMBAHASAN SOAL</small><h1>Yuk lihat pembahasannya!</h1><p style="color:#E9FBF6">Tonton video pembahasan setiap soal, lalu lihat nilai dan medalimu.</p></div></div>
    <div class="bahas-list">${s.soal.map((q, k) => { const ok = L.jawab[k] === q.benar;
      return `<div class="kartu bahas ${L.tonton[k] ? 'sudah' : ''}"><div class="bahas-kepala"><span class="tanda ${ok ? 'ok' : 'x'}">${ok ? '✓' : '✗'}</span><div><b>Soal ${k + 1}: ${esc(q.tanya)}</b>
        <div class="kosong" style="font-size:14px">Jawabanmu: <b style="color:${ok ? 'var(--toska-tua)' : 'var(--merah)'}">${esc(q.pilihan[L.jawab[k]])}</b>${ok ? '' : ` · Jawaban benar: <b style="color:var(--toska-tua)">${esc(q.pilihan[q.benar])}</b>`}</div></div>
        <button class="tombol ${L.tonton[k] ? 'garis' : 'toska'}" data-bahas="${k}">${L.tonton[k] ? '↻ Putar lagi' : '▶ Tonton'}</button></div><div class="bahas-vid" id="bv${k}"></div></div>`; }).join('')}</div>
    <div class="bawah-aksi" style="justify-content:flex-end"><button class="tombol" id="keNilai" ${semua ? '' : 'disabled'}>Lanjut: lihat nilai & medali ⏭</button></div>
    ${semua ? '' : '<p class="kosong" style="text-align:right;font-size:13px">Tonton semua video pembahasan dulu, ya.</p>'}</div>`;
}
function pasangBahas() {
  if (L?.fase !== 'bahas') return; const s = cari(L.id).subtopik[L.i];
  isi.querySelectorAll('[data-bahas]').forEach(b => b.addEventListener('click', () => {
    const k = +b.dataset.bahas, w = $('#bv' + k); isi.querySelectorAll('.bahas-vid video').forEach(v => v.pause());
    w.innerHTML = tagVideo('vb' + k, 'autoplay'); const v = $('#vb' + k); pasangSrc(v, L.id, s.soal[k].pembahasan);
    const tandai = () => { if (L.tonton[k]) return; L.tonton[k] = true;   // tanpa render ulang supaya video tidak terhenti
      b.className = 'tombol garis'; b.textContent = '↻ Putar lagi'; b.closest('.bahas').classList.add('sudah');
      if (s.soal.every((_, j) => L.tonton[j])) { $('#keNilai').disabled = false; $('#keNilai').parentElement.nextElementSibling?.remove(); } };
    v.addEventListener('timeupdate', () => { if (v.duration && v.currentTime / v.duration > .8) tandai(); }); v.addEventListener('ended', tandai);
  }));
  $('#keNilai')?.addEventListener('click', () => { L.fase = 'nilai'; render(); scrollTo(0, 0); });
}
function halNilai(m, s) {
  const benar = s.soal.filter((q, k) => L.jawab[k] === q.benar).length, total = s.soal.length, skor = Math.round(benar / total * 100), d = pm(m.id), lama = d.lt[L.i];
  if (!L.disimpan) { d.lt[L.i] = { terbaik: Math.max(benar, lama?.terbaik || 0), total, terakhir: benar, waktu: Date.now(), kali: (lama?.kali || 0) + 1 }; simpan(); L.disimpan = true; kartuAnak(); }
  const md = medali(skor), f = infoModul(m), lanjutBag = m.subtopik[+L.i + 1], nx = berikutnya(m), g = gelar();
  const aksiLanjut = lanjutBag ? `<a class="tombol" href="#/m/${m.id}/rk/${+L.i + 1}">Lanjut bagian ${+L.i + 2}: ${esc(lanjutBag.judul)} →</a>`
    : f.selesai && nx ? `<a class="tombol" href="#/m/${nx.id}">🎉 Lanjut modul berikutnya: ${esc(nx.judul)} →</a>` : f.selesai ? `<a class="tombol" href="#/sertifikat/${encodeURIComponent(m.bagian)}">🎓 Ambil sertifikat ${esc(m.bagian)}</a>` : `<a class="tombol toska" href="#/m/${m.id}">Lihat nilai modul →</a>`;
  return `<div class="lt"><div class="kartu hasil pop">
    <img class="ilus-besar" src="${ilus(skor >= 60 ? 'piala' : 'semangat')}" alt="">
    <div class="medali besar">${md[0]} <span>${md[1]}</span></div>${bintangHTML(bintangDari(skor))}
    <h1>${skor === 100 ? 'Sempurna!' : skor >= 60 ? 'Bagus sekali!' : 'Terus semangat, kamu pasti bisa!'}</h1>
    <p style="font-size:20px;font-weight:800">${benar} dari ${total} benar · nilai ${skor}</p>
    ${lama && lama.terbaik > benar ? `<p class="kosong">Nilai terbaikmu tetap tersimpan: ${Math.round(lama.terbaik / total * 100)}</p>` : ''}
    <div class="peringkat"><div><small>TOTAL BINTANG</small><b>⭐ ${g.t}</b></div><div><small>GELAR</small><b>${esc(g.nama)}</b></div><div><small>NILAI MODUL</small><b>${f.skor}</b></div></div>
    <div class="bawah-aksi" style="justify-content:center;margin-top:20px"><button class="tombol garis" onclick="L=null;render()">↻ Ulangi soal</button>${aksiLanjut}</div>
  </div></div>`;
}

/* ---------------- visual soal ---------------- */
function gambar(g) {
  const e = b => BENDA[b] || '🔵', ul = (n, b) => Array.from({ length: n }, () => e(b)).join('');
  switch (g.jenis) {
    case 'hitung': return `<div class="g-grup"><div style="max-width:420px">${ul(g.n, g.benda)}</div></div>`;
    case 'bandingkan': return `<div class="g-grup"><div>${ul(g.kiri.n, g.kiri.benda)}</div><b style="font-family:var(--judul);font-size:30px">${g.kata === 'gabungkan' ? '+' : g.kata === 'ambil' ? '−' : 'vs'}</b><div>${ul(g.kanan.n, g.kanan.benda)}</div></div>`;
    case 'deret': case 'daftar': return (g.angka || g.item).map((x, k) => `<div class="g-kotak ${k === g.sorot ? 'sorot' : ''}">${esc(x)}</div>`).join('');
    case 'teks': return `<div class="g-teks">${esc(g.teks)}</div>`;
    case 'huruf': return `<div class="g-teks">${esc(g.besar || '')} ${esc(g.huruf)}</div>`;
    case 'kata': return `<div class="g-emoji">${g.benda ? e(g.benda) : ''}</div><div><div class="g-teks">${esc(g.kata)}</div>${g.suku ? `<div style="display:flex;gap:8px;justify-content:center">${g.suku.map(x => `<div class="g-kotak">${esc(x)}</div>`).join('')}</div>` : ''}</div>`;
    case 'suku': return g.suku.map((x, k) => `<div class="g-kotak ${k === g.sorot ? 'sorot' : ''}">${esc(x)}</div>`).join('<b style="font-size:30px">+</b>');
    case 'cerita': return `${g.benda ? `<div class="g-emoji">${e(g.benda)}</div>` : ''}<div class="g-kal">${g.kalimat.map((x, k) => `<div class="${k === g.sorot ? 'sorot' : ''}">${esc(x)}</div>`).join('')}</div>`;
    case 'hijaiyah': return `<div class="g-hij">${g.huruf.map((h, k) => `<div class="${k === g.sorot ? 'sorot' : ''}"><span class="arab">${esc(h)}</span><small>${esc(g.nama?.[k] || '')}</small></div>`).join('')}</div>`;
    case 'arab': return `<div class="g-arab"><span class="arab">${esc(g.arab)}</span>${g.latin ? `<small>${esc(g.latin)}</small>` : ''}</div>`;
    case 'ukuran': return `<div style="display:flex;gap:30px;align-items:flex-end"><div><div style="font-size:80px">${e(g.benda)}</div><b>${esc(g.label1)}</b></div><div><div style="font-size:44px">${e(g.benda)}</div><b>${esc(g.label2)}</b></div></div>`;
    case 'nilai_tempat': { const p = Math.floor(g.n / 10), s = g.n % 10; return `<div class="g-tempat"><div><div class="pul">${'<i></i>'.repeat(p)}</div><b>${p} puluhan</b></div><div><div class="sat">${'<i></i>'.repeat(s)}</div><b>${s} satuan</b></div></div>`; }
    case 'bentuk': { const S = { persegi: '<rect x="10" y="10" width="80" height="80" rx="8"/>', lingkaran: '<circle cx="50" cy="50" r="42"/>', segitiga: '<polygon points="50,8 92,90 8,90"/>', 'persegi panjang': '<rect x="4" y="25" width="92" height="50" rx="8"/>' };
      return g.daftar.map((b, k) => `<svg width="96" height="96" viewBox="0 0 100 100" fill="${Object.values(WARNA)[k % 5]}">${S[b] || S.lingkaran}</svg>`).join(''); }
    case 'pola': return `<div class="g-pola" style="display:flex;gap:10px">${g.urutan.map(c => c === '?' ? '<i>?</i>' : `<i style="background:${WARNA[c] || '#ccc'};border:0"></i>`).join('')}</div>`;
    case 'jam': { const a = (g.menit / 60) * 360, j = ((g.jam % 12) + g.menit / 60) * 30;
      return `<svg width="170" height="170" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#fff" stroke="#1F2A44" stroke-width="4"/>${Array.from({ length: 12 }, (_, k) => { const r = (k + 1) * 30 * Math.PI / 180; return `<text x="${50 + 36 * Math.sin(r)}" y="${54 - 36 * Math.cos(r)}" font-size="9" font-weight="800" text-anchor="middle" fill="#1F2A44">${k + 1}</text>`; }).join('')}
        <line x1="50" y1="50" x2="${50 + 22 * Math.sin(j * Math.PI / 180)}" y2="${50 - 22 * Math.cos(j * Math.PI / 180)}" stroke="#1F2A44" stroke-width="5" stroke-linecap="round"/><line x1="50" y1="50" x2="${50 + 32 * Math.sin(a * Math.PI / 180)}" y2="${50 - 32 * Math.cos(a * Math.PI / 180)}" stroke="#F26B5B" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="50" r="3"/></svg>`; }
    case 'inggris': { const n = Math.max(1, Math.min(10, g.n | 0 || 1)); return g.warna ? `<div style="width:150px;height:110px;border-radius:50%;background:${esc(g.warna)};box-shadow:0 8px 18px rgba(80,50,70,.25)"></div>` : `<div class="g-emoji" style="max-width:420px">${esc(g.emoji || '').repeat(n)}</div>`; }
    case 'uang': return g.nominal.map(n => `<div class="g-uang">Rp${n.toLocaleString('id-ID')}</div>`).join('');
    default: return `<div class="g-teks" style="font-size:40px">${esc(g.teks || g.judul || '')}</div>`;
  }
}

/* ---------------- rapor, panduan, profil ---------------- */
function rapor() {
  const bag = Object.keys(BAGIAN).filter(b => K.some(m => m.bagian === b)), g = gelar();
  return `<div class="judul-hal"><div><h1>Rapor Nilai ${esc(P.nama || '')}</h1><p>Nilai modul = rata-rata nilai rangkuman (dinilai orang tua) dan soal anak. Medali: 🥇 ≥85 · 🥈 ≥60 · 🥉 di bawahnya.</p></div>
    <div class="kartu" style="text-align:center;padding:14px 22px"><img src="${ilus('piala')}" width="70" alt=""><div style="font-size:13px;font-weight:800;color:var(--tinta2)">${esc(g.nama.toUpperCase())}</div><div class="skor-besar" style="font-size:36px">⭐ ${g.t}</div></div></div>
  ${bag.map(b => `<h2 class="bag">${BAGIAN[b][0]} ${b}</h2><div class="tabel-geser"><table class="rapor"><tr><th>LEVEL</th><th>RANGKUMAN</th><th>SOAL</th><th>NILAI</th><th>MEDALI</th><th>PROGRES</th></tr>
    ${K.filter(m => m.bagian === b).map(m => { const f = infoModul(m), md = f.selesai ? medali(f.skor) : null, kc = terkunci(m);
      return `<tr class="${kc ? 'terkunci' : ''}"><td><a href="#/m/${m.id}">${kc ? '🔒 ' : ''}${esc(m.level)} · ${esc(m.judul)}</a></td><td>${f.rataRk ?? '–'}</td><td>${f.rataLt ?? '–'}</td>
      <td>${f.mulai ? `<b>${f.skor}</b> ${bintangHTML(bintangDari(f.skor))}` : '<span class="kosong">–</span>'}</td><td>${md ? md[0] + ' ' + md[1] : '<span class="kosong">–</span>'}</td><td style="min-width:120px"><div class="bar"><i style="width:${f.persen}%"></i></div></td></tr>`; }).join('')}</table></div>`).join('')}`;
}
function panduan() {
  return `<div class="judul-hal"><div><h1>Panduan Ayah/Bunda</h1><p>Cara belajar di Anak Pinter supaya anak paham, bukan cuma menonton.</p></div></div>
  <div class="pandu">
    <div class="kartu"><img src="${ilus('tanya')}" alt=""><h3>1. Tonton video modul</h3><p>Dampingi anak menonton sampai habis (minimal 85% diputar). Ajak menirukan Andi & Intan.</p></div>
    <div class="kartu"><img src="${ilus('ortu')}" alt=""><h3>2. Rangkuman bersama</h3><p>Bacakan rangkuman, lalu bimbing latihan memakai benda di rumah. Nilai jujur tiap latihan: <b>Bisa sendiri</b>, <b>Dengan bantuan</b>, atau <b>Belum bisa</b>.</p></div>
    <div class="kartu"><img src="${ilus('mikir')}" alt=""><h3>3. Soal anak</h3><p>Anak menjawab soal bergambar sendiri, satu kesempatan per soal.</p></div>
    <div class="kartu"><img src="${ilus('baca')}" alt=""><h3>4. Pembahasan</h3><p>Tonton video pembahasan semua soal, termasuk yang sudah benar, supaya pemahaman makin kuat.</p></div>
    <div class="kartu"><img src="${ilus('piala')}" alt=""><h3>5. Nilai & medali</h3><p>🥇 ≥85 · 🥈 ≥60 · 🥉 di bawahnya. Bintang terkumpul menaikkan gelar anak. Soal boleh diulang, nilai terbaik yang disimpan.</p></div>
    <div class="kartu"><img src="${ilus('gembok')}" alt=""><h3>6. Naik level</h3><p>Pelajaran bebas dipilih, tapi level berikutnya baru terbuka setelah level sebelumnya selesai semua langkahnya.</p></div>
  </div>
  <div class="kartu" style="margin-top:20px"><h3 style="font-size:20px">Tentang bacaan Arab</h3><p>Pelafalan huruf hijaiyah di modul Ngaji memakai rekaman suara ustadz dari YouTube berlisensi Creative Commons (CC BY), terutama <b>Pondok Tajwid Indonesia</b>, serta Admin Berlian (BerLIAN School), Em Amin TV dan SYIFA'U LINNAS. Murottal surat pendek: Wikimedia Commons (CC0), oleh Atcovi. Untuk bacaan Arab, putar ulang suara ustadz di video, jangan menirukan dari tulisan latin.</p></div>`;
}
function profil() {
  return `<div class="judul-hal"><div><h1>Profil Anak</h1><p>Progres disimpan di perangkat ini.</p></div></div>
  <div class="kartu" style="max-width:520px"><label style="font-weight:800">Nama panggilan anak</label><input class="isian" id="nama" value="${esc(P.nama || '')}" placeholder="mis. Aisyah" style="margin:8px 0 14px">
  <button class="tombol toska" onclick="P.nama=$('#nama').value.trim();simpan();kartuAnak();location.hash='#/beranda'">Simpan</button>
  ${terpasang() ? '<p style="font-weight:800;color:var(--toska-tua)">✓ Aplikasi sudah terpasang di perangkat ini.</p>' : '<button class="tombol" onclick="pasangApp()">📲 Pasang Aplikasi</button>'}<hr style="border:0;border-top:2px dashed #E8DDC0;margin:24px 0"><b>Mulai dari awal</b><p style="color:var(--tinta2);margin:4px 0 12px">Menghapus semua nilai & progres di perangkat ini.</p>
  <button class="tombol garis" style="color:var(--merah)" onclick="if(confirm('Hapus semua progres dan nilai?')){localStorage.removeItem(KUNCI);location.reload()}">Hapus progres</button></div>`;
}



/* ---------------- sertifikat ---------------- */
const NAMA_SERT = { Berhitung: "Berhitung", Menulis: "Menulis", Membaca: "Membaca", Ngaji: "Ngaji Dasar", Doa: "Doa Harian", Surat: "Surat Pendek", Inggris: "Bahasa Inggris" };
function daftarSert() {
  const bag = Object.keys(BAGIAN).filter(b => K.some(m => m.bagian === b));
  const item = ms => { const f = ms.map(infoModul), sel = f.filter(x => x.selesai).length; return { sel, total: ms.length, selesai: sel === ms.length, skor: Math.round(f.reduce((a, x) => a + x.skor, 0) / ms.length) }; };
  const L = bag.map(b => ({ kunci: b, judul: NAMA_SERT[b] || b, ilus: BAGIAN[b][2], warna: BAGIAN[b][1], ...item(K.filter(m => m.bagian === b)) }));
  L.push({ kunci: "utama", judul: "Anak Pinter: Ngaji & Calistung", ilus: "piala", warna: "#2BB39A", utama: true, ...item(K) });
  P.sert ||= {}; let ubah = false; for (const x of L) if (x.selesai && !P.sert[x.kunci]) { P.sert[x.kunci] = Date.now(); ubah = true; } if (ubah) simpan();
  return L;
}
function halSertifikat() {
  return `<div class="judul-hal"><div><h1>Sertifikat ${esc(P.nama || "")}</h1><p>Selesaikan semua level di satu pelajaran untuk mendapat sertifikatnya. Selesaikan semuanya untuk Sertifikat Utama!</p></div></div>
  <div class="grid-modul">${daftarSert().map(x => `<a class="kartu sert-k ${x.selesai ? "" : "terkunci"} ${x.utama ? "utama" : ""}" href="${x.selesai ? "#/sertifikat/" + encodeURIComponent(x.kunci) : "javascript:void(0)"}" style="--w:${x.warna}">
    <img src="${ilus(x.selesai ? x.ilus : "gembok")}" alt=""><b>${x.utama ? "🎓 Sertifikat Utama" : "Sertifikat " + esc(x.judul)}</b>
    <small>${x.selesai ? medali(x.skor)[0] + " " + medali(x.skor)[1] + " · nilai " + x.skor : x.sel + "/" + x.total + " level selesai"}</small>
    <div class="bar"><i style="width:${Math.round(x.sel / x.total * 100)}%;background:${x.warna}"></i></div>
    <span class="tombol ${x.selesai ? "" : "garis"}" style="margin-top:8px">${x.selesai ? "🎓 Lihat sertifikat" : "🔒 Belum terbuka"}</span></a>`).join("")}</div>`;
}
function halSertifikatSatu(kunci) {
  const x = daftarSert().find(s => s.kunci === kunci); if (!x || !x.selesai) return halSertifikat();
  setTimeout(() => gambarSertifikat($("#cvSert"), x), 0);
  return `<div class="jejak"><a class="kembali" href="#/sertifikat">‹ Semua sertifikat</a></div>
  <div class="sert-wadah"><canvas id="cvSert" width="2000" height="1414"></canvas></div>
  <div class="bawah-aksi" style="justify-content:center;margin-top:16px"><button class="tombol toska" id="unduhSert">⬇ Unduh gambar</button><button class="tombol gelap" onclick="cetakSert()">🖨 Cetak / simpan PDF</button></div>`;
}
const muatGambar = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
async function gambarSertifikat(cv, x) {
  if (!cv) return; await document.fonts.ready; const c = cv.getContext("2d"), W = cv.width, H = cv.height, md = medali(x.skor), bt = bintangDari(x.skor);
  const [ikon, mas, kiri, kanan] = await Promise.all([muatGambar("ikon/ikon-512.png"), muatGambar(ilus(x.utama ? "piala" : x.ilus)), muatGambar(ilus("hore")), muatGambar(ilus("baca"))]);
  const rr = (x0, y0, w, h, r) => { c.beginPath(); c.roundRect(x0, y0, w, h, r); };
  const bintangP = (cx0, cy0, r, warna, rot = 0) => { c.save(); c.translate(cx0, cy0); c.rotate(rot); c.fillStyle = warna; c.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .45 : r, t = i * Math.PI / 5 - Math.PI / 2; c.lineTo(Math.cos(t) * q, Math.sin(t) * q); } c.closePath(); c.fill(); c.restore(); };
  // latar & bingkai bergelombang
  c.fillStyle = "#FFF6E0"; c.fillRect(0, 0, W, H);
  const acak = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(7);
  const WR = ["#FFC93C", "#2BB39A", "#FF8FAB", "#6EC1EE", "#A98BEA", "#F2A65A"];
  for (let i = 0; i < 70; i++) bintangP(acak() * W, acak() * H, 8 + acak() * 16, WR[i % 6] + "55", acak() * 6);
  c.fillStyle = x.warna; rr(40, 40, W - 80, H - 80, 60); c.fill();
  c.fillStyle = "#FFF6E0"; for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(40 + (W - 80) * (i + .5) / 40, 40, 18, 0, 6.29); c.fill(); c.beginPath(); c.arc(40 + (W - 80) * (i + .5) / 40, H - 40, 18, 0, 6.29); c.fill(); }
  c.fillStyle = "#FFFDF6"; rr(84, 84, W - 168, H - 168, 44); c.fill();
  c.setLineDash([18, 14]); c.lineWidth = 6; c.strokeStyle = x.warna; rr(110, 110, W - 220, H - 220, 34); c.stroke(); c.setLineDash([]);
  // kepala
  if (ikon) c.drawImage(ikon, W / 2 - 75, 140, 150, 150);
  c.textAlign = "center"; c.fillStyle = "#1F2A44";
  c.font = "800 44px \"Baloo 2\""; c.fillText("ANAK PINTER", W / 2, 335);
  c.font = "800 150px \"Baloo 2\""; c.fillStyle = x.warna; c.lineWidth = 14; c.strokeStyle = "#1F2A44"; c.lineJoin = "round"; c.strokeText("SERTIFIKAT", W / 2, 485); c.fillText("SERTIFIKAT", W / 2, 485);
  c.fillStyle = "#4A5672"; c.font = "700 44px Nunito"; c.fillText("dengan bangga diberikan kepada", W / 2, 570);
  // nama di pita
  const nama = (P.nama || "Anak Pinter"); c.font = "800 120px \"Baloo 2\""; const nw = Math.min(W - 520, Math.max(700, c.measureText(nama).width + 160));
  c.fillStyle = "#FFC93C"; rr(W / 2 - nw / 2, 600, nw, 150, 75); c.fill(); c.fillStyle = "#E8A800"; rr(W / 2 - nw / 2, 735, nw, 15, 8); c.fill();
  c.fillStyle = "#1F2A44"; c.fillText(nama, W / 2, 715, nw - 80);
  c.fillStyle = "#1F2A44"; c.font = "700 46px Nunito";
  c.fillText(x.utama ? "karena telah menyelesaikan SEMUA pelajaran" : "karena telah menyelesaikan pelajaran", W / 2, 830);
  c.font = "800 72px \"Baloo 2\""; c.fillStyle = x.warna === "#FFC93C" ? "#C98F00" : x.warna; c.fillText((x.utama ? "" : "") + x.judul, W / 2, 915);
  c.fillStyle = "#4A5672"; c.font = "700 38px Nunito"; c.fillText(x.total + " level · Ngaji & Calistung bareng Andi dan Intan", W / 2, 970);
  // nilai & medali
  const by = 1010; c.fillStyle = "#fff"; c.strokeStyle = "#EADFC2"; c.lineWidth = 5;
  [[W / 2 - 430, "NILAI", String(x.skor)], [W / 2 - 130, "MEDALI", md[1].replace("Juara ", "")], [W / 2 + 170, "BINTANG", "★".repeat(bt) + "☆".repeat(3 - bt)]].forEach(([bx, lab, val]) => {
    rr(bx, by, 260, 150, 30); c.fill(); c.stroke(); c.fillStyle = "#8C93A6"; c.font = "800 28px Nunito"; c.fillText(lab, bx + 130, by + 46);
    c.fillStyle = lab === "BINTANG" ? "#FFC93C" : "#1F2A44"; c.font = "800 " + (lab === "NILAI" ? 76 : 56) + "px \"Baloo 2\""; c.fillText(val, bx + 130, by + 120); c.fillStyle = "#fff"; });
  // maskot
  if (mas) c.drawImage(mas, 150, 820, 330, 330); if (kiri) c.drawImage(kiri, 170, 150, 260, 260); if (kanan) c.drawImage(kanan, W - 430, 150, 260, 260);
  // tanggal & tanda tangan
  const tgl = new Date(P.sert[x.kunci] || Date.now()).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  c.fillStyle = "#1F2A44"; c.font = "800 38px \"Baloo 2\""; c.fillText(tgl, W - 330, 1130); c.fillRect(W - 490, 1150, 320, 4);
  c.font = "700 28px Nunito"; c.fillStyle = "#4A5672"; c.fillText("Tanggal", W - 330, 1190);
  c.font = "800 34px \"Baloo 2\""; c.fillStyle = "#1F2A44"; c.fillText("Andi & Intan", W - 330, 1250); c.font = "700 26px Nunito"; c.fillStyle = "#8C93A6"; c.fillText("Sahabat belajar Anak Pinter", W - 330, 1288);
  bintangP(W - 520, 1245, 30, "#FFC93C", .2);
  $("#unduhSert")?.addEventListener("click", () => { const a = document.createElement("a"); a.download = "Sertifikat " + nama + " - " + x.judul.replace(/[:]/g, "") + ".png"; a.href = cv.toDataURL("image/png"); a.click(); });
}
window.cetakSert = () => { const u = $("#cvSert").toDataURL("image/png"), w = open("", "_blank");
  w.document.write("<title>Sertifikat</title><style>@page{size:A4 landscape;margin:0}body{margin:0}img{width:100vw;height:100vh;object-fit:contain}</style><img src=\"" + u + "\" onload=\"setTimeout(()=>print(),300)\">"); w.document.close(); };

/* ---------------- panel kanan (PC lebar) ---------------- */
function panelKanan() {
  const g = gelar(), bag = Object.keys(BAGIAN).filter(b => K.some(m => m.bagian === b)), md = { "🥇": 0, "🥈": 0, "🥉": 0 };
  for (const m of K) { const f = infoModul(m); if (f.selesai) { const x = medali(f.skor)[0]; if (x in md) md[x]++; } }
  const dari = GELAR.filter(x => x[0] <= g.t).pop()[0], ke = g.nx ? g.nx[0] : dari, persen = g.nx ? Math.round((g.t - dari) / (ke - dari) * 100) : 100;
  const kini = bag.map(b => [b, K.filter(m => m.bagian === b).find(m => !infoModul(m).selesai)]);
  const fokus = kini.find(([, m]) => m && infoModul(m).mulai)?.[1] || kini.find(([, m]) => m)?.[1] || K[0];
  const tipsAll = fokus.subtopik.map(s => s.rangkuman?.tips).filter(Boolean), tips = tipsAll[new Date().getDate() % (tipsAll.length || 1)];
  return `<div class="kartu profil-k"><img src="${ilus(g.t >= 20 ? "piala" : "hore")}" alt=""><small>${esc(g.nama.toUpperCase())}</small><b>${esc(P.nama || "Anak Pinter")}</b>
      <div style="font-family:var(--judul);font-size:22px;position:relative">⭐ ${g.t}</div><div class="bar"><i style="width:${persen}%"></i></div>
      <div class="ket">${g.nx ? (g.nx[0] - g.t) + " bintang lagi jadi " + esc(g.nx[1]) : "Gelar tertinggi! 🎉"}</div></div>
    <div class="kartu"><h4>Koleksi medali <a href="#/rapor">Rapor →</a></h4><div class="medali-k">${Object.entries(md).map(([e, n]) => `<div>${e}<small>${n} modul</small></div>`).join("")}</div></div>
    <div class="kartu"><h4>Lanjut belajar</h4><div class="pel-k">${kini.map(([b, m]) => `<a href="#/m/${(m || K.filter(x => x.bagian === b).pop()).id}"><img src="${ilus(BAGIAN[b][2])}" alt=""><div><b>${BAGIAN[b][0]} ${b}</b><span>${m ? "Level " + esc(m.level) + " · " + esc(m.judul) : "✓ Semua selesai"}</span></div></a>`).join("")}</div></div>
    ${tips ? `<div class="kartu tips-k"><h4>💡 Tips Ayah/Bunda</h4><p>${esc(tips)}</p></div>` : ""}`;
}

/* ---------------- partikel jatuh di latar ---------------- */
(function partikel() {
  const cv = $("#partikel"); if (!cv || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cx = cv.getContext("2d"), WR = ["#FFC93C", "#2BB39A", "#FF8FAB", "#6EC1EE", "#A98BEA", "#F2A65A"];
  let W, H, dpr, A = [];
  const baru = (atas) => ({ x: Math.random() * W, y: atas ? -20 - Math.random() * H * .3 : Math.random() * H, r: 3.5 + Math.random() * 7, v: 12 + Math.random() * 30,
    goyang: Math.random() * 6.28, amp: 8 + Math.random() * 22, rot: Math.random() * 6.28, vr: (Math.random() - .5) * 1.2, w: WR[Math.random() * WR.length | 0],
    a: .4 + Math.random() * .45, bentuk: Math.random() < .45 ? "bintang" : Math.random() < .6 ? "kilau" : "titik" });
  function ukur() { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.min(70, Math.round(W * H / 26000)); while (A.length < n) A.push(baru(false)); A.length = n; }
  function bintang(r) { cx.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .45 : r, t = i * Math.PI / 5 - Math.PI / 2; cx.lineTo(Math.cos(t) * q, Math.sin(t) * q); } cx.closePath(); cx.fill(); }
  function kilau(r) { cx.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * .22 : r * 1.2, t = i * Math.PI / 4; cx.lineTo(Math.cos(t) * q, Math.sin(t) * q); } cx.closePath(); cx.fill(); }
  let t0 = performance.now();
  function jalan(t) { const dt = Math.min(.05, (t - t0) / 1000); t0 = t; cx.clearRect(0, 0, W, H);
    for (const p of A) { p.y += p.v * dt; p.goyang += dt * .8; p.rot += p.vr * dt; if (p.y > H + 20) Object.assign(p, baru(true));
      cx.save(); cx.translate(p.x + Math.sin(p.goyang) * p.amp, p.y); cx.rotate(p.rot); cx.globalAlpha = p.a; cx.fillStyle = p.w;
      if (p.bentuk === "bintang") bintang(p.r); else if (p.bentuk === "kilau") kilau(p.r); else { cx.beginPath(); cx.arc(0, 0, p.r * .45, 0, 6.28); cx.fill(); } cx.restore(); }
    requestAnimationFrame(jalan); }
  addEventListener("resize", ukur); ukur(); requestAnimationFrame(jalan);
})();


/* ---------------- pasang aplikasi (PWA) ---------------- */
let promptPasang = null;
const terpasang = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const iOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
addEventListener("beforeinstallprompt", e => { e.preventDefault(); promptPasang = e; if (K.length && /beranda|^$/.test(location.hash.slice(2))) render(); });
addEventListener("appinstalled", () => { promptPasang = null; P.terpasang = Date.now(); simpan(); render(); });
function kartuPasang() {
  if (terpasang()) return "";
  return `<section class="pasang"><img src="ikon/ikon-192.png" alt=""><div><b>Pasang aplikasi Anak Pinter</b><span>Buka langsung dari layar HP/tablet seperti aplikasi biasa, tanpa ribet cari link. ${iOS() ? "iPhone & iPad" : "Android, iPhone, & laptop"}</span></div>
    <button class="tombol" onclick="pasangApp()">📲 Pasang Aplikasi</button></section>`;
}
window.pasangApp = async () => {
  if (promptPasang) { promptPasang.prompt(); const r = await promptPasang.userChoice; promptPasang = null; if (r.outcome === "accepted") { P.terpasang = Date.now(); simpan(); } render(); return; }
  const https = location.protocol === "https:" || location.hostname === "localhost";
  const langkah = iOS() ? [["1", "Buka halaman ini di <b>Safari</b>."], ["2", "Ketuk tombol <b>Bagikan</b> <span class=\"ik-ios\">⬆︎</span> di bawah layar."], ["3", "Pilih <b>Tambah ke Layar Utama</b> ➕, lalu ketuk <b>Tambah</b>."]]
    : [["1", "Buka halaman ini di <b>Google Chrome</b>."], ["2", "Ketuk menu <b>⋮</b> di pojok kanan atas."], ["3", "Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>."]];
  modal(`<div class="pasang-modal"><img src="ikon/ikon-192.png" width="96" alt=""><h2>Pasang Anak Pinter</h2>
    <p>${iOS() ? "Di iPhone/iPad, pemasangan dilakukan lewat Safari (aturan Apple):" : "Pemasangan otomatis belum muncul di browser ini. Caranya mudah:"}</p>
    <ol>${langkah.map(([n, t]) => `<li><span>${n}</span><div>${t}</div></li>`).join("")}</ol>
    ${https ? "" : "<p class=\"kosong\" style=\"font-size:13px\">Catatan: pemasangan otomatis butuh alamat https. Saat web sudah online dengan https, tombol ini langsung memasang.</p>"}
    <p style="font-weight:800">Ikon ⭐ Anak Pinter akan muncul di layar utama.</p><button class="tombol toska" data-tutup>Mengerti</button></div>`);
};

/* ---------------- lembar kerja cetak ---------------- */
let LKK = null;
const GAB_NAMA = { Surat: 'Surat Pendek' };
async function tokenLK(q) { const r = await fetch(SERVER + 'api/lk?' + q); const j = await r.json(); if (!j.dasar) throw new Error(j.error || 'gagal'); return SERVER ? new URL(j.dasar, SERVER).href : j.dasar; }
function halLembar(q) {
  if (!LKK) return '<div class="kosong">Memuat lembar kerja…</div>';
  const bag = ['Semua', ...Object.keys(BAGIAN).filter(x => LKK.modul.some(m => m.bagian === x))], b = bag.includes(q.get('b')) ? q.get('b') : 'Semua';
  const ms = LKK.modul.filter(m => b === 'Semua' || m.bagian === b), gab = LKK.gabungan.find(g => g.nama === (b === 'Semua' ? 'SEMUA' : GAB_NAMA[b] || b));
  return `<div class="jejak"><a class="kembali" href="#/beranda">‹ Beranda</a></div>
  <div class="judul-hal"><div><h1>🖨️ Lembar Kerja Cetak</h1><p>Latihan di kertas untuk tiap modul: 2–3 lembar A4 + kunci jawaban untuk Ayah/Bunda. Pilih modul, lihat dulu, lalu unduh PDF-nya.</p></div></div>
  <div class="tab-bag">${bag.map(x => `<button class="${x === b ? 'aktif' : ''}" onclick="location.hash='#/lembar?b=${encodeURIComponent(x)}'">${x === 'Semua' ? 'Semua' : BAGIAN[x][0] + ' ' + x}</button>`).join('')}</div>
  ${gab ? `<div class="kartu lk-gab"><div style="flex:1"><b>${b === 'Semua' ? 'Semua lembar kerja' : 'Semua lembar ' + esc(b)} dalam 1 file</b><small>${gab.hal} halaman · PDF ${(gab.kb / 1024).toFixed(1)} MB</small></div><button class="tombol toska" onclick="unduhLK(this,'gab=${encodeURIComponent(gab.file)}','${esc(gab.file)}')">⬇ Unduh semua</button></div>` : ''}
  <div class="grid-modul">${ms.map(m => `<a class="kartu lk-k" href="#/lembar/${m.id}" style="--w:${BAGIAN[m.bagian]?.[1] || '#2BB39A'}"><img src="data/lk/${m.id}.jpg" alt="" loading="lazy"><div><small>${esc(m.bagian)} · Level ${esc(m.level)}</small><b>${esc(m.judul)}</b><span>${m.lembar.length} lembar + kunci jawaban</span></div></a>`).join('')}</div>`;
}
function halLembarSatu(id) {
  const m = LKK && LKK.modul.find(x => x.id === id); if (!m) return LKK ? '<div class="kosong">Lembar kerja tidak ditemukan.</div>' : '<div class="kosong">Memuat…</div>';
  return `<div class="jejak"><a class="kembali" href="#/lembar?b=${encodeURIComponent(m.bagian)}">‹ Lembar Kerja ${esc(m.bagian)}</a><span>Level ${esc(m.level)}</span></div>
  <div class="lk-atas kartu"><div style="flex:1"><small>${BAGIAN[m.bagian]?.[0] || ''} ${esc(m.bagian)} · Level ${esc(m.level)}</small><h1>${esc(m.judul)}</h1>
    <ol>${m.lembar.map(l => `<li>${esc(l)}</li>`).join('')}<li class="kunci">🔑 Kunci jawaban untuk Ayah/Bunda</li></ol></div>
    <div class="lk-aksi"><button class="tombol toska" onclick="unduhLK(this,'id=${m.id}','Lembar Kerja Anak Pinter - ${m.id}.pdf')">⬇ Unduh PDF</button><small>${m.hal} halaman A4 · ${(m.kb / 1024).toFixed(1)} MB</small></div></div>
  <h2 class="bag">Pratinjau</h2><div class="lk-hal" id="lkHal">${Array.from({ length: m.hal }, (_, i) => `<div class="lk-kertas"><span>Memuat halaman ${i + 1}…</span></div>`).join('')}</div>`;
}
async function pasangLembar(id) {
  const m = LKK && LKK.modul.find(x => x.id === id); if (!m) return;
  try { const dasar = await tokenLK('id=' + id);
    document.querySelectorAll('#lkHal .lk-kertas').forEach((d, i) => { const img = new Image(); img.alt = 'Halaman ' + (i + 1); img.onload = () => { d.innerHTML = ''; d.appendChild(img); d.classList.add('ok'); };
      img.onerror = () => d.innerHTML = '<span>Halaman gagal dimuat</span>'; img.src = dasar + 'hal/' + (i + 1); img.onclick = () => modal(`<img src="${img.src}" style="width:100%;border-radius:8px" alt=""><div style="text-align:center;margin-top:10px"><button class="tombol garis" onclick="tutupModal()">Tutup</button></div>`); });
  } catch { $('#lkHal').innerHTML = '<div class="kosong">Pratinjau belum bisa dimuat. Cek internet, lalu coba lagi.</div>'; }
}
async function unduhLK(btn, q, nama) {
  const asli = btn.innerHTML; btn.disabled = true; btn.innerHTML = '⏳ Menyiapkan…';
  try { const r = await fetch((await tokenLK(q)) + 'pdf'); if (!r.ok) throw 0;
    const url = URL.createObjectURL(await r.blob()), a = document.createElement('a'); a.href = url; a.download = nama; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000); btn.innerHTML = '✓ Terunduh';
  } catch { btn.innerHTML = '⚠ Gagal, coba lagi'; }
  setTimeout(() => { btn.innerHTML = asli; btn.disabled = false; }, 2500);
}
fetch('data/lembar.json').then(r => r.json()).then(j => { LKK = j; if (K.length && /^#\/(lembar|beranda)|^$|^#$/.test(location.hash)) render(); }).catch(() => {});

/* ---------------- router ---------------- */
function render() {
  if (!K.length) return;   // belum masuk pakai kode akses
  const [jalur, qs] = (location.hash.slice(1) || '/beranda').split('?'), q = new URLSearchParams(qs), b = jalur.split('/').filter(Boolean);
  document.querySelectorAll('[data-r]').forEach(a => a.classList.toggle('aktif', a.dataset.r === (b[0] === 'm' ? 'modul' : b[0])));
  if (b[0] !== 'm' || b[2] !== 'lt') L = null;
  if (typeof hentikanGame === 'function') hentikanGame();
  if (b[0] === 'm' && b[2] === 'rk') { isi.innerHTML = halRangkuman(b[1], +b[3]); pasangRangkuman(b[1], +b[3]); }
  else if (b[0] === 'm' && b[2] === 'lt') { isi.innerHTML = halLatihan(b[1], +b[3]); pasangLatihan(); }
  else if (b[0] === 'm') isi.innerHTML = halModul(b[1]);
  else if (b[0] === 'sertifikat' && b[1]) isi.innerHTML = halSertifikatSatu(decodeURIComponent(b[1]));
  else if (b[0] === 'sertifikat') isi.innerHTML = halSertifikat();
  else if (b[0] === 'lembar' && b[1]) { isi.innerHTML = halLembarSatu(b[1]); pasangLembar(b[1]); }
  else if (b[0] === 'lembar') isi.innerHTML = halLembar(q);
  else if (b[0] === 'main' && b[1]) isi.innerHTML = halGame(b[1]);
  else if (b[0] === 'main') isi.innerHTML = halMain();
  else isi.innerHTML = ({ modul: () => daftarModul(q), rapor, panduan, profil }[b[0]] || beranda)();
  document.body.classList.toggle("polos", (b[0] === "m" && !b[2]) || (b[0] === "main" && !!b[1]));
  $("#kanan").innerHTML = K.length ? panelKanan() : "";
  kartuAnak();
  if (typeof jamMain === 'function') jamMain();
}
addEventListener('hashchange', () => { scrollTo(0, 0); render(); });
/* ---------------- kode akses ----------------
   katalog.bin (soal, rangkuman, daftar modul) terenkripsi AES-GCM; kuncinya dibungkus per kode di kunci.json.
   Kode dibuat di ../kode.js (di luar repo). Sekali masuk, kuncinya diingat di perangkat ini. */
const KUNCI_AKSES = 'anakpinter.akses', dariB64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
const ingatAkses = v => { try { v ? localStorage.setItem(KUNCI_AKSES, v) : localStorage.removeItem(KUNCI_AKSES); } catch {} };
const ambilBin = async u => { const r = await fetch(u); if (!r.ok) throw Error('jaringan'); return new Uint8Array(await r.arrayBuffer()); };
const bukaSandi = async (kunci, isi) => new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: isi.subarray(0, 12) }, await crypto.subtle.importKey('raw', kunci, 'AES-GCM', false, ['decrypt']), isi.subarray(12)));
async function masukKelas(k) {
  const bin = await ambilBin('data/katalog.bin'), isiK = await bukaSandi(dariB64(k), bin).catch(() => { throw Error('kunci'); });
  ingatAkses(k); $('#gerbang')?.remove(); mulaiKelas(JSON.parse(new TextDecoder().decode(isiK)));
}
function gerbang(pesan = '') {
  if (!$('#gerbang')) {
    document.body.insertAdjacentHTML('beforeend', `<div class="gerbang" id="gerbang"><form class="gerbang-kotak"><img src="ikon/ikon-192.png" alt=""><h1>Masukkan kode akses</h1>
      <p>Kodenya ada di pesan yang Ayah/Bunda terima setelah membeli. Cukup sekali di perangkat ini.</p>
      <label for="kodeAkses">Kode akses</label><input class="isian" id="kodeAkses" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" placeholder="XXXX-XXXX-XXXX" required>
      <p class="gerbang-pesan" role="alert"></p><button class="tombol toska">Buka Anak Pinter</button><small>Belum punya? <a href="../">Lihat Anak Pinter</a></small></form></div>`);
    $('#gerbang form').addEventListener('submit', cekKode);
  }
  $('.gerbang-pesan').textContent = pesan; const b = $('#gerbang button'); b.disabled = false; b.textContent = 'Buka Anak Pinter';
}
async function cekKode(e) {
  e.preventDefault(); const kode = $('#kodeAkses').value.toUpperCase().replace(/[^A-Z0-9]/g, ''), b = $('#gerbang button');
  if (kode.length !== 12) return gerbang('Kodenya 12 huruf dan angka. Coba cek lagi, ya.');
  b.disabled = true; b.textContent = 'Sedang dicek…'; $('.gerbang-pesan').textContent = '';
  try {
    const D = JSON.parse(new TextDecoder().decode(await ambilBin('data/kunci.json')));
    const t = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: dariB64(D.garam), iterations: D.putaran }, await crypto.subtle.importKey('raw', new TextEncoder().encode(kode), 'PBKDF2', false, ['deriveBits']), 384));
    const w = D.daftar[[...t.subarray(0, 16)].map(x => x.toString(16).padStart(2, '0')).join('')];
    if (!w) return gerbang('Kodenya tidak cocok. Cek lagi hurufnya, atau salin langsung dari pesannya.');
    await masukKelas(btoa(String.fromCharCode(...await bukaSandi(t.subarray(16), dariB64(w)))));
  } catch (x) { gerbang(x.message === 'kunci' ? 'Aplikasinya baru diperbarui. Tunggu beberapa menit, lalu coba lagi.' : 'Gagal tersambung. Cek internetnya, lalu coba lagi.'); }
}
function mulaiKelas(k) {
  K = k; render();
  if (!P.nama) modal(`<div style="text-align:center"><img src="${ilus('hore')}" width="150" alt=""><h2 style="font-size:30px">Assalamu'alaikum!</h2><p style="font-weight:700">Siapa nama anak yang mau belajar hari ini?</p>
    <input class="isian" id="namaAwal" placeholder="Nama panggilan" style="text-align:center;margin:8px 0 14px"><button class="tombol toska" onclick="P.nama=$('#namaAwal').value.trim()||'Anak Pinter';simpan();tutupModal();render()">Mulai belajar →</button></div>`);
}
{ let k = null; try { k = localStorage.getItem(KUNCI_AKSES); } catch {}
  if (!k) gerbang(); else masukKelas(k).catch(x => { if (x.message === 'kunci') { ingatAkses(null); gerbang('Aksesnya baru diperbarui. Masukkan kodenya sekali lagi, ya.'); } else gerbang('Gagal tersambung. Cek internetnya, lalu muat ulang halaman ini.'); }); }
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
