# ECOBREW — Blueprint Teknis & Kontrak Kerja Tim

**Versi:** 1.1 — baseline schema terpasang + fitur chat MVP  
**Tanggal:** 20 November 2026  
**Status:** Migration database telah diterapkan dan diverifikasi di Supabase (13 file migration berhasil; 11 tabel domain). Implementasi API/fitur masih dalam pengembangan.  
**Proyek:** EcoBrew — Platform Pengelolaan Limbah Kopi untuk Mendukung Ekonomi Sirkular (ISIT)

> **PENTING:** Dokumen ini membedakan **[PROPOSAL]** (telah tercantum dalam proposal EcoBrew, terutama Bab 4–5), **[UI]** (terlihat pada mockup yang dibagikan), dan **[KEPUTUSAN IMPLEMENTASI]** (penyempurnaan rancangan teknis untuk sistem nyata). Keputusan implementasi tidak boleh diklaim sebagai isi proposal asli. Jika dosen atau tim meminta perubahan, revisi dokumen dan migration bersama—jangan mengubah kontrak diam-diam.

---

## 0. Kesepakatan utama (baca sebelum coding)

1. **Frontend:** React (Vite) + Tailwind CSS + React Router. **Tidak memakai Inertia/Blade untuk UI utama.**
2. **Backend:** Laravel sebagai **REST API** (`/api/v1/...`), Eloquent ORM, Form Requests, Policies, Service classes.
3. **Database:** PostgreSQL yang di-host oleh Supabase; diakses **hanya dari Laravel** melalui koneksi PostgreSQL. React tidak memegang password database atau kredensial server Supabase.
4. **Autentikasi:** Laravel authentication + **Laravel Sanctum mode SPA berbasis session cookie + CSRF**, bukan Supabase Auth dan bukan JWT buatan sendiri. React dan API sebaiknya berada pada domain utama yang sama (subdomain boleh) ketika deployment.
5. **Foto:** Supabase Storage; operasi upload/delete diotorisasi Laravel. Database menyimpan **path object**, bukan file biner atau URL sementara.
6. **ID:** `bigint` auto-increment di semua tabel domain (`$table->id()` di Laravel); FK menggunakan `foreignId()`.
7. **Nama teknis:** database/API menggunakan bahasa Inggris (`seller`, `buyer`, `pending`, dll.); label UI tetap bahasa Indonesia.
8. **Waktu:** simpan timestamp sebagai `timestamptz`/UTC; tampilkan tanggal/jam dalam zona `Asia/Jakarta` (WIB). Untuk tanggal pengumpulan gunakan `date`, untuk jadwal berulang lokal gunakan `time`.
9. **Uang dan massa:** harga `bigint` Rupiah (tanpa float); berat `numeric(10,2)` kilogram. Hindari tipe float untuk stok/harga.
10. **Sumber kebenaran:** frontend mengonsumsi API, bukan menyimpan daftar produk, stok, KPI, dan status dummy sebagai data utama.

### Skema arsitektur

```mermaid
flowchart LR
    U[Pengguna melalui browser] --> R[React SPA + Tailwind]
    R -->|HTTP JSON + session cookie| A[Laravel REST API]
    A -->|Eloquent / PostgreSQL| D[(Supabase PostgreSQL)]
    A -->|Upload / download objects| S[(Supabase Storage)]
    A --> M[RecommendationService]
    M -->|Baca listing, batch, usage profiles| D
```

**Catatan integrasi:** Sanctum SPA memakai cookie/session dan CSRF, sehingga perlu konfigurasi `stateful` origin, CORS credentials, dan cookie domain yang tepat. Jangan mengasumsikan hosting React di `*.vercel.app` dan API di `*.onrender.com` otomatis cocok untuk model ini; rencanakan deployment di domain utama yang sama atau reverse proxy. Rujukan: https://laravel.com/docs/12.x/sanctum

---

## 1. Cakupan sistem berdasarkan proposal dan mockup

| Role | Fitur inti [PROPOSAL] | Implementasi awal |
|---|---|---|
| Penjual | Registrasi; verifikasi admin; listing CRUD; lihat/terima/tolak permintaan; konfirmasi pengambilan; profil & riwayat | Dibangun pertama sesudah auth + verifikasi minimum |
| Pembeli | Marketplace & filter; detail; rekomendasi; ajukan permintaan; pantau jadwal; profil/riwayat | Dibangun setelah endpoint listing dapat digunakan |
| Admin | Verifikasi akun penjual; lihat data pengguna/listing; dashboard statistik | **Approve/reject minimal** dibangun awal; dashboard lengkap kemudian |

**[PROPOSAL] Entitas yang sudah disebut:** `users`, `seller_profiles`, `listings`, `orders`, `usage_profiles`, `transactions` (Bab 5.4). **[KEPUTUSAN IMPLEMENTASI] Tambahan:** `listing_images`, `listing_batches`, `order_status_histories`, `conversations`, `messages`. Alasan: UI multi-foto, stok harian/per batch, pelacakan status, serta **kebutuhan chat 1-on-1 Pembeli–Penjual** yang ditambahkan tim setelah desain awal. Dua tabel chat **bukan** bagian dari proposal/mockup awal.

**Batas MVP:** tidak ada pembayaran online, kurir terintegrasi, AI generatif, collaborative filtering, *WebSocket* real-time, chat grup, lampiran chat, atau notifikasi WhatsApp otomatis. **Chat teks 1-on-1** antara Pembeli dan Penjual termasuk MVP (pembaruan kebutuhan tim); pesan baru dapat diambil melalui polling React. `price_per_kg` hanya informasi kontribusi biaya; permintaan tetap alur pengambilan mandiri (sesuai UI).

---

## 2. ERD final (11 tabel domain)

```mermaid
erDiagram
    users ||--o| seller_profiles : has
    users ||--o{ listings : owns
    users ||--o{ orders : places
    users ||--o{ order_status_histories : acts_in
    users ||--o{ transactions : completes
    users ||--o{ users : approves
    listings ||--o{ listing_images : has
    listings ||--o{ listing_batches : accumulates
    listings ||--o{ orders : requested_in
    listing_batches ||--o{ orders : allocates_to
    usage_profiles ||--o{ orders : purpose_for
    orders ||--o| transactions : finishes_as
    orders ||--o{ order_status_histories : tracks
    listings ||--o{ conversations : discussed_in
    users ||--o{ conversations : buyer_participates
    users ||--o{ conversations : seller_participates
    conversations ||--o{ messages : contains
    users ||--o{ messages : sends

    users {
        bigint id PK
        varchar name
        varchar email UK
        varchar password
        varchar role
        varchar account_status
        bigint approved_by FK
        timestamp created_at
    }
    seller_profiles {
        bigint id PK
        bigint user_id FK,UK
        varchar business_name
        text business_address
        numeric business_latitude
        numeric business_longitude
    }
    listings {
        bigint id PK
        bigint seller_id FK
        varchar title
        varchar purity
        varchar moisture_condition
        varchar accumulation_cycle
        numeric nominal_quantity_kg
        bigint price_per_kg
        varchar status
    }
    listing_images {
        bigint id PK
        bigint listing_id FK
        varchar storage_path
        boolean is_primary
    }
    listing_batches {
        bigint id PK
        bigint listing_id FK
        date collected_on
        numeric quantity_total_kg
        numeric quantity_reserved_kg
        numeric quantity_distributed_kg
        varchar status
    }
    usage_profiles {
        bigint id PK
        varchar slug UK
        varchar ideal_purity
        varchar ideal_moisture
        integer max_age_days
    }
    orders {
        bigint id PK
        varchar request_code UK
        bigint listing_id FK
        bigint listing_batch_id FK
        bigint buyer_id FK
        bigint usage_profile_id FK
        numeric requested_quantity_kg
        varchar status
    }
    transactions {
        bigint id PK
        bigint order_id FK,UK
        numeric delivered_quantity_kg
        timestamp completed_at
    }
    order_status_histories {
        bigint id PK
        bigint order_id FK
        varchar from_status
        varchar to_status
        bigint actor_user_id FK
    }
    conversations {
        bigint id PK
        bigint listing_id FK
        bigint buyer_id FK
        bigint seller_id FK
        varchar status
        timestamp last_message_at
    }
    messages {
        bigint id PK
        bigint conversation_id FK
        bigint sender_id FK
        text body
        timestamp read_at
    }
```

**Relasi paling penting:** seller = satu user ber-role `seller`; satu penjual mempunyai banyak listing; listing mempunyai beberapa **batch stok nyata**; pesanan mengacu ke **satu batch** dalam MVP dan dijaga composite FK `(listing_batch_id, listing_id)`; satu pesanan selesai menghasilkan maksimal satu transaksi; setiap perpindahan status memiliki catatan histori. Chat: satu Pembeli punya maksimal satu percakapan per listing, berpasangan dengan Penjual pemilik listing; percakapan punya banyak pesan.

> `FK,UK` pada diagram berarti kolom adalah foreign key sekaligus unique (bukan notasi sintaks SQL). Selain 11 tabel domain di atas, Laravel akan memiliki tabel framework seperti `sessions`, `password_reset_tokens`, `cache` atau tabel lain sesuai konfigurasi starter project. Tabel-tabel itu bukan bagian ERD bisnis.

---

## 3. Kamus data / tabel final

### 3.1 `users` — akun semua role

| Kolom | PostgreSQL / Laravel | Aturan |
|---|---|---|
| `id` | bigint PK | Auto increment |
| `name` | varchar(120) | Wajib |
| `email` | varchar(255) | Wajib, unik; normalisasi huruf kecil saat registrasi |
| `password` | varchar(255) | Wajib, **hash Laravel**, tidak pernah dikembalikan API |
| `role` | varchar(12) | `buyer`, `seller`, `admin` |
| `account_status` | varchar(20) | `pending_approval`, `active`, `rejected`, `disabled` |
| `phone` | varchar(30) NULL | Nomor telepon/WA |
| `address` | text NULL | Alamat pengguna/pembeli |
| `latitude`, `longitude` | numeric(10,7) NULL | Posisi opsional untuk rekomendasi |
| `email_verified_at` | timestamptz NULL | Jika verifikasi email diaktifkan |
| `approved_at` | timestamptz NULL | Waktu persetujuan penjual |
| `approved_by` | bigint FK `users.id` NULL | Admin pemberi persetujuan |
| `rejection_reason` | text NULL | Alasan penolakan |
| `remember_token` | varchar(100) NULL | Kebutuhan standar Laravel |
| `created_at`, `updated_at` | timestamptz | Wajib |

**Aturan:** pendaftar pembeli langsung `active`; pendaftar penjual `pending_approval`; admin **dibuat lewat seeder/internal** (tidak boleh dipilih di registrasi publik). Role tidak bisa diganti lewat endpoint edit profil. User `disabled` tidak boleh melakukan aksi terautentikasi. Penjual `pending_approval`/`rejected` boleh login untuk melihat statusnya, tetapi tidak boleh membuat/mengelola listing maupun pesanan penjual.

### 3.2 `seller_profiles` — detail usaha penjual

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | bigint PK | — |
| `user_id` | bigint FK UNIQUE | Mengacu `users.id` role `seller` |
| `business_name` | varchar(160) | Nama kafe/usaha |
| `description` | text NULL | Deskripsi usaha |
| `business_address` | text | Alamat lengkap |
| `business_latitude`, `business_longitude` | numeric(10,7) NULL | Koordinat lokasi usaha |
| `operating_days` | jsonb NULL | Contoh `[1,2,3,4,5,6,7]`, ISO Senin=1 |
| `opens_at`, `closes_at` | time NULL | Jam operasional lokal |
| `collection_start_time`, `collection_end_time` | time NULL | Rentang pengumpulan |
| `average_daily_kg` | numeric(10,2) NULL | Estimasi, bukan stok nyata |
| `handoff_point` | text NULL | Titik serah terima |
| `container_type` | varchar(120) NULL | Contoh ember kedap 20L |
| `cover_image_path` | varchar(500) NULL | Object key di Storage |
| `created_at`, `updated_at` | timestamptz | — |

**Aturan:** untuk MVP penjual hanya satu usaha per akun; bila nanti multi-cabang diperlukan, ERD harus diubah. Baris `seller_profiles` **belum harus dibuat saat register** (karena form register belum meminta nama usaha). Buat baris ketika penjual melengkapi profil usaha; `business_name` dan `business_address` wajib terisi sebelum listing pertama dipublikasikan.

### 3.3 `listings` — katalog/penawaran ampas kopi

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | bigint PK | — |
| `seller_id` | bigint FK `users.id` | Pemilik, harus role `seller` dan `active` ketika memublikasikan |
| `title` | varchar(160) | Wajib |
| `description` | text NULL | Deskripsi listing |
| `purity` | varchar(10) | `pure` / `mixed` |
| `moisture_condition` | varchar(10) | `wet` / `dry` |
| `mixture_materials` | jsonb | Array kode: `paper_filter`, `tissue`, `plastic`, `cup`, `other`; `[]` untuk murni |
| `moisture_percent` | numeric(5,2) NULL | Opsional; tidak boleh ditampilkan sebagai terverifikasi jika hanya perkiraan |
| `accumulation_cycle` | varchar(12) | `daily` / `per_batch` |
| `nominal_quantity_kg` | numeric(10,2) | Estimasi per siklus; **bukan** stok yang dapat dipesan |
| `price_per_kg` | bigint | `0` gratis/donasi; `>0` berbayar; mata uang IDR |
| `pickup_address` | text | Alamat titik ambil (salin dari profil sebagai default) |
| `pickup_latitude`, `pickup_longitude` | numeric(10,7) | Perlu untuk jarak rekomendasi |
| `pickup_days` | jsonb NULL | Hari pengambilan `[1..7]`; NULL jika fleksibel |
| `pickup_time_from`, `pickup_time_to` | time | Jam ambil lokal |
| `pickup_note` | text NULL | Instruksi singkat |
| `status` | varchar(12) | `active`, `inactive`, `archived` |
| `published_at` | timestamptz NULL | Waktu publikasi pertama |
| `created_at`, `updated_at` | timestamptz | — |

**Aturan penting:** status `active` artinya listing diiklankan, **bukan** stoknya pasti ada. Label **Habis** dihitung dari batch yang tersedia. Untuk menampilkan listing di marketplace: `listing.status = active` **DAN** seller aktif/terverifikasi **DAN** minimal satu batch tersedia.

### 3.4 `listing_images` — foto listing

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | bigint PK | — |
| `listing_id` | bigint FK | Relasi ke listing; `ON DELETE CASCADE` bila listing benar-benar dihapus |
| `storage_path` | varchar(500) | Object key Supabase Storage |
| `alt_text` | varchar(200) NULL | Untuk aksesibilitas |
| `is_primary` | boolean | Default `false`; maksimal 1 cover per listing |
| `sort_order` | smallint | Default 0 |
| `created_at`, `updated_at` | timestamptz | — |

**Aturan:** maksimal 5 gambar/listing untuk MVP; tipe JPG/PNG/WebP, maksimal 5 MB/file (keputusan implementasi, bukan angka di proposal); batasi ukuran di frontend **dan** Laravel. Gunakan indeks unik parsial PostgreSQL jika ingin menegakkan satu gambar cover (`WHERE is_primary = TRUE`). Jangan simpan gambar di kolom `listings`.

### 3.5 `listing_batches` — stok aktual (tambahan WAJIB agar konsisten)

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | bigint PK | — |
| `listing_id` | bigint FK | Relasi listing |
| `collected_on` | date | Tanggal ampas benar-benar dikumpulkan |
| `quantity_total_kg` | numeric(10,2) | `>0`, hasil timbang batch |
| `quantity_reserved_kg` | numeric(10,2) | Default 0; telah dialokasikan ke order yang diterima |
| `quantity_distributed_kg` | numeric(10,2) | Default 0; sudah disalurkan/selesai |
| `status` | varchar(12) | `available`, `closed`, `expired` |
| `notes` | text NULL | Catatan batch |
| `created_at`, `updated_at` | timestamptz | — |

**Rumus stok:** `available_kg = quantity_total_kg - quantity_reserved_kg - quantity_distributed_kg`; hanya dihitung untuk batch `available`. **CHECK DB:** seluruh kuantitas non-negatif dan `reserved + distributed <= total`.

**Mekanisme:** saat Penjual membuat listing, server membuat **batch awal** berdasarkan jumlah stok aktual yang dimasukkan dan tanggal pengumpulan. Pada hari berikutnya, penjual menambahkan batch baru lewat aksi **"Tambah Batch / Perbarui Stok"**. Jangan otomatis mengisi stok 15 kg setiap hari hanya karena tertulis `15 kg/hari`: angka tersebut estimasi produksi. Penambahan batch otomatis baru boleh dibuat jika ada proses konfirmasi stok yang jelas.

> **Perubahan UI yang diperlukan:** halaman **Listing Saya** perlu tombol/aksi kecil **"Tambah Batch / Perbarui Stok"**. Ini pengembangan tambahan terhadap mockup supaya data inventori tidak fiktif.

**MVP:** satu order mengacu ke **satu batch**; penggabungan banyak batch dalam satu pesanan ditunda. Pada detail listing, tunjukkan jumlah batch terpilih yang benar-benar tersedia, bukan menjumlah batch lintas tanggal secara membingungkan.

### 3.6 `usage_profiles` — knowledge base rekomendasi

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | bigint PK | — |
| `slug` | varchar(40) UNIQUE | `compost`, `mushroom`, `biochar`, `cosmetics`, `bioplastic`, `biofuel` |
| `name` | varchar(100) | Label bahasa Indonesia |
| `ideal_purity` | varchar(20) | `pure`, `mixed_organic`, `any` |
| `ideal_moisture` | varchar(10) | `wet`, `dry`, `any` |
| `max_age_days` | smallint | `>0`; **harus divalidasi sebagai asumsi rule awal** |
| `allow_organic_mix` | boolean | Boleh campuran organik (mis. filter kertas) atau tidak |
| `forbidden_materials` | jsonb | Array kode kontaminan terlarang untuk tujuan ini |
| `processing_tips` | text NULL | Tips pengolahan; disclaimer bahwa hasil rekomendasi bukan jaminan kelayakan |
| `is_active` | boolean | Default true |
| `created_at`, `updated_at` | timestamptz | — |

**Seed 6 tujuan** menurut proposal. Jangan memalsukan batas umur atau standar kosmetik/jamur sebagai fakta ilmiah: `max_age_days`, `forbidden_materials`, dan scoring detail merupakan **aturan awal prototipe** yang harus disepakati berdasarkan referensi/literatur. Penilaian tidak otomatis menyatakan ampas aman untuk kosmetik, pangan, atau budidaya jamur.

### 3.7 `orders` — permintaan pengambilan

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | bigint PK | — |
| `request_code` | varchar(32) UNIQUE | Contoh `EB-REQ-2026-000001`; dibuat server |
| `listing_id` | bigint FK | Listing yang dipesan |
| `listing_batch_id` | bigint FK | Batch yang dipilih saat request; harus berasal dari `listing_id` yang sama |
| `buyer_id` | bigint FK `users.id` | Hanya role buyer aktif |
| `usage_profile_id` | bigint FK | Tujuan pemanfaatan wajib |
| `requested_quantity_kg` | numeric(10,2) | `>0`; dalam MVP tidak ada persetujuan parsial |
| `status` | varchar(12) | `pending`, `accepted`, `scheduled`, `rejected`, `completed`, `cancelled` |
| `requested_pickup_date` | date | Usulan tanggal pembeli |
| `requested_time_from`, `requested_time_to` | time NULL | Usulan rentang waktu lokal |
| `buyer_note` | text NULL | Catatan pembeli |
| `seller_note` | text NULL | Catatan balasan penjual |
| `rejection_reason` | text NULL | Wajib jika ditolak |
| `confirmed_start_at`, `confirmed_end_at` | timestamptz NULL | Jadwal disetujui penjual |
| `confirmed_handoff_point` | text NULL | Titik temu final |
| `seller_instructions` | text NULL | Instruksi pengambilan |
| `accepted_at`, `scheduled_at`, `rejected_at`, `cancelled_at`, `completed_at` | timestamptz NULL | Audit waktu status |
| `created_at`, `updated_at` | timestamptz | — |

**Penting:** saat request dibuat, stok **belum** di-reserve. Stok di-reserve saat penjual **menerima**, setelah mengecek stok tersedia memakai transaction + row lock. Kalau stok habis, request tidak boleh diterima. Order `accepted` belum memiliki jadwal final; `scheduled` setelah penjual konfirmasi tanggal/jam/lokasi.

### 3.8 `transactions` — bukti penyaluran selesai

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | bigint PK | — |
| `order_id` | bigint FK UNIQUE | 1 order selesai = maksimal 1 transaksi |
| `delivered_quantity_kg` | numeric(10,2) | Untuk MVP sama dengan `requested_quantity_kg` |
| `completed_at` | timestamptz | Waktu selesai aktual |
| `completed_by` | bigint FK `users.id` | Penjual yang menandai selesai |
| `notes` | text NULL | Catatan akhir |
| `created_at`, `updated_at` | timestamptz | — |

Jangan buat transaksi saat order masih pending/accepted. Statistik “kg tersalurkan” harus menghitung `SUM(transactions.delivered_quantity_kg)`, **bukan** SUM seluruh listing atau permintaan.

### 3.9 `order_status_histories` — jejak perpindahan status

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | bigint PK | — |
| `order_id` | bigint FK | Order terkait |
| `from_status` | varchar(12) NULL | NULL saat order baru dibuat |
| `to_status` | varchar(12) | Status baru |
| `actor_user_id` | bigint FK `users.id` | Pelaku perubahan |
| `reason` | text NULL | Alasan / catatan |
| `created_at` | timestamptz | Tidak perlu `updated_at` |

Bersifat **append-only**; histori tidak boleh diubah/dihapus lewat API biasa. Ini memudahkan debug sinkronisasi penjual-pembeli.

### 3.10 `conversations` — ruang chat Pembeli–Penjual [TAMBAHAN MVP]

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | bigint PK | Auto increment |
| `listing_id` | bigint FK `listings.id` | Listing yang sedang didiskusikan; `RESTRICT` saat hapus listing |
| `buyer_id` | bigint FK `users.id` | Harus pembeli yang login dan berstatus aktif |
| `seller_id` | bigint FK `users.id` | Harus pemilik `listing_id` dan penjual aktif ketika percakapan dibuat |
| `status` | varchar(12) | `active` atau `closed`; default `active` |
| `last_message_at` | timestamptz NULL | Di-update setelah pesan baru tersimpan |
| `created_at`, `updated_at` | timestamptz | Timestamp Laravel |

**Constraint terpasang:** `UNIQUE (listing_id, buyer_id)`, `CHECK (status IN ('active','closed'))`, `CHECK (buyer_id <> seller_id)`; indeks untuk daftar percakapan per user dan waktu pesan terakhir.

**Aturan bisnis:** `seller_id` **tidak dipercaya dari request frontend**; Laravel mengambilnya dari `listings.seller_id`. Pengguna hanya bisa melihat percakapan jika ID login = `buyer_id` atau `seller_id`. Chat dapat dimulai sebelum ada pesanan. Satu listing yang berbeda punya ruang terpisah meskipun pengguna sama. Percakapan `closed` bisa dibaca, tetapi tidak boleh menerima pesan baru; fitur membuka kembali di luar MVP.

### 3.11 `messages` — isi chat [TAMBAHAN MVP]

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | bigint PK | Auto increment |
| `conversation_id` | bigint FK `conversations.id` | `ON DELETE CASCADE` jika ruang percakapan benar-benar dihapus |
| `sender_id` | bigint FK `users.id` | Harus `buyer_id` atau `seller_id` pada conversation terkait |
| `body` | text | Tidak boleh hanya spasi; maksimal 5.000 karakter |
| `read_at` | timestamptz NULL | Penanda pesan sudah dibaca **oleh penerima**, bukan pengirim |
| `created_at`, `updated_at` | timestamptz | Timestamp Laravel |

**Constraint terpasang:** `CHECK (char_length(trim(body)) > 0 AND char_length(body) <= 5000)`; indeks `(conversation_id, created_at)`.

**Aturan bisnis & keamanan:** Laravel menentukan `sender_id` dari `auth()->id()`. Pastikan pengirim peserta percakapan; cegah akses ID percakapan milik orang lain pada endpoint detail/pesan/read. Frontend harus merender isi pesan sebagai teks biasa (jangan menyisipkan HTML mentah). Pengiriman pesan dan update `conversations.last_message_at` dilakukan atomik. Gunakan pagination (mis. 30 pesan per request), pesan terbaru ditampilkan sesuai urutan waktu + `id` untuk tie-break. Pada MVP tidak ada upload gambar, fitur hapus pesan, atau indikator typing.

### 3.12 Aturan foreign key, delete, dan indeks

- Index `listings(seller_id, status)`, `listing_batches(listing_id, status, collected_on)`, `orders(buyer_id, status, created_at)`, `orders(listing_id, status)`, `order_status_histories(order_id, created_at)`, `conversations(buyer_id, last_message_at)`, `conversations(seller_id, last_message_at)`, `messages(conversation_id, created_at)`, `users(role, account_status)`, dan `usage_profiles(slug)` unique.
- Pastikan semua FK bertipe sama (`bigint`). `listing_batches` mempunyai UNIQUE `(id, listing_id)`; `orders` mempunyai composite FK `(listing_batch_id, listing_id)` ke pasangan tersebut, agar batch mustahil berasal dari listing lain.
- Tabel `users` mempunyai CHECK role (`buyer`, `seller`, `admin`) dan status (`pending_approval`, `active`, `rejected`, `disabled`); `orders` mempunyai CHECK waktu final harus sama-sama kosong atau keduanya terisi dengan `end > start`.
- Data order/transaksi historis **jangan** terhapus karena listing dinonaktifkan; gunakan status, bukan hard-delete. Untuk FK domain historis gunakan `RESTRICT`/`NO ACTION` pada penghapusan fisik; `listing_images` boleh dibersihkan saat listing yang belum memiliki histori benar-benar dihapus.
- Tambahkan `CHECK` `price_per_kg >= 0`, `nominal_quantity_kg > 0`, rentang koordinat valid, `quantity_reserved_kg + quantity_distributed_kg <= quantity_total_kg`, status dan enum nilai sesuai kontrak.
- Terapkan indeks unique case-insensitive untuk email dengan normalisasi ke lower-case saat registrasi (bisa ditambah indeks ekspresi `LOWER(email)` di PostgreSQL).
- Data lat/lng, harga, role, status, dan `seller_id` penting divalidasi server-side, bukan hanya dengan validasi UI.

---

## 4. Mesin status yang WAJIB konsisten

### 4.1 Status akun

```mermaid
stateDiagram-v2
    [*] --> active: Daftar sebagai pembeli
    [*] --> pending_approval: Daftar sebagai penjual
    pending_approval --> active: Admin setujui
    pending_approval --> rejected: Admin tolak
    active --> disabled: Admin nonaktifkan
    disabled --> active: Admin aktifkan (jika diizinkan)
```

### 4.2 Status listing

- `active`: listing diterbitkan dan penjual aktif; terlihat publik **jika ada batch tersedia**.
- `inactive`: dinonaktifkan penjual; tidak muncul marketplace.
- `archived`: diarsipkan; tidak muncul marketplace, tetapi data histori tetap ada.
- **`sold_out` bukan status kolom**: tampilan “Habis” dihitung dari kuantitas batch; tidak perlu menyimpan dua sumber kebenaran.

### 4.3 Status pesanan

```mermaid
stateDiagram-v2
    [*] --> pending: Buyer ajukan request
    pending --> accepted: Seller terima & reserve stok
    pending --> rejected: Seller tolak
    pending --> cancelled: Buyer batalkan
    accepted --> scheduled: Seller konfirmasi jadwal
    accepted --> cancelled: Pembatalan dengan pelepasan reservasi
    scheduled --> completed: Seller tandai selesai
    scheduled --> cancelled: Pembatalan dengan pelepasan reservasi
```

**MVP:** `rejected`, `cancelled`, `completed` = terminal. Tidak ada tombol “terima” ganda dan tidak ada `completed` tanpa jadwal. Semua pergantian status melalui service backend, bukan update status arbitrer oleh client.

### 4.4 Aturan kuantitas atomik (penting untuk double booking)

- **Create order:** cek validitas, status listing/seller/batch, jumlah permintaan `>0`; catat order `pending`. Stok tidak berubah.
- **Accept order:** `DB::transaction()`; lock baris batch `lockForUpdate()`; cek `available_kg >= requested_quantity_kg`; tambah `reserved`, status order `accepted`; tambah histori.
- **Schedule:** hanya order `accepted`; isi jadwal dan lokasi; status `scheduled`.
- **Reject:** hanya `pending`; tidak memengaruhi stok.
- **Cancel:** untuk `pending` cukup ubah status; untuk `accepted`/`scheduled` kurangi `reserved` dalam transaction dan kunci batch.
- **Complete:** hanya `scheduled`; kurangi `reserved`, tambah `distributed` dalam transaction; buat satu baris `transactions`, status `completed`, histori. Gunakan locking dan pengecekan untuk mencegah eksekusi ganda.

**Contoh:** batch 15 kg; order A = 10 kg dan B = 10 kg sama-sama pending. Seller menerima A → reserved 10, available 5. Seller tidak boleh menerima B karena stok tersisa 5; harus menolak atau meminta buyer membuat request baru dengan jumlah lebih kecil.

---

## 5. Kontrak API v1 (untuk frontend dan backend)

Base URL development: `http://localhost:8000` (API: `/api/v1`). Gunakan JSON `snake_case`. Semua response sukses memakai `{ "data": ... }`; daftar boleh punya `meta` pagination. Error mengikuti HTTP status standar dan format validasi Laravel (`message`, `errors`). Tidak pernah mempercayai `seller_id`, `buyer_id`, `role`, `account_status`, harga, atau stok yang ditentukan client pada endpoint yang tidak berhak.

**Konvensi:**
- `GET` ambil data; `POST` buat/aksi; `PATCH` perubahan sebagian; `PUT` penggantian data profil; `DELETE` hanya untuk resource yang aman dihapus.
- Pagination default 10/item, parameter `page`, `per_page` maksimum 50; filter hanya berdasarkan whitelist yang ditentukan.
- API auth menggunakan Sanctum cookie session; React mengirim credentials dan CSRF.
- Response image mengembalikan URL tampil baca (dari server), sedangkan database menyimpan `storage_path`.

### 5.1 Auth — bersama

| Method | Endpoint | Akses | Kegunaan |
|---|---|---|---|
| GET | `/sanctum/csrf-cookie` | Publik | Init CSRF sebelum login/register |
| POST | `/register` | Publik | Buat buyer / seller; **role admin dilarang** |
| POST | `/login` | Publik | Login session |
| POST | `/logout` | Login | Logout session |
| GET | `/api/v1/me` | Login | Info user, role, status, profil ringkas |

Login/register/logout dapat dibuat di `routes/web.php` (session/CSRF), sedangkan route data di `routes/api.php` dengan `auth:sanctum` dan middleware status/role. FE menyimpan user state dari `/me`, bukan token auth di localStorage.

### 5.2 Publik / marketplace pembeli

| Method | Endpoint | Akses | Kegunaan |
|---|---|---|---|
| GET | `/api/v1/listings` | Publik/buyer | Filter dan pencarian listing aktif tersedia |
| GET | `/api/v1/listings/{id}` | Publik/buyer | Detail termasuk gambar, profil seller, stok batch |
| GET | `/api/v1/sellers` | Publik/buyer | Daftar penjual aktif, verifikasi & lokasi |
| GET | `/api/v1/sellers/{id}` | Publik/buyer | Profil penjual publik + listing tersedia |
| GET | `/api/v1/usage-profiles` | Publik/buyer | Enam tujuan pemanfaatan untuk form rekomendasi |
| POST | `/api/v1/recommendations` | Buyer aktif | Input kriteria → hasil ranking; **tidak perlu tabel rekomendasi** |

Parameter filter listing: `q`, `purity`, `moisture_condition`, `min_quantity_kg`, `max_price_per_kg`, `free_only`, `city` (sementara berbasis teks), `latitude`, `longitude`, `radius_km`, `sort`, `page`.

### 5.3 Profil & request pembeli

| Method | Endpoint | Akses | Kegunaan |
|---|---|---|---|
| GET | `/api/v1/buyer/profile` | Buyer | Profil |
| PATCH | `/api/v1/buyer/profile` | Buyer | Edit data sendiri |
| POST | `/api/v1/buyer/orders` | Buyer | Ajukan permintaan |
| GET | `/api/v1/buyer/orders` | Buyer | Daftar aktif/riwayat |
| GET | `/api/v1/buyer/orders/{id}` | Buyer | Detail order milik sendiri |
| POST | `/api/v1/buyer/orders/{id}/cancel` | Buyer | Pembatalan sesuai aturan status |

### 5.4 Listing & request penjual

| Method | Endpoint | Akses | Kegunaan |
|---|---|---|---|
| GET | `/api/v1/seller/profile` | Seller aktif | Profil usaha |
| PUT | `/api/v1/seller/profile` | Seller aktif | Lengkapi / edit usaha |
| GET | `/api/v1/seller/listings` | Seller aktif | Semua listing sendiri |
| POST | `/api/v1/seller/listings` | Seller aktif | Buat listing + batch awal |
| GET | `/api/v1/seller/listings/{id}` | Seller pemilik | Detail listing sendiri |
| PATCH | `/api/v1/seller/listings/{id}` | Seller pemilik | Edit listing non-inventori |
| PATCH | `/api/v1/seller/listings/{id}/status` | Seller pemilik | Aktif/inaktif/arsip |
| POST | `/api/v1/seller/listings/{id}/images` | Seller pemilik | Upload foto |
| DELETE | `/api/v1/seller/listings/{id}/images/{imageId}` | Seller pemilik | Hapus foto jika diizinkan |
| GET | `/api/v1/seller/listings/{id}/batches` | Seller pemilik | Daftar batch |
| POST | `/api/v1/seller/listings/{id}/batches` | Seller pemilik | Tambah stok aktual hasil pengumpulan |
| GET | `/api/v1/seller/orders` | Seller aktif | Pesanan untuk listing milik seller |
| GET | `/api/v1/seller/orders/{id}` | Seller terkait | Detail request |
| POST | `/api/v1/seller/orders/{id}/accept` | Seller terkait | Terima & reserve stok atomik |
| POST | `/api/v1/seller/orders/{id}/reject` | Seller terkait | Tolak dengan alasan |
| POST | `/api/v1/seller/orders/{id}/schedule` | Seller terkait | Konfirmasi jadwal dan titik temu |
| POST | `/api/v1/seller/orders/{id}/complete` | Seller terkait | Tandai selesai & catat transaksi |

### 5.5 Admin

| Method | Endpoint | Akses | Kegunaan |
|---|---|---|---|
| GET | `/api/v1/admin/overview` | Admin | KPI live dan grafik |
| GET | `/api/v1/admin/users` | Admin | Search/filter user |
| GET | `/api/v1/admin/users/{id}` | Admin | Detail user |
| POST | `/api/v1/admin/sellers/{id}/approve` | Admin | Setujui seller pending |
| POST | `/api/v1/admin/sellers/{id}/reject` | Admin | Tolak seller pending, alasan wajib |
| PATCH | `/api/v1/admin/users/{id}/status` | Admin | Nonaktif/aktifkan sesuai kebijakan |
| GET | `/api/v1/admin/listings` | Admin | Monitor seluruh listing |

**Admin Data Listing untuk MVP bersifat read-only**, sesuai proposal; tidak perlu tombol hapus/approve listing yang tidak ada di scope.

### 5.6 Chat teks — pembeli dan penjual [TAMBAHAN MVP]

**Semua endpoint chat membutuhkan autentikasi Sanctum.** Sebelum membuat/membaca pesan, server memverifikasi bahwa user adalah peserta percakapan. Akun yang diblokir tidak boleh mengirim pesan; penjual harus `active` agar bisa menerima chat baru. Jangan mengambil `sender_id` maupun `seller_id` dari body React.

| Method | Endpoint | Akses | Kegunaan |
|---|---|---|---|
| GET | `/api/v1/conversations` | Buyer/Seller yang login | Inbox milik user; filter optional `status` |
| POST | `/api/v1/conversations` | Buyer aktif | Buat/ambil room dari `listing_id`; seller ditentukan server |
| GET | `/api/v1/conversations/{id}` | Peserta room | Detail room dan informasi listing |
| GET | `/api/v1/conversations/{id}/messages` | Peserta room | Daftar pesan paginated (`per_page`, cursor/page) |
| POST | `/api/v1/conversations/{id}/messages` | Peserta room; room `active` | Kirim pesan teks, update `last_message_at` |
| PATCH | `/api/v1/conversations/{id}/read` | Peserta room | Tandai `read_at` untuk pesan pihak lain yang belum dibaca |
| PATCH | `/api/v1/conversations/{id}/close` | Peserta room | Tutup ruang chat; semua pesan masih bisa dibaca |

**Contoh:** `POST /api/v1/conversations`:

```json
{"listing_id": 12}
```

**Contoh:** `POST /api/v1/conversations/7/messages`:

```json
{"body": "Halo, apakah batch besok masih tersedia?"}
```

**Contoh respons pesan:**

```json
{
  "data": {
    "id": 52,
    "conversation_id": 7,
    "sender_id": 8,
    "body": "Halo, apakah batch besok masih tersedia?",
    "read_at": null,
    "created_at": "2026-11-20T11:00:00Z"
  }
}
```

**Aturan UI & sinkronisasi:** React menampilkan inbox, layar percakapan, kotak input, status dibaca; setelah pesan dikirim optimistik update boleh dilakukan hanya dengan deduplikasi berdasarkan `id`. **Polling** dapat dilakukan sekitar 5–10 detik selama halaman chat aktif (interval konfigurabel; jangan polling ketika tab tidak digunakan). WebSocket/Supabase Realtime tidak diwajibkan. Status `closed` menonaktifkan kolom input. Tidak ada notifikasi push untuk MVP.

### 5.7 Contoh payload (disepakati lintas tim)

**POST `/api/v1/seller/listings`** — JSON untuk data listing; foto di-upload dengan endpoint terpisah sesudah listing punya ID:

```json
{
  "title": "Ampas Kopi Arabika Murni Harian",
  "description": "Ampas espresso tanpa campuran plastik.",
  "purity": "pure",
  "moisture_condition": "wet",
  "mixture_materials": [],
  "accumulation_cycle": "daily",
  "nominal_quantity_kg": "15.00",
  "price_per_kg": 0,
  "pickup_address": "Gubeng, Surabaya",
  "pickup_latitude": -7.2653,
  "pickup_longitude": 112.7520,
  "pickup_days": [1, 2, 3, 4, 5, 6, 7],
  "pickup_time_from": "17:00",
  "pickup_time_to": "20:00",
  "initial_batch": {
    "collected_on": "2026-11-20",
    "quantity_total_kg": "15.00"
  }
}
```

**POST `/api/v1/buyer/orders`** — server menentukan `buyer_id` dari session:

```json
{
  "listing_id": 12,
  "listing_batch_id": 31,
  "usage_profile_id": 1,
  "requested_quantity_kg": "10.00",
  "requested_pickup_date": "2026-11-21",
  "requested_time_from": "17:30",
  "requested_time_to": "18:30",
  "buyer_note": "Saya membawa ember tertutup."
}
```

**POST `/api/v1/seller/orders/45/schedule`**:

```json
{
  "confirmed_start_at": "2026-11-21T17:30:00+07:00",
  "confirmed_end_at": "2026-11-21T18:30:00+07:00",
  "confirmed_handoff_point": "Pintu belakang area barista",
  "seller_instructions": "Tunjukkan kode permintaan saat datang."
}
```

**Response standar listing** (`GET /api/v1/listings/12`):

```json
{
  "data": {
    "id": 12,
    "title": "Ampas Kopi Arabika Murni Harian",
    "purity": "pure",
    "moisture_condition": "wet",
    "nominal_quantity_kg": "15.00",
    "accumulation_cycle": "daily",
    "price_per_kg": 0,
    "status": "active",
    "available_kg": "15.00",
    "selected_batch_id": 31,
    "selected_batch_collected_on": "2026-11-20",
    "seller": {
      "id": 8,
      "business_name": "Kafe Lestari & Roastery",
      "verified": true
    },
    "images": [],
    "pickup_location": {
      "address": "Gubeng, Surabaya",
      "latitude": -7.2653,
      "longitude": 112.7520
    }
  }
}
```

> ID, tanggal, angka koordinat, dan nama di atas adalah **data dummy ilustrasi kontrak**, bukan data produksi atau jaminan lokasi sebenarnya. Semua payload harus divalidasi oleh Laravel.

---

## 6. Rekomendasi: data, algoritma, integrasi

### 6.1 Dasar sesuai proposal [PROPOSAL]

Knowledge-based/rule-based dengan content-based weighted scoring:

```
score = 100 × (
    0.30 × purity_score +
    0.25 × moisture_score +
    0.20 × freshness_score +
    0.15 × distance_score +
    0.10 × quantity_score
)
```

Label: `>=90` **Sangat Cocok**; `>=50` dan `<90` **Cukup Cocok**; `<50` **Kurang Cocok**. Tie-break: jarak lebih dekat, lalu ampas lebih segar.

### 6.2 Aturan nilai 0–1 [KEPUTUSAN IMPLEMENTASI, BUKAN RUMUS PASTI DARI PROPOSAL]

| Skor | Formula awal / aturan implementasi |
|---|---|
| `purity_score` | `1.0` jika pure memenuhi profil; `0.8` jika mixed organik diizinkan dan seluruh bahan campurannya masuk whitelist; `0` bila tidak sesuai |
| `moisture_score` | `1.0` jika cocok atau profil `any`; `0` jika tidak cocok |
| `freshness_score` | `max(0, 1 - age_days / max_age_days)`; `age_days` dari **batch.collected_on**; tanggal masa depan tidak valid |
| `distance_score` | `max(0, 1 - distance_km / radius_km)`; jarak Haversine garis lurus, bukan jarak jalan |
| `quantity_score` | `min(1, available_kg / requested_kg)`; batch tidak cukup boleh muncul dengan tanda **stok tidak mencukupi**, tetapi tidak bisa di-request melebihi stok |

**Penyaringan wajib sebelum scoring:** listing `active`, penjual `active`, batch `available` + stok > 0, koordinat valid, tujuan aktif, harga sesuai filter, radius sesuai batas input (hard filter), dan bahan terlarang menurut `usage_profiles.forbidden_materials` tidak boleh lolos. Penggunaan `forbidden_materials` atau age rule untuk tujuan tertentu harus disepakati dan dijelaskan sebagai asumsi prototipe, bukan keputusan keamanan berbasis pengujian laboratorium.

**Kesegaran:** pakai **batch yang relevan**, bukan `listings.updated_at`. Jangan mengartikan perubahan teks listing sebagai ampas menjadi segar kembali.

**Batas catatan UI:** mockup rekomendasi menampilkan filter jarak <5 km tetapi contoh listing 5,1 km masih muncul; implementasi harus konsisten—jika radius 5,0 km dipilih sebagai hard filter, hasil 5,1 km tidak masuk.

### 6.3 Request/response rekomendasi

`POST /api/v1/recommendations`

```json
{
  "usage_profile_slug": "compost",
  "requested_quantity_kg": "10.00",
  "latitude": -7.2653,
  "longitude": 112.7520,
  "radius_km": 5,
  "free_only": false,
  "max_price_per_kg": null,
  "moisture_preference": "any"
}
```

**Contoh struktur output** (nilai skor fiktif untuk menunjukkan format, **bukan hasil algoritma yang diverifikasi**):

```json
{
  "data": [
    {
      "listing_id": 12,
      "listing_batch_id": 31,
      "title": "Ampas Kopi Arabika Murni Harian",
      "seller_name": "Kafe Lestari & Roastery",
      "available_kg": "15.00",
      "price_per_kg": 0,
      "distance_km": 1.8,
      "score_percentage": 93.5,
      "match_label": "Sangat Cocok",
      "is_requestable": true,
      "reason_codes": ["PURITY_MATCH", "MOISTURE_MATCH", "ENOUGH_QUANTITY"],
      "score_breakdown": {
        "purity": 1,
        "moisture": 1,
        "freshness": 0.9,
        "distance": 0.7,
        "quantity": 1
      }
    }
  ],
  "meta": { "radius_km": 5, "results_count": 1 }
}
```

**Reason codes** diterjemahkan oleh frontend ke kalimat bahasa Indonesia (atau `reason_text` dari backend); jangan menampilkan “98% cocok” tanpa perhitungan nyata. **Tidak perlu menyimpan skor rekomendasi sebagai kolom `listings`**, karena hasil berubah berdasarkan kebutuhan, tanggal, posisi pembeli, radius, dan stok.

### 6.4 Letak kode

- `app/Services/RecommendationService.php` — filtering kandidat, scoring, ranking.
- `app/Services/InventoryService.php` — stok aktual, reserve, release, distribute.
- `app/Services/OrderWorkflowService.php` — transisi status.
- `app/Http/Controllers/Api/V1/RecommendationController.php`.
- `app/Http/Requests/RecommendationRequest.php`.
- `tests/Feature/RecommendationTest.php` + unit test setiap komponen skor.

---

## 7. Struktur proyek dan pembagian modul

Direkomendasikan **monorepo** (satu repo GitHub, dua folder aplikasi):

```text
eco-brew/
├── frontend/                   # React + Vite
│   ├── src/
│   │   ├── api/                # axios instance + endpoint functions
│   │   ├── components/         # Navbar, Footer, Badge, Card, Modal
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── seller/
│   │   │   ├── buyer/
│   │   │   ├── chat/
│   │   │   └── admin/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── backend/                    # Laravel REST API
│   ├── app/
│   │   ├── Http/Controllers/Api/V1/
│   │   ├── Http/Requests/
│   │   ├── Http/Resources/
│   │   ├── Models/
│   │   ├── Policies/
│   │   └── Services/
│   ├── database/
│   │   ├── migrations/
│   │   ├── seeders/
│   │   └── factories/
│   ├── routes/api.php
│   ├── routes/web.php          # login/register/session bila diperlukan
│   ├── tests/
│   └── .env.example
├── docs/
│   ├── ECOBREW_BLUEPRINT_TIM.md
│   ├── api-changelog.md
│   └── screenshots/
└── README.md
```

**Aturan tim:** jangan menyalin kode Figma Make apa adanya ke banyak halaman tanpa merapikan komponen; hi-fi adalah referensi visual, API contract adalah referensi data. React dapat memakai shared components `ListingCard`, `StatusBadge`, `PageHeader`, `FilterPanel`, `FormField` agar tiga role terlihat konsisten.

### Pembagian paralel untuk 3 anggota

| Orang / workstream | Tanggung jawab utama | Ketergantungan |
|---|---|---|
| **A — Penjual** | Halaman Listing Saya, tambah/edit listing, upload foto, batch stok, daftar pesanan penjual + aksi terima/tolak/konfirmasi; UI inbox chat penjual | Auth, migration, kontrak API disepakati |
| **B — Pembeli** | Marketplace, filter, detail, form request, pesanan, input + hasil rekomendasi; UI inbox/chat pembeli | Endpoint listing, profil & order/recommendation disepakati |
| **C — Shared backend/admin/integrasi** | Setup Laravel–Supabase, migrations, auth/Sanctum, role/policies, seed admin, API response, admin approval, endpoint KPI, kontrak & keamanan API chat; membantu review integrasi A/B | Mulai dari hari pertama |

**Catatan realistis:** pembagian bukan berarti seluruh backend ditanggung C. A dan B juga membuat controller/service/test untuk modul yang mereka miliki. C menjadi pengelola skema bersama dan reviewer perubahan kontrak. UI final dari teman desain bisa masuk bertahap setelah fungsi selesai.

### Urutan sprint dan dependency

1. **Sprint 0 — kontrak bersama:** setujui tabel dan penamaan, buat repo, setup React/Laravel, koneksi PostgreSQL, migration 11 tabel domain, seed 6 tujuan + 1 admin. **Progress saat versi 1.1:** repo, Laravel, koneksi Supabase, dan migration selesai; React + seeder masih akan dikerjakan.
2. **Sprint 1 — auth:** register buyer/seller, login/logout/me, approved seller; role guards frontend **dan** backend.
3. **Sprint 2 — penjual CRUD:** profil usaha, listing, upload, batch stok; public GET listing sudah membaca PostgreSQL.
4. **Sprint 3 — pembeli:** marketplace/filter, detail, permintaan; seller dapat lihat order pending.
5. **Sprint 4 — transaksi:** accept/reject/schedule/complete, transaksi + history, validasi persediaan.
6. **Sprint 5 — rekomendasi:** seed knowledge base terverifikasi sebagai rule awal, hitung skor, alasan rekomendasi, tes pembobotan.
7. **Sprint 6 — chat, admin & QA:** chat teks 1-on-1 React/Laravel, dashboard statistik dari data aktual, status seller/listing, uji end-to-end dan polishing hi-fi.

---

## 8. Keamanan dan deployment

### Backend

- Password hanya lewat `Hash::make`/Auth Laravel; jangan menyimpan plain text atau hashing manual di React.
- Gunakan `auth:sanctum`, middleware `role`/`account_status`, Policies (`ListingPolicy`, `OrderPolicy`) dan server-side Form Requests.
- Seluruh endpoint seller memastikan **listing.seller_id = auth()->id()**; endpoint buyer memastikan **order.buyer_id = auth()->id()**; semua endpoint chat memastikan **user login adalah buyer/seller pada conversation tersebut**; admin hanya memantau/menyetujui sesuai scope.
- Batasi login rate, validasi upload, jangan mempercayai ID role dari body request.
- Jangan commit `.env`, database password, Supabase secret/service key, atau kredensial S3 ke Git.
- Karena React **tidak mengakses DB secara langsung**, authorization utama berada di Laravel. RLS Supabase tidak menggantikan Laravel Policies pada koneksi Postgres server-side; bila kelak React memakai Supabase Data API, desain RLS/auth wajib dievaluasi ulang.

### FE–BE authentication

- React melakukan `GET /sanctum/csrf-cookie` → `POST /login`/`register` → `GET /api/v1/me`.
- Axios `withCredentials: true`, `withXSRFToken: true` pada konfigurasi yang mendukung; backend CORS hanya allow origin FE spesifik + credentials.
- Redirect berdasarkan role + status akun, tetapi keamanan tetap melalui backend.
- Development: FE misalnya `localhost:5173`, BE `localhost:8000`; jangan campur `localhost` dan `127.0.0.1` secara sembarang karena cookie origin dapat berbeda.
- Production: `app.ecobrew.example` dan `api.ecobrew.example` sebagai **ilustrasi subdomain satu registrable domain**; bukan domain asli.

### PostgreSQL / Storage

- Gunakan host dan username **dari Supabase Dashboard → Connect**, bukan hostname rekaan.
- Backend long-running dengan IPv4-only dapat memakai **session pooler** port 5432; backend yang memiliki akses IPv6 dapat memakai direct connection sesuai panduan Supabase. Untuk migrations/backup idealnya direct connection jika jaringan mendukung; catat keterbatasan lingkungan tim.
- Backup/schema hanya dari migration version-controlled (`php artisan migrate`), jangan setiap anggota mengubah tabel manual di dashboard tanpa migration.
- Storage bisa melalui S3-compatible API Supabase dari Laravel server-side; batasi akses upload lewat backend dan simpan object path. Untuk foto listing publik, pilih kebijakan bucket yang tepat, tetap kendalikan siapa boleh mengunggah/menghapus.

**Dokumentasi resmi:**
- Laravel Sanctum SPA: https://laravel.com/docs/12.x/sanctum
- Laravel migrations: https://laravel.com/docs/12.x/migrations
- Laravel PostgreSQL: https://laravel.com/docs/12.x/database
- Supabase koneksi Postgres: https://supabase.com/docs/guides/database/connecting-to-postgres
- Supabase Storage S3: https://supabase.com/docs/guides/storage/s3/compatibility

---

## 9. Checklist uji fungsional / definition of done

### Auth dan role

- [ ] Pembeli register → status `active` → bisa login.
- [ ] Penjual register → `pending_approval` → **tidak** bisa POST listing sebelum approval.
- [ ] Admin approve penjual → `active` → bisa POST listing.
- [ ] User tidak dapat mendaftar sebagai `admin`.
- [ ] Buyer tidak dapat mengakses endpoint seller/admin (403).
- [ ] Seller A tidak dapat edit listing Seller B (403/404).
- [ ] Password tidak muncul di JSON, source code, logs, atau repo.

### Listing/stok

- [ ] Listing baru tersimpan di PostgreSQL, dengan batch awal yang sesuai.
- [ ] Foto tersimpan di Supabase Storage, path tercatat di DB.
- [ ] Tambah batch tidak mengubah data batch historis.
- [ ] Available = total − reserved − distributed selalu >= 0.
- [ ] Listing inactive/archived tidak tampil di marketplace.
- [ ] Listing aktif tanpa batch tersedia tampak “habis” di seller, tidak tampil sebagai siap ambil di marketplace.
- [ ] Seller hanya bisa mengedit listing sendiri.

### Orders

- [ ] Buyer membuat request pending tanpa langsung mengurangi stok.
- [ ] Seller menerima request dengan stok cukup → status accepted + reserved naik.
- [ ] Dua request bersamaan tidak dapat mengalokasikan stok melebihi batas.
- [ ] Seller mengonfirmasi jadwal → scheduled + data lokasi/waktu tersimpan.
- [ ] Seller menandai selesai → transaksi tercipta satu kali, reserved turun, distributed naik.
- [ ] Cancel accepted/scheduled melepaskan reservasi.
- [ ] Setiap perubahan status tercatat di histori.

### Rekomendasi

- [ ] Input tujuan/volume/lokasi berasal dari form dan divalidasi.
- [ ] Pembobotan 30/25/20/15/10 total 100%.
- [ ] Jarak hasil tidak melewati radius hard filter.
- [ ] Hanya listing seller aktif, listing aktif dan batch ada yang dipertimbangkan.
- [ ] Score berubah jika komponen stok/kesegaran/lokasi berubah.
- [ ] Label cocok sesuai ambang 90/50.
- [ ] Material yang dilarang pada profil tidak lolos filter.
- [ ] Listing yang stoknya kurang tidak bisa dipesan melebihi ketersediaan.

### Chat

- [ ] Pembeli dapat membuka chat dari halaman detail listing; satu buyer + satu listing menghasilkan satu conversation (bukan duplikat).
- [ ] `seller_id` percakapan selalu diambil dari listing oleh Laravel.
- [ ] Hanya buyer/seller yang tercatat sebagai peserta dapat membaca/mengirim pesan dan menandai dibaca.
- [ ] Pihak ketiga tidak bisa mengakses room/pesan walaupun mengetahui ID (403/404).
- [ ] Pesan kosong, hanya spasi, atau >5.000 karakter ditolak.
- [ ] `last_message_at` ter-update setelah pesan dikirim; inbox diurutkan berdasarkan aktivitas terbaru.
- [ ] `read_at` hanya diisi untuk pesan lawan bicara.
- [ ] Conversation `closed` tetap dapat dibaca, tetapi tidak dapat menerima pesan baru.
- [ ] React hanya merender body sebagai teks; tidak mengeksekusi HTML/skrip dari pesan.

### Data & UI

- [ ] Angka dashboard admin berasal dari agregasi query nyata (bukan hardcoded 48/28/24).
- [ ] Ringkasan riwayat hanya dari transaksi selesai.
- [ ] Tanggal demo konsisten dengan skenario uji; mockup 2024 **tidak** dijadikan data seolah-olah terbaru untuk sistem 2026.
- [ ] Error 401/403/404/422/409 memiliki pesan UI yang jelas.
- [ ] Navbar, role guard, dan loading/empty state konsisten.

---

## 10. Keputusan yang perlu disepakati sebelum mengunci migration pertama

Dokumen ini memilih default yang cukup aman untuk MVP; apabila tim ingin berbeda, ubah **bersama sebelum coding modul**:

1. **Batch:** satu order mengambil dari satu batch (dipilih MVP); UI perlu aksi perbarui stok.
2. **Stok:** reserve saat seller `accept`, bukan saat buyer `request` (dipilih MVP).
3. **Penyelesaian:** seller yang menandai `completed`; verifikasi dua pihak belum termasuk MVP.
4. **Role:** 1 akun = 1 role; satu seller = satu usaha untuk MVP.
5. **Harga:** informasi kontribusi, **tanpa pembayaran in-app**.
6. **Rekomendasi:** bobot di proposal tetap 30/25/20/15/10; formula komponen dan ambang usia adalah **asumsi implementasi** yang perlu diuji/disepakati; skor bukan sertifikasi kualitas.
7. **Peta:** jarak Haversine dari koordinat, bukan jarak tempuh kendaraan. Untuk alamat teks, perlu titik pin/geocoding; lokasi string saja tidak cukup untuk skor jarak.
8. **MVP scope:** dashboard admin read-only untuk listing, approval seller, tanpa fitur moderasi listing tambahan.
9. **Versi framework:** backend telah dibuat dengan Laravel 13.43.0 dan PHP lokal 8.5.7; versi React/Node masih perlu dikunci setelah setup FE. Jangan beda antar anggota.
10. **Chat:** tambahan MVP setelah mockup awal: 1-on-1 teks per listing, lewat Laravel REST API; belum memakai WebSocket, lampiran, atau push notification. Halaman hi-fi perlu menu Inbox/Chat untuk buyer dan seller.

---

## 11. Langkah konkret pertama untuk tim

**Yang dikerjakan sebelum menyalin UI hi-fi ke React:**

1. Buat repo `ecobrew` dengan folder `frontend`, `backend`, `docs`.
2. Buat project Supabase dan salin connection info ke `backend/.env` lokal; sediakan `backend/.env.example` **tanpa nilai rahasia**.
3. Buat dan review **11 tabel domain (10 migration khusus EcoBrew, ditambah migration users bawaan Laravel)** dengan `$table->timestampsTz()` untuk timestamp bertimezone, sesuai urutan dependensi: `users` → `seller_profiles` + `usage_profiles` → `listings` → `listing_images` + `listing_batches` → `orders` → `transactions` + `order_status_histories` → `conversations` → `messages`. `approved_by` self-reference pada `users` dibuat dengan FK yang tepat. **Sudah selesai di Supabase, per 20 November 2026.**
4. Seeder: 1 admin, 2 seller (satu approved, satu pending), 1–2 buyer, beberapa listing dan batch, enam `usage_profiles` dengan asumsi rule terdokumentasi.
5. Buat endpoint `/api/v1/me`, auth Sanctum, dan `/api/v1/listings` dahulu.
6. Pastikan React dapat login dan menampilkan listing **dari database**.
7. Setelah titik integrasi itu lolos, anggota dapat mengerjakan modul paralel.

**Definisi selesai untuk fondasi:** pada komputer anggota lain (mengikuti README), migration+seeder berhasil, React login, seller approved dapat menambah listing dan buyer bisa membaca listing tersebut. Jika ini belum berhasil, jangan dulu mengerjakan dashboard statistik atau animasi UI.

---

## 12. Pemetaan ke sumber

**Berdasarkan proposal asli:**
- **Bab 4.1–4.4:** 3 role; penjual harus mendapat persetujuan admin; filter, request, jadwal; alur per role.
- **Bab 5.2–5.4:** client–server tiga lapis; React/Next + Tailwind (pilihan frontend); Laravel disebut sebagai alternatif backend; PostgreSQL dan tabel utama.
- **Bab 5.5:** knowledge-based rule-based/content-based scoring; bobot 30/25/20/15/10; label ≥90%, 50–89%, <50%.
- **Bab 5.6:** password hash, pemisahan akses role, validasi input, batas file dan pengujian.
- **Bab 6:** halaman landing, auth, pembeli, penjual, admin pada mockup.

**Keputusan baru untuk implementasi nyata:** Laravel REST API terpisah dari React SPA; Laravel Sanctum; `listing_images`, `listing_batches`, `order_status_histories`, `conversations`, `messages`; formula 0–1 per komponen; detail field/index/constraint; respons JSON; endpoint; status `accepted` dan `scheduled` dibedakan; strategi reservasi stok; pembagian sprint.

> **Aturan kolaborasi:** bila terjadi perubahan field atau status, pemilik perubahan membuat PR yang sekaligus memperbarui: **migration + API Resource/Request + test + dokumen ini**. Jangan mengubah struktur DB langsung di dashboard Supabase tanpa mencatatnya di migration.

---

## 13. Catatan implementasi aktual (per 20 November 2026)

- **Repository:** `ecobrew` (private); folder `frontend/`, `backend/`, `docs/` tersedia secara lokal. `backend/` telah diinisialisasi dengan Laravel 13.43.0.
- **Database:** PostgreSQL 17.12 di Supabase, region Southeast Asia (Singapore). Laravel terkoneksi lewat Session Pooler. **Jangan bagikan nilai `.env`, password, atau connection string berisi rahasia.**
- **Migration:** 13 file migration berhasil `DONE`, termasuk 3 migration bawaan Laravel (yang membuat beberapa tabel framework) dan 10 migration domain tambahan; total **11 tabel domain** karena `users` dibuat oleh migration bawaan Laravel yang telah dimodifikasi.
- **Verifikasi:** sebelas tabel domain telah terlihat di Table Editor Supabase schema `public`: `users`, `seller_profiles`, `listings`, `listing_images`, `listing_batches`, `usage_profiles`, `orders`, `transactions`, `order_status_histories`, `conversations`, `messages`.
- **Constraint yang sudah diterapkan:** CHECK pada role/status user; CHECK jadwal final order berpasangan; UNIQUE `(listing_batches.id, listing_id)` beserta composite FK `orders(listing_batch_id, listing_id)`; constraint kuantitas/status; UNIQUE satu cover photo/listing; UNIQUE satu conversation per `(listing_id, buyer_id)`; CHECK pesan tidak kosong/panjang maksimal.
- **Belum dibuat:** React app, API controller, model Eloquent domain, policy, auth Sanctum, seeder, koneksi Storage, tampilan chat dan pengujian end-to-end. **Keberhasilan migration tidak sama dengan seluruh aplikasi sudah berjalan.**
- **Catatan risiko:** status role user dan peserta chat tetap wajib dicek backend; database FK hanya membuktikan record ada, bukan bahwa `seller_id` benar pemilik listing atau `sender_id` peserta conversation. Batas harga/umur ampas rekomendasi masih berupa aturan prototipe yang memerlukan validasi.

