# Implementasi Registrasi dan Verifikasi Penjual EcoBrew

Dokumen ini menjelaskan patch Tahap 1 untuk registrasi Penjual dengan informasi usaha, koordinat, dan surat pernyataan bertanda tangan.

## Perubahan yang disertakan

- Registrasi Penjual mengirim `multipart/form-data` ke endpoint `POST /register`.
- Registrasi Penjual wajib menyertakan nomor telepon, nama usaha, alamat usaha, latitude, longitude, dan surat pernyataan bertanda tangan.
- Registrasi Pembeli tetap menggunakan alur sebelumnya dan tidak memerlukan dokumen atau data usaha.
- Laravel membuat `users` dan `seller_profiles`, mengunggah dokumen ke private Supabase Storage, lalu mencatat metadata ke `seller_verification_documents`.
- Dokumen disimpan sebagai private object; browser tidak menerima service-role key atau URL publik.
- Admin dapat melihat metadata dan membuka dokumen melalui endpoint yang dilindungi middleware Admin.
- Admin harus mencentang lima butir pemeriksaan sebelum menyetujui akun.
- Payload penolakan Admin diselaraskan menjadi `reason`, sesuai validasi backend.

## 1. Siapkan private bucket di Supabase

Di Supabase Dashboard:

1. Buka **Storage**.
2. Buat bucket bernama `seller-verification-documents`.
3. Pastikan opsi **Public bucket** tidak diaktifkan.
4. Jangan membuat policy publik untuk membaca atau mengunggah dokumen ini. Akses dilakukan melalui Laravel menggunakan service-role key di server.

## 2. Tambahkan konfigurasi lokal backend

Tambahkan ke `backend/.env` lokal (jangan commit file ini):

```dotenv
SUPABASE_URL=https://PROJECT_REF.supabase.co
SUPABASE_SERVICE_ROLE_KEY=ISI_SERVICE_ROLE_KEY_DARI_SUPABASE
SUPABASE_SELLER_DOCUMENTS_BUCKET=seller-verification-documents
```

Ambil URL project dan service-role key dari pengaturan/API Supabase. Service-role key bersifat rahasia dan hanya boleh berada di backend. Jangan pernah menaruhnya di `frontend/.env`, source React, screenshot, atau GitHub.

`backend/.env.example` hanya berisi placeholder, bukan kredensial aktif.

## 3. Terapkan migration tambahan

Dari terminal pada folder `backend`:

```bash
php artisan config:clear
php artisan migrate:status
php artisan migrate --pretend
```

Periksa bahwa migration baru yang akan dijalankan hanya:

`2026_11_30_150000_create_seller_verification_documents_table`

Jika target koneksi sudah benar dan daftar migration sesuai, jalankan:

```bash
php artisan migrate
```

Jangan gunakan `migrate:fresh`, `migrate:refresh`, atau menghapus tabel lama. Migration ini hanya menambahkan tabel dokumen verifikasi.

## 4. Jalankan aplikasi

Terminal backend:

```bash
php artisan serve
```

Terminal frontend:

```bash
npm run dev
```

Frontend tetap memakai API base URL yang sudah ada di `frontend/src/services/api.js`.

## 5. Skenario pengujian manual

### Pembeli

- Pilih role Pembeli.
- Isi nama, email, dan password.
- Pastikan data usaha dan upload dokumen tidak diwajibkan.
- Daftar dan pastikan akun berstatus `active`.

### Penjual

- Pilih role Penjual.
- Isi nama penanggung jawab, email, password, dan nomor telepon.
- Isi nama usaha dan alamat usaha.
- Isi latitude dan longitude atau gunakan tombol lokasi perangkat.
- Unduh template surat, isi, tanda tangani, lalu unggah PDF/JPG/PNG maksimal 5 MB.
- Daftar dan pastikan akun berstatus `pending_approval`.
- Periksa bahwa `seller_profiles` berisi data usaha/koordinat dan `seller_verification_documents` berisi metadata dokumen.
- Pastikan file ada pada private bucket Supabase.

### Admin

- Login sebagai Admin.
- Buka detail pengguna Penjual yang pending.
- Periksa alamat, koordinat, dan tautan Google Maps.
- Buka dokumen melalui tombol **Lihat Surat Pernyataan**.
- Centang kelima kriteria setelah benar-benar memeriksanya.
- Setujui akun dan pastikan `users.account_status = active` serta status dokumen `approved`.
- Uji penolakan dengan alasan minimal lima karakter; pastikan `users.account_status = rejected` dan status dokumen `rejected`.

## Catatan batasan tahap ini

- Titik koordinat saat ini diisi manual atau diambil dari geolocation browser. Pemilih pin pada peta interaktif dapat ditambahkan pada iterasi UI berikutnya.
- Admin melakukan pemeriksaan dokumen secara manual. Sistem belum memverifikasi tanda tangan secara elektronik atau membuktikan keberadaan fisik usaha secara otomatis.
- Pengajuan ulang setelah ditolak belum termasuk patch ini; alur tersebut perlu dibuat sebagai endpoint dan form tersendiri agar penjual dapat memperbaiki data/dokumen tanpa membuat akun baru.
- File yang diunggah dibatasi tipe dan ukuran di backend. Validasi frontend hanya untuk membantu pengalaman pengguna, bukan pengganti validasi Laravel.
