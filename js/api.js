const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rp = n => 'Rp' + Number(n || 0).toLocaleString('id-ID');

async function api(action, data = {}) {
  if (!GAS_URL) return demo(action, data);
  const res = await fetch(GAS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, data })
  });
  const out = await res.json();
  if (!out.success) throw new Error(out.message);
  return out.data;
}

// Data tiruan untuk melihat alur pembeli tanpa backend
let demoStatus = 'menunggu_bayar';
function demo(action) {
  const produk = [{ id: 'demo', judul: 'Contoh Kelas Desain', deskripsi: 'Data tiruan untuk mode demo.', harga: 50000 }];
  const map = {
    listProduk: produk,
    infoPembayaran: [{ nama: 'Bank Contoh', nomor: '0000000000', atas_nama: 'Nama Anda' }],
    buatPesanan: { kode: 'DEMO-KODE', total: 50000 },
    unggahBukti: { status: 'menunggu_verifikasi' },
    cekStatus: { status: demoStatus, judul: produk[0].judul, total: 50000 },
    ambilMateri: []
  };
  if (action === 'unggahBukti') demoStatus = 'menunggu_verifikasi';
  if (!(action in map)) return Promise.reject(new Error('Tidak tersedia di mode demo. Isi GAS_URL.'));
  return Promise.resolve(map[action]);
}

function showError(e) {
  const box = $('#error');
  box.textContent = e.message || String(e);
  box.hidden = false;
  scrollTo(0, 0);
}

// Menjalankan aksi sambil mengunci tombol agar tidak terkirim dua kali
async function run(btn, fn) {
  $('#error').hidden = true;
  if (btn) btn.disabled = true;
  try { await fn(); } catch (e) { showError(e); }
  if (btn) btn.disabled = false;
}

const fileToBase64 = file => new Promise((ok, no) => {
  const r = new FileReader();
  r.onload = () => ok(r.result.split(',')[1]);
  r.onerror = () => no(new Error('Gagal membaca file'));
  r.readAsDataURL(file);
});
