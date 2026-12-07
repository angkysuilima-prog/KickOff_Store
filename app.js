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

// 2. LOGIKA LOGIN (index.html)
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
      errorEl.innerText = 'Gagal terhubung ke Supabase. Periksa URL / internet.';
    }
  });
}

// 3. LOGIKA DASHBOARD & MENU (app.html)
if (document.querySelector('.navbar')) {
  if (!localStorage.getItem('sb_token')) {
    window.location.href = 'index.html';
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
let idEditProduk = null;

async function muatProduk() {
  const res = await fetch(SUPABASE_URL + '/rest/v1/produk?select=*&order=id.desc', { headers });
  daftarProduk = await res.json();
  document.getElementById('statProduk').innerText = daftarProduk.length;

  const tbody = document.getElementById('tabelProduk');
  const select = document.getElementById('pilihProduk');
  tbody.innerHTML = '';
  select.innerHTML = '';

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
    if (item.stok > 0) {
      select.innerHTML += `<option value="${item.id}" data-harga="${item.harga}" data-stok="${item.stok}" data-nama="${item.nama_produk}">${item.nama_produk} (Stok: ${item.stok})</option>`;
    }
  });
  hitungTotal();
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
  
  // Bersihkan titik/koma agar 35.000 tetap terbaca 35000
  const hargaBersih = parseInt(document.getElementById('hargaProduk').value.toString().replace(/\D/g, '')) || 0;
  const stokBersih = parseInt(document.getElementById('stokProduk').value.toString().replace(/\D/g, '')) || 0;

  const payload = {
    nama_produk: document.getElementById('namaProduk').value,
    kategori: document.getElementById('kategoriProduk').value,
    harga: hargaBersih,
    stok: stokBersih
  };

  if (idEditProduk) {
    // Mode Edit (PATCH)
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
    // Mode Tambah Baru (POST)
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
let daftarPelanggan = [];
let idEditPelanggan = null;

async function muatPelanggan() {
  const res = await fetch(SUPABASE_URL + '/rest/v1/pelanggan?select=*&order=id.desc', { headers });
  daftarPelanggan = await res.json();
  document.getElementById('statPelanggan').innerText = daftarPelanggan.length;

  const tbody = document.getElementById('tabelPelanggan');
  const select = document.getElementById('pilihPelanggan');
  tbody.innerHTML = '';
  select.innerHTML = '';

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
    select.innerHTML += `<option value="${p.nama_pelanggan}">${p.nama_pelanggan}</option>`;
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
    // Mode Edit (PATCH)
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
    // Mode Tambah Baru (POST)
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

// --- TRANSAKSI & LAPORAN ---
function hitungTotal() {
  const select = document.getElementById('pilihProduk');
  const option = select.options[select.selectedIndex];
  const jumlah = parseInt(document.getElementById('jumlahBeli').value) || 0;
  if (option) {
    const harga = parseInt(option.getAttribute('data-harga'));
    document.getElementById('tampilTotal').innerText = 'Rp ' + (harga * jumlah).toLocaleString('id-ID');
  }
}

document.getElementById('formTransaksi')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const select = document.getElementById('pilihProduk');
  const option = select.options[select.selectedIndex];
  const idProduk = select.value;
  const namaProduk = option.getAttribute('data-nama');
  const harga = parseInt(option.getAttribute('data-harga'));
  const stokLama = parseInt(option.getAttribute('data-stok'));
  const jumlah = parseInt(document.getElementById('jumlahBeli').value);

  if (jumlah > stokLama) return alert('Stok tidak mencukupi!');

  await fetch(SUPABASE_URL + '/rest/v1/transaksi', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      nama_pelanggan: document.getElementById('pilihPelanggan').value,
      nama_produk: namaProduk,
      jumlah: jumlah,
      total_harga: harga * jumlah
    })
  });

  await fetch(SUPABASE_URL + `/rest/v1/produk?id=eq.${idProduk}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ stok: stokLama - jumlah })
  });

  alert('Transaksi berhasil disimpan!');
  muatSemuaData();
  showTab('laporan');
});

async function muatLaporan() {
  const res = await fetch(SUPABASE_URL + '/rest/v1/transaksi?select=*&order=id.desc', { headers });
  const list = await res.json();
  let totalPendapatan = 0;
  const tbody = document.getElementById('tabelLaporan');
  tbody.innerHTML = '';

  list.forEach(t => {
    totalPendapatan += t.total_harga;
    const tgl = new Date(t.tanggal).toLocaleDateString('id-ID');
    tbody.innerHTML += `
      <tr>
        <td>${tgl}</td>
        <td>${t.nama_pelanggan}</td>
        <td>${t.nama_produk}</td>
        <td>${t.jumlah}</td>
        <td>Rp ${t.total_harga.toLocaleString('id-ID')}</td>
      </tr>`;
  });
  document.getElementById('statPendapatan').innerText = 'Rp ' + totalPendapatan.toLocaleString('id-ID');
}

// --- CETAK LAPORAN PDF + TANDA TANGAN ---
function cetakPDF() {
  const isiTabel = document.getElementById('areaTabelLaporan').outerHTML;
  const totalPendapatan = document.getElementById('statPendapatan').innerText;
  const tanggalCetak = new Date().toLocaleDateString('id-ID', {
    day: 'numeric', month: 'long', year: 'numeric'
  });

  const jendelaCetak = window.open('', '_blank', 'width=800,height=600');
  jendelaCetak.document.write(`
    <html>
      <head>
        <title>Laporan Penjualan - KickOff Store</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 30px; color: #000; }
          .kop { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 20px; }
          .kop h2 { margin: 0; }
          .kop p { margin: 4px 0; font-size: 13px; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; }
          th, td { border: 1px solid #000; padding: 8px; text-align: left; font-size: 13px; }
          th { background-color: #f0f0f0; }
          .total { text-align: right; font-weight: bold; font-size: 15px; margin-top: 15px; }
          .ttd { margin-top: 50px; float: right; text-align: center; width: 220px; font-size: 13px; }
        </style>
      </head>
      <body>
        <div class="kop">
          <h2>⚽ KICKOFF STORE</h2>
          <p>Laporan Rekapitulasi Penjualan Alat Olahraga Sepak Bola</p>
          <p>Tanggal Cetak: ${tanggalCetak}</p>
        </div>
        ${isiTabel}
        <div class="total">Total Pendapatan: ${totalPendapatan}</div>
        <div class="ttd">
          <p>Kupang, ${tanggalCetak}</p>
          <p>Mengetahui, Admin Toko</p>
          <br><br><br><br>
          <p><strong>( Angky )</strong></p>
        </div>
      </body>
    </html>
  `);
  jendelaCetak.document.close();
  jendelaCetak.focus();
  jendelaCetak.print();
}
