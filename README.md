# 📦 Adiprima - One: Warehouse & Inventory Dashboard System
> **PT Adiprima Suraprinta — Executive & Operational Real-Time Inventory Analytics**

---

## 📑 Daftar Isi
1. [Tentang Proyek](#-tentang-proyek)
2. [Fitur Unggulan](#-fitur-unggulan)
3. [Membaca Project Ini (Panduan Komprehensif)](#-membaca-project-ini)
4. [Arsitektur & Teknologi](#-arsitektur--teknologi)
5. [Kredensial & Sistem Hak Akses (Role)](#-kredensial--sistem-hak-akses-role)
6. [Mode Maintenance & Kunci Keamanan](#-mode-maintenance--kunci-keamanan)
7. [Struktur Direktori Lengkap](#-struktur-direktori-lengkap)
8. [Dokumentasi Lengkap Setiap File](#-dokumentasi-lengkap-setiap-file)
   - [1. File Root Proyek](#1-file-root-proyek)
   - [2. Direktori Public](#2-direktori-public)
   - [3. Direktori Frontend (src)](#3-direktori-frontend-src)
   - [4. Modul Fitur (src/features)](#4-modul-fitur-srcfeatures)
   - [5. Komponen & State Bersama (src/shared)](#5-komponen--state-bersama-srcshared)
   - [6. Backend Go (backend/)](#6-backend-go-backend)
9. [Spesifikasi API Backend](#-spesifikasi-api-backend)
10. [Panduan Instalasi & Menjalankan Proyek](#-panduan-instalasi--menjalankan-proyek)

---

## 🏢 Tentang Proyek

**Adiprima - One** adalah platform dashboard dan analitik inventaris pergudangan modern yang dikembangkan khusus untuk **PT Adiprima Suraprinta**. Platform ini menyediakan visibilitas menyeluruh (*end-to-end visibility*) terhadap arus pergerakan barang, posisi stok *real-time*, rekap mutasi harian, hingga analisis komparasi gramatur dan ukuran untuk berbagai kategori produk kertas dan bahan manufaktur.

Sistem ini memadukan **Frontend berbasis React 19 + Vite** dengan antarmuka dinamis berkecepatan tinggi, serta **Backend berbasis Go (Golang) + Microsoft SQL Server** yang dilengkapi dengan mekanisme *In-Memory Caching* dan *Background Cache Pre-Warmer* untuk memastikan *response time* data di bawah 10 milidetik.

---

## ✨ Fitur Unggulan

1. **Dashboard Eksekutif Terpadu (*Overview*)**
   - KPI ringkasan total stok Finished Goods (*Roll + Sheeter*), mutasi masuk (*In*), mutasi keluar (*Out*), dan estimasi bahan baku.
   - Grafik komposisi stok dan dinamika pergerakan barang secara visual.
   - Tabel transaksi mutasi terkini yang langsung tersinkronisasi dari database operasional.
2. **Modul Finished Goods (FG Roll & FG Sheeter)**
   - Monitoring stok harian (*daily stock*), pergerakan in/out, saldo awal, dan saldo akhir.
   - Filter granular: Kategori Kertas (*Newsprint, Book Paper, Packaging, dll.*), Gramatur (GSM), Diameter, dan Lebar.
   - Analisis produk retur, produk reject, dan ranking ukuran terlaris.
   - Pivot table matriks gramatur vs ukuran untuk analisa cepat bagian logistik & PPIC.
3. **Modul Kategori Bahan Inventaris (Tipe B, K, R, P, A, S)**
   - Mendukung pemantauan Bahan Baku (*Raw Material* - Tipe B), Bahan Kimia (*Chemical* - Tipe K), Bahan Bakar (*Fuel* - Tipe R), Material Finishing (Tipe P), Material Umum (Tipe A), dan Suku Cadang (*Spareparts* - Tipe S).
   - Pengelompokan cerdas (*grouping*) berdasarkan standar kategori resmi perusahaan dengan toleransi perbedaan spasi dan huruf kapital.
4. **Fleksibilitas Analitik Ala Looker Studio (*Switchable Chart Type*)**
   - Setiap grafik dapat diubah tipe visualisasinya secara instan tanpa memuat ulang data: *Stacked Bar, Grouped Bar, Line, Smooth Line, Area, Stacked Area, Combo (Bar+Line), Donut, Horizontal Bar, hingga Ranking Table*.
5. **Kontrol Rentang Tanggal Dinamis (*Dynamic Date Range*)**
   - Perhitungan otomatis rentang tanggal default:
     - Jika hari ini tanggal 1: Otomatis membaca tanggal 1 s/d akhir bulan sebelumnya.
     - Jika selain tanggal 1: Otomatis membaca tanggal 1 bulan berjalan s/d kemarin (H-1).
   - Dilengkapi *Preset Cepat*: Hari ini, Kemarin, 7 Hari Terakhir, 30 Hari Terakhir, Bulan Ini, Bulan Lalu, Tahun Berjalan, dsb.
   - **Target Filter**: Kemampuan membatasi efek filter hanya ke grafik tertentu atau ke seluruh halaman (*All*).
6. **Mode Presentasi Layar Penuh (*Presentation Mode*)**
   - Tampilan khusus ruang rapat (*meeting room*) dengan rasio *Fit-to-Screen* otomatis berbasis `ResizeObserver`.
   - Menghilangkan *scrolling* ganda dan memaksimalkan keterbacaan data proyektor.
7. **Tema Gelap & Terang (*Dark & Light Mode*)**
   - Tampilan modern dengan dukungan tema terang dan gelap berstandar palet warna industri (*Midnight Slate* dan *Clean Enterprise*).
8. **Ekspor Data Mandiri**
   - Ekspor tabel data dan pivot ke format **CSV / Excel** untuk keperluan audit dan laporan offline.

---

## 🧭 Membaca Project Ini

Topik ini ditujukan bagi pengembang (*developer*), arsitek perangkat lunak, maupun tim pemelihara sistem untuk memahami bagaimana seluruh komponen dalam proyek ini saling terhubung, bagaimana aliran data mengalir dari database hingga ke piksel antarmuka browser, serta di mana Anda harus mulai membaca saat ingin menelusuri atau memodifikasi kode.

---

### 1. 💡 Mental Model & Filosofi Arsitektur

Proyek **Adiprima - One** dirancang dengan prinsip **kemitraan simbiotik** antara antarmuka visual dinamis dan mesin komputasi analitik berkinerja tinggi:

```
┌────────────────────────────────────────────────────────────────────────┐
│                      FRONTEND LAYER (React 19 + Vite)                  │
│   src/features/ (Domain Pages & Services) + src/shared/ (UI & Context) │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTP Fetch via Vite Proxy (:8080)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        BACKEND LAYER (Go + Chi)                        │
│   middleware/ ➔ routes/ ➔ service/ (RAM Cache) ➔ repository/           │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ SQL Server Connection Pool
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                   DATABASE LAYER (Microsoft SQL Server)                │
│       Stored Procedures: P_StockBarang, P_InventoryFG_Roll/Sheeter      │
│       User Table: adi_persons.dbo.karyawan                       │
└────────────────────────────────────────────────────────────────────────┘
```

1. **Frontend mengelola interaktivitas & estetika**: Tidak melakukan agregasi data SQL yang berat di client, melainkan berfokus pada render visual Recharts, filter tanggal interaktif, pagination tabel dinamis, dan Looker-Studio-style chart switching.
2. **Backend menangani komputasi analitik, konkurensi & keamanan**: Mengorkestrasi stored procedure warisan (*legacy stored procedures*), menerapkan *SingleFlight pattern* (mencegah duplikasi query berat), *In-Memory RAM Cache* (< 10 ms respons), dan isolasi *Mutex* untuk tabel sementara SQL Server.

---

### 2. 🎨 Cara Membaca Frontend (`src/`)

Frontend mengadopsi pola **Feature-Driven Design** yang memisahkan kode berdasarkan modul bisnis perusahaan:

#### A. Layer Modul Bisnis (`src/features/`)
Setiap fitur diisolasi dalam foldernya masing-masing:
- **`features/auth/`**: Menangani gerbang masuk aplikasi.
  - `pages/LoginPage.jsx`: UI kartu login glassmorphism, validasi form, dan handling error autentikasi.
  - `services/authService.js`: Pemanggilan HTTP POST `/api/v1/auth/login`.
- **`features/dashboard/`**: Menangani halaman ringkasan eksekutif (*Executive Overview*).
  - `pages/DashboardPage.jsx`: Kartu KPI tonase total, perbandingan In vs Out, pie komposisi FG, dan log aktivitas mutasi terkini.
  - `services/dashboardService.js`: Pemanggilan HTTP GET `/api/v1/dashboard-summary`.
- **`features/fg-roll/`**: Menangani analitik gulungan kertas jadi (*Finished Goods Roll*).
  - `pages/FGRollPage.jsx`: Filter diameter/lebar/GSM, time-series harian, ranking ukuran, dan matrix pivot table.
- **`features/fg-sheeter/`**: Menangani analitik kertas lembaran (*Finished Goods Sheeter*).
  - `pages/FGSheeterPage.jsx`: Filter dimensi kertas lembaran, pergerakan palet/pack/kg, dan komposisi ukuran.
- **`features/stock/`**: Menangani seluruh kategori inventaris bahan operasional pabrik.
  - `pages/StockBarangPage.jsx`: Template dinamis (*foundation component*) berkemampuan tinggi untuk membaca tipe `B`, `K`, `R`, `P`, `A`, `S`.
  - Halaman spesifik tipe: `RawMaterialPage.jsx` (B), `ChemicalPage.jsx` (K), `FuelPage.jsx` (R), `FinishingMaterialPage.jsx` (P), `GeneralMaterialPage.jsx` (A), `SparepartsPage.jsx` (S).

#### B. Layer Elemen Bersama (`src/shared/`)
Tempat komponen dan konfigurasi yang dipakai lintas fitur:
- **`shared/context/`**: State manajemen global aplikasi:
  - `AuthContext.jsx`: Informasi sesi user login, token, auto-logout 30 menit inactivity, dan otorisasi role akun administrator.
  - `DateRangeContext.jsx`: Sumber kebenaran tanggal aktif (`startDate`, `endDate`), preset waktu cepat, dan target filter.
  - `ChartTypeContext.jsx`: Registrasi slot grafik dan mekanisme ganti tipe Recharts secara live.
  - `PresentationContext.jsx`: Mode layar penuh (*fit-to-screen*) untuk proyektor ruang rapat.
  - `ThemeContext.jsx`: State tema gelap (*Midnight Slate*) dan terang (*Clean Enterprise*).
- **`shared/components/`**: Komponen visual murni seperti `Sidebar`, `Topbar`, `DateRangePicker`, `DataTable`, `SwitchableChart`, dan `MaintenanceState`.
- **`shared/data/groupingConfig.js`**: Master kategorisasi material resmi perusahaan yang toleran terhadap variasi penulisan spasi/kapital.

#### 🔄 Alur Data di Frontend:
```
1. User berinteraksi (misal: ubah rentang tanggal di Topbar)
        │
2. DateRangeContext memperbarui `startDate` & `endDate` secara reaktif
        │
3. Page (misal: FGRollPage / DashboardPage) mendeteksi perubahan tanggal melalui useEffect
        │
4. Service memanggil endpoint Backend Go (dengan AbortController untuk auto-cancel request usang)
        │
5. State lokal diperbarui ➔ SwitchableChart dan DataTable me-render ulang data baru secara instan
```

---

### 3. ⚙️ Cara Membaca Backend (`backend/`)

Backend mengadopsi pola **Clean Layered Architecture (3-Tier + Config & Middleware)** dengan alur satu arah yang tegas (*Unidirectional Flow*):

```
HTTP Request ➔ [middleware] ➔ [routes] ➔ [service] ➔ [repository] ➔ Database
HTTP Response  [middleware]  [routes]  [service]  (RAM Cache)  [repository]
```

#### A. Layer Konfigurasi (`config/`)
- `env.go`: Membaca variabel environment dari file `.env` dengan fallback default.
- `config.go`: Menampung struct konfigurasi aplikasi (Port, Host DB, Port DB, User, Pass, JWT Secret).
- `database.go`: Inisialisasi pool koneksi SQL Server menggunakan driver `denisenkom/go-mssqldb` dengan tuning `SetMaxOpenConns(50)` dan `SetMaxIdleConns(25)`.
- `token.go`: Fungsi pembuatan dan validasi token JWT berbasis `HMAC-SHA256` tanpa dependensi eksternal berat.
- `logger.go`: Logger terstruktur dengan prefix warna dan metadata untuk pemantauan server.

#### B. Layer Middleware (`middleware/`)
- `corsMiddleware.go`: Mengaktifkan CORS dan Gzip compression level 5 (memangkas transfer payload JSON hingga 85-90%).
- `authMiddleware.go`: Memvalidasi token JWT pada header `Authorization: Bearer <token>` dan menyuntikkan data user ke dalam `r.Context()`.
- `roleMiddleware.go`: Menjamin hanya user dengan departemen tertentu (seperti `PPIC`) yang dapat mengakses rute API internal.

#### C. Layer Domain Model (`model/`)
- Kontrak data dan struct murni tanpa logika bisnis:
  - `user.go`: Entitas User, `LoginRequest`, `LoginResponse`, dan `UserData`.
  - `stock.go`: Struct mutasi transaksi stok, map tipe material yang diizinkan (`AllowedStockTypes`), dan `StockResult`.
  - `fgRoll.go`: Struct data Finished Goods Roll yang meng-override `MarshalJSON()` untuk memancarkan primitive flat JSON hemat memori.
  - `fgSheeter.go`: Struct data Finished Goods Sheeter dengan flat JSON serialization.
  - `dashboard.go`: Struct data kartu KPI ringkasan eksekutif dan riwayat transaksi mutasi terkini.
  - `metaInfo.go`: Standardisasi format respon JSON (`ApiResponse`, `MetaInfo`, `DateOnly`).

#### D. Layer Data Access (`repository/`)
- Berisi kode yang berinteraksi langsung dengan Microsoft SQL Server:
  - `userRepo.go`: Query terparameterisasi (kebal SQL Injection) ke `adi_persons.dbo.karyawan`.
  - `stockRepo.go`: Mengeksekusi stored procedure `dbo.P_StockBarang` dengan parameter `@@Display = 'Web'`. Dilengkapi pengaman **`spStockBarangMutex`** untuk mencegah tabrakan tabel sementara `##Item` antar request, serta penanganan **Dual Result Set** khusus untuk Tipe K (Chemical).
  - `fgRollRepo.go`: Mengeksekusi stored procedure `dbo.P_InventoryFG_Roll`.
  - `fgSheeterRepo.go`: Mengeksekusi stored procedure `dbo.P_InventoryFG_Sheeter`.

#### E. Layer Logika Bisnis (`service/`)
- Jantung pemrosesan data, kalkulasi analitik, dan akselerasi performa:
  - `authService.go`: Memverifikasi kecocokan kredensial dan memberlakukan aturan bisnis: **hanya personil berstatus departemen PPIC yang lolos login**.
  - `stockService.go`: Mengelola in-memory RAM cache dengan TTL 30 menit dan *SingleFlight pattern* (jika 10 user membuka halaman bersamaan, query SQL Server hanya dijalankan 1 kali).
  - `fgRollService.go`: Menyaring data berdasarkan parameter produk, PM, gramatur, serta menghitung time-series harian dan matriks pivot.
  - `fgSheeterService.go`: Menghitung agregasi stok per palet, pack, dan kg.
  - `dashboardService.go`: Menggabungkan ringkasan Roll, Sheeter, dan Raw Material secara paralel (`sync.WaitGroup`), serta menjalankan **`StartCacheWarmer`** (goroutine otomatis yang memperbarui cache default setiap 5 menit agar pengguna selalu menerima respons < 10 ms).

#### F. Layer Transport Routing (`routes/`)
- Menerjemahkan request HTTP menjadi pemanggilan service dan mengembalikan respon JSON:
  - `auth.go`: Endpoint `/api/v1/auth/login`.
  - `stock.go`: Endpoint `/api/stock/{type}` dan `/api/v1/stock/{type}`.
  - `fgRoll.go`: Endpoint `/api/v1/fg-roll`, `/summary`, `/charts`, `/table`.
  - `fgSheeter.go`: Endpoint `/api/v1/fg-sheeter`.
  - `dashboard.go`: Endpoint `/api/v1/dashboard-summary`.
  - `route.go`: Titik integrasi seluruh rute, health check (`/health`), robots.txt, dan manual cache invalidation (`/api/v1/cache/clear`).

#### G. Entry Point (`main.go`)
- Mengorkestrasi *Dependency Injection*:
  ```go
  Config ➔ DB Pool ➔ Repository ➔ Service ➔ Cache Warmer ➔ Router ➔ ListenAndServe(":8080")
  ```

---

### 4. 🚀 Alur End-to-End Komunikasi (Contoh Nyata)

#### Skenario 1: Alur Autentikasi Login Pengguna
```
1. User mengetikkan NomorID & Password di LoginPage.jsx
2. LoginPage memanggil loginUser() di src/features/auth/services/authService.js
3. Request dikirim: POST /api/v1/auth/login
4. routes/auth.go menerima request ➔ memvalidasi JSON payload
5. service/authService.go memanggil repository/userRepo.go
6. userRepo mengeksekusi query SELECT ke adi_persons.dbo.karyawan
7. Jika akun tidak ada ➔ Return HTTP 401 Unauthorized
8. Jika akun ditemukan tapi departemen != 'PPIC' ➔ Return HTTP 403 Forbidden
9. Jika departemen == 'PPIC' ➔ Terbitkan token JWT via config/token.go ➔ Return HTTP 200 OK
10. Frontend AuthContext menyimpan profil user di localStorage dan mengarahkan ke Dashboard
```

#### Skenario 2: Alur Menampilkan Data Stok Inventaris
```
1. Pengguna membuka halaman Finished Goods Roll (FGRollPage.jsx)
2. Frontend mengirim GET /api/v1/fg-roll?dari_tanggal=...&sampai_tanggal=...
3. Request ditangkap oleh routes/fgRoll.go
4. routes meneruskan ke service/fgRollService.go
5. fgRollService memeriksa In-Memory RAM Cache (pkg/cache):
   ├── KONDISI A (Cache HIT - 95% kasus):
   │   └── Data langsung dikembalikan dari RAM dalam waktu < 10 ms (X-Cache: HIT)
   │
   └── KONDISI B (Cache MISS - saat rentang tanggal kustom):
       ├── SingleFlight mengunci request agar query serupa berikutnya menunggu
       ├── repository/fgRollRepo.go mengeksekusi Stored Procedure P_InventoryFG_Roll di SQL Server
       ├── Hasil disimpan ke RAM Cache dengan TTL 45 menit
       └── Data dikompresi dengan Gzip dan dikirim ke browser (X-Cache: MISS)
6. Frontend menerima data ➔ me-render chart tren harian dan tabel mutasi
```

---

### 5. 🗺️ Navigasi Cepat Pengembang (Where to Start?)

| Tujuan Perubahan                                       | Mulai Membaca / Mengedit File                                                     |
| ------------------------------------------------------ | --------------------------------------------------------------------------------- |
| **Mengubah Tampilan / Desain Halaman**                 | `src/features/<nama-fitur>/pages/`                                                |
| **Menambah / Memodifikasi Komponen UI Global**         | `src/shared/components/`                                                          |
| **Mengubah Logika Rentang Tanggal / Filter**           | `src/shared/context/DateRangeContext.jsx`                                         |
| **Mengubah Kategori Master Bahan / Grouping**          | `src/shared/data/groupingConfig.js`                                               |
| **Menambah / Mengubah Aturan Bisnis atau Perhitungan** | `backend/service/`                                                                |
| **Menambah Endpoint API Baru**                         | `backend/model/` ➔ `backend/repository/` ➔ `backend/service/` ➔ `backend/routes/` |
| **Mengubah Query atau Parameter Stored Procedure**     | `backend/repository/`                                                             |
| **Mengubah Kredensial Database atau Port Server**      | `backend/.env.example` & `backend/config/`                                        |
| **Menambah Middleware / Pengaman Akses**               | `backend/middleware/`                                                             |

---

## 🛠 Arsitektur & Teknologi

### Frontend
- **Framework & Core**: [React 19](https://react.dev/) + [Vite 8](https://vitejs.dev/)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/) (`@tailwindcss/vite`) + Modern Vanilla CSS Variables
- **Icons**: [Lucide React](https://lucide.dev/)
- **Visualisasi Grafik**: [Recharts v3](https://recharts.org/)
- **Linter**: Oxlint (High-performance Rust-based linter)

### Backend
- **Bahasa**: [Go (Golang) 1.21+](https://go.dev/)
- **HTTP Routing**: [Chi Router v5](https://github.com/go-chi/chi)
- **Database Driver**: `github.com/denisenkom/go-mssqldb` & `github.com/jmoiron/sqlx`
- **Database**: Microsoft SQL Server (Koneksi ke database operasional `adi_persons`, `adi_dashboard`, dll.)
- **Performa & Optimasi**:
  - *Connection Pooling*: `SetMaxOpenConns(50)`, `SetMaxIdleConns(25)`.
  - *Gzip Compression Level 5*: Menghemat penggunaan bandwidth hingga 85-90%.
  - *Thread-safe In-Memory Cache with TTL*: Mencegah query berulang ke SQL Server.
  - *Auto Cache Warmer*: Background routine memperbarui query berat setiap 5 menit agar pengguna selalu menerima respons instan (< 10 ms).
  - *SingleFlight Pattern*: Menghindari fenomena *cache stampede* saat banyak pengguna mengakses bersamaan.

---

## 🔐 Sistem Hak Akses (Role & Otorisasi)

Aplikasi menerapkan sistem otentikasi ketat untuk menjaga keamanan data inventaris manufaktur.

### 1. Hak Akses Administrator Sistem (Super Admin)
Disediakan akun khusus Administrator sistem untuk keperluan audit dan pemeliharaan:
- **Hak Akses Penuh**: Seluruh modul di sidebar aktif dan terbuka (tidak terkunci).
- **Bypass Mode Pemeliharaan**: Modul berstatus pemeliharaan tetap dapat diakses secara normal.
- Kartu KPI ringkasan terbuka penuh tanpa badge pemeliharaan.

> [!NOTE]
> File konfigurasi kredensial rahasia (`.env`) dan kata sandi akun tidak dicantumkan di dalam dokumentasi publik demi menjaga keamanan sistem (*Security Best Practices*). Hubungi Administrator / Tim IT untuk kredensial akses resmi.

### 2. Hak Akses Personil Operasional (PPIC)
- Menggunakan Nomor ID dan Password resmi yang terdaftar dengan hak akses departemen PPIC.
- Sistem backend secara otomatis memeriksa departemen karyawan: **Hanya personil dengan Kode Departemen `PPIC` yang diizinkan masuk**.
- Karyawan non-PPIC akan ditolak secara otomatis demi kepatuhan SOP akses internal.

---

## 🚧 Mode Maintenance & Kunci Keamanan

Untuk modul-modul inventaris yang masih dalam tahap integrasi data lebih lanjut, diterapkan pengaman antarmuka (*UI Safety Guard*):

| Modul / Halaman                 | Status User Biasa                  | Status Super Admin    |
| ------------------------------- | ---------------------------------- | --------------------- |
| **Dashboard Overview**          | ✅ **Aktif & Terbuka**              | ✅ **Aktif & Terbuka** |
| **FG Roll (Finished Goods)**    | ✅ **Aktif & Terbuka**              | ✅ **Aktif & Terbuka** |
| **FG Sheeter (Finished Goods)** | ✅ **Aktif & Terbuka**              | ✅ **Aktif & Terbuka** |
| **Raw Material (Tipe B)**       | 🔒 **Terkunci (Maintenance Popup)** | ✅ **Aktif & Terbuka** |
| **Chemical (Tipe K)**           | 🔒 **Terkunci (Maintenance Popup)** | ✅ **Aktif & Terbuka** |
| **Fuel (Tipe R)**               | 🔒 **Terkunci (Maintenance Popup)** | ✅ **Aktif & Terbuka** |
| **Finishing Material (Tipe P)** | 🔒 **Terkunci (Maintenance Popup)** | ✅ **Aktif & Terbuka** |
| **General Material (Tipe A)**   | 🔒 **Terkunci (Maintenance Popup)** | ✅ **Aktif & Terbuka** |
| **Spareparts (Tipe S)**         | 🔒 **Terkunci (Maintenance Popup)** | ✅ **Aktif & Terbuka** |

### Perilaku Saat Modul Terkunci:
1. Item di sidebar tetap terlihat (tidak disembunyikan agar struktur menu tetap rapi).
2. Tampilan item sedikit diredupkan (`opacity-40`) dan kursor berubah menjadi `not-allowed`.
3. Terdapat ikon gembok kecil berwarna amber (🔒).
4. Saat kursor diarahkan ke menu terkunci (*hover*), muncul kartu popup melayang: **"Under Maintenance - Halaman ini sedang dalam pemeliharaan."**
5. Pada Dashboard Overview, kartu ringkasan KPI *Raw Material* dilapisi pita penanda maintenance bagi pengguna umum.

---

## 📂 Struktur Direktori Lengkap

```text
dashboard/
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
├── README.md
├── vite.config.js
├── public/
│   ├── .htaccess
│   ├── favicon.svg
│   └── logo.webp
├── backend/
│   ├── .env.example
│   ├── go.mod
│   ├── go.sum
│   ├── main.go
│   ├── config/
│   │   ├── config.go
│   │   ├── database.go
│   │   ├── env.go
│   │   ├── logger.go
│   │   └── token.go
│   ├── middleware/
│   │   ├── authMiddleware.go
│   │   ├── corsMiddleware.go
│   │   └── roleMiddleware.go
│   ├── model/
│   │   ├── dashboard.go
│   │   ├── fgRoll.go
│   │   ├── fgSheeter.go
│   │   ├── metaInfo.go
│   │   ├── stock.go
│   │   └── user.go
│   ├── pkg/
│   │   └── cache/
│   │       └── cache.go
│   ├── repository/
│   │   ├── fgRollRepo.go
│   │   ├── fgSheeterRepo.go
│   │   ├── stockRepo.go
│   │   └── userRepo.go
│   ├── routes/
│   │   ├── auth.go
│   │   ├── auth_test.go
│   │   ├── dashboard.go
│   │   ├── fgRoll.go
│   │   ├── fgSheeter.go
│   │   ├── route.go
│   │   └── stock.go
│   └── service/
│       ├── authService.go
│       ├── authService_test.go
│       ├── dashboardService.go
│       ├── fgRollService.go
│       ├── fgSheeterService.go
│       ├── stockService.go
│       └── userService.go
└── src/
    ├── App.jsx
    ├── index.css
    ├── main.jsx
    ├── assets/
    │   └── login-bg.webp
    ├── features/
    │   ├── auth/
    │   │   ├── pages/
    │   │   │   └── LoginPage.jsx
    │   │   └── services/
    │   │       └── authService.js
    │   ├── dashboard/
    │   │   ├── pages/
    │   │   │   └── DashboardPage.jsx
    │   │   └── services/
    │   │       └── dashboardService.js
    │   ├── fg-roll/
    │   │   └── pages/
    │   │       └── FGRollPage.jsx
    │   ├── fg-sheeter/
    │   │   └── pages/
    │   │       └── FGSheeterPage.jsx
    │   └── stock/
    │       └── pages/
    │           ├── ChemicalPage.jsx
    │           ├── FinishingMaterialPage.jsx
    │           ├── FuelPage.jsx
    │           ├── GeneralMaterialPage.jsx
    │           ├── RawMaterialPage.jsx
    │           ├── SparepartsPage.jsx
    │           └── StockBarangPage.jsx
    └── shared/
        ├── components/
        │   ├── DateRangePicker.jsx
        │   ├── GroupFilter.jsx
        │   ├── LazyImage.jsx
        │   ├── MaintenanceState.jsx
        │   ├── PageLayout.jsx
        │   ├── PresentTopbar.jsx
        │   ├── SEO.jsx
        │   ├── Sidebar.jsx
        │   ├── SwitchableChart.jsx
        │   ├── Topbar.jsx
        │   ├── TopbarKebabMenu.jsx
        │   └── charts/
        │       ├── ChartCard.jsx
        │       ├── chartUtils.js
        │       └── DataTable.jsx
        ├── context/
        │   ├── AuthContext.jsx
        │   ├── ChartTypeContext.jsx
        │   ├── DateRangeContext.jsx
        │   ├── PresentationContext.jsx
        │   └── ThemeContext.jsx
        └── data/
            └── groupingConfig.js
```

---

## 📖 Dokumentasi Lengkap Setiap File

Berikut adalah penjelasan menyeluruh tentang isi dan fungsi dari setiap file yang ada di dalam proyek ini:

### 1. File Root Proyek

#### `package.json`
- **Isi**: Definisi metadata aplikasi, script npm (`dev`, `build`, `lint`, `preview`), serta daftar pustaka dependensi (React 19, Recharts, Tailwind CSS v4, Lucide React, Oxlint).
- **Fungsi**: Titik pusat konfigurasi dependensi dan eksekusi build/development frontend.

#### `vite.config.js`
- **Isi**: Konfigurasi bundler Vite dengan plugin `@vitejs/plugin-react` dan `@tailwindcss/vite`. Dilengkapi konfigurasi proxy jaringan `/api` ke backend Go.
- **Fungsi**: Memungkinkan frontend melakukan panggilan API secara mulus tanpa terkendala isu CORS (*Cross-Origin Resource Sharing*) saat tahap pengembangan.

#### `index.html`
- **Isi**: Struktur HTML dasar tempat mounting aplikasi React (`<div id="root">`), penentuan favicon (`/favicon.svg`), dan metadata viewport perangkat mobile.
- **Fungsi**: Entry point halaman web statis yang disajikan oleh browser.

#### `.gitignore`
- **Isi**: Daftar direktori dan file yang tidak disertakan ke repositori Git (seperti `node_modules/`, `dist/`, `.env`, binary `.exe`, file log, dsb.).
- **Fungsi**: Menjaga kebersihan repositori dari file artefak kompilasi dan data rahasia.

---

### 2. Direktori Public

#### `public/logo.webp`
- **Isi**: File gambar logo resmi PT Adiprima Suraprinta.
- **Fungsi**: Ditampilkan pada header sidebar, kartu login, dan header mode presentasi sebagai identitas resmi perusahaan.

#### `public/favicon.svg`
- **Isi**: Ikon vektor grafis berformat SVG.
- **Fungsi**: Ikon tab browser yang merepresentasikan identitas brand Adiprima.

#### `public/.htaccess`
- **Isi**: Konfigurasi rewrite rules server web Apache untuk mendukung Single Page Application (SPA).
- **Fungsi**: Mengarahkan seluruh rute browser kembali ke `index.html` agar tidak terjadi error 404 saat pengguna melakukan refresh halaman pada server produksi.

---

### 3. Direktori Frontend (`src/`)

#### `src/main.jsx`
- **Isi**: Kode JavaScript untuk inisialisasi React DOM root (`createRoot`) menggunakan `React.StrictMode` dan me-render komponen utama `<App />`.
- **Fungsi**: Titik awal eksekusi kode program React di browser.

#### `src/App.jsx`
- **Isi**: Komponen root aplikasi yang membungkus seluruh Provider konteks (`AuthProvider`, `ThemeProvider`, `DateRangeProvider`, `ChartTypeProvider`, `PresentationProvider`). Mengatur navigasi halaman utama, rendering kondisional `LoginPage` jika belum login, rendering `Sidebar`, `Topbar`, serta pembungkus skala `PresentationScaleWrapper` untuk mode presentasi.
- **Fungsi**: Pengatur alur utama (*orchestrator*) layout, proteksi autentikasi, dan routing halaman aplikasi.

#### `src/index.css`
- **Isi**: Konfigurasi Tailwind CSS v4 (`@import "tailwindcss";`), custom color tokens (`--color-brand-blue`, `--color-brand-green`, dll.), font Inter dari Google Fonts, custom scrollbar styling, dan utility keyframe animasi (`animate-fade-in`).
- **Fungsi**: Dasar desain visual (*Design System Tokens*) dan styling global di seluruh antarmuka web.

#### `src/assets/login-bg.webp`
- **Isi**: Aset grafis berformat WebP beresolusi tinggi bertema gudang dan logistik modern.
- **Fungsi**: Gambar latar belakang estetik dengan efek blur dan overlay gelap pada halaman login.

---

### 4. Modul Fitur (`src/features/`)

#### `src/features/auth/`
- **`pages/LoginPage.jsx`**: Antarmuka login dengan kartu *glassmorphism*, form input Nomor ID & Password dengan fitur lihat password, alert penanganan error, dan integrasi pemanggilan fungsi `login` dari `AuthContext`.
- **`services/authService.js`**: Service HTTP untuk mengirimkan request login ke `/api/v1/auth/login`.

#### `src/features/dashboard/`
- **`pages/DashboardPage.jsx`**: Halaman utama ringkasan eksekutif berisi 6 Kartu KPI, grafik mutasi masuk vs keluar, grafik pie komposisi stok FG Roll vs Sheeter, dan tabel aktivitas mutasi terkini.
- **`services/dashboardService.js`**: Service HTTP pengambil ringkasan metrik dashboard melalui endpoint `/api/v1/dashboard-summary`.

#### `src/features/fg-roll/`
- **`pages/FGRollPage.jsx`**: Halaman analitik khusus **Finished Goods Roll** dengan filter produk, gramatur, diameter, ranking ukuran, pivot matrix, dan rincian transaksi mutasi roll.

#### `src/features/fg-sheeter/`
- **`pages/FGSheeterPage.jsx`**: Halaman analitik khusus **Finished Goods Sheeter** dengan pemantauan stok lembaran (palet, pack, kg), matriks ukuran lembaran, dan rincian transaksi sheeter.

#### `src/features/stock/`
- **`pages/StockBarangPage.jsx`**: Komponen halaman generik berkinerja tinggi untuk menampilkan stok barang per tipe database (`B`, `K`, `R`, `P`, `A`, `S`).
- **Halaman Modul Spesifik**:
  - `RawMaterialPage.jsx` (Tipe B - Bahan Baku Kertas).
  - `ChemicalPage.jsx` (Tipe K - Bahan Kimia Produksi).
  - `FuelPage.jsx` (Tipe R - Bahan Bakar Boiler/Operasional).
  - `FinishingMaterialPage.jsx` (Tipe P - Perlengkapan Kemasan/Finishing).
  - `GeneralMaterialPage.jsx` (Tipe A - Material & Perlengkapan Umum).
  - `SparepartsPage.jsx` (Tipe S - Suku Cadang Mesin Manufaktur).

---

### 5. Komponen & State Bersama (`src/shared/`)

#### Context Global (`src/shared/context/`)
- **`AuthContext.jsx`**: State sesi login pengguna, token, listener auto-logout 30 menit tidak ada aktivitas, sinkronisasi status login lintas tab, dan otorisasi role akun administrator.
- **`DateRangeContext.jsx`**: Sumber kebenaran tanggal aktif (`startDate`, `endDate`), preset waktu cepat, dan target filter (grafik tertentu vs seluruh halaman).
- **`ChartTypeContext.jsx`**: Registrasi slot grafik dan mekanisme switch tipe Recharts (Bar, Line, Area, Donut, dsb.) langsung via menu kebab Topbar.
- **`PresentationContext.jsx`**: State dan toggle mode presentasi layar penuh (*fit-to-screen*) untuk meeting proyektor.
- **`ThemeContext.jsx`**: Manajemen tema gelap (*Midnight Slate*) dan terang (*Clean Enterprise*).

#### Komponen UI & Layout (`src/shared/components/`)
- **`Sidebar.jsx`**: Navigasi vertikal kiri dengan proteksi role dan visual badge/popup *Under Maintenance*.
- **`Topbar.jsx`** & **`PresentTopbar.jsx`**: Bilah navigasi atas mode standar dan mode presentasi.
- **`TopbarKebabMenu.jsx`**: Menu dropdown preferensi pengguna (profil, ganti tipe chart, tema, logout).
- **`DateRangePicker.jsx`**: Komponen pemilih tanggal dengan kalender interaktif dan preset rentang waktu cepat.
- **`GroupFilter.jsx`**: Dropdown multi-select penyaring data berdasarkan kategori master barang.
- **`PageLayout.jsx`**: Pembungkus layout konsisten (`PageWrapper`, `PageHeader`, `ChartGrid`).
- **`SwitchableChart.jsx`**: Adaptor grafik Recharts serbaguna yang membaca override tipe grafik dari `ChartTypeContext`.
- **`MaintenanceState.jsx`**: Komponen kartu visual dan popup saat modul berada dalam mode pemeliharaan.
- **`SEO.jsx`**: Komponen pengelola metadata tag HTML `<title>` dan `<meta description>`.
- **`LazyImage.jsx`**: Komponen gambar dengan loading placeholder untuk performa optimal.

#### Visualisasi Data (`src/shared/components/charts/`)
- **`ChartCard.jsx`**: Wadah kartu grafik dengan styling border adaptif dan tombol fullscreen.
- **`DataTable.jsx`**: Tabel data canggih dengan pencarian instan, sorting multi-kolom, pagination, dan ekspor ke CSV/Excel.
- **`chartUtils.js`**: Standardisasi palet warna, kalkulasi format angka desimal/rupiah, dan agregasi data Recharts.

#### Master Data (`src/shared/data/`)
- **`groupingConfig.js`**: Single Source of Truth kategori master resmi perusahaan (*RAW_MATERIAL_GROUPS*, *CHEMICAL_GROUPS*, *FUEL_GROUPS*, *FINISHING_MATERIAL_GROUPS*).

---

### 6. Backend Go (`backend/`)

#### `backend/main.go`
- Titik masuk (*entry point*) server backend yang menginisialisasi dependency injection: membaca konfigurasi `.env`, membuka connection pool SQL Server, menginisialisasi in-memory cache, repository, service, router, dan menjalankan background Cache Warmer routine.

#### `backend/config/`
- **`config.go`**: Struct `Config` penampung variabel konfigurasi aplikasi.
- **`env.go`**: Loader variabel lingkungan dari `.env` dengan fallback ke environment OS.
- **`database.go`**: Inisialisasi pool koneksi SQL Server dengan parameter connection pooling (`SetMaxOpenConns`, `SetMaxIdleConns`).
- **`token.go`**: Generator & validator token JWT berbasis `HMAC-SHA256`.
- **`logger.go`**: Sistem pencatatan log terstruktur (`[INFO]`, `[WARN]`, `[ERROR]`).

#### `backend/middleware/`
- **`authMiddleware.go`**: Middleware verifikasi Bearer token JWT pada header `Authorization`.
- **`roleMiddleware.go`**: Middleware otorisasi akses khusus karyawan departemen PPIC.
- **`corsMiddleware.go`**: Middleware CORS dan kompresi Gzip level 5.

#### `backend/model/`
- **`user.go`**: Definisi tipe data User, `LoginRequest`, dan `LoginResponse`.
- **`stock.go`**: Definisi tipe data mutasi stok barang dan mapping tipe kategori inventaris.
- **`fgRoll.go`**: Model data Finished Goods Roll dengan custom `MarshalJSON()` flat primitive.
- **`fgSheeter.go`**: Model data Finished Goods Sheeter dengan flat JSON serialization.
- **`dashboard.go`**: Model data ringkasan KPI dan log aktivitas mutasi terkini.
- **`metaInfo.go`**: Format standar respon API (`ApiResponse`, `MetaInfo`, `DateOnly`).

#### `backend/repository/`
- **`userRepo.go`**: Query SQL verifikasi kredensial ke `adi_persons.dbo.karyawan`.
- **`stockRepo.go`**: Eksekusi Stored Procedure `dbo.P_StockBarang` dengan pengaman konkurensi mutex `spStockBarangMutex` dan penanganan dual result set Chemical.
- **`fgRollRepo.go`**: Eksekusi Stored Procedure `dbo.P_InventoryFG_Roll`.
- **`fgSheeterRepo.go`**: Eksekusi Stored Procedure `dbo.P_InventoryFG_Sheeter`.

#### `backend/service/`
- **`authService.go`**: Logika bisnis login, pembatasan ketat departemen PPIC, dan penerbitan token JWT.
- **`stockService.go`**: Logika pengambilan data stok dengan SingleFlight pattern dan RAM cache 30 menit.
- **`fgRollService.go`**: Logika filtering, agregasi summary, time-series chart, dan pivot matriks FG Roll.
- **`fgSheeterService.go`**: Logika kalkulasi mutasi dan agregasi Finished Goods Sheeter.
- **`dashboardService.go`**: Agregasi paralel metrik KPI overview serta background Cache Warmer routine.
- **`userService.go`**: Logika profil dan informasi identitas pengguna.

#### `backend/routes/`
- **`auth.go`**: Handler endpoint `/api/v1/auth/login`.
- **`stock.go`**: Handler endpoint `/api/stock/{type}` dan `/api/v1/stock/{type}`.
- **`fgRoll.go`**: Handler endpoint `/api/v1/fg-roll` (summary, charts, table).
- **`fgSheeter.go`**: Handler endpoint `/api/v1/fg-sheeter`.
- **`dashboard.go`**: Handler endpoint `/api/v1/dashboard-summary`.
- **`route.go`**: Penggabungan seluruh rute Chi Router, health check (`/health`), robots.txt, dan endpoint pembersihan cache (`/api/v1/cache/clear`).

#### `backend/pkg/cache/`
- **`cache.go`**: Implementasi *In-Memory Thread-Safe Key-Value Cache* menggunakan `sync.RWMutex` dengan TTL dan background goroutine cleanup.

---

## 🔌 Spesifikasi API Backend

Semua endpoint API disajikan melalui port `:8080` (di-proxy oleh Vite melalui `/api`):

| Metode | Endpoint                                                        | Deskripsi                                                  |
| ------ | --------------------------------------------------------------- | ---------------------------------------------------------- |
| `GET`  | `/health`                                                       | Health check status server                                 |
| `POST` | `/api/v1/auth/login`                                            | Login karyawan PPIC via database SQL Server                |
| `GET`  | `/api/v1/dashboard-summary?dari_tanggal=...&sampai_tanggal=...` | Data ringkasan KPI dan aktivitas terkini                   |
| `GET`  | `/api/v1/stock/{type}?dari_tanggal=...&sampai_tanggal=...`      | Data stok material per tipe (`B`, `K`, `R`, `P`, `A`, `S`) |
| `GET`  | `/api/v1/fg-roll?dari_tanggal=...&sampai_tanggal=...`           | Data lengkap Finished Goods Roll                           |
| `GET`  | `/api/v1/fg-roll/summary`                                       | Ringkasan metrik FG Roll                                   |
| `GET`  | `/api/v1/fg-roll/charts`                                        | Data time-series grafik FG Roll                            |
| `GET`  | `/api/v1/fg-roll/table`                                         | Data tabel rincian transaksi FG Roll                       |
| `GET`  | `/api/v1/fg-sheeter?dari_tanggal=...&sampai_tanggal=...`        | Data lengkap Finished Goods Sheeter                        |
| `POST` | `/api/v1/cache/clear`                                           | Invalidation / reset cache memory server                   |

---

## 🚀 Panduan Instalasi & Menjalankan Proyek

### Prasyarat Sistem
- **Node.js**: Versi 18.x atau lebih baru
- **Go**: Versi 1.21 atau lebih baru
- **Microsoft SQL Server**: Berisi database operasional Adiprima

---

### Langkah 1: Menjalankan Backend Go

1. Buka terminal dan arahkan ke folder `backend`:
   ```bash
   cd "backend"
   ```
2. Buat file `.env` dari template `.env.example` dan sesuaikan dengan konfigurasi database SQL Server lokal/internal Anda:
   ```bash
   cp .env.example .env
   ```
   Contoh konfigurasi environment pada `.env`:
   ```env
   DB_HOST=localhost # atau alamat IP host database server Anda
   DB_PORT=1433
   DB_USER=your_db_user
   DB_PASS=your_db_password
   DB_NAME=adi_dashboard
   PORT=8080
   JWT_SECRET=your_secret_key_here
   ```
3. Unduh dependensi Go:
   ```bash
   go mod tidy
   ```
4. Jalankan backend server:
   ```bash
   go run main.go
   ```
   *Server backend akan aktif di `http://localhost:8080`.*

---

### Langkah 2: Menjalankan Frontend React

1. Buka terminal baru pada folder root proyek (`dashboard`):
   ```bash
   npm install
   ```
2. Jalankan development server:
   ```bash
   npm run dev
   ```
3. Buka browser dan akses URL lokal yang ditampilkan (biasanya `http://localhost:5173`).

---

### Langkah 3: Login ke Dashboard

1. **Untuk Akses Administrator (Akses Penuh)**:
   - Masukkan Nomor ID dan Password akun administrator resmi Anda.
   - *Status: Membuka seluruh menu sidebar dan menonaktifkan status maintenance.*
2. **Untuk Akses Karyawan PPIC**:
   - Masukkan Nomor ID dan Password karyawan PPIC Anda yang telah terdaftar di database.
   - *Status: Mengakses modul Dashboard, FG Roll, dan FG Sheeter (modul lainnya berstatus maintenance).*

---

## 📄 Lisensi & Hak Cipta
Hak Cipta © 2026 **PT Adiprima Suraprinta**. Seluruh hak cipta dilindungi undang-undang. Sistem ini dikembangkan untuk kebutuhan internal manajemen pergudangan dan inventaris perusahaan.
