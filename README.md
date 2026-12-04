# ☕ EcoBrew
### Platform Pengelolaan Limbah Kopi Berbasis Ekonomi Sirkular 🌱

<p align="center">
  <strong>Mengubah Ampas Kopi Menjadi Peluang Bernilai.</strong>
  <br />
  Menghubungkan pemilik limbah kopi dengan pihak yang membutuhkan melalui ekosistem digital yang berkelanjutan.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Project-EcoBrew-6B422E?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Category-Circular%20Economy-548B50?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Platform-Web%20Application-4976A5?style=for-the-badge" />
</p>

---

## 🌿 Tentang EcoBrew

**EcoBrew** merupakan platform digital yang dirancang untuk mendukung pengelolaan limbah ampas kopi melalui konsep **ekonomi sirkular (Circular Economy)**.

Ampas kopi yang sering dianggap sebagai limbah sebenarnya memiliki potensi untuk dimanfaatkan kembali menjadi berbagai produk bernilai guna, seperti pupuk organik, bahan kerajinan, briket, hingga kebutuhan penelitian.

EcoBrew hadir sebagai penghubung antara penyedia ampas kopi (*Seller*) dan pihak yang membutuhkan ampas kopi (*Buyer*).

Melalui platform ini, proses pencarian, pemesanan, pengelolaan stok, hingga komunikasi antara pengguna dapat dilakukan secara digital dan terintegrasi.

## 🎯 Tujuan Pengembangan

- ♻️ Mengurangi limbah ampas kopi yang terbuang.
- 🌱 Mendorong penerapan ekonomi sirkular.
- 🤝 Menghubungkan penyedia dan pemanfaat limbah kopi.
- 📍 Mempermudah pencarian ampas kopi berdasarkan lokasi dan kebutuhan.
- 💡 Meningkatkan nilai guna limbah kopi melalui pemanfaatan kembali.

---

## ✨ Fitur Utama

### 🛒 Buyer — Pembeli Ampas Kopi

- **Marketplace:** Melihat dan mencari listing ampas kopi yang tersedia.
- **Detail Listing:** Melihat informasi stok, kualitas, harga, foto, dan lokasi pengambilan.
- **Smart Recommendation:** Mendapatkan rekomendasi ampas kopi berdasarkan lokasi dan kebutuhan pemanfaatan.
- **Usage Profile:** Memilih tujuan pemanfaatan ampas kopi sesuai kebutuhan.
- **Order Management:** Mengajukan permintaan dan memantau status pesanan.
- **Buyer-Seller Chat:** Berkomunikasi langsung dengan Seller.
- **Location Management:** Mengelola koordinat lokasi Buyer.
- **Profile Management:** Memperbarui informasi profil, foto, dan email melalui verifikasi OTP.

### 🏪 Seller — Penyedia Ampas Kopi

- **Seller Dashboard:** Melihat ringkasan aktivitas penjualan.
- **Listing Management:** Membuat, memperbarui, dan mengelola listing ampas kopi.
- **Stock Management:** Mengelola informasi stok dan ketersediaan.
- **Image Management:** Mengunggah dan mengelola foto listing.
- **Order Management:** Melihat, menerima, menolak, dan mengelola permintaan pesanan.
- **Pickup Scheduling:** Mengatur jadwal dan informasi pengambilan.
- **Order Completion:** Menyelesaikan transaksi pesanan.
- **Seller-Buyer Chat:** Berkomunikasi dengan Buyer.
- **Profile Management:** Mengelola informasi profil penjual.

### 🛡️ Admin — Administrator

- **Dashboard Overview:** Melihat ringkasan informasi platform.
- **User Management:** Mengelola akun pengguna.
- **Seller Approval:** Memeriksa dokumen dan menyetujui atau menolak pendaftaran Seller.
- **Listing Management:** Memantau listing yang tersedia di platform.
- **Account Management:** Mengelola status akun pengguna.

---

## 🧠 Teknologi yang Digunakan

| Bagian | Teknologi |
|---|---|
| Frontend | React.js |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Icons | Lucide React |
| Backend | Laravel |
| Programming Language | PHP |
| Authentication | Laravel Sanctum |
| API | REST API |
| Database | Database yang dikonfigurasi pada backend |
| Version Control | Git & GitHub |

---

## 📂 Struktur Repository

```text
EcoBrew/
│
├── backend/
│   ├── app/
│   ├── database/
│   ├── routes/
│   ├── storage/
│   ├── tests/
│   └── ...
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── features/
│   │   │   └── buyer/
│   │   ├── pages/
│   │   └── routes/
│   ├── public/
│   └── ...
│
├── docs/
│
└── README.md
```

---

## ⚙️ Instalasi dan Menjalankan Project

### 1. Clone Repository

```bash
git clone https://github.com/diandralivya/ecobrew.git
```

```bash
cd ecobrew
```

### 2. Menjalankan Backend

Masuk ke direktori backend:

```bash
cd backend
```

Install dependencies:

```bash
composer install
```

Salin konfigurasi environment:

```bash
cp .env.example .env
```

Buat application key:

```bash
php artisan key:generate
```

Sesuaikan konfigurasi database, email, storage, dan pengaturan aplikasi lainnya pada file `.env`.

Jalankan migrasi database:

```bash
php artisan migrate --seed
```

Jalankan backend:

```bash
php artisan serve
```

Backend secara default berjalan pada:

```text
http://localhost:8000
```

### 3. Menjalankan Frontend

Buka terminal baru dan masuk ke direktori frontend:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Jalankan development server:

```bash
npm run dev
```

Frontend secara default berjalan pada:

```text
http://localhost:5173
```

Pastikan konfigurasi alamat API frontend sudah sesuai dengan alamat backend yang digunakan.

---

## 🔄 Alur Penggunaan EcoBrew

```text
             ☕ ECOBREW
                 |
       +---------+---------+
       |                   |
    🏪 SELLER           🛒 BUYER
       |                   |
  Membuat Listing     Mencari Listing
       |                   |
  Mengelola Stok      Rekomendasi Sistem
       |                   |
       +------ Chat -------+
                 |
           Mengajukan Order
                 |
        Seller Memproses Order
                 |
         Jadwal Pengambilan
                 |
          Order Selesai
                 |
        ♻️ Ekonomi Sirkular
```

---
## 👩‍💻 Identitas Pengembang

EcoBrew dikembangkan sebagai proyek kelompok untuk memenuhi tugas mata kuliah **Inovasi Sistem Informasi dan Teknologi**.

**Informasi Kelompok**

| Keterangan | Detail |
|---|---|
| Kelompok | Enam (6) |
| Mata Kuliah | Inovasi Sistem Informasi dan Teknologi |
| Program Studi | Sistem Informasi |
| Universitas | Universitas Airlangga |

**Anggota Kelompok**

| No. | NIM | Nama |
|---|---|---|
| 1 | 187241013 | Diandra Aliyya Khairunisa |
| 2 | 187241065 | Maharani B’anica Putri |
| 3 | 187241087 | Zahra Mufida |

<p align="center">
  <strong>Universitas Airlangga</strong>
  <br />
  Program Studi Sistem Informasi
  <br />
  <em>Kelompok 6 — EcoBrew Team ☕</em>
</p>

## 🌍 Dampak yang Diharapkan

EcoBrew dikembangkan untuk mendukung pemanfaatan kembali limbah kopi agar tidak berhenti sebagai sampah, tetapi dapat menjadi sumber daya yang memiliki nilai guna.

Dengan mempertemukan penyedia dan pemanfaat ampas kopi, EcoBrew diharapkan dapat:

- Mengurangi potensi pencemaran lingkungan.
- Membuka peluang pemanfaatan limbah menjadi produk baru.
- Membangun ekosistem kolaborasi yang berkelanjutan.
- Mendukung penerapan ekonomi sirkular dalam kehidupan sehari-hari.

---

## 👩‍💻 Pengembangan

EcoBrew dikembangkan secara kolaboratif menggunakan Git dan GitHub dengan pembagian fitur berdasarkan peran pengguna.

Setiap pengembangan fitur dilakukan melalui branch terpisah sebelum diintegrasikan ke branch utama (`main`).

---

<p align="center">
  <strong>☕ EcoBrew — From Coffee Waste to Valuable Resources.</strong>
  <br />
  <em>Small Steps, Sustainable Impact. 🌱</em>
</p>
