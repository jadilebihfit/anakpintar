/* Anak Pinter — Pojok Main (permintaan user 11 Des 2026).
   ATURAN: anak dapat jatah main 10 menit. Kalau habis, harus belajar minimal 30 menit dulu
   baru jatah 10 menit terbuka lagi. Jatah tidak bisa ditabung (maks 10 menit).
   Waktu belajar dihitung per detik hanya kalau: halaman modul terbuka (#/m/...), layar aktif, dan
   (video sedang diputar ATAU ada sentuhan/ketikan dalam 3 menit terakhir — untuk rangkuman & soal).
   Waktu main hanya berkurang saat game benar-benar terbuka & layar aktif. Disimpan di P.game (localStorage).
   LEVEL (permintaan user): tiap game punya level, makin tinggi makin susah. Level tertinggi disimpan di P.game.lv. */
const MAIN_MENIT = 10, BELAJAR_MENIT = 30;
const MAIN_DETIK = MAIN_MENIT * 60, BELAJAR_DETIK = BELAJAR_MENIT * 60, DIAM_MAKS = 180000;
const JG = () => { const g = (P.game ||= { sisa: MAIN_DETIK, belajar: 0 }); g.lv ||= {}; return g; };
const jam = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const GAME = [
  { id: 'tangkap', nama: 'Tangkap Bintang', ik: '⭐', ilus: 'hore', ket: 'Geser keranjang, tangkap bintang. Makin tinggi level, makin cepat & banyak batu!', warna: '#FFC93C', f: () => gTangkap },
  { id: 'kembar', nama: 'Kartu Kembar', ik: '🃏', ilus: 'mikir', ket: 'Cari pasangan gambar. Tiap level kartunya bertambah.', warna: '#6EC1EE', f: () => gKembar },
  { id: 'balon', nama: 'Pecah Balon', ik: '🎈', ilus: 'semangat', ket: 'Pecahkan balon angka atau huruf yang dicari, sebelum terbang!', warna: '#FF8FAB', f: () => gBalon },
  { id: 'urut', nama: 'Urut Angka', ik: '🔢', ilus: 'hitung', ket: 'Ketuk angka berurutan. Nanti ada lompat 2 dan hitung mundur!', warna: '#2BB39A', f: () => gUrut },
  { id: 'bayangan', nama: 'Cocok Bayangan', ik: '👤', ilus: 'tanya', ket: 'Mana bayangan yang cocok? Pilihannya makin banyak & mirip.', warna: '#A98BEA', f: () => gBayangan },
  { id: 'tebal', nama: 'Tebalkan Huruf', ik: '✍️', ilus: 'tulis', ket: 'Ikuti garis angka dan huruf dengan jari. Dari 1 sampai Z!', warna: '#F2A65A', f: () => gTebal },
];

/* ---------- penghitung waktu ---------- */
let aktifTerakhir = Date.now(), GM = null, detikJalan = 0;
['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(e => addEventListener(e, () => { aktifTerakhir = Date.now(); }, { passive: true }));
const rute = () => (location.hash.slice(2) || 'beranda').split('?')[0].split('/');
function modulLanjut() {
  const bag = Object.keys(BAGIAN).filter(b => K.some(m => m.bagian === b));
  const aktif = bag.map(b => K.filter(m => m.bagian === b).find(m => !infoModul(m).selesai)).filter(Boolean);
  return aktif.find(m => infoModul(m).mulai) || aktif[0] || K[0];
}
setInterval(() => {
  if (document.visibilityState !== 'visible' || !K.length) return;
  const g = JG(), r = rute();
  if (r[0] === 'main' && r[1] && GM && !GM.selesai) {
    if (g.sisa <= 0) return waktuHabis();
    g.sisa--;
    if (g.sisa === 60) toast('⏰ Waktu main tinggal 1 menit, ya!');
    if (g.sisa <= 0) { simpan(); waktuHabis(); }
  } else if (r[0] === 'm' && g.sisa <= 0) {
    const videoJalan = [...document.querySelectorAll('video')].some(v => !v.paused && !v.ended);
    if (!videoJalan && Date.now() - aktifTerakhir > DIAM_MAKS) return;
    g.belajar++;
    if (g.belajar >= BELAJAR_DETIK) { g.sisa = MAIN_DETIK; g.belajar = 0; simpan(); toast(`🎮 Hore! Kamu sudah belajar ${BELAJAR_MENIT} menit. Waktu main ${MAIN_MENIT} menit terbuka!`, 6000); }
  } else return;
  if (++detikJalan % 5 === 0) simpan();
  jamMain();
}, 1000);
addEventListener('pagehide', () => simpan());

function jamMain() {
  const g = JG(), bisa = g.sisa > 0, txt = bisa ? `Waktu main ${jam(g.sisa)}` : `Belajar ${Math.floor(g.belajar / 60)}/${BELAJAR_MENIT} mnt`;
  const el = $('#jamMain'); if (el) { el.innerHTML = `<i>${bisa ? '🎮' : '📚'}</i><span>${txt}</span>${bisa ? '' : `<b class="bar"><i style="width:${g.belajar / BELAJAR_DETIK * 100}%"></i></b>`}`; el.classList.toggle('habis', !bisa); }
  const p = $('#pilJam'); if (p) { p.textContent = '⏱ ' + jam(g.sisa); p.classList.toggle('hampir', g.sisa <= 60); }
  const sb = $('#statusBelajar'); if (sb) { sb.querySelector('.bar i').style.width = (g.belajar / BELAJAR_DETIK * 100) + '%'; sb.querySelector('b').textContent = `${Math.floor(g.belajar / 60)} / ${BELAJAR_MENIT} menit`; }
}
function toast(t, ms = 4000) {
  let el = $('#toast'); if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.append(el); }
  el.textContent = t; el.className = 'tampil'; clearTimeout(el._t); el._t = setTimeout(() => { el.className = ''; }, ms);
}

/* ---------- halaman ---------- */
const lvGame = id => JG().lv[id] || 1;
function kartuMain() {   // dipakai di beranda
  const g = JG(), bisa = g.sisa > 0;
  return `<a class="kartu kartu-main ${bisa ? '' : 'habis'}" href="#/main"><img src="${ilus(bisa ? 'hore' : 'gembok')}" alt="">
    <div style="flex:1"><b>${bisa ? `🎮 Waktu main: ${jam(g.sisa)}` : '🎮 Waktu main habis'}</b>
    <span>${bisa ? `${GAME.length} game seru berlevel. Yuk main sebentar!` : `Belajar ${BELAJAR_MENIT} menit untuk membuka ${MAIN_MENIT} menit main. Sudah ${Math.floor(g.belajar / 60)} menit.`}</span>
    ${bisa ? '' : `<div class="bar"><i style="width:${g.belajar / BELAJAR_DETIK * 100}%"></i></div>`}</div><span class="tombol ${bisa ? '' : 'garis'}">${bisa ? 'Main ▶' : 'Lihat'}</span></a>`;
}
function halMain() {
  const g = JG(), bisa = g.sisa > 0, m = modulLanjut();
  return `<div class="judul-hal"><div><h1>Pojok Main 🎮</h1><p>Main ${MAIN_MENIT} menit, belajar ${BELAJAR_MENIT} menit, lalu main lagi. Seimbang, ya!</p></div></div>
  ${bisa ? `<div class="status-main"><img src="${ilus('hore')}" alt=""><div><small>SISA WAKTU MAIN</small><b>${jam(g.sisa)}</b><span>Waktu hanya berkurang saat game dimainkan.</span></div></div>`
    : `<div class="status-main habis" id="statusBelajar"><img src="${ilus('gembok')}" alt=""><div style="flex:1"><small>WAKTU MAIN HABIS</small><h2>Belajar ${BELAJAR_MENIT} menit dulu, yuk!</h2>
      <div class="bar"><i style="width:${g.belajar / BELAJAR_DETIK * 100}%"></i></div><b>${Math.floor(g.belajar / 60)} / ${BELAJAR_MENIT} menit</b></div>
      <a class="tombol" href="#/m/${m.id}">📚 Lanjut belajar: ${esc(m.judul)}</a></div>`}
  <div class="grid-game">${GAME.map(x => `<a class="kartu kartu-game ${bisa ? '' : 'terkunci'}" href="${bisa ? '#/main/' + x.id : 'javascript:void(0)'}" style="--w:${x.warna}">
    <div class="gg-atas"><img src="${ilus(x.ilus)}" alt=""><span>${x.ik}</span><em class="gg-lv">Level ${lvGame(x.id)}</em></div><h3>${x.nama}</h3><p>${x.ket}</p>
    <span class="tombol ${bisa ? '' : 'garis'}">${bisa ? (lvGame(x.id) > 1 ? `▶ Lanjut level ${lvGame(x.id)}` : '▶ Main') : '🔒 Belajar dulu'}</span></a>`).join('')}</div>
  <div class="kartu catatan-ortu"><b>Catatan untuk Ayah/Bunda</b><p>Waktu belajar dihitung saat anak membuka modul: menonton video, mengerjakan rangkuman bersama, soal, dan pembahasan. Kalau layar didiamkan lebih dari 3 menit tanpa video diputar, hitungan berhenti. Jatah main tidak bisa ditabung, maksimal ${MAIN_MENIT} menit sekali buka. Setiap game punya level yang makin menantang; level tertinggi tersimpan.</p></div>`;
}
function halGame(id) {
  const x = GAME.find(g => g.id === id); if (!x) return halMain();
  if (JG().sisa <= 0) return halMain();
  setTimeout(() => mulaiGame(x, lvGame(x.id)), 0);
  return `<div class="game-wadah"><div class="game-atas"><a class="kembali-bulat" href="#/main">‹</a><b>${x.ik} ${x.nama}</b>
    <span class="pil-lv" id="pilLv">Lv 1</span><span class="pil-skor" id="pilSkor">⭐ 0</span><span class="pil-jam" id="pilJam">⏱ ${jam(JG().sisa)}</span></div>
    <div class="arena" id="arena" style="--w:${x.warna}"></div></div>`;
}
/* Kerangka level: game memanggil api.progres(n, target), api.menang(), api.kalah(pesan). */
function mulaiGame(x, lv) {
  hentikanGame(); const arena = $('#arena'); if (!arena) return;
  arena.innerHTML = ''; $('#pilLv').textContent = 'Lv ' + lv;
  const api = {
    lv,
    progres(n, t) { const s = $('#pilSkor'); if (!s) return; s.textContent = `⭐ ${n}/${t}`; s.classList.remove('naik'); void s.offsetWidth; s.classList.add('naik'); },
    menang() {
      if (GM?.selesai || GM?.beres) return; GM.beres = true; GM.stop?.();
      const g = JG(); g.lv[x.id] = Math.max(g.lv[x.id] || 1, lv + 1); simpan(); ucap(acakDari(['Hebat!', 'Pintar sekali!', 'Luar biasa!']));
      tutup(`<img src="${ilus(lv % 3 ? 'hore' : 'piala')}" alt=""><div class="bintang-lv">⭐⭐⭐</div><h2>Level ${lv} selesai!</h2><p>${lv % 3 ? 'Siap tantangan yang lebih seru?' : 'Keren! Kamu makin jago!'}</p>
        <div class="bawah-aksi" style="justify-content:center"><button class="tombol garis" data-a="ulang">↻ Ulangi</button><button class="tombol" data-a="lanjut">Level ${lv + 1} ▶</button></div>`);
    },
    kalah(pesan) {
      if (GM?.selesai || GM?.beres) return; GM.beres = true; GM.stop?.();
      tutup(`<img src="${ilus('semangat')}" alt=""><h2>Hampir!</h2><p>${esc(pesan)}</p><button class="tombol" data-a="ulang">↻ Coba lagi level ${lv}</button>`);
    },
  };
  function tutup(html) {
    const o = document.createElement('div'); o.className = 'arena-tutup'; o.innerHTML = html; arena.append(o);
    o.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a) mulaiGame(x, a === 'lanjut' ? lv + 1 : lv); });
  }
  GM = { id: x.id }; GM.stop = x.f()(arena, api);
}
window.hentikanGame = () => { if (GM?.stop) GM.stop(); GM = null; };
function waktuHabis() {
  if (!GM || GM.selesai) return; GM.stop?.(); GM.selesai = true; const m = modulLanjut(), a = $('#arena'); if (!a) return;
  a.querySelectorAll('.arena-tutup').forEach(x => x.remove());
  const o = document.createElement('div'); o.className = 'arena-tutup';
  o.innerHTML = `<img src="${ilus('semangat')}" alt=""><h2>Waktu main habis!</h2><p>Seru ya mainnya! Level kamu sudah tersimpan. Sekarang belajar ${BELAJAR_MENIT} menit dulu, nanti bisa main lagi ${MAIN_MENIT} menit.</p>
    <a class="tombol toska" href="#/m/${m.id}">📚 Ayo belajar: ${esc(m.judul)}</a>`;
  a.append(o); jamMain();
}
const ucap = t => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'id-ID'; u.rate = .95; speechSynthesis.speak(u); } catch {} };
const acakDari = a => a[Math.random() * a.length | 0];
const kocok = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const info = (arena, teks) => { const d = document.createElement('div'); d.className = 'game-info'; d.innerHTML = teks; arena.append(d); return d; };

/* ---------- game 1: Tangkap Bintang ----------
   Level: target bintang naik, jatuh makin cepat, batu makin sering. Lv4+: batu mengurangi 2 bintang. Lv6+: ada angin (benda bergeser). */
function gTangkap(arena, api) {
  const lv = api.lv, target = 8 + lv * 4, cepat = Math.min(2.6, 1 + (lv - 1) * .16), pBatu = Math.min(.38, .08 + lv * .028), angin = lv >= 6 ? Math.min(70, (lv - 5) * 14) : 0;
  const cv = document.createElement('canvas'); arena.append(cv); const c = cv.getContext('2d');
  info(arena, `Tangkap <b>${target}</b> bintang!${lv >= 4 ? ' Batu = −2 ⭐' : ''}${angin ? ' 🌬️ Ada angin!' : ''}`);
  let W, H, dpr, x, tx, benda = [], skor = 0, jedaMuncul = .6, pusing = 0, waktu = 0, jalan = true, efek = [], t0 = performance.now();
  function ukur() { const r = arena.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0); x ??= W / 2; tx ??= W / 2; }
  ukur(); addEventListener('resize', ukur); api.progres(0, target);
  const arah = e => { const r = cv.getBoundingClientRect(); tx = Math.max(30, Math.min(W - 30, e.clientX - r.left)); };
  cv.addEventListener('pointerdown', arah); cv.addEventListener('pointermove', arah);
  const kunci = e => { if (e.key === 'ArrowLeft') tx = Math.max(30, x - 70); if (e.key === 'ArrowRight') tx = Math.min(W - 30, x + 70); };
  addEventListener('keydown', kunci);
  const uk = () => Math.max(34, Math.min(52, W / 14));
  function langkah(t) {
    if (!jalan) return; const dt = Math.min(.05, (t - t0) / 1000); t0 = t; waktu += dt;
    if (pusing > 0) pusing -= dt; else x += (tx - x) * Math.min(1, dt * 12);
    if ((jedaMuncul -= dt) <= 0) { jedaMuncul = (.8 + Math.random() * .5) / cepat; const r = Math.random();
      benda.push({ x: 30 + Math.random() * (W - 60), y: -30, v: (105 + Math.random() * 70) * cepat, vx: angin ? (Math.random() - .5) * 2 * angin : 0, e: r < pBatu ? '🪨' : r < pBatu + .1 ? '🌟' : '⭐', rot: Math.random() * 6 }); }
    const s = uk(), ky = H - s * 0.9;
    c.clearRect(0, 0, W, H);
    for (const b of benda) { b.y += b.v * dt; b.x = Math.max(20, Math.min(W - 20, b.x + b.vx * dt)); b.rot += dt * 2;
      if (!b.kena && b.y > ky - s * .6 && b.y < ky + s * .3 && Math.abs(b.x - x) < s * 1.1) { b.kena = true;
        if (b.e === '🪨') { pusing = .9; const kurang = lv >= 4 ? 2 : 0; skor = Math.max(0, skor - kurang); api.progres(skor, target); efek.push({ x: b.x, y: ky - 40, t: 0, txt: kurang ? 'Aduh! −2' : 'Aduh!' }); }
        else { const n = b.e === '🌟' ? 3 : 1; skor += n; api.progres(Math.min(skor, target), target); efek.push({ x: b.x, y: ky - 40, t: 0, txt: '+' + n }); } } }
    benda = benda.filter(b => !b.kena && b.y < H + 40);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const b of benda) { c.save(); c.translate(b.x, b.y); c.rotate(b.e === '🪨' ? 0 : Math.sin(b.rot) * .3); c.font = `${b.e === '🌟' ? s * 1.1 : s * .9}px serif`; c.fillText(b.e, 0, 0); c.restore(); }
    c.save(); c.translate(x, ky); if (pusing > 0) c.rotate(Math.sin(waktu * 30) * .25); c.font = `${s * 1.6}px serif`; c.fillText('🧺', 0, 0); c.restore();
    if (pusing > 0) { c.font = `${s * .6}px serif`; c.fillText('💫', x, ky - s * 1.1); }
    for (const f of efek) { f.t += dt; c.globalAlpha = Math.max(0, 1 - f.t); c.fillStyle = f.txt.startsWith('Aduh') ? '#F26B5B' : '#1E8C78'; c.font = `800 ${s * .7}px "Baloo 2"`; c.fillText(f.txt, f.x, f.y - f.t * 50); c.globalAlpha = 1; }
    efek = efek.filter(f => f.t < 1);
    if (skor >= target) return api.menang();
    requestAnimationFrame(langkah);
  }
  requestAnimationFrame(langkah);
  return () => { jalan = false; removeEventListener('resize', ukur); removeEventListener('keydown', kunci); };
}

/* ---------- game 2: Kartu Kembar ----------
   Level: pasangan 3 → 8. Lv5+: kartu diintip 2 detik lalu ditutup. Lv7+: jumlah langkah dibatasi (makin ketat). */
function gKembar(arena, api) {
  const KOLAM = ['🍎', '🐟', '🐱', '⚽', '🎈', '🌸', '🍪', '☀️', '🚗', '🐘', '🦒', '🍌', '🐰', '🌈', '🦋', '🍉'];
  const lv = api.lv, pas = Math.min(8, 2 + lv), intip = lv >= 5, batas = lv >= 7 ? pas * 2 + Math.max(4, 14 - (lv - 7) * 2) : 0;
  const isi2 = kocok([...kocok([...KOLAM]).slice(0, pas)].flatMap(e => [e, e]));
  let buka = [], sama = 0, langkah = 0, sibuk = intip, mati = false;
  const kol = pas <= 3 ? 3 : pas <= 6 ? 4 : 4;
  arena.innerHTML = `<div class="kembar-info" id="kInfo"></div><div class="kembar" style="--kol:${kol}">${isi2.map((e, i) => `<button data-i="${i}" class="${intip ? 'buka' : ''}" aria-label="kartu"><span class="dpn">${e}</span><span class="blk">⭐</span></button>`).join('')}</div>`;
  const kInfo = arena.querySelector('#kInfo');
  const tulis = () => { kInfo.textContent = `Cari ${pas} pasang` + (batas ? ` · sisa langkah ${batas - langkah}` : ''); };
  tulis(); api.progres(0, pas);
  if (intip) { kInfo.textContent = '👀 Ingat-ingat posisinya...'; setTimeout(() => { if (mati) return; arena.querySelectorAll('.kembar button').forEach(b => b.classList.remove('buka')); sibuk = false; tulis(); }, 2200); }
  arena.querySelector('.kembar').addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b || sibuk || mati || b.classList.contains('buka')) return;
    b.classList.add('buka'); buka.push(b);
    if (buka.length < 2) return; langkah++; sibuk = true; tulis();
    const [a, c] = buka; buka = [];
    if (isi2[a.dataset.i] === isi2[c.dataset.i]) setTimeout(() => { a.classList.add('cocok'); c.classList.add('cocok'); sibuk = false; sama++; api.progres(sama, pas);
      if (sama === pas) setTimeout(() => !mati && api.menang(), 500); }, 350);
    else setTimeout(() => { a.classList.remove('buka'); c.classList.remove('buka'); sibuk = false;
      if (batas && langkah >= batas) api.kalah(`Langkahnya habis. Coba ingat-ingat posisi kartunya, ya!`); }, 800);
  });
  return () => { mati = true; };
}

/* ---------- game 3: Pecah Balon ----------
   Level: jumlah balon benar yang harus dipecah naik, balon makin cepat & rapat, isinya makin sulit:
   Lv1-2 angka 1-5 · Lv3-4 angka 1-10 · Lv5-6 huruf besar · Lv7-8 angka 1-20 · Lv9+ huruf kecil. Lv5+: balon benar lolos = nyawa berkurang (3 nyawa). */
function gBalon(arena, api) {
  const lv = api.lv, perlu = Math.min(14, 4 + lv), laju = 50 + lv * 9, rapat = Math.max(.45, 1 - lv * .05), pakaiNyawa = lv >= 5;
  const HB = 'ABCDEFGHIJKLMNOPRSTUWY'.split(''), WR = ['#F26B5B', '#FFC93C', '#2BB39A', '#6EC1EE', '#A98BEA', '#FF8FAB', '#F2A65A'];
  const jenis = lv <= 2 ? ['angka', 5] : lv <= 4 ? ['angka', 10] : lv <= 6 ? ['huruf', 'besar'] : lv <= 8 ? ['angka', 20] : ['huruf', 'kecil'];
  const ambil = () => jenis[0] === 'angka' ? String(1 + (Math.random() * jenis[1] | 0)) : jenis[1] === 'kecil' ? acakDari(HB).toLowerCase() : acakDari(HB);
  let skor = 0, nyawa = 3, jalan = true, balon = [], jeda = 0, t0 = performance.now(), target, benarBerturut = 0;
  arena.innerHTML = `<div class="balon-misi" id="misi"></div><div class="balon-langit" id="langit"></div>`;
  const langit = arena.querySelector('#langit'), misi = arena.querySelector('#misi');
  const sebut = () => ucap(jenis[0] === 'angka' ? `Cari angka ${target}` : `Cari huruf ${target}${jenis[1] === 'kecil' ? ' kecil' : ''}`);
  function targetBaru() {
    const lama = target; do target = ambil(); while (target === lama);
    misi.innerHTML = `Pecahkan ${jenis[0]} <b>${target}</b> ${pakaiNyawa ? `<span class="nyawa">${'❤️'.repeat(nyawa)}${'🤍'.repeat(3 - nyawa)}</span>` : ''}<button class="ulang-suara" aria-label="dengar">🔊</button>`;
    misi.querySelector('button').onclick = sebut; sebut();
  }
  function balonBaru() {
    const W = langit.clientWidth, benar = Math.random() < .36 || !balon.some(b => b.label === target);
    let label = benar ? target : ambil(); if (!benar && label === target) label = ambil();
    const el = document.createElement('button'); el.className = 'balon'; el.style.setProperty('--b', acakDari(WR)); el.textContent = label;
    const b = { el, label, x: 10 + Math.random() * Math.max(10, W - 90), y: langit.clientHeight + 10, v: laju + Math.random() * 40, g: Math.random() * 6 };
    el.onpointerdown = e => { e.preventDefault(); tekan(b); };
    langit.append(el); balon.push(b);
  }
  function tekan(b) {
    if (b.pecah || !jalan) return;
    if (b.label === target) { b.pecah = true; b.el.classList.add('pecah'); skor++; api.progres(skor, perlu); benarBerturut++;
      setTimeout(() => b.el.remove(), 300); balon = balon.filter(x => x !== b);
      if (skor >= perlu) return api.menang();
      if (benarBerturut >= 3) { benarBerturut = 0; setTimeout(() => jalan && targetBaru(), 500); } }
    else { b.el.classList.remove('salah'); void b.el.offsetWidth; b.el.classList.add('salah'); }
  }
  function langkah(t) {
    if (!jalan) return; const dt = Math.min(.05, (t - t0) / 1000); t0 = t;
    if ((jeda -= dt) <= 0) { jeda = (.8 + Math.random() * .5) * rapat; balonBaru(); }
    for (const b of balon) { b.y -= b.v * dt; b.g += dt * 2; b.el.style.transform = `translate(${b.x + Math.sin(b.g) * 10}px,${b.y}px)`; }
    balon = balon.filter(b => { if (b.y < -120) { b.el.remove();
      if (pakaiNyawa && b.label === target) { nyawa--; targetBaru(); if (nyawa <= 0) { api.kalah('Balonnya keburu terbang 3 kali. Pecahkan lebih cepat, ya!'); } }
      return false; } return true; });
    if (jalan) requestAnimationFrame(langkah);
  }
  api.progres(0, perlu); targetBaru(); requestAnimationFrame(langkah);
  return () => { jalan = false; try { speechSynthesis.cancel(); } catch {} };
}

/* ---------- game 4: Urut Angka ----------
   Level: jumlah angka 4 → 15. Lv1-3 mulai dari 1 · Lv4-6 mulai dari angka acak · Lv7-9 lompat 2 · Lv10+ hitung mundur. Lv8+: ada batas waktu. */
function gUrut(arena, api) {
  const lv = api.lv, n = Math.min(15, 3 + lv);
  let seq, aturan;
  if (lv <= 3) { seq = Array.from({ length: n }, (_, i) => i + 1); aturan = `Ketuk 1 sampai ${n}`; }
  else if (lv <= 6) { const a = 1 + (Math.random() * (lv * 3) | 0); seq = Array.from({ length: n }, (_, i) => a + i); aturan = `Ketuk ${seq[0]} sampai ${seq[n - 1]}`; }
  else if (lv <= 9) { const a = 2 * (1 + (Math.random() * 3 | 0)); seq = Array.from({ length: n }, (_, i) => a + i * 2); aturan = `Lompat 2: ${seq[0]}, ${seq[1]}, ${seq[2]}, ...`; }
  else { const a = n + (Math.random() * 10 | 0); seq = Array.from({ length: n }, (_, i) => a - i); aturan = `Hitung mundur dari ${seq[0]}`; }
  let waktu = lv >= 8 ? Math.max(12, n * 3.2 - (lv - 8)) : 0, mati = false, tik;
  arena.innerHTML = `<div class="kembar-info" id="uInfo">${aturan}</div><div class="urut-lapang"></div>`;
  const lap = arena.querySelector('.urut-lapang'), W = lap.clientWidth, H = lap.clientHeight, uk = Math.max(54, Math.min(84, W / 7)), pos = [];
  kocok([...seq]).forEach((v, k) => { let p, coba = 0;
    do p = { x: Math.random() * (W - uk), y: Math.random() * (H - uk) }; while (coba++ < 300 && pos.some(q => Math.hypot(q.x - p.x, q.y - p.y) < uk * 1.12));
    pos.push(p); const b = document.createElement('button'); b.className = 'urut-b'; b.textContent = v; b.dataset.n = v;
    Object.assign(b.style, { left: p.x + 'px', top: p.y + 'px', width: uk + 'px', height: uk + 'px', fontSize: uk * .42 + 'px' }); b.style.setProperty('--b', ['#F26B5B', '#FFC93C', '#2BB39A', '#6EC1EE', '#A98BEA', '#FF8FAB'][k % 6]); lap.append(b); });
  let kini = 0; api.progres(0, n);
  if (waktu) tik = setInterval(() => { if (mati) return; waktu -= .25; arena.querySelector('#uInfo').textContent = `${aturan} · ⏱ ${Math.ceil(waktu)}`; if (waktu <= 0) { clearInterval(tik); api.kalah('Waktunya habis. Coba lebih cepat, ya!'); } }, 250);
  lap.onclick = e => { const b = e.target.closest('button'); if (!b || mati) return;
    if (+b.dataset.n === seq[kini]) { b.classList.add('ok'); kini++; api.progres(kini, n); if (kini >= n) { clearInterval(tik); setTimeout(() => !mati && api.menang(), 300); } }
    else { b.classList.remove('salah'); void b.offsetWidth; b.classList.add('salah'); } };
  return () => { mati = true; clearInterval(tik); };
}

/* ---------- game 5: Cocok Bayangan ----------
   Level: pilihan 3 → 6, harus benar 5 kali. Lv3+: salah = progres mundur 1. Lv5+: pilihan dari kelompok yang sama (mirip-mirip). */
function gBayangan(arena, api) {
  const KEL = [['🐘', '🦒', '🐰', '🐢', '🐓', '🐱', '🐶', '🦆', '🐌', '🦀', '🐟', '🦋', '🐴', '🐷', '🐭'], ['🍎', '🍌', '🍐', '🍇', '🍓', '🍍', '🥕', '🌽', '🍉', '🍒'], ['🚗', '✈️', '⛵', '🚲', '🚌', '🚀', '🚂', '🚁'], ['🏠', '⚽', '🎸', '☂️', '🔑', '🌵', '✏️', '⏰', '🎁', '👟']];
  const lv = api.lv, nPil = Math.min(6, 2 + Math.ceil(lv / 2)), perlu = 5;
  let skor = 0, mati = false, kunci = false; api.progres(0, perlu);
  function soal() {
    const kolam = lv >= 5 ? acakDari(KEL) : KEL.flat(), pil = kocok([...kolam]).slice(0, nPil), jwb = acakDari(pil);
    arena.innerHTML = `<div class="bay"><div class="bay-asli">${jwb}</div><p>Mana bayangannya?</p><div class="bay-pil">${kocok([...pil]).map(e => `<button data-e="${e}"><span>${e}</span></button>`).join('')}</div></div>`;
    arena.querySelector('.bay-pil').onclick = e => { const b = e.target.closest('button'); if (!b || mati || kunci) return;
      if (b.dataset.e === jwb) { kunci = true; b.classList.add('ok'); skor++; api.progres(skor, perlu); ucap(acakDari(['Betul!', 'Hebat!', 'Pintar!']));
        setTimeout(() => { kunci = false; if (mati) return; skor >= perlu ? api.menang() : soal(); }, 900); }
      else { b.classList.remove('salah'); void b.offsetWidth; b.classList.add('salah'); if (lv >= 3 && skor > 0) { skor--; api.progres(skor, perlu); } } };
  }
  soal();
  return () => { mati = true; };
}

/* ---------- game 6: Tebalkan Huruf ----------
   Level = urutan karakter: 1-9, 0, A-Z, lalu a-z. Garis bantu makin tipis & toleransi makin ketat. Corat-coret di luar garis = ulang. */
const TEBAL_URUT = '1234567890ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
function gTebal(arena, api) {
  const lv = api.lv, ch = TEBAL_URUT[(lv - 1) % TEBAL_URUT.length], tol = Math.max(16, 30 - lv * .4);
  arena.innerHTML = `<div class="game-info">Tebalkan ${/\d/.test(ch) ? 'angka' : 'huruf'} <b>${ch}</b> pakai jarimu <button class="tombol garis kecil" id="tHapus">↺ Ulang</button></div><canvas class="lukis"></canvas>`;
  const cv = arena.querySelector('canvas'), c = cv.getContext('2d'), r0 = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2), W = r0.width, H = r0.height;
  cv.width = W * dpr; cv.height = H * dpr; c.scale(dpr, dpr);
  const fz = Math.min(H * .72, W * .8), cy = H * .58;
  const off = document.createElement('canvas'); off.width = W; off.height = H; const o = off.getContext('2d');
  o.font = `800 ${fz}px "Baloo 2"`; o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillText(ch, W / 2, cy);
  const data = o.getImageData(0, 0, W, H).data, sasaran = [];
  for (let y = 0; y < H; y += 9) for (let x = 0; x < W; x += 9) if (data[(y * W + x) * 4 + 3] > 128) sasaran.push({ x, y, kena: false });
  const dalam = (x, y) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return false; return data[(y * W + x) * 4 + 3] > 60; };
  const dekat = (x, y) => { for (let dy = -tol; dy <= tol; dy += 6) for (let dx = -tol; dx <= tol; dx += 6) if (dx * dx + dy * dy <= tol * tol && dalam(x + dx, y + dy)) return true; return false; };
  let titik = 0, luar = 0, turun = false, lx, ly, beres = false;
  function latar() {
    c.clearRect(0, 0, W, H); c.font = `800 ${fz}px "Baloo 2"`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.setLineDash([10, 10]); c.lineWidth = 7; c.strokeStyle = 'rgba(31,42,68,.4)'; c.strokeText(ch, W / 2, cy); c.setLineDash([]);   // garis putus-putus di luar
    c.fillStyle = '#FFF4E6'; c.fillText(ch, W / 2, cy);   // tutup garis dalam font
    c.fillStyle = `rgba(242,166,90,${Math.max(.15, .4 - lv * .006)})`; c.fillText(ch, W / 2, cy);
    sasaran.forEach(s => s.kena = false); titik = luar = 0; api.progres(0, 100);
  }
  latar(); arena.querySelector('#tHapus').onclick = latar;
  const pt = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const tandai = (x, y) => { titik++; if (!dekat(x, y)) luar++; for (const s of sasaran) if (!s.kena && (s.x - x) ** 2 + (s.y - y) ** 2 < tol * tol) s.kena = true; };
  cv.onpointerdown = e => { if (beres) return; turun = true; [lx, ly] = pt(e); cv.setPointerCapture(e.pointerId); tandai(lx, ly); };
  cv.onpointermove = e => { if (!turun) return; const [x, y] = pt(e); c.strokeStyle = '#2BB39A'; c.lineWidth = 16; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(lx, ly); c.lineTo(x, y); c.stroke();
    const d = Math.hypot(x - lx, y - ly), k = Math.max(1, d / 6 | 0); for (let i = 1; i <= k; i++) tandai(lx + (x - lx) * i / k, ly + (y - ly) * i / k); lx = x; ly = y; };
  cv.onpointerup = cv.onpointercancel = () => { if (!turun) return; turun = false;
    const tutup = sasaran.filter(s => s.kena).length / sasaran.length, p = Math.round(tutup * 100);
    if (titik > 30 && luar / titik > .3) { toast('Ups, keluar garis. Coba ikuti garisnya pelan-pelan, ya!', 2500); return setTimeout(latar, 400); }
    api.progres(Math.min(100, Math.round(p / .8)), 100);
    if (tutup >= .8) { beres = true; c.fillStyle = 'rgba(43,179,154,.25)'; c.fillText(ch, W / 2, cy); setTimeout(() => api.menang(), 500); } };
  return () => {};
}
