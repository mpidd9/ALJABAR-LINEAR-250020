# Catatan Persiapan Ujian Lisan

Isinya penjelasan matematis di balik tiap bagian program, ditambah pertanyaan yang mungkin muncul. Baca sambil membuka kodenya (`js/gauss.js` dan `js/hill.js`) supaya kamu bisa menunjuk barisnya saat ditanya.

---

## 1. Operasi Baris Elementer (OBE)

Ada tiga jenis:

1. Tukar dua baris: `Ri ↔ Rj`
2. Kalikan satu baris dengan skalar `k ≠ 0`: `Ri ← k·Ri`
3. Tambahkan kelipatan baris lain: `Ri ← Ri + k·Rj`

**Kenapa OBE tidak mengubah solusi SPL?**
Tiap OBE sesuai dengan operasi pada persamaan yang bisa dibalik: menukar persamaan, mengalikan persamaan dengan angka tak nol, atau menambahkan kelipatan persamaan lain. Sistem hasilnya ekuivalen dengan sistem awal, jadi himpunan solusinya sama. Karena ketiganya bisa dibalik (ditukar lagi, dibagi `k`, dikurangi `k·Rj`), tidak ada solusi yang hilang atau bertambah.

Secara matriks, satu OBE sama dengan mengalikan dari kiri dengan **matriks elementer** `E` yang invertible. Jadi `Ax = b` menjadi `EAx = Eb`, dan karena `E` punya invers, solusinya sama.

## 2. Eliminasi Gauss-Jordan (`gaussJordan()`)

Tujuan: mengubah `[A | b]` menjadi **bentuk eselon baris tereduksi (RREF)**:
- tiap baris tak nol diawali angka 1 (pivot),
- pivot di baris bawah selalu di kolom lebih kanan,
- di kolom pivot, semua elemen lain nol.

Algoritma per kolom:
1. Cari baris dengan elemen tak nol di kolom itu. Kalau tidak ada, kolom itu tidak punya pivot (variabel bebas).
2. Tukar ke posisi pivot bila perlu (OBE 1).
3. Bagi baris dengan nilai pivot agar pivot = 1 (OBE 2).
4. Nolkan elemen lain di kolom itu, **atas dan bawah** (OBE 3).

*Beda dengan eliminasi Gauss biasa:* Gauss berhenti di bentuk eselon baris (nol hanya di bawah pivot) lalu memakai substitusi mundur. Gauss-Jordan juga menolkan elemen di atas pivot, sehingga solusi langsung terbaca.

**Kompleksitas:** sekitar O(n³) operasi aritmetika untuk matriks n × n.

## 3. Tiga jenis solusi (`analyzeSystem()`)

Setelah RREF, lihat rank (jumlah pivot) dan ada tidaknya baris `[0 0 … 0 | c]` dengan `c ≠ 0`:

| Kondisi | Hasil |
|---|---|
| Ada baris `0 = c`, `c ≠ 0` | **Tidak ada solusi** (kontradiksi) |
| Tidak ada kontradiksi dan rank = jumlah variabel | **Solusi tunggal** |
| Tidak ada kontradiksi dan rank < jumlah variabel | **Tak hingga banyak solusi**; variabel tanpa pivot menjadi parameter bebas |

Ini adalah **Teorema Kronecker–Capelli**: sistem konsisten ⇔ rank(A) = rank([A | b]).

Jumlah variabel bebas = jumlah variabel − rank(A).

## 4. Determinan (`determinant()`)

Matriks dieliminasi ke bentuk segitiga atas. Determinan matriks segitiga = hasil kali diagonal. Pengaruh OBE pada determinan:
- tukar dua baris → determinan **berganti tanda** (program menjaga ini lewat `det = det.neg()`),
- `Ri ← Ri + k·Rj` → determinan **tidak berubah**,
- `Ri ← k·Ri` → determinan dikali `k` (program tidak memakai ini di sini).

**Arti det(A) = 0:** A singular, baris-barisnya bergantung linier, rank < n, tidak punya invers, dan transformasi `x ↦ Ax` meratakan ruang (luas atau volume menjadi nol).

**Kenapa det ≠ 0 ⇔ punya invers?** Karena det(A) ≠ 0 ⇔ rank(A) = n ⇔ RREF = I ⇔ A bisa direduksi menjadi I dengan OBE.

## 5. Invers lewat Gauss-Jordan (`inverse()`)

Bentuk `[A | I]`, lalu reduksi bagian kiri menjadi `I`. Bagian kanan otomatis menjadi `A⁻¹`.

**Kenapa itu bekerja?** Jika rangkaian OBE `E₁, E₂, …, Eₖ` mengubah A menjadi I, maka `Eₖ⋯E₂E₁ · A = I`, artinya `Eₖ⋯E₂E₁ = A⁻¹`. Rangkaian OBE yang sama diterapkan ke I, sehingga hasilnya `Eₖ⋯E₁ · I = A⁻¹`.

Jika bagian kiri tidak bisa menjadi I (ada kolom tanpa pivot, rank < n), A singular.

## 6. Perkalian matriks (`multiply()`)

`(AB)ᵢⱼ = Σₖ Aᵢₖ · Bₖⱼ` (baris ke-i dari A dikali kolom ke-j dari B). Syarat: kolom A = baris B. Tidak komutatif: umumnya `AB ≠ BA`. Dipakai untuk memverifikasi `A · A⁻¹ = I`.

## 7. Hill Cipher (`js/hill.js`)

**Ide:** huruf A–Z = 0–25. Teks dipotong menjadi blok vektor `p` sepanjang n. Dengan kunci K (n × n):

- Enkripsi: `c = K·p (mod 26)`
- Dekripsi: `p = K⁻¹·c (mod 26)`

Ini transformasi linier pada vektor, tetapi dalam aritmetika modulo 26.

**Syarat kunci:** K punya invers modulo 26 ⇔ `gcd(det K, 26) = 1`. Alasannya: invers modular dari `det K` hanya ada bila `det K` koprima dengan 26. Karena 26 = 2 × 13, determinan tidak boleh genap dan tidak boleh kelipatan 13.

**Invers modular** (`modInverse()`): cari x dengan `a·x ≡ 1 (mod 26)` memakai Algoritma Euclid yang diperluas (mencari koefisien Bézout `a·x + 26·y = 1`).

**Invers kunci** (`invertKey()`): `K⁻¹ ≡ (det K)⁻¹ · adj(K) (mod 26)`, dengan `adj(K)` = transpose dari matriks kofaktor. Rumus ini berasal dari `A⁻¹ = adj(A) / det(A)`, di mana pembagian oleh `det` diganti perkalian dengan invers modularnya.

**Contoh lengkap, K = [[3,3],[2,5]], teks HELP:**
1. H=7, E=4, L=11, P=15, jadi blok `[7,4]` dan `[11,15]`.
2. `K·[7,4]ᵀ = [3·7+3·4, 2·7+5·4] = [33, 34] ≡ [7, 8]` → H, I.
3. `K·[11,15]ᵀ = [78, 97] ≡ [0, 19]` → A, T.
4. Ciphertext: **HIAT**.
5. Dekripsi: `det K = 15 − 6 = 9`, `9⁻¹ ≡ 3` (karena 9·3 = 27 ≡ 1). `adj K = [[5,−3],[−2,3]]`. `K⁻¹ = 3·adj K = [[15,−9],[−6,9]] ≡ [[15,17],[20,9]]`.

**Kenapa tidak pakai Gauss-Jordan biasa untuk invers kunci?**
Gauss-Jordan membagi dengan pivot, sehingga setiap elemen tak nol harus punya invers perkalian. Itu benar modulo bilangan prima, tetapi 26 bukan prima: misalnya 2 tidak punya invers modulo 26. Jadi pemilihan pivot menjadi rumit. Rumus adjoin tidak butuh pembagian selain oleh `det K`, yang sudah kita pastikan koprima dengan 26.

**Kelemahan Hill Cipher:** sepenuhnya linier, sehingga rentan terhadap *known-plaintext attack*: kalau penyerang tahu n pasang blok plaintext dan ciphertext, ia bisa menyelesaikan K dengan Gauss-Jordan (SPL lagi). Karena itu Hill Cipher dipakai untuk belajar, bukan keamanan nyata.

## 8. Kenapa pecahan, bukan desimal? (`fraction.js`)

Bilangan seperti 1/3 tidak bisa disimpan tepat dalam desimal biner. Galat kecil menumpuk selama eliminasi, dan elemen yang seharusnya 0 bisa menjadi `1e-17`, sehingga pivot atau deteksi singular bisa salah. Dengan pecahan (`BigInt` pembilang dan penyebut, disederhanakan dengan FPB), semua hitungan exact.

---

## Latihan pertanyaan lisan

1. Sebutkan tiga OBE dan jelaskan kenapa tidak mengubah solusi.
2. Apa beda eliminasi Gauss dan Gauss-Jordan?
3. Kapan SPL punya solusi tunggal, tak hingga, atau tidak ada? Kaitkan dengan rank.
4. Apa arti variabel bebas? Dari mana asal solusi parametrik di program?
5. Apa arti geometris det(A) = 0?
6. Kenapa `[A | I] → [I | A⁻¹]` menghasilkan invers?
7. Bagaimana determinan berubah akibat tiap OBE?
8. Kenapa kunci Hill Cipher harus punya `gcd(det K, 26) = 1`?
9. Hitung manual enkripsi satu blok dengan kunci 2 × 2.
10. Kenapa program memakai pecahan?
11. Tunjukkan bagian kode yang melakukan pivoting, dan jelaskan apa yang terjadi bila pivot nol.
12. Apa kelemahan Hill Cipher?

**Saran:** coba sendiri dulu menghitung satu soal 3 × 3 di kertas, lalu cocokkan dengan langkah-langkah di aplikasi. Kalau kamu bisa memprediksi langkah berikutnya sebelum menekan tombol, berarti kamu sudah siap.
