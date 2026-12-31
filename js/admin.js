let token = '';
const call = (action, data = {}) => api(action, { ...data, token });
const view = h => { $('#view').innerHTML = h; };

$('#login').onsubmit = e => {
  e.preventDefault();
  run(e.submitter, async () => {
    token = (await api('loginAdmin', { sandi: e.target.sandi.value })).token;
    $('#nav').hidden = false;
    await tabs.pesanan();
  });
};

const tabs = {
  async pesanan() {
    const list = await call('listPesanan');
    view(list.length ? list.map(o => `<div class="card"><b>${esc(o.nama)}</b> · ${esc(o.whatsapp)}<br>
      ${esc(o.judul)} · ${rp(o.total)} · ${esc(o.metode)}<br><span class="badge">${esc(o.status.replace('_', ' '))}</span><br>
      ${o.ada_bukti ? `<button class="alt" data-bukti="${esc(o.id)}">Lihat bukti</button>` : ''}
      ${o.status === 'menunggu_verifikasi' ? `<button data-ok="${esc(o.id)}">Setujui</button> <button class="danger" data-no="${esc(o.id)}">Tolak</button>` : ''}
      <div id="b-${esc(o.id)}"></div></div>`).join('') : '<div class="card">Belum ada pesanan.</div>');
    document.querySelectorAll('[data-bukti]').forEach(b => b.onclick = () => run(b, async () => {
      const f = await call('lihatBukti', { id: b.dataset.bukti });
      const url = `data:${f.mime};base64,${f.data}`;
      $('#b-' + b.dataset.bukti).innerHTML = f.mime === 'application/pdf'
        ? `<a download="bukti.pdf" href="${esc(url)}">Unduh PDF</a>` : `<img alt="Bukti transfer" style="max-width:100%" src="${esc(url)}">`;
    }));
    const putus = (sel, attr, setuju) => document.querySelectorAll(sel).forEach(b => b.onclick = () => run(b, async () => {
      if (!confirm(setuju ? 'Uang sudah masuk? Setujui pesanan?' : 'Tolak pesanan?')) return;
      await call('verifikasi', { id: b.dataset[attr], setuju });
      await tabs.pesanan();
    }));
    putus('[data-ok]', 'ok', true);
    putus('[data-no]', 'no', false);
  },

  async produk() {
    const list = await call('listProdukAdmin');
    view(`<form class="card" id="f">
      <label>Produk<select name="id"><option value="">+ Produk baru</option>${list.map(p => `<option value="${esc(p.id)}">${esc(p.judul)}</option>`).join('')}</select></label>
      <label>Judul<input name="judul" required maxlength="120"></label>
      <label>Deskripsi<textarea name="deskripsi" maxlength="1000"></textarea></label>
      <label>Harga<input name="harga" type="number" min="0" required></label>
      <label>Link gambar (opsional, https://)<input name="gambar" type="url" maxlength="500"></label>
      <label>Materi (satu per baris: Judul | https://link)<textarea name="materi" rows="4"></textarea></label>
      <label>Tampil?<select name="aktif"><option value="ya">Ya</option><option value="tidak">Tidak</option></select></label>
      <button>Simpan</button></form>`);
    const f = $('#f');
    f.id.onchange = () => {
      const p = list.find(x => x.id === f.id.value) || { judul: '', deskripsi: '', harga: '', materi: [], aktif: 'ya' };
      f.judul.value = p.judul; f.deskripsi.value = p.deskripsi; f.harga.value = p.harga; f.aktif.value = p.aktif;
      f.gambar.value = p.gambar || '';
      f.materi.value = p.materi.map(m => `${m.judul} | ${m.link}`).join('\n');
    };
    f.onsubmit = e => {
      e.preventDefault();
      run(e.submitter, async () => {
        const d = Object.fromEntries(new FormData(f));
        d.materi = d.materi.split('\n').filter(x => x.trim()).map(x => {
          const i = x.lastIndexOf('|');
          return { judul: x.slice(0, i).trim(), link: x.slice(i + 1).trim() };
        });
        await call('simpanProduk', d);
        await tabs.produk();
      });
    };
  },

  async rekening() {
    const list = await api('infoPembayaran');
    view(`<form class="card" id="f"><label>Satu per baris: Bank | Nomor | Atas nama
      <textarea name="r" rows="5">${esc(list.map(r => `${r.nama} | ${r.nomor} | ${r.atas_nama}`).join('\n'))}</textarea></label><button>Simpan</button></form>`);
    $('#f').onsubmit = e => {
      e.preventDefault();
      run(e.submitter, async () => {
        const rekening = e.target.r.value.split('\n').filter(x => x.trim()).map(x => {
          const [nama, nomor, atas_nama] = x.split('|').map(s => s.trim());
          return { nama, nomor, atas_nama };
        });
        await call('simpanPengaturan', { rekening });
        await tabs.rekening();
      });
    };
  }
};

document.querySelectorAll('[data-tab]').forEach(a => a.onclick = e => {
  e.preventDefault();
  run(null, tabs[a.dataset.tab]);
});
