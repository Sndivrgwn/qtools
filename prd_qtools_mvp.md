# Product Requirements Document (PRD): QTools (MVP v1.0)

* **Nama Produk:** QTools
* **Tagline:** *Quick, Private, & Tactile Media Utilities in Your Browser.*
* **Versi Dokumen:** 1.0 (Minimum Viable Product)
* **Tanggal:** Desember 2026
* **Status:** Siap Pengembangan (*Ready for Development*)

---

## 1. Ringkasan Eksekutif & Tujuan Produk

**QTools** adalah aplikasi web utilitas media serbaguna (*All-in-One Utility*) yang memungkinkan pengguna menghapus latar belakang gambar (*background remover*), mengonversi format gambar, mengompres ukuran file, dan memanipulasi dokumen PDF secara instan langsung di dalam *browser*.

### Nilai Jual Utama (Unique Value Proposition)
1. **100% Client-Side & Privacy-First:** Seluruh pemrosesan file dijalankan secara lokal di perangkat pengguna menggunakan WebAssembly (Wasm) dan WebGPU. File pengguna **tidak pernah** dikirim atau disimpan di *server* eksternal.
2. **Zero-Friction & Gratis:** Tanpa registrasi, tanpa batas kredit harian (*paywall*), dan tanpa biaya infrastruktur server GPU.
3. **Antarmuka Claymorphism yang Unik & Menyenangkan:** Mengubah pengalaman memakai alat utilitas yang biasanya kaku dan membosankan menjadi interaktif, empuk (*tactile*), ramah, dan modern.

---

## 2. Target Pengguna (User Personas)

1. **Content Creator & UMKM Online (Rina, 24 tahun):** Sering memotret produk menggunakan ponsel dan butuh menghapus *background* serta mengompres foto produk secara massal sebelum diunggah ke *marketplace* atau media sosial.
2. **Mahasiswa & Pekerja Kantoran (Dimas, 21 tahun):** Sering berurusan dengan syarat unggah dokumen (mengubah JPG ke PDF, menggabungkan PDF, mengecilkan ukuran file di bawah 500 KB) dan butuh alat cepat yang aman untuk dokumen pribadi.
3. **UI/UX Designer & Web Developer (Alex, 28 tahun):** Butuh konversi cepat aset gambar ke format web modern (WebP/AVIF) tanpa membuka aplikasi berat seperti Photoshop.

---

## 3. Prinsip & Sistem Desain: Claymorphism

Antarmuka **QTools** mengadopsi gaya **Claymorphism** (elemen 3D mengambang yang terlihat seperti tanah liat lunak/plastik *matte* yang empuk) untuk menciptakan kesan ramah, modern, dan *tactile* (terasa seperti tombol fisik yang bisa ditekan).

### 3.1 Karakteristik Visual Utama
* **Sudut Membulat Besar (*Super-Rounded Corners*):** Menggunakan radius lengkungan yang besar (`rounded-3xl` / `24px` hingga `32px`) pada *card*, kontainer *dropzone*, dan tombol utama.
* **Bayangan Ganda (*Layered Soft Shadows*):** Kombinasi bayangan luar yang lembut (*outer drop shadow*) dengan dua bayangan dalam (*inner shadow* terang di sisi kiri-atas untuk efek cahaya, dan *inner shadow* gelap di sisi kanan-bawah untuk kedalaman 3D).
* **Latar Belakang Pastel Lembut:** Warna kanvas utama menggunakan gradasi pastel hangat atau abu-abu kebiruan yang sangat terang agar elemen *clay* terlihat menonjol dan mengambang.
* **Tipografi Bulat & Ramah:** Menggunakan font *geometric/rounded sans-serif* seperti **Plus Jakarta Sans** atau **Nunito** dengan bobot tebal (*Bold/ExtraBold*) untuk judul.
* **Interaksi Mikro (*Squishy Physics*):** Saat tombol ditekan (`:active`), elemen sedikit mengecil (`scale(0.97)`) dan kedalaman *inner shadow* berubah seolah-olah tombol tersebut benar-benar tertekan ke dalam.

### 3.2 Palet Warna & Token Desain (Tailwind CSS)
* **Canvas Background:** `#EEF2FF` (Soft Lavender-White) atau gradasi halus `#F0F4FF` ke `#E6ECFF`.
* **Surface Clay (Card/Container):** `#FFFFFF` dengan opasitas 85%–95% + `backdrop-filter: blur(12px)`.
* **Primary Accent (Tombol Utama - Electric Indigo):** `#6366F1`
* **Secondary Accent (Remove BG - Coral Pink):** `#F43F5E`
* **Tertiary Accent (Converter - Mint Teal):** `#10B981`
* **Quaternary Accent (PDF Tools - Warm Amber):** `#F59E0B`
* **Teks Utama:** `#1E293B` (Slate 800 - kontras tinggi agar tetap mudah dibaca).

### 3.3 Spesifikasi CSS Bayangan Claymorphism
```css
/* Contoh Utility Class untuk Card Claymorphism */
.clay-card {
  background: rgba(255, 255, 255, 0.9);
  border-radius: 28px;
  border: 2px solid rgba(255, 255, 255, 0.8);
  box-shadow: 
    12px 12px 24px rgba(166, 180, 200, 0.35),
    -8px -8px 20px rgba(255, 255, 255, 0.9),
    inset 4px 4px 8px rgba(255, 255, 255, 0.8),
    inset -4px -4px 8px rgba(166, 180, 200, 0.25);
}

/* Contoh Utility Class untuk Tombol Clay */
.clay-button-primary {
  background: linear-gradient(145deg, #6d70f8, #585be6);
  border-radius: 20px;
  color: #ffffff;
  box-shadow: 
    6px 6px 14px rgba(99, 102, 241, 0.35),
    inset 3px 3px 6px rgba(255, 255, 255, 0.4),
    inset -3px -3px 6px rgba(49, 46, 129, 0.3);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.clay-button-primary:active {
  transform: scale(0.97);
  box-shadow: 
    2px 2px 6px rgba(99, 102, 241, 0.3),
    inset 4px 4px 8px rgba(49, 46, 129, 0.35);
}
```

---

## 4. Ruang Lingkup Fitur MVP (Functional Requirements)

Fokus MVP adalah menghadirkan **4 alat inti** yang paling sering dicari pengguna, dibungkus dalam satu antarmuka terpadu.

### 4.1 Modul 1: AI Background Remover (`/remove-bg`)
* **Input:** Mendukung format JPG, PNG, WebP (maksimal 15 MB per file untuk menjaga stabilitas RAM browser). Mendukung *drag-and-drop*, pemilihan file, dan *paste* langsung dari *clipboard* (`Ctrl+V` / `Cmd+V`).
* **Pemrosesan:**
  * Menggunakan model AI segmentasi gambar secara lokal di *browser*.
  * Menampilkan indikator progres unduhan model AI saat pertama kali digunakan (disimpan otomatis di *Cache/IndexedDB* browser).
* **Kustomisasi Hasil:**
  * Pratinjau interaktif *Before / After* menggunakan *slider* geser.
  * Latar belakang hasil berpola kotak-kotak transparan (*checkerboard*).
  * Opsi cepat mengganti latar belakang transparan dengan warna solid (Putih, Hitam, Merah/Biru untuk pas foto, atau *Color Picker*).
* **Output:** Unduh sebagai PNG resolusi penuh.

### 4.2 Modul 2: Batch Image Converter (`/image-converter`)
* **Input:** Unggah satu atau banyak gambar sekaligus (*batch upload* hingga 20 file). Format sumber: JPG, PNG, WebP, AVIF, BMP, ICO.
* **Pemrosesan:**
  * Pilihan format tujuan global (terapkan ke semua file) atau per file: **PNG, JPG, WebP, AVIF**.
  * Konversi instan menggunakan HTML5 Canvas API dan WebAssembly encoder.
* **Output:** Unduh satuan per file atau unduh semua sekaligus dalam satu arsip `.zip` (*Download All as ZIP*).

### 4.3 Modul 3: Smart Image Compressor (`/image-compressor`)
* **Input:** JPG, PNG, WebP (tunggal atau *batch*).
* **Pemrosesan:**
  * *Clay Slider* untuk mengatur tingkat kualitas kompresi (`10%` hingga `100%`, *default* `80%`).
  * Opsi *Resize* dimensi maksimal (misal: pertahankan asli, maks lebar `1920px`, `1280px`, atau `800px`).
  * Menampilkan perbandingan ukuran file secara *real-time* (misal: `4.2 MB → 640 KB (-84%)`).
* **Output:** Unduh satuan atau `.zip`.

### 4.4 Modul 4: Quick PDF Utility (`/pdf-tools`)
* **Sub-fitur A (Images to PDF):** Menggabungkan beberapa gambar (JPG/PNG) menjadi satu file PDF. Pengguna dapat mengurutkan posisi gambar dengan cara geser (*drag-to-reorder*) serta memilih orientasi halaman (Portrait/Landscape) dan margin.
* **Sub-fitur B (Merge PDF):** Menggabungkan 2 atau lebih file PDF menjadi satu dokumen utuh.

---

## 5. Arsitektur Teknis & Tech Stack

Seluruh arsitektur dirancang agar ringan, modular, dan mudah di-*deploy* sebagai aplikasi statis/*hybrid*.

### 5.1 Susunan Teknologi
* **Framework Utama:** Next.js 15+ (App Router) dengan TypeScript.
* **Styling & Animasi:** Tailwind CSS + Framer Motion (untuk transisi *squishy* dan animasi mengambang elemen *clay*).
* **Ikonografi:** Lucide React (dengan *stroke width* tebal `2.5px` agar selaras dengan gaya *clay*).
* **Mesin Pemrosesan (Client-Side Libraries):**
  * **Remove BG:** `@imgly/background-removal` (ONNX Runtime Web).
  * **Kompresi Gambar:** `browser-image-compression` (berjalan di Web Worker).
  * **Konversi Format:** HTML5 Canvas API + `@jsquash/avif` & `@jsquash/webp`.
  * **Manipulasi PDF:** `pdf-lib`.
  * **Pengarsipan Batch:** `jszip` + `file-saver`.
  * **UI Helpers:** `react-dropzone` (unggah file) & `react-compare-slider` (perbandingan *before-after*).

### 5.2 Struktur Direktori Proyek
```text
qtools/
├── public/
│   └── icons/                  # Ikon PWA & aset statis
├── src/
│   ├── app/
│   │   ├── layout.tsx          # Layout utama (Navbar Clay, Font, Background)
│   │   ├── page.tsx            # Halaman Beranda (Grid Kartu Alat Claymorphism)
│   │   ├── remove-bg/page.tsx  # Halaman AI Background Remover
│   │   ├── converter/page.tsx  # Halaman Batch Image Converter
│   │   ├── compressor/page.tsx # Halaman Image Compressor
│   │   └── pdf-tools/page.tsx  # Halaman PDF Utility
│   ├── components/
│   │   ├── clay/               # Komponen UI dasar bergaya Claymorphism
│   │   │   ├── ClayCard.tsx
│   │   │   ├── ClayButton.tsx
│   │   │   ├── ClaySlider.tsx
│   │   │   └── ClayDropzone.tsx
│   │   └── tools/              # Komponen spesifik per fitur
│   │       ├── BeforeAfterView.tsx
│   │       └── BatchFileList.tsx
│   ├── lib/
│   │   ├── processors/         # Logika pemrosesan file terisolasi
│   │   │   ├── bgRemoval.ts
│   │   │   ├── imageConvert.ts
│   │   │   ├── imageCompress.ts
│   │   │   └── pdfProcessor.ts
│   │   └── utils/
│   │       ├── zipHelper.ts    # Fungsi pembungkus ZIP
│   │       └── memoryClean.ts  # Manajemen URL.revokeObjectURL
└── next.config.mjs             # Konfigurasi Header COOP/COEP untuk Wasm
```

---

## 6. Kebutuhan Non-Fungsional & Performa

1. **Dukungan Multi-Threading WebAssembly:**
   * File `next.config.mjs` wajib menyertakan HTTP Headers `Cross-Origin-Opener-Policy: same-origin` dan `Cross-Origin-Embedder-Policy: require-corp` agar fitur `SharedArrayBuffer` aktif, mempercepat proses AI *Remove Background* hingga 2–3x lipat.
2. **Manajemen Memori Browser (Anti-Crash):**
   * Setiap `Blob URL` yang dibuat lewat `URL.createObjectURL()` wajib dibersihkan menggunakan `URL.revokeObjectURL()` saat komponen ditutup (*unmount*) atau saat pengguna menekan tombol "Reset/Hapus File".
   * Membatasi pemrosesan *Remove BG* secara berurutan (*queue system*, 1 gambar per waktu) jika pengguna mengunggah banyak foto sekaligus agar tab *browser* tidak kehabisan memori (OOM).
3. **Privasi Transparan:**
   * Menampilkan lencana (*badge*) kecil berdesain *clay* di dekat area unggah bertuliskan: *"🔒 100% Diproses di Browser Anda. File tidak pernah dikirim ke server."*
4. **Responsivitas Perangkat:**
   * Layout beradaptasi mulus dari layar *desktop* (`1440px`) hingga layar ponsel (`375px`), dengan penyesuaian ukuran bayangan *clay* agar tidak terlalu memenuhi ruang pada layar kecil.

---

## 7. Rencana Pengembangan (Milestone MVP)

* **Fase 1: Fondasi & Sistem Desain Claymorphism (Minggu 1)**
  * Inisialisasi proyek Next.js + TypeScript + Tailwind CSS.
  * Pembuatan *design system* komponen dasar (`ClayCard`, `ClayButton`, `ClayDropzone`, `ClaySlider`) dan halaman beranda.
* **Fase 2: Alat Gambar Dasar (Minggu 2)**
  * Implementasi *Batch Image Converter* dan *Smart Image Compressor* lengkap dengan fitur *Download as ZIP*.
* **Fase 3: Integrasi AI Background Remover (Minggu 3)**
  * Integrasi `@imgly/background-removal`, penanganan *loading state* unduhan model AI, *Before-After Slider*, dan fitur ganti warna latar.
* **Fase 4: PDF Tools & Optimasi Akhir (Minggu 4)**
  * Implementasi *Images to PDF* dan *Merge PDF*.
  * Audit performa memori, pengujian lintas *browser* (Chrome, Safari, Firefox, Edge), serta *deployment* ke Vercel.