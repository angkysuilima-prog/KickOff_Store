const SUPABASE_URL = 'https://pskckrqwjptxtnaabwrx.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Ga_K5NNriU9F4DvzvowfjQ_IS1KnOlP';

const headers = {
    'apikey': SUPABASE_KEY,
    'Authorization': `Bearer ${SUPABASE_KEY}`,
    'Content-Type': 'application/json'
};

let semuaProduk = [];
let keranjang = [];

function cekStatusLoginPembeli() {
    const nama = localStorage.getItem('pembeli_nama');
    const hp = localStorage.getItem('pembeli_hp');
    const userInfo = document.getElementById('user-info');
    const btnAuth = document.getElementById('btn-auth-pembeli');
    if (!userInfo || !btnAuth) return;

    if (nama) {
        userInfo.textContent = `Halo, ${nama}`;
        btnAuth.textContent = 'Keluar';
        btnAuth.style.background = '#d32f2f';
        btnAuth.onclick = logoutPembeli;
        if (document.getElementById('pembeli-nama')) document.getElementById('pembeli-nama').value = nama;
        if (document.getElementById('pembeli-hp')) document.getElementById('pembeli-hp').value = hp || '';
    } else {
        userInfo.textContent = '';
        btnAuth.textContent = 'Login Pembeli';
        btnAuth.style.background = 'rgba(255,255,255,0.2)';
        btnAuth.onclick = bukaModalAuth;
    }
}

function bukaModalAuth() {
    document.getElementById('auth-pesan').textContent = '';
    document.getElementById('auth-modal').style.display = 'flex';
}

function tutupModalAuth() {
    document.getElementById('auth-modal').style.display = 'none';
}

function gantiTabAuth(mode) {
    const fLogin = document.getElementById('form-login-pembeli');
    const fDaftar = document.getElementById('form-daftar-pembeli');
    const tMasuk = document.getElementById('tab-masuk');
    const tDaftar = document.getElementById('tab-daftar');
    document.getElementById('auth-pesan').textContent = '';

    if (mode === 'masuk') {
        fLogin.style.display = 'block'; fDaftar.style.display = 'none';
        document.getElementById('auth-title').textContent = 'Login Pelanggan';
        tMasuk.style.color = '#1b5e20'; tMasuk.style.borderBottom = '3px solid #1b5e20';
        tDaftar.style.color = '#777'; tDaftar.style.borderBottom = 'none';
    } else {
        fLogin.style.display = 'none'; fDaftar.style.display = 'block';
        document.getElementById('auth-title').textContent = 'Daftar Pelanggan Baru';
        tDaftar.style.color = '#1b5e20'; tDaftar.style.borderBottom = '3px solid #1b5e20';
        tMasuk.style.color = '#777'; tMasuk.style.borderBottom = 'none';
    }
}

async function prosesLoginPembeli(e) {
    e.preventDefault();
    const email = document.getElementById('lp-email').value.trim();
    const password = document.getElementById('lp-pass').value;
    const pesan = document.getElementById('auth-pesan');
    const btn = document.getElementById('btn-lp');

    btn.disabled = true; btn.textContent = 'Memeriksa akun...';
    try {
        // Cek langsung ke tabel pelanggan di Supabase
        const res = await fetch(`${SUPABASE_URL}/rest/v1/pelanggan?email=eq.${encodeURIComponent(email)}&password=eq.${encodeURIComponent(password)}&select=*`, { headers });
        const data = await res.json();

        if (!data || data.length === 0) {
            throw new Error('Email atau password salah, atau akun belum terdaftar!');
        }

        const user = data[0];
        localStorage.setItem('pembeli_email', user.email);
        localStorage.setItem('pembeli_nama', user.nama_pelanggan);
        localStorage.setItem('pembeli_hp', user.no_hp || '');

        cekStatusLoginPembeli();
        tutupModalAuth();
        tampilkanNotif(`✅ Selamat datang, ${user.nama_pelanggan}!`);
    } catch (err) {
        pesan.style.color = 'red';
        pesan.textContent = err.message;
    } finally {
        btn.disabled = false; btn.textContent = 'Masuk Sekarang';
    }
}

async function prosesDaftarPembeli(e) {
    e.preventDefault();
    const nama = document.getElementById('dp-nama').value.trim();
    const no_hp = document.getElementById('dp-hp').value.trim();
    const email = document.getElementById('dp-email').value.trim();
    const password = document.getElementById('dp-pass').value;
    const pesan = document.getElementById('auth-pesan');
    const btn = document.getElementById('btn-dp');

    btn.disabled = true; btn.textContent = 'Mendaftarkan...';
    try {
        // Cek apakah email sudah pernah dipakai
        const cekRes = await fetch(`${SUPABASE_URL}/rest/v1/pelanggan?email=eq.${encodeURIComponent(email)}&select=id`, { headers });
        const cekData = await cekRes.json();
        if (cekData && cekData.length > 0) {
            throw new Error('Email ini sudah terdaftar! Silakan langsung Masuk.');
        }

        // Simpan akun pelanggan baru langsung ke tabel pelanggan
        const res = await fetch(`${SUPABASE_URL}/rest/v1/pelanggan`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                nama_pelanggan: nama,
                no_hp: no_hp,
                email: email,
                password: password
            })
        });

        if (!res.ok) throw new Error('Gagal menyimpan pendaftaran.');

        localStorage.setItem('pembeli_email', email);
        localStorage.setItem('pembeli_nama', nama);
        localStorage.setItem('pembeli_hp', no_hp);

        cekStatusLoginPembeli();
        tutupModalAuth();
        tampilkanNotif(`✅ Pendaftaran berhasil! Halo, ${nama}!`);
    } catch (err) {
        pesan.style.color = 'red';
        pesan.textContent = err.message;
    } finally {
        btn.disabled = false; btn.textContent = 'Daftar & Masuk';
    }
}


function logoutPembeli() {
    localStorage.removeItem('pembeli_email');
    localStorage.removeItem('pembeli_nama');
    localStorage.removeItem('pembeli_hp');
    keranjang = [];
    updateCartUI();
    cekStatusLoginPembeli();
    tampilkanNotif('Anda telah keluar dari akun pelanggan.');
}


// 1. Ambil Data Produk dari Supabase
async function muatProduk() {
    try {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/produk?select=*&order=id.asc`, { headers });
        semuaProduk = await res.json();
        tampilkanProduk(semuaProduk);
    } catch (err) {
        document.getElementById('product-list').innerHTML = '<p>Gagal memuat produk. Periksa koneksi Supabase.</p>';
    }
}

// 2. Tampilkan Katalog Produk (2 Tombol: + Keranjang & Beli)
function tampilkanProduk(list) {
    const container = document.getElementById('product-list');
    if (list.length === 0) {
        container.innerHTML = '<p>Produk tidak ditemukan.</p>';
        return;
    }
    container.innerHTML = list.map(p => {
        const persen = p.diskon_persen || 0;
        const hargaSetelahDiskon = Math.round(p.harga - (p.harga * persen / 100));

        const tampilanHarga = persen > 0 
            ? `<div>
                 <span class="harga-coret">Rp ${p.harga.toLocaleString('id-ID')}</span>
                 <span class="badge-diskon">Diskon ${persen}%</span>
               </div>
               <div class="harga">Rp ${hargaSetelahDiskon.toLocaleString('id-ID')}</div>`
            : `<div class="harga">Rp ${p.harga.toLocaleString('id-ID')}</div>`;

        const fotoProduk = p.gambar ? p.gambar : `img/${p.nama_produk}.jpg`;

        return `
        <div class="card">
            <div>
                <img src="${fotoProduk}" alt="${p.nama_produk}" class="produk-img" onerror="this.src='https://placehold.co'">
                <span class="kategori">${p.kategori}</span>
                <h3>${p.nama_produk}</h3>
                ${tampilanHarga}
                <div class="stok">Stok tersedia: ${p.stok}</div>
            </div>
            <div class="card-actions">
                <button class="btn-keranjang-kecil" ${p.stok <= 0 ? 'disabled' : ''} onclick="tambahKeranjang(${p.id})">
                    + Keranjang
                </button>
                <button class="btn-beli-langsung" ${p.stok <= 0 ? 'disabled' : ''} onclick="beliLangsung(${p.id})">
                    Beli
                </button>
            </div>
        </div>
        `;

        
        
    }).join('');
}

// 3. Cari & Filter Kategori
function filterProduk() {
    const kata = document.getElementById('search-input').value.toLowerCase();
    const kat = document.getElementById('filter-kategori').value;
    const hasil = semuaProduk.filter(p => 
        p.nama_produk.toLowerCase().includes(kata) && (kat === '' || p.kategori === kat)
    );
    tampilkanProduk(hasil);
}

// 4. Fungsi Notifikasi Melayang (Toast)
function tampilkanNotif(pesan) {
    const toast = document.getElementById('toast-notif');
    if (!toast) return;
    toast.textContent = pesan;
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 2200);
}

// 5. Logika Masukkan Barang ke Keranjang (Dipakai oleh kedua tombol)
function masukkanKeDataKeranjang(id) {
        if (!localStorage.getItem('pembeli_email')) {
        bukaModalAuth();
        return null;
    }

    const produk = semuaProduk.find(p => p.id === id);
    const persen = produk.diskon_persen || 0;
    const hargaFinal = Math.round(produk.harga - (produk.harga * persen / 100));
    const itemAda = keranjang.find(item => item.id === id);

    if (itemAda) {
        if (itemAda.qty < produk.stok) {
            itemAda.qty++;
        } else {
            alert('Jumlah melebihi stok tersedia!');
            return null;
        }
    } else {
        keranjang.push({
            ...produk,
            harga_asli: produk.harga,
            harga_final: hargaFinal,
            potongan_per_item: produk.harga - hargaFinal,
            qty: 1
        });
    }
    updateCartUI();
    return produk;
}

// Tombol "+ Keranjang": Tambah & munculkan notifikasi
function tambahKeranjang(id) {
    const produk = masukkanKeDataKeranjang(id);
    if (produk) {
        tampilkanNotif(`✅ "${produk.nama_produk}" ditambahkan ke keranjang!`);
    }
}

// Tombol "Beli": Langsung buka jendela transaksi/checkout tanpa notif
function beliLangsung(id) {
    const produk = masukkanKeDataKeranjang(id);
    if (produk) {
        bukaKeranjang();
    }
}

function hapusItem(index) {
    keranjang.splice(index, 1);
    updateCartUI();
}

function updateCartUI() {
    document.getElementById('cart-count').textContent = keranjang.reduce((sum, i) => sum + i.qty, 0);
    const cartContainer = document.getElementById('cart-items');

    if (keranjang.length === 0) {
        cartContainer.innerHTML = '<p style="color:#777;">Keranjang masih kosong.</p>';
    } else {
        cartContainer.innerHTML = keranjang.map((item, idx) => `
            <div class="cart-item">
                <div>
                    <strong>${item.nama_produk}</strong><br>
                    <small>${item.qty} x Rp ${item.harga_final.toLocaleString('id-ID')}</small>
                </div>
                <div>
                    <span>Rp ${(item.harga_final * item.qty).toLocaleString('id-ID')}</span>
                    <button onclick="hapusItem(${idx})" style="margin-left:8px; color:red; border:none; background:none; cursor:pointer;">✕</button>
                </div>
            </div>
        `).join('');
    }

    const totalAsli = keranjang.reduce((sum, i) => sum + (i.harga_asli * i.qty), 0);
    const totalDiskon = keranjang.reduce((sum, i) => sum + (i.potongan_per_item * i.qty), 0);
    const totalAkhir = totalAsli - totalDiskon;

    document.getElementById('harga-asli-total').textContent = `Rp ${totalAsli.toLocaleString('id-ID')}`;
    document.getElementById('nilai-diskon').textContent = `- Rp ${totalDiskon.toLocaleString('id-ID')}`;
    document.getElementById('total-akhir').textContent = `Rp ${totalAkhir.toLocaleString('id-ID')}`;
}

function toggleEmoney() {
    const metode = document.getElementById('metode-bayar').value;
    document.getElementById('emoney-box').style.display = metode.includes('E-Money') ? 'block' : 'none';
}

function bukaKeranjang() {
    updateCartUI();
    document.getElementById('cart-modal').style.display = 'flex';
}

function tutupKeranjang() {
    document.getElementById('cart-modal').style.display = 'none';
}

// 6. Simpan Transaksi ke Supabase & Kurangi Stok
async function prosesCheckout(e) {
    e.preventDefault();
    if (keranjang.length === 0) {
        alert('Keranjang belanja masih kosong!');
        return;
    }

    const btn = document.getElementById('btn-submit-order');
    btn.disabled = true;
    btn.textContent = 'Memproses pesanan...';

    const nama = document.getElementById('pembeli-nama').value;
    const hp = document.getElementById('pembeli-hp').value;
    const alamat = document.getElementById('pembeli-alamat').value;
    const metode = document.getElementById('metode-bayar').value;
    const statusBayar = metode === 'COD' ? 'COD (Bayar di Tempat)' : 'Menunggu Verifikasi E-Money';

    try {
        await fetch(`${SUPABASE_URL}/rest/v1/pelanggan`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ nama_pelanggan: nama, no_hp: hp })
        });

        for (const item of keranjang) {
            const totalDiskonItem = item.potongan_per_item * item.qty;
            const totalBayarItem = item.harga_final * item.qty;

            await fetch(`${SUPABASE_URL}/rest/v1/transaksi`, {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    nama_pelanggan: nama,
                    nama_produk: item.nama_produk,
                    jumlah: item.qty,
                    diskon: totalDiskonItem,
                    total_harga: totalBayarItem,
                    alamat: alamat,
                    metode_pembayaran: metode,
                    status_pembayaran: statusBayar
                })
            });

            const stokBaru = item.stok - item.qty;
            await fetch(`${SUPABASE_URL}/rest/v1/produk?id=eq.${item.id}`, {
                method: 'PATCH',
                headers,
                body: JSON.stringify({ stok: stokBaru })
            });
        }

        alert(`Pesanan berhasil dibuat!\nMetode Pembayaran: ${metode}\nTerima kasih telah berbelanja di KickOff Store.`);
        keranjang = [];
        document.getElementById('checkout-form').reset();
        tutupKeranjang();
        muatProduk();
    } catch (err) {
        alert('Terjadi kesalahan saat memproses pesanan.');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Buat Pesanan Sekarang';
    }
}

cekStatusLoginPembeli();
muatProduk();
