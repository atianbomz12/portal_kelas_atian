let produkList = [], order = {};
const view = h => { $('#view').innerHTML = h; };
const steps = n => `<div class="steps">${['Rincian','Pembayaran','Bukti Transfer']
  .map((s, i) => `<span class="${i < n ? 'on' : ''}">${s}</span>`).join('')}</div>`;

function katalog() {
  view(produkList.length ? produkList.map(p => `<div class="card">
    ${gambar(p)}<h2>${esc(p.judul)}</h2><div class="price">${rp(p.harga)}</div>
    <button data-detail="${esc(p.id)}">Lihat detail</button></div>`).join('') : '<div class="card">Belum ada kelas.</div>');
  document.querySelectorAll('[data-detail]').forEach(b => b.onclick = () => detail(produkList.find(p => p.id === b.dataset.detail)));
}

const gambar = p => /^https:\/\//i.test(p.gambar || '') ? `<img src="${esc(p.gambar)}" alt="" style="max-width:100%;border-radius:8px">` : '';

function detail(p) {
  view(`<div class="card">${gambar(p)}<h2>${esc(p.judul)}</h2>
    <p style="white-space:pre-line">${esc(p.deskripsi)}</p><div class="price">${rp(p.harga)}</div>
    <button id="beli">Beli</button> <button class="alt" id="kembali">Kembali</button></div>`);
  $('#beli').onclick = () => { order = { produk: p }; rincian(); };
  $('#kembali').onclick = katalog;
  scrollTo(0, 0);
}

function rincian() {
  view(`${steps(1)}<form class="card" id="f">
    <h2>${esc(order.produk.judul)}</h2><div class="price">${rp(order.produk.harga)}</div>
    <label>Nama<input name="nama" required maxlength="80"></label>
    <label>WhatsApp<input name="whatsapp" required inputmode="tel" pattern="[0-9+]{9,16}"></label>
    <label>Email (opsional)<input name="email" type="email" maxlength="100"></label>
    <button>Lanjut Pilih Pembayaran</button></form>`);
  $('#f').onsubmit = e => {
    e.preventDefault();
    Object.assign(order, Object.fromEntries(new FormData(e.target)));
    run(e.submitter, pembayaran);
  };
}

async function pembayaran() {
  const rek = await api('infoPembayaran');
  if (!rek.length) throw new Error('Metode pembayaran belum diatur.');
  view(`${steps(2)}<form class="card" id="f">
    <p>Total yang harus dibayar</p><div class="price">${rp(order.produk.harga)}</div>
    <label>Metode<select name="metode">${rek.map(r => `<option value="${esc(r.nama)}">${esc(r.nama)} - ${esc(r.nomor)} a.n. ${esc(r.atas_nama)}</option>`).join('')}</select></label>
    <button>Buat Pesanan</button></form>`);
  $('#f').onsubmit = e => {
    e.preventDefault();
    run(e.submitter, async () => {
      const out = await api('buatPesanan', {
        produk_id: order.produk.id, nama: order.nama, whatsapp: order.whatsapp,
        email: order.email, metode: new FormData(e.target).get('metode')
      });
      order.kode = out.kode;
      bukti(out.kode, out.total);
    });
  };
}

function bukti(kode, total) {
  view(`${steps(3)}<form class="card" id="f">
    <p><b>Simpan kode akses ini.</b> Kode dipakai untuk cek status dan membuka materi.</p>
    <p class="code">${esc(kode)}</p><div class="price">${rp(total)}</div>
    <label>Bukti transfer (JPG, PNG, PDF, maks 2 MB)<input type="file" name="bukti" accept="image/jpeg,image/png,application/pdf" required></label>
    <button>Kirim Bukti</button></form>`);
  $('#f').onsubmit = e => {
    e.preventDefault();
    run(e.submitter, async () => {
      const file = e.target.bukti.files[0];
      if (file.size > 2 * 1024 * 1024) throw new Error('Ukuran file maksimal 2 MB.');
      await api('unggahBukti', { kode, file: await fileToBase64(file) });
      view(`<div class="card"><h2>Bukti terkirim</h2><p>Menunggu verifikasi admin.</p>
        <p class="code">${esc(kode)}</p><a href="#/cek">Cek status</a></div>`);
    });
  };
}

function cek() {
  view(`<form class="card" id="f"><label>Kode akses<input name="kode" required></label>
    <button>Cek</button></form><div id="hasil"></div>`);
  $('#f').onsubmit = e => {
    e.preventDefault();
    run(e.submitter, async () => {
      const kode = e.target.kode.value.trim();
      $('#hasil').innerHTML = '';
      const s = await api('cekStatus', { kode });
      $('#hasil').innerHTML = `<div class="card"><h2>${esc(s.judul)}</h2>
        <span class="badge">${esc(s.status.replace('_', ' '))}</span><div id="lanjut"></div></div>`;
      if (s.status === 'disetujui') {
        const materi = await api('ambilMateri', { kode });
        $('#lanjut').innerHTML = materi.length ? `<ul>${materi.map(m => /^https:\/\//i.test(m.link)
          ? `<li><a href="${esc(m.link)}" target="_blank" rel="noopener">${esc(m.judul)}</a></li>` : '').join('')}</ul>` : '<p>Materi belum tersedia.</p>';
      } else if (s.status === 'menunggu_bayar' || s.status === 'ditolak') {
        $('#lanjut').innerHTML = '<button id="up">Unggah bukti</button>';
        $('#up').onclick = () => bukti(kode, s.total);
      }
    });
  };
}

function route() {
  $('#error').hidden = true;
  if (location.hash === '#/cek') return cek();
  view('Memuat...');
  run(null, async () => {
    try { produkList = await api('listProduk'); katalog(); }
    catch (e) {
      view('<button id="ulang">Coba lagi</button>');
      $('#ulang').onclick = route;
      throw e;
    }
  });
}
onhashchange = route;
// Klik link ke halaman yang sedang aktif tidak memicu hashchange
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#/"]');
  if (a && a.getAttribute('href') === location.hash) route();
});
route();
