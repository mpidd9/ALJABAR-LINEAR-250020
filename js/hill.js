/**
 * hill.js
 * ------------------------------------------------------------
 * KONSEP ALJABAR LINIER: Perkalian matriks-vektor, determinan, invers
 * matriks (metode adjoin / kofaktor), dan aritmetika modular.
 *
 * HILL CIPHER
 *   Huruf A..Z dipetakan ke 0..25. Teks dibagi menjadi blok sepanjang n,
 *   tiap blok adalah vektor p (n x 1). Dengan matriks kunci K (n x n):
 *
 *        Enkripsi :  c = K · p      (mod 26)
 *        Dekripsi :  p = K⁻¹ · c    (mod 26)
 *
 *   K⁻¹ (mod 26) ada  <=>  gcd(det K, 26) = 1.
 *   Rumusnya:  K⁻¹ = (det K)⁻¹ · adj(K)   (mod 26)
 *   dengan (det K)⁻¹ adalah invers perkalian modular dari det K.
 *
 * Semua dihitung manual (tanpa library). Matriks berisi bilangan bulat biasa.
 */
(function (global) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const MOD = 26;

  // Modulo yang selalu non-negatif (operator % di JS bisa negatif)
  const mod = (a, m = MOD) => ((a % m) + m) % m;

  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b !== 0) {
      const t = a % b;
      a = b;
      b = t;
    }
    return a;
  }

  /**
   * Invers perkalian modular: cari x sehingga a·x ≡ 1 (mod m).
   * Memakai Algoritma Euclid yang Diperluas. Hanya ada bila gcd(a, m) = 1.
   */
  function modInverse(a, m = MOD) {
    a = mod(a, m);
    let [oldR, r] = [a, m];
    let [oldS, s] = [1, 0];
    while (r !== 0) {
      const q = Math.floor(oldR / r);
      [oldR, r] = [r, oldR - q * r];
      [oldS, s] = [s, oldS - q * s];
    }
    if (oldR !== 1) return null; // tidak punya invers
    return mod(oldS, m);
  }

  // Matriks minor: hapus baris i dan kolom j
  function minorMatrix(A, i, j) {
    return A.filter((_, r) => r !== i).map((row) => row.filter((_, c) => c !== j));
  }

  /** Determinan dengan ekspansi kofaktor sepanjang baris pertama (rekursif). */
  function det(A) {
    const n = A.length;
    if (n === 1) return A[0][0];
    if (n === 2) return A[0][0] * A[1][1] - A[0][1] * A[1][0];
    let sum = 0;
    for (let j = 0; j < n; j++) {
      const cofactorSign = j % 2 === 0 ? 1 : -1;
      sum += cofactorSign * A[0][j] * det(minorMatrix(A, 0, j));
    }
    return sum;
  }

  /** Adjoin = transpose dari matriks kofaktor. adj(A)[j][i] = C_ij */
  function adjugate(A) {
    const n = A.length;
    if (n === 1) return [[1]];
    const adj = [];
    for (let i = 0; i < n; i++) adj.push(new Array(n).fill(0));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const sign = (i + j) % 2 === 0 ? 1 : -1;
        adj[j][i] = sign * det(minorMatrix(A, i, j)); // perhatikan indeks tertukar (transpose)
      }
    }
    return adj;
  }

  function matMul(A, B, m = MOD) {
    const rows = A.length;
    const inner = B.length;
    const cols = B[0].length;
    const C = [];
    for (let i = 0; i < rows; i++) {
      const row = [];
      for (let j = 0; j < cols; j++) {
        let s = 0;
        for (let k = 0; k < inner; k++) s += A[i][k] * B[k][j];
        row.push(mod(s, m));
      }
      C.push(row);
    }
    return C;
  }

  function isIdentityMod(M) {
    return M.every((row, i) => row.every((v, j) => mod(v) === (i === j ? 1 : 0)));
  }

  /**
   * Menghitung K⁻¹ (mod 26) beserta langkah-langkahnya untuk ditampilkan.
   * @param {number[][]} K matriks kunci n x n (bilangan bulat)
   */
  function invertKey(K) {
    const n = K.length;
    const d = det(K);
    const dMod = mod(d);
    const g = gcd(dMod, MOD);
    const info = { det: d, detMod: dMod, gcd: g, invertible: g === 1 };

    if (!info.invertible) {
      info.reason =
        'det(K) = ' + d + ' ≡ ' + dMod + ' (mod 26), dan gcd(' + dMod + ', 26) = ' + g +
        ' ≠ 1, sehingga K tidak punya invers modulo 26. Pilih kunci lain.';
      return info;
    }

    const dInv = modInverse(dMod);
    const adj = adjugate(K);
    const inv = adj.map((row) => row.map((v) => mod(dInv * v)));

    info.detInverse = dInv;
    info.adjugate = adj;
    info.adjugateMod = adj.map((row) => row.map((v) => mod(v)));
    info.inverse = inv;
    info.check = isIdentityMod(matMul(K, inv)); // verifikasi K · K⁻¹ = I (mod 26)
    return info;
  }

  /** Bersihkan teks: huruf kapital A-Z saja */
  function cleanText(text) {
    return String(text).toUpperCase().replace(/[^A-Z]/g, '');
  }

  const toNums = (s) => Array.from(s).map((ch) => ch.charCodeAt(0) - 65);
  const toText = (arr) => arr.map((v) => String.fromCharCode(65 + mod(v))).join('');

  /**
   * Proses semua blok dengan matriks M:  hasil = M · blok  (mod 26)
   * Dipakai bersama oleh enkripsi (M = K) dan dekripsi (M = K⁻¹).
   */
  function transformBlocks(text, M, pad) {
    const n = M.length;
    let clean = cleanText(text);
    let padded = 0;
    if (pad) {
      while (clean.length % n !== 0) {
        clean += 'X'; // padding
        padded++;
      }
    } else if (clean.length % n !== 0) {
      throw new Error('Panjang ciphertext harus kelipatan ' + n + ' huruf.');
    }
    const nums = toNums(clean);
    const blocks = [];
    let out = '';
    for (let i = 0; i < nums.length; i += n) {
      const vec = nums.slice(i, i + n).map((v) => [v]); // vektor kolom n x 1
      const res = matMul(M, vec).map((r) => r[0]);
      blocks.push({
        input: clean.slice(i, i + n),
        vector: vec.map((r) => r[0]),
        result: res,
        output: toText(res),
      });
      out += toText(res);
    }
    return { text: out, blocks, padded, cleaned: clean };
  }

  function encrypt(plaintext, K) {
    const d = det(K);
    if (gcd(mod(d), MOD) !== 1) {
      throw new Error('Kunci tidak valid: det(K) = ' + d + ' tidak koprima dengan 26.');
    }
    return transformBlocks(plaintext, K, true);
  }

  function decrypt(ciphertext, K) {
    const info = invertKey(K);
    if (!info.invertible) throw new Error(info.reason);
    const res = transformBlocks(ciphertext, info.inverse, false);
    res.keyInfo = info;
    return res;
  }

  const api = {
    MOD,
    mod,
    gcd,
    modInverse,
    det,
    adjugate,
    matMul,
    invertKey,
    cleanText,
    encrypt,
    decrypt,
  };

  if (isNode) {
    module.exports = api;
  } else {
    global.LinAlg = global.LinAlg || {};
    global.LinAlg.Hill = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
