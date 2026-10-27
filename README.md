# 📦 Adiprima - One: Warehouse & Inventory Dashboard System
> **PT Adiprima Suraprinta — Executive & Operational Real-Time Inventory Analytics**

---

## 📑 Daftar Isi
1. [Tentang Proyek](#-tentang-proyek)
2. [Fitur Unggulan](#-fitur-unggulan)
3. [Arsitektur & Teknologi](#-arsitektur--teknologi)
4. [Kredensial & Sistem Hak Akses (Role)](#-kredensial--sistem-hak-akses-role)
5. [Mode Maintenance & Kunci Keamanan](#-mode-maintenance--kunci-keamanan)
6. [Struktur Direktori Lengkap](#-struktur-direktori-lengkap)
7. [Dokumentasi Lengkap Setiap File](#-dokumentasi-lengkap-setiap-file)
   - [File Root Proyek](#1-file-root-proyek)
   - [Direktori Public](#2-direktori-public)
   - [Direktori Frontend (src)](#3-direktori-frontend-src)
   - [Context Global (src/context)](#4-context-global-srccontext)
   - [Komponen UI & Layout (src/components)](#5-komponen-ui--layout-srccomponents)
   - [Komponen Visualisasi Data (src/components/charts)](#6-komponen-visualisasi-data-srccomponentscharts)
   - [Konfigurasi Master Data (src/data)](#7-konfigurasi-master-data-srcdata)
   - [Halaman Aplikasi (src/pages)](#8-halaman-aplikasi-srcpages)
   - [Backend Go (backend/)](#9-backend-go-backend)
8. [Spesifikasi API Backend](#-spesifikasi-api-backend)
9. [Panduan Instalasi & Menjalankan Proyek](#-panduan-instalasi--menjalankan-proyek)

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

## 🔐 Kredensial & Sistem Hak Akses (Role)

Aplikasi menerapkan sistem otentikasi ketat untuk menjaga keamanan data inventaris manufaktur.

### 1. Akun Seeder Super Admin (Bypass Lokal)
Disediakan akun khusus untuk Administrator sistem yang di-handle langsung di layer autentikasi aplikasi **tanpa menyentuh maupun memodifikasi tabel database**:
- **Nomor ID**: `ADM-001`
- **Password**: `Admin@2024!`
- **Role**: `admin`
- **Hak Akses**:
  - **Akses Tanpa Batas**: Semua halaman di sidebar aktif dan terbuka penuh (tidak terkunci).
  - **Bypass Maintenance**: Tidak terpengaruh status maintenance halaman manapun.
  - Kartu KPI Raw Material terbuka normal tanpa badge maintenance.

### 2. Akun Personil Operasional (PPIC)
- Menggunakan **Nomor ID** dan **Password** yang terdaftar pada tabel `adi_persons.dbo.Karyawan_copy1`.
- Sistem backend secara otomatis memeriksa departemen karyawan: **Hanya personil dengan Kode Departemen `PPIC` yang diizinkan masuk**.
- Karyawan non-PPIC akan ditolak secara otomatis demi kepatuhan SOP akses internal.

---

## 🚧 Mode Maintenance & Kunci Keamanan

Untuk modul-modul inventaris yang masih dalam tahap integrasi data lebih lanjut, diterapkan pengaman antarmuka (*UI Safety Guard*):

| Modul / Halaman | Status User Biasa | Status Super Admin (`ADM-001`) |
|---|---|---|
| **Dashboard Overview** | ✅ **Aktif & Terbuka** | ✅ **Aktif & Terbuka** |
| **FG Roll (Finished Goods)** | ✅ **Aktif & Terbuka** | ✅ **Aktif & Terbuka** |
| **FG Sheeter (Finished Goods)** | ✅ **Aktif & Terbuka** | ✅ **Aktif & Terbuka** |
| **Raw Material (Tipe B)** | 🔒 **Terkunci (Maintenance Popup)** | ✅ **Aktif & Terbuka** |
| **Chemical (Tipe K)** | 🔒 **Terkunci (Maintenance Popup)** | ✅ **Aktif & Terbuka** |
| **Fuel (Tipe R)** | 🔒 **Terkunci (Maintenance Popup)** | ✅ **Aktif & Terbuka** |
| **Finishing Material (Tipe P)** | 🔒 **Terkunci (Maintenance Popup)** | ✅ **Aktif & Terbuka** |
| **General Material (Tipe A)** | 🔒 **Terkunci (Maintenance Popup)** | ✅ **Aktif & Terbuka** |
| **Spareparts (Tipe S)** | 🔒 **Terkunci (Maintenance Popup)** | ✅ **Aktif & Terbuka** |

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
│   ├── favicon.svg
│   └── logo.webp
├── backend/
│   ├── .env
│   ├── go.mod
│   ├── go.sum
│   ├── main.go
│   ├── config/
│   │   ├── config.go
│   │   └── database.go
│   ├── pkg/
│   │   └── cache/
│   │       └── cache.go
│   └── internal/
│       ├── domain/
│       │   ├── dashboard.go
│       │   ├── inventoryfgRoll.go
│       │   ├── inventoryfgSheeter.go
│       │   ├── nulltime.go
│       │   └── stockharian.go
│       ├── service/
│       │   ├── inventoryfg_service.go
│       │   ├── stock_service.go
│       │   └── stockharian_service.go
│       └── delivery/
│           └── http/
│               ├── auth_handler.go
│               ├── auth_handler_test.go
│               ├── router.go
│               ├── stock_handler.go
│               ├── stock_handler_test.go
│               └── sync_handler.go
└── src/
    ├── App.jsx
    ├── index.css
    ├── main.jsx
    ├── assets/
    │   └── login-bg.jpg
    ├── context/
    │   ├── AuthContext.jsx
    │   ├── ChartTypeContext.jsx
    │   ├── DateRangeContext.jsx
    │   ├── PresentationContext.jsx
    │   └── ThemeContext.jsx
    ├── components/
    │   ├── DateRangePicker.jsx
    │   ├── GroupFilter.jsx
    │   ├── PageLayout.jsx
    │   ├── PresentTopbar.jsx
    │   ├── Sidebar.jsx
    │   ├── SwitchableChart.jsx
    │   ├── Topbar.jsx
    │   ├── TopbarKebabMenu.jsx
    │   └── charts/
    │       ├── ChartCard.jsx
    │       ├── chartUtils.js
    │       └── DataTable.jsx
    ├── data/
    │   └── groupingConfig.js
    └── pages/
        ├── ChemicalPage.jsx
        ├── DashboardOverview.jsx
        ├── FGRollPage.jsx
        ├── FGSheeterPage.jsx
        ├── FinishingMaterialPage.jsx
        ├── FuelPage.jsx
        ├── GeneralMaterialPage.jsx
        ├── LoginPage.jsx
        ├── RawMaterialPage.jsx
        ├── SparepartsPage.jsx
        └── StockBarangPage.jsx
```

---

## 📖 Dokumentasi Lengkap Setiap File

Berikut adalah penjelasan menyeluruh tentang isi dan fungsi dari setiap file yang ada di dalam proyek ini:

### 1. File Root Proyek

#### `package.json`
- **Isi**: Definisi metadata aplikasi, script npm (`dev`, `build`, `lint`, `preview`), serta daftar pustaka dependensi (React 19, Recharts, Tailwind CSS v4, Lucide React, Oxlint).
- **Fungsi**: Titik pusat konfigurasi dependensi dan eksekusi build/development frontend.

#### `vite.config.js`
- **Isi**: Konfigurasi bundler Vite dengan plugin `@vitejs/plugin-react` dan `@tailwindcss/vite`. Dilengkapi konfigurasi proxy jaringan `/api` ke `http://localhost:8080`.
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

#### `src/assets/login-bg.jpg`
- **Isi**: Aset grafis beresolusi tinggi bertema gudang dan logistik modern.
- **Fungsi**: Gambar latar belakang estetik dengan efek blur dan overlay gelap pada halaman login.

---

### 4. Context Global (`src/context/`)

#### `src/context/AuthContext.jsx`
- **Isi**: State autentikasi user, status loading, pesan kadaluwarsa sesi, fungsi login, dan fungsi logout.
  - Dilengkapi mekanisme **Auto-Logout setelah 2 jam tidak ada aktivitas**.
  - Listener interaksi mouse/keyboard yang di-throttle ke `localStorage`.
  - Sinkronisasi status login lintas tab browser via `StorageEvent`.
  - **Akun Seeder Super Admin Lokal**: Memverifikasi kredensial `ADM-001` / `Admin@2024!` secara langsung untuk memberikan role `admin` tanpa memanggil server/database.
- **Fungsi**: Mengelola keamanan sesi pengguna, otorisasi role, dan status aktif login di seluruh komponen.

#### `src/context/DateRangeContext.jsx`
- **Isi**: State rentang tanggal (`startDate`, `endDate`), fungsi `setDateRange`, state filter target (`filterTarget`, `filterTargetOptions`), dan fungsi pembantu penentuan tanggal default (`defaultRange()`).
- **Fungsi**: Membagikan rentang tanggal aktif ke seluruh chart dan tabel di aplikasi, serta mengatur apakah filter berlaku secara global atau spesifik ke komponen tertentu.

#### `src/context/ChartTypeContext.jsx`
- **Isi**: Registrasi slot grafik pada halaman (`registerChartSlots`), pilihan jenis visualisasi chart (`CHART_TYPE_OPTIONS`), aturan kompatibilitas tipe chart (`SLOT_ALLOWED_TYPES`), dan penyimpanan override tipe chart yang dipilih pengguna.
- **Fungsi**: Memungkinkan pengguna mengubah jenis tampilan chart secara bebas (misal: dari Bar menjadi Line atau Donut) langsung melalui menu kebab di Topbar.

#### `src/context/PresentationContext.jsx`
- **Isi**: State boolean `presentMode`, fungsi toggle, dan listener tombol keyboard `Escape` untuk keluar dari mode presentasi.
- **Fungsi**: Mengaktifkan dan menonaktifkan tampilan layar penuh minim distraksi untuk keperluan meeting dan presentasi.

#### `src/context/ThemeContext.jsx`
- **Isi**: State tema (`light` / `dark`), penyimpanan ke `localStorage` (`app-theme`), manipulasi class `dark` pada elemen `<html>`, dan fungsi `toggleTheme`.
- **Fungsi**: Mengatur pergantian tema gelap dan terang pada aplikasi.

---

### 5. Komponen UI & Layout (`src/components/`)

#### `src/components/Sidebar.jsx`
- **Isi**: Komponen navigasi vertikal di sisi kiri layar.
  - Mendukung mode responsif desktop (auto-expand saat hover) dan mobile/tablet (drawer dengan backdrop).
  - Menampilkan daftar menu: Dashboard, FG Roll, FG Sheeter, Raw Material, Chemical, Fuel, Finishing Material, General Material, dan Spareparts.
  - **Logika Maintenance Lock**: Otomatis mengunci modul non-aktif untuk user biasa dengan ikon gembok (🔒) dan popup tooltip "Under Maintenance", serta membuka seluruh menu secara otomatis jika user login dengan role `admin`.
- **Fungsi**: Navigasi utama antar halaman aplikasi dengan proteksi hak akses dan visual status pemeliharaan.

#### `src/components/Topbar.jsx`
- **Isi**: Header navigasi atas yang menampilkan judul halaman, sub-judul dinamis dengan informasi rentang tanggal aktif, tombol menu mobile, komponen `DateRangePicker`, dan `TopbarKebabMenu`.
- **Fungsi**: Bilah informasi dan kendali global saat aplikasi berjalan dalam mode standar.

#### `src/components/PresentTopbar.jsx`
- **Isi**: Header ringkas khusus untuk mode presentasi dengan badge "PRESENT", tombol pemilih tanggal, menu kebab, indikator shortcut `Esc`, dan tombol tutup.
- **Fungsi**: Menyediakan kontrol esensial selama sesi presentasi tanpa mengganggu ruang visual grafik.

#### `src/components/TopbarKebabMenu.jsx`
- **Isi**: Menu dropdown opsi tambahan (ikon titik tiga vertikal) di Topbar yang berisi:
  - Informasi profil user yang sedang login.
  - Pengaturan Target Filter (semua chart vs chart tertentu).
  - Tipe Visualisasi Grafik (pemilihan slot chart dan tipe visualisasi Recharts).
  - Tombol Toggle Mode Presentasi.
  - Tombol Toggle Tema Terang/Gelap.
  - Tombol Logout sesi.
- **Fungsi**: Pusat kendali preferensi tampilan dan opsi lanjutan pengguna.

#### `src/components/DateRangePicker.jsx`
- **Isi**: Komponen interaktif pemilihan tanggal dengan popup kalender ganda (Start Date & End Date), navigasi bulan/tahun, serta tombol preset rentang waktu cepat (*Hari ini, Kemarin, 7 Hari Terakhir, 30 Hari Terakhir, Bulan Ini, Bulan Lalu, Tahun Ini*).
- **Fungsi**: Mempermudah pengguna menentukan periode analisis inventaris dengan cepat dan akurat.

#### `src/components/GroupFilter.jsx`
- **Isi**: Dropdown multi-select / single-select untuk menyaring data berdasarkan kategori/group master barang (misal kategori Raw Material atau Chemical), dilengkapi kotak pencarian dan badge jumlah item terpilih.
- **Fungsi**: Memfilter data visualisasi dan tabel berdasarkan kategori produk tertentu.

#### `src/components/PageLayout.jsx`
- **Isi**: Ekspor pembungkus layout modular:
  - `PageWrapper`: Container halaman dengan padding responsif dan batas lebar maksimum.
  - `PageHeader`: Header halaman dengan judul, deskripsi, dan tombol aksi.
  - `ChartGrid`: Grid 2x2 horizontal terstruktur untuk penempatan chart dan tabel, dilengkapi tab switcher (*Grafik, Pivot, Transaksi, Semua*) agar antarmuka pas dalam 1 layar (*fit-to-screen*).
- **Fungsi**: Menyeragamkan struktur visual dan tata letak di setiap halaman aplikasi.

#### `src/components/SwitchableChart.jsx`
- **Isi**: Komponen grafik serbaguna yang membaca override dari `ChartTypeContext` dan me-render visualisasi Recharts yang sesuai:
  - `MovementChart`: Menampilkan mutasi masuk vs keluar (Bar, Stacked Bar, Line, Area, dsb.).
  - `TrendChart`: Menampilkan tren saldo akhir dan rasio persentase.
  - `DistributionChart`: Menampilkan proporsi stok (Pie, Donut, Horizontal Bar).
  - `RankingChart`: Menampilkan urutan item tertinggi/terendah.
  - `DepartmentChart`: Menampilkan distribusi pemakaian per departemen.
- **Fungsi**: Menghubungkan data inventaris ke berbagai variasi grafik Recharts secara dinamis.

---

### 6. Komponen Visualisasi Data (`src/components/charts/`)

#### `src/components/charts/ChartCard.jsx`
- **Isi**: Wadah kartu grafik dengan styling border modern, latar belakang adaptif tema gelap/terang, header judul dan subjudul, badge informasi, serta tombol aksi (fullscreen modal).
- **Fungsi**: Membungkus setiap elemen visualisasi data agar memiliki tampilan yang konsisten dan rapi.

#### `src/components/charts/DataTable.jsx`
- **Isi**: Komponen tabel data tingkat lanjut dengan fitur:
  - Pencarian teks instan di berbagai kolom data (*multi-column search*).
  - Pengurutan multi-kolom (*sorting* ascending & descending).
  - Paginasi data dinamis (*10, 25, 50, 100 baris per halaman*).
  - Format tipe data otomatis (angka numerik, tanggal lokal, badge warna untuk status/jenis).
  - Perhitungan baris ringkasan total (*summary footer*).
  - Ekspor data langsung ke file format **CSV/Excel**.
- **Fungsi**: Menampilkan daftar rincian mutasi dan transaksi inventaris secara terstruktur dan mudah dianalisis.

#### `src/components/charts/chartUtils.js`
- **Isi**: Kumpulan fungsi utilitas matematika dan pemformatan:
  - Konversi angka ke format Rupiah/Desimal Indonesia (`fmtNumber`, `fmtCompact`).
  - Palet warna chart standar Adiprima untuk tema terang dan gelap.
  - Fungsi agregasi grouping data berdasarkan hari, minggu, bulan, atau kuartal.
  - Pembuat label tooltip custom untuk Recharts.
- **Fungsi**: Standardisasi kalkulasi data dan estetika grafik di seluruh sistem.

---

### 7. Konfigurasi Master Data (`src/data/`)

#### `src/data/groupingConfig.js`
- **Isi**: Definisi daftar kategori master resmi perusahaan:
  - `RAW_MATERIAL_GROUPS` (23 kategori bahan baku seperti *OCC, DSOCC, ONP, Pulp LBKP, SOP Lokal*, dll.).
  - `CHEMICAL_GROUPS` (32 kategori bahan kimia seperti *Biocide, Bleaching, Defoamer, Sizing, Dyes*, dll.).
  - `FUEL_GROUPS` (3 kategori bahan bakar: *Arang, Batu Bara, Solar*).
  - `FINISHING_MATERIAL_GROUPS` (19 kategori material finishing seperti *Palet, Paper Core, Tali Strapping, Stretch Film*, dll.).
  - Fungsi `normalizeStr()` dan `matchGroup()` untuk pencocokan kategori yang toleran terhadap perbedaan spasi dan huruf besar/kecil.
- **Fungsi**: Sumber data tunggal (*Single Source of Truth*) untuk kategorisasi produk di seluruh frontend.

---

### 8. Halaman Aplikasi (`src/pages/`)

#### `src/pages/LoginPage.jsx`
- **Isi**: Antarmuka login dengan kartu *glassmorphism*, form input Nomor ID & Password dengan fitur lihat password, alert penanganan error, dan integrasi pemanggilan fungsi `login` dari `AuthContext`.
- **Fungsi**: Pintu gerbang autentikasi pengguna sebelum dapat mengakses dashboard.

#### `src/pages/DashboardOverview.jsx`
- **Isi**: Halaman utama ringkasan eksekutif:
  - 6 Kartu KPI: Total Stok FG, Stok Roll, Stok Sheeter, Estimasi Raw Material, Total Mutasi Masuk, dan Total Mutasi Keluar.
  - Kartu Raw Material dilengkapi **Badge Maintenance** khusus yang otomatis tersembunyi bagi Super Admin.
  - Grafik pergerakan mutasi masuk vs keluar dan grafik pie komposisi stok FG Roll vs Sheeter.
  - Tabel transaksi mutasi operasional terkini.
  - Tombol toggle satuan berat (*kg* vs *Ton*).
- **Fungsi**: Memberikan gambaran umum kondisi inventaris perusahaan secara cepat kepada jajaran manajemen.

#### `src/pages/FGRollPage.jsx`
- **Isi**: Halaman analitik khusus **Finished Goods Roll**:
  - Filter interaktif: Kategori Produk Kertas, Gramatur (GSM), Diameter, dan Lebar Roll.
  - Kartu metrik: Total Stok Roll, Mutasi Masuk, Mutasi Keluar, Retur, dan Reject.
  - Grafik pergerakan harian, grafik tren saldo akhir, grafik distribusi kategori, dan ranking ukuran.
  - Pivot Table gramatur vs lebar dan tabel mutasi detail.
- **Fungsi**: Manajemen dan audit operasional pergerakan stok gulungan kertas (roll).

#### `src/pages/FGSheeterPage.jsx`
- **Isi**: Halaman analitik khusus **Finished Goods Sheeter**:
  - Filter interaktif: Kategori Kertas Lembaran, Gramatur, Panjang, dan Lebar.
  - Metrik stok lembaran (*rim / ton*), grafik mutasi masuk/keluar, komposisi ukuran, dan pivot table matriks ukuran lembaran.
- **Fungsi**: Manajemen dan pemantauan pergerakan produk kertas lembaran (sheeter).

#### `src/pages/StockBarangPage.jsx`
- **Isi**: Komponen halaman generik berkinerja tinggi untuk menampilkan stok barang per tipe database (`B`, `K`, `R`, `P`, `A`, `S`).
  - Menghubungkan endpoint `/api/v1/stock/:type`.
  - Dilengkapi filter grup master, grafik pergerakan stok, visualisasi Top 5 pemakaian tertinggi, dan tabel rincian item dengan status kuantitas.
- **Fungsi**: Template dasar (*foundation component*) untuk seluruh halaman inventaris kategori bahan.

#### `src/pages/RawMaterialPage.jsx`
- **Isi**: Pembungkus `StockBarangPage` untuk bahan baku kertas (*Tipe B* - Raw Material).
- **Fungsi**: Halaman analisis inventaris bahan baku (saat ini berstatus maintenance bagi non-admin).

#### `src/pages/ChemicalPage.jsx`
- **Isi**: Pembungkus `StockBarangPage` untuk bahan kimia proses (*Tipe K* - Chemical).
- **Fungsi**: Halaman analisis inventaris bahan kimia produksi (saat ini berstatus maintenance bagi non-admin).

#### `src/pages/FuelPage.jsx`
- **Isi**: Pembungkus `StockBarangPage` untuk bahan bakar boiler & operasional (*Tipe R* - Fuel).
- **Fungsi**: Halaman analisis inventaris bahan bakar (saat ini berstatus maintenance bagi non-admin).

#### `src/pages/FinishingMaterialPage.jsx`
- **Isi**: Pembungkus `StockBarangPage` untuk bahan pendukung pengemasan (*Tipe P* - Finishing Material).
- **Fungsi**: Halaman analisis inventaris perlengkapan packing/finishing (saat ini berstatus maintenance bagi non-admin).

#### `src/pages/GeneralMaterialPage.jsx`
- **Isi**: Pembungkus `StockBarangPage` untuk perlengkapan umum pabrik (*Tipe A* - General Material).
- **Fungsi**: Halaman analisis inventaris material umum (saat ini berstatus maintenance bagi non-admin).

#### `src/pages/SparepartsPage.jsx`
- **Isi**: Pembungkus `StockBarangPage` untuk suku cadang mesin manufaktur (*Tipe S* - Spareparts).
- **Fungsi**: Halaman analisis inventaris suku cadang (saat ini berstatus maintenance bagi non-admin).

---

### 9. Backend Go (`backend/`)

#### `backend/main.go`
- **Isi**: Titik masuk (*entry point*) server backend Go.
  - Membaca konfigurasi koneksi database dari `.env`.
  - Menginisialisasi koneksi SQL Server dengan connection pool berkapasitas tinggi.
  - Memulai background **Cache Warmer Routine** (interval refresh per 5 menit).
  - Mendaftarkan handler HTTP dan menjalankan HTTP server pada port `:8080`.
- **Fungsi**: Menjalankan siklus hidup server backend, koneksi database, dan background worker.

#### `backend/go.mod` & `backend/go.sum`
- **Isi**: Definisi modul Go (`module backend`), versi Go, dan daftar dependensi eksternal beserta checksum keamanannya (`go-chi/chi/v5`, `denisenkom/go-mssqldb`, `jmoiron/sqlx`, `joho/godotenv`).
- **Fungsi**: Manajemen paket dan dependensi pada ekosistem Go.

#### `backend/.env`
- **Isi**: Variabel lingkungan konfigurasi database (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, `DB_NAME`).
- **Fungsi**: Menyimpan kredensial database SQL Server secara aman di luar kode program.

#### `backend/config/config.go`
- **Isi**: Struct `Config` dan fungsi `LoadConfig()` yang membaca file `.env` menggunakan library `godotenv`.
- **Fungsi**: Abstraksi pemuatan konfigurasi lingkungan ke dalam aplikasi Go.

#### `backend/config/database.go`
- **Isi**: Fungsi `connectDB`, `ConnectDB`, dan struct `Databases` untuk koneksi SQL Server menggunakan driver `sqlx` dengan parameter connection pooling (`MaxOpenConns`, `MaxIdleConns`).
- **Fungsi**: Pengelolaan koneksi database relasional yang stabil dan terisolasi.

#### `backend/pkg/cache/cache.go`
- **Isi**: Implementasi *In-Memory Thread-Safe Key-Value Cache* menggunakan `sync.RWMutex` dengan dukungan masa kadaluwarsa (TTL) dan background goroutine cleanup otomatis.
- **Fungsi**: Menyimpan hasil query SQL Server di memori RAM server agar query berat tidak membebani database berulang kali.

#### `backend/internal/domain/dashboard.go`
- **Isi**: Definisi model data struct Golang untuk ringkasan dashboard (`DashboardSummary`, `RecentActivity`, pergerakan tonase).
- **Fungsi**: Representasi tipe data entitas domain dashboard.

#### `backend/internal/domain/inventoryfgRoll.go` & `inventoryfgSheeter.go`
- **Isi**: Definisi model data struct untuk record Finished Goods Roll dan Finished Goods Sheeter (gramatur, lebar, diameter, stok in, stok out, retur, dsb.).
- **Fungsi**: Pemetaan skema data produk jadi dari database SQL Server.

#### `backend/internal/domain/stockharian.go` & `nulltime.go`
- **Isi**: Model data mutasi stok harian serta custom scanner `NullTime` untuk menangani kolom tanggal database yang bernilai NULL secara aman.
- **Fungsi**: Keandalan tipe data saat proses parsing baris SQL.

#### `backend/internal/service/inventoryfg_service.go`, `stock_service.go`, `stockharian_service.go`
- **Isi**: Lapisan logika bisnis (*business logic layer*) untuk memproses, memfilter, mengagregasi, dan menghitung pergerakan stok sebelum dikirim ke HTTP handler.
- **Fungsi**: Memisahkan logika kalkulasi bisnis dari layer HTTP transport.

#### `backend/internal/delivery/http/router.go`
- **Isi**: Pendaftaran rute API menggunakan Chi Router.
  - Middleware: Logger, Recoverer, Gzip Compression, dan penanganan CORS.
  - Endpoint Health Check (`/health`).
  - Route Grouping `/api/v1` untuk auth, inventaris tipe barang, rekap dashboard, dan pembersihan cache.
- **Fungsi**: Pengarah rute lalu lintas HTTP dari frontend ke handler backend yang tepat.

#### `backend/internal/delivery/http/auth_handler.go`
- **Isi**: Handler HTTP `HandleLogin` untuk memverifikasi kredensial karyawan langsung ke database SQL Server pada tabel `adi_persons.dbo.Karyawan_copy1`.
  - Memastikan hanya karyawan dengan kode departemen `PPIC` yang mendapatkan akses.
- **Fungsi**: Otentikasi pengguna berbasis database di layer backend.

#### `backend/internal/delivery/http/auth_handler_test.go`
- **Isi**: Unit test pengujian endpoint login untuk berbagai skenario (kredensial valid, invalid, user non-PPIC).
- **Fungsi**: Menjamin keandalan mekanisme autentikasi melalui automated testing.

#### `backend/internal/delivery/http/stock_handler.go` & `stock_handler_test.go`
- **Isi**: Handler HTTP `HandleGetStockByType` untuk menyajikan data stok inventaris sesuai tipe barang (`B`, `K`, `R`, `P`, `A`, `S`) dengan dukungan query rentang tanggal.
- **Fungsi**: Penyedia data endpoint stok material inventaris.

#### `backend/internal/delivery/http/sync_handler.go`
- **Isi**: Handler HTTP inti yang menangani query komprehensif ke database:
  - `HandleGetDashboardSummary`: Mengumpulkan seluruh metrik kartu KPI dan transaksi terkini.
  - `HandleGetFGRoll` & sub-endpoint summary/charts/table: Menghitung agregasi Finished Goods Roll.
  - `HandleGetFGSheeter`: Menghitung agregasi Finished Goods Sheeter.
  - `StartCacheWarmer`: Goroutine pemanas cache otomatis agar request pengguna selalu instan (< 10 ms).
  - `HandleClearCache`: Endpoint manual untuk mereset cache jika ada pembaruan data mendesak.
- **Fungsi**: Jantung pemrosesan analitik dan agregasi data inventaris backend.

---

## 🔌 Spesifikasi API Backend

Semua endpoint API disajikan melalui port `:8080` (di-proxy oleh Vite melalui `/api`):

| Metode | Endpoint | Deskripsi |
|---|---|---|
| `GET` | `/health` | Health check status server |
| `POST` | `/api/v1/auth/login` | Login karyawan PPIC via database SQL Server |
| `GET` | `/api/v1/dashboard-summary?dari_tanggal=...&sampai_tanggal=...` | Data ringkasan KPI dan aktivitas terkini |
| `GET` | `/api/v1/stock/{type}?dari_tanggal=...&sampai_tanggal=...` | Data stok material per tipe (`B`, `K`, `R`, `P`, `A`, `S`) |
| `GET` | `/api/v1/fg-roll?dari_tanggal=...&sampai_tanggal=...` | Data lengkap Finished Goods Roll |
| `GET` | `/api/v1/fg-roll/summary` | Ringkasan metrik FG Roll |
| `GET` | `/api/v1/fg-roll/charts` | Data time-series grafik FG Roll |
| `GET` | `/api/v1/fg-roll/table` | Data tabel rincian transaksi FG Roll |
| `GET` | `/api/v1/fg-sheeter?dari_tanggal=...&sampai_tanggal=...` | Data lengkap Finished Goods Sheeter |
| `POST` | `/api/v1/cache/clear` | Invalidation / reset cache memory server |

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
2. Pastikan file `.env` sudah terisi dengan konfigurasi database SQL Server yang benar:
   ```env
   DB_HOST=localhost
   DB_PORT=1433
   DB_USER=sa
   DB_PASS=PasswordKamu
   DB_NAME=adi_dashboard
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

1. **Untuk Akses Penuh (Super Admin)**:
   - **Nomor ID**: `ADM-001`
   - **Password**: `Admin@2024!`
   - *Status: Membuka seluruh menu sidebar dan menonaktifkan status maintenance.*
2. **Untuk Akses Karyawan PPIC**:
   - Masukkan Nomor ID dan Password karyawan PPIC Anda yang telah terdaftar di database `adi_persons`.
   - *Status: Mengakses modul Dashboard, FG Roll, dan FG Sheeter (modul lainnya berstatus maintenance).*

---

## 📄 Lisensi & Hak Cipta
Hak Cipta © 2026 **PT Adiprima Suraprinta**. Seluruh hak cipta dilindungi undang-undang. Sistem ini dikembangkan untuk kebutuhan internal manajemen pergudangan dan inventaris perusahaan.
