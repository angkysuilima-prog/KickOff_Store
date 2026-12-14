// 1. KONFIGURASI SUPABASE (Wajib diisi dari Project Settings -> API di Supabase)
const SUPABASE_URL = 'https://pskckrqwjptxtnaabwrx.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Ga_K5NNriU9F4DvzvowfjQ_IS1KnOlP';

const headers = {
  'apikey': SUPABASE_KEY,
  'Authorization': 'Bearer ' + SUPABASE_KEY,
  'Content-Type': 'application/json',
  'Prefer': 'return=representation'
};

let daftarProduk = [];
let daftarPelanggan = [];
let idEditProduk = null;
let idEditPelanggan = null;

// 1. LOGIKA LOGIN ADMIN (login.html)
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorEl = document.getElementById('loginError');
    errorEl.innerText = 'Memeriksa akun...';

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value.trim();

    try {
      const res = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=password', {
        method: 'POST',
        headers: { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();

      if (!res.ok) {
        errorEl.innerText = 'Login gagal: ' + (data.error_description || data.msg || 'Email/Password salah');
      } else {
        localStorage.setItem('sb_token', data.access_token);
        window.location.href = 'app.html';
      }
    } catch (err) {
      errorEl.innerText = 'Gagal terhubung ke Supabase. Periksa internet.';
    }
  });
}

// 2. LOGIKA DASHBOARD ADMIN (app.html)
if (document.querySelector('.navbar')) {
  if (!localStorage.getItem('sb_token')) {
    window.location.href = 'login.html';
  } else {
    muatSemuaData();
  }
}

function logout() {
  localStorage.removeItem('sb_token');
  window.location.href = 'index.html';
}

function showTab(tabId) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.getElementById(tabId).classList.add('active');
}

async function muatSemuaData() {
  await muatProduk();
  await muatPelanggan();
  await muatLaporan();
}

// --- CRUD PRODUK ---
async function muatProduk() {
  const res = await fetch(SUPABASE_URL + '/rest/v1/produk?select=*&order=id.desc', { headers });
  daftarProduk = await res.json();
  document.getElementById('statProduk').innerText = daftarProduk.length;

  const tbody = document.getElementById('tabelProduk');
  if (!tbody) return;
  tbody.innerHTML = '';

  daftarProduk.forEach(item => {
    tbody.innerHTML += `
      <tr>
        <td>${item.nama_produk}</td>
        <td>${item.kategori}</td>
        <td>Rp ${item.harga.toLocaleString('id-ID')}</td>
        <td>${item.stok}</td>
        <td>
          <button class="btn-edit" onclick="siapkanEditProduk(${item.id})">Edit</button>
          <button class="btn-hapus" onclick="hapusData('produk', ${item.id})">Hapus</button>
        </td>
      </tr>`;
  });
}

function siapkanEditProduk(id) {
  const item = daftarProduk.find(p => p.id === id);
  if (!item) return;

  idEditProduk = id;
  document.getElementById('namaProduk').value = item.nama_produk;
  document.getElementById('kategoriProduk').value = item.kategori;
  document.getElementById('hargaProduk').value = item.harga;
  document.getElementById('stokProduk').value = item.stok;

  const btn = document.getElementById('btnSubmitProduk');
  btn.innerText = 'Update Produk';
  btn.style.background = '#f57c00';
}

document.getElementById('formProduk')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const hargaBersih = parseInt(document.getElementById('hargaProduk').value.toString().replace(/\D/g, '')) || 0;
  const stokBersih = parseInt(document.getElementById('stokProduk').value.toString().replace(/\D/g, '')) || 0;

  const payload = {
    nama_produk: document.getElementById('namaProduk').value,
    kategori: document.getElementById('kategoriProduk').value,
    harga: hargaBersih,
    stok: stokBersih
  };

  if (idEditProduk) {
    await fetch(SUPABASE_URL + `/rest/v1/produk?id=eq.${idEditProduk}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify(payload)
    });
    idEditProduk = null;
    const btn = document.getElementById('btnSubmitProduk');
    btn.innerText = 'Tambah Produk';
    btn.style.background = '#2e7d32';
  } else {
    await fetch(SUPABASE_URL + '/rest/v1/produk', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });
  }

  e.target.reset();
  muatProduk();
});

// --- CRUD PELANGGAN ---
async function muatPelanggan() {
  const res = await fetch(SUPABASE_URL + '/rest/v1/pelanggan?select=*&order=id.desc', { headers });
  daftarPelanggan = await res.json();
  document.getElementById('statPelanggan').innerText = daftarPelanggan.length;

  const tbody = document.getElementById('tabelPelanggan');
  if (!tbody) return;
  tbody.innerHTML = '';

  daftarPelanggan.forEach(p => {
    tbody.innerHTML += `
      <tr>
        <td>${p.nama_pelanggan}</td>
        <td>${p.no_hp}</td>
        <td>
          <button class="btn-edit" onclick="siapkanEditPelanggan(${p.id})">Edit</button>
          <button class="btn-hapus" onclick="hapusData('pelanggan', ${p.id})">Hapus</button>
        </td>
      </tr>`;
  });
}

function siapkanEditPelanggan(id) {
  const item = daftarPelanggan.find(p => p.id === id);
  if (!item) return;

  idEditPelanggan = id;
  document.getElementById('namaPelanggan').value = item.nama_pelanggan;
  document.getElementById('noHp').value = item.no_hp;

  const btn = document.getElementById('btnSubmitPelanggan');
  btn.innerText = 'Update Pelanggan';
  btn.style.background = '#f57c00';
}

document.getElementById('formPelanggan')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    nama_pelanggan: document.getElementById('namaPelanggan').value,
    no_hp: document.getElementById('noHp').value
  };

  if (idEditPelanggan) {
    await fetch(SUPABASE_URL + `/rest/v1/pelanggan?id=eq.${idEditPelanggan}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify(payload)
    });
    idEditPelanggan = null;
    const btn = document.getElementById('btnSubmitPelanggan');
    btn.innerText = 'Simpan Pelanggan';
    btn.style.background = '#2e7d32';
  } else {
    await fetch(SUPABASE_URL + '/rest/v1/pelanggan', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });
  }

  e.target.reset();
  muatPelanggan();
});

// --- HAPUS DATA ---
async function hapusData(tabel, id) {
  if (confirm('Yakin ingin menghapus data ini?')) {
    await fetch(SUPABASE_URL + `/rest/v1/${tabel}?id=eq.${id}`, { method: 'DELETE', headers });
    muatSemuaData();
  }
}

// --- RIWAYAT PESANAN & STATUS PESANAN + LAPORAN ---
async function muatLaporan() {
  const res = await fetch(SUPABASE_URL + '/rest/v1/transaksi?select=*&order=id.desc', { headers });
  const daftarTransaksi = await res.json();

  const tbodyRiwayat = document.getElementById('tabelRiwayatPesanan');
  const tbodyLaporan = document.getElementById('tabelLaporan');
  if (tbodyRiwayat) tbodyRiwayat.innerHTML = '';
  if (tbodyLaporan) tbodyLaporan.innerHTML = '';

  let totalPendapatan = 0;

  daftarTransaksi.forEach(t => {
    const tanggal = t.tanggal ? new Date(t.tanggal).toLocaleDateString('id-ID') : '-';
    const metode = t.metode_pembayaran || 'Tunai';
    const status = t.status_pembayaran || 'Diproses';
    const alamat = t.alamat || '-';

    // Hitung ke pendapatan jika statusnya Diproses, Dikirim, Selesai, atau Dikonfirmasi
    const statusSah = ['Diproses', 'Dikirim', 'Selesai', 'Dikonfirmasi Admin'].includes(status);
    if (statusSah) {
      totalPendapatan += (t.total_harga || 0);
    }

    if (tbodyRiwayat) {
      tbodyRiwayat.innerHTML += `
        <tr>
          <td>${tanggal}</td>
          <td><b>${t.nama_pelanggan}</b><br><small style="color:#666;">${alamat}</small></td>
          <td>${t.nama_produk} (${t.jumlah}x)</td>
          <td>Rp ${(t.total_harga || 0).toLocaleString('id-ID')}</td>
          <td>${metode}</td>
          <td>
            <select onchange="ubahStatusPesanan(${t.id}, this.value)" style="padding: 6px 10px; border-radius: 5px; border: 1px solid #333; font-weight: bold; cursor: pointer;">
              <option value="Menunggu Konfirmasi" ${status.includes('Menunggu') || status.includes('COD') ? 'selected' : ''}>Menunggu Konfirmasi</option>
              <option value="Diproses" ${status === 'Diproses' || status === 'Dikonfirmasi Admin' ? 'selected' : ''}>Diproses</option>
              <option value="Dikirim" ${status === 'Dikirim' ? 'selected' : ''}>Dikirim</option>
              <option value="Selesai" ${status === 'Selesai' ? 'selected' : ''}>Selesai</option>
            </select>
          </td>
          <td>
            <button class="btn-hapus" onclick="hapusData('transaksi', ${t.id})">Hapus</button>
          </td>
        </tr>`;
    }

    if (tbodyLaporan && statusSah) {
      tbodyLaporan.innerHTML += `
        <tr>
          <td>${tanggal}</td>
          <td>${t.nama_pelanggan}</td>
          <td>${t.nama_produk}</td>
          <td>${t.jumlah}</td>
          <td>Rp ${(t.total_harga || 0).toLocaleString('id-ID')}</td>
        </tr>`;
    }
  });

  if (document.getElementById('statPendapatan')) {
    document.getElementById('statPendapatan').innerText = 'Rp ' + totalPendapatan.toLocaleString('id-ID');
  }
}

async function ubahStatusPesanan(id, statusBaru) {
  await fetch(SUPABASE_URL + `/rest/v1/transaksi?id=eq.${id}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ status_pembayaran: statusBaru })
  });
  muatLaporan();
}


function cetakPDF() {
  const areaTabel = document.getElementById('areaTabelLaporan').outerHTML;
  const totalPendapatan = document.getElementById('statPendapatan').innerText;
  const tanggalCetak = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

  const jendelaCetak = window.open('', '', 'width=900,height=650');
  jendelaCetak.document.write(
    '<html><head><title>Laporan Penjualan - KickOff Store</title>' +
    '<style>' +
    'body { font-family: Arial, sans-serif; padding: 25px; color: #333; }' +
    '.kop { text-align: center; border-bottom: 3px solid #1b5e20; padding-bottom: 10px; margin-bottom: 20px; }' +
    '.kop h1 { margin: 0; color: #1b5e20; }' +
    'table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 13px; }' +
    'th, td { border: 1px solid #999; padding: 8px; text-align: left; }' +
    'th { background-color: #1b5e20; color: white; }' +
    '.total { text-align: right; margin-top: 15px; font-size: 16px; font-weight: bold; }' +
    '.ttd { margin-top: 40px; text-align: right; }' +
    '</style></head><body>' +
    '<div class="kop"><h1>⚽ KICKOFF STORE</h1><p>Laporan Penjualan Alat Olahraga Sepak Bola</p></div>' +
    '<p>Tanggal Cetak: ' + tanggalCetak + '</p>' +
    areaTabel +
    '<div class="total">Total Pendapatan: ' + totalPendapatan + '</div>' +
    '<div class="ttd"><p>Kupang, ' + tanggalCetak + '</p><p>Admin KickOff Store,</p><br><br><br><p><b>( Angky Valentino Suilima )</b></p></div>' +
    '</body></html>'
  );
  jendelaCetak.document.close();
  jendelaCetak.print();
}
