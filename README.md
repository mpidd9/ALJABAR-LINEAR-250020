# Lab Aljabar Linier

Project Akhir Aljabar Linier: *Implementasi Aljabar Linier dalam Bidang Informatika*.

Aplikasi web (HTML, CSS, JavaScript murni, tanpa backend dan tanpa library eksternal) dengan tiga modul:

1. **Solver SPL**: menyelesaikan sistem persamaan linier dengan eliminasi Gauss-Jordan, ditampilkan langkah demi langkah (operasi baris, alasan, dan matriks di tiap langkah). Mengenali tiga kemungkinan hasil: solusi tunggal, tidak ada solusi, dan tak hingga banyak solusi (dalam bentuk parametrik).
2. **Determinan & Invers**: determinan lewat eliminasi, dan invers matriks lewat Gauss-Jordan pada `[A | I]`, lengkap dengan verifikasi `A · A⁻¹ = I`.
3. **Hill Cipher**: enkripsi dan dekripsi teks dengan matriks kunci (2×2 sampai 4×4). Dekripsi memakai invers kunci modulo 26, dan seluruh perhitungannya ditampilkan.

## Latar belakang

Eliminasi Gauss-Jordan adalah algoritma inti aljabar linier yang dipakai di banyak bidang informatika. Hill Cipher dipilih sebagai penerapan nyata karena menunjukkan hubungan langsung antara matriks, determinan, dan invers dengan keamanan data (kriptografi). Seluruh angka di solver memakai **pecahan exact** (`BigInt`), bukan desimal, sehingga tidak ada galat pembulatan.

## Cara menjalankan

**Lokal (offline):** buka `index.html` di browser (klik dua kali). Tidak perlu instalasi apa pun.

**Menjalankan tes logika (opsional, perlu Node.js 16+):**

```bash
node tests/test.js
```

**Online (GitHub Pages):**

1. Buat repository baru di GitHub dan unggah seluruh isi folder ini.
2. Buka *Settings → Pages*.
3. Pada *Build and deployment*, pilih *Deploy from a branch*, branch `main`, folder `/ (root)`, lalu *Save*.
4. Tunggu beberapa menit, lalu aplikasi bisa diakses di `https://<username>.github.io/<nama-repo>/`.

## Struktur folder

```
proyek-aljabar-linier/
├── index.html            Halaman utama (4 tab)
├── style.css             Tampilan (mendukung mode gelap)
├── js/
│   ├── fraction.js       Kelas Pecahan exact (BigInt)
│   ├── gauss.js          Gauss-Jordan, SPL, determinan, invers, perkalian matriks
│   ├── hill.js           Hill Cipher, determinan kofaktor, adjoin, invers modular
│   └── app.js            Lapisan UI (tanpa perhitungan aljabar)
├── tests/test.js         Tes otomatis untuk logika inti
├── README.md
└── CATATAN_UJIAN.md      Ringkasan matematis untuk persiapan ujian lisan
```

## Arsitektur

```
        ┌────────── app.js (UI) ──────────┐
        │  grid input · penampil langkah  │
        └───────┬───────────────┬─────────┘
                │               │
          gauss.js          hill.js
        (SPL, det, invers)  (Hill Cipher, mod 26)
                │
          fraction.js  (aritmetika pecahan exact)
```

`app.js` hanya menampilkan dan membaca input. Semua perhitungan ada di `fraction.js`, `gauss.js`, dan `hill.js`, dan ketiganya bisa dites di Node tanpa browser.

## Konsep aljabar linier dan lokasinya di kode

| Konsep | Penerapan | Lokasi |
|---|---|---|
| Operasi Baris Elementer (OBE) | Tukar baris, skalakan baris, tambah kelipatan baris | `js/gauss.js` · `gaussJordan()` |
| Sistem Persamaan Linier | Matriks augmented → RREF → klasifikasi solusi | `js/gauss.js` · `solveSystem()`, `analyzeSystem()` |
| Rank dan variabel bebas | Jumlah pivot menentukan jenis solusi | `js/gauss.js` · `analyzeSystem()` |
| Determinan | Eliminasi ke segitiga atas, tanda berganti tiap tukar baris | `js/gauss.js` · `determinant()` |
| Invers matriks | `[A \| I] → [I \| A⁻¹]` | `js/gauss.js` · `inverse()` |
| Perkalian matriks | `C_ij = Σ A_ik · B_kj` | `js/gauss.js` · `multiply()`, `js/hill.js` · `matMul()` |
| Determinan kofaktor dan adjoin | `K⁻¹ = (det K)⁻¹ · adj(K)` | `js/hill.js` · `det()`, `adjugate()`, `invertKey()` |
| Transformasi linier pada vektor | Tiap blok teks `p` menjadi `K·p` | `js/hill.js` · `transformBlocks()` |
| Aritmetika modular | Invers modular dengan Algoritma Euclid yang diperluas | `js/hill.js` · `modInverse()` |

## Catatan desain

- **Tanpa library aljabar linier.** Tidak ada NumPy, math.js, dan sejenisnya. Semua operasi ditulis sendiri.
- **Pecahan exact** supaya pengecekan "sama dengan nol" dan hasil seperti `1/3` selalu tepat.
- **Pivot nol** ditangani dengan menukar baris.
- **Hill Cipher** memakai rumus adjoin untuk invers modulo 26, bukan Gauss-Jordan biasa, karena 26 bukan bilangan prima sehingga tidak setiap elemen tak nol punya invers perkalian modular. Penjelasannya ada di `CATATAN_UJIAN.md`.
