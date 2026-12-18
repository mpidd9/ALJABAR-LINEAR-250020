/**
 * fraction.js
 * ------------------------------------------------------------
 * Kelas Pecahan (Fraction) dengan BigInt agar hitungan EXACT.
 *
 * Kenapa perlu? Eliminasi Gauss sering menghasilkan angka seperti 1/3.
 * Kalau pakai desimal (0.3333...), muncul error pembulatan dan
 * pengecekan "apakah sama dengan nol?" bisa salah. Dengan pecahan,
 * 1/3 + 1/3 + 1/3 = 1 tepat.
 *
 * Tidak memakai library eksternal (sesuai ketentuan ujian lisan).
 */
(function (global) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;

  function bigAbs(x) {
    return x < 0n ? -x : x;
  }

  // FPB (gcd) dengan algoritma Euclid
  function gcd(a, b) {
    a = bigAbs(a);
    b = bigAbs(b);
    while (b !== 0n) {
      const t = a % b;
      a = b;
      b = t;
    }
    return a;
  }

  class Fraction {
    /**
     * @param {bigint|number|string} num pembilang
     * @param {bigint|number|string} den penyebut (default 1)
     */
    constructor(num, den = 1n) {
      num = BigInt(num);
      den = BigInt(den);
      if (den === 0n) throw new Error('Penyebut tidak boleh nol');
      // Tanda selalu disimpan di pembilang
      if (den < 0n) {
        num = -num;
        den = -den;
      }
      // Sederhanakan: bagi dengan FPB
      const g = gcd(num, den);
      this.n = num / g;
      this.d = den / g;
    }

    /**
     * Ubah teks menjadi pecahan. Format yang diterima:
     *   "5", "-3", "2/3", "-1/4", "0.5", "1,25" (koma desimal)
     */
    static parse(text) {
      const s = String(text).trim().replace(',', '.');
      if (s === '') return new Fraction(0);

      if (/^[+-]?\d+$/.test(s)) {
        return new Fraction(BigInt(s));
      }
      if (/^[+-]?\d+\s*\/\s*[+-]?\d+$/.test(s)) {
        const [a, b] = s.split('/').map((x) => BigInt(x.trim()));
        if (b === 0n) throw new Error('Penyebut tidak boleh nol: "' + text + '"');
        return new Fraction(a, b);
      }
      if (/^[+-]?\d*\.\d+$/.test(s)) {
        const neg = s.startsWith('-');
        const body = s.replace(/^[+-]/, '');
        const [ip, fp] = body.split('.');
        const num = BigInt((ip || '0') + fp);
        const den = 10n ** BigInt(fp.length);
        return new Fraction(neg ? -num : num, den);
      }
      throw new Error('Input tidak valid: "' + text + '"');
    }

    // ---- operasi aritmetika (hasilnya objek baru, objek lama tidak berubah) ----
    add(o) {
      return new Fraction(this.n * o.d + o.n * this.d, this.d * o.d);
    }
    sub(o) {
      return new Fraction(this.n * o.d - o.n * this.d, this.d * o.d);
    }
    mul(o) {
      return new Fraction(this.n * o.n, this.d * o.d);
    }
    div(o) {
      if (o.n === 0n) throw new Error('Pembagian dengan nol');
      return new Fraction(this.n * o.d, this.d * o.n);
    }
    neg() {
      return new Fraction(-this.n, this.d);
    }
    abs() {
      return new Fraction(bigAbs(this.n), this.d);
    }

    // ---- predikat ----
    isZero() {
      return this.n === 0n;
    }
    isNegative() {
      return this.n < 0n;
    }
    isInteger() {
      return this.d === 1n;
    }
    equals(o) {
      return this.n === o.n && this.d === o.d;
    }
    equalsInt(k) {
      return this.n === BigInt(k) && this.d === 1n;
    }

    toFloat() {
      return Number(this.n) / Number(this.d);
    }

    toString() {
      return this.d === 1n ? this.n.toString() : this.n + '/' + this.d;
    }
  }

  Fraction.gcd = gcd;

  if (isNode) {
    module.exports = Fraction;
  } else {
    global.LinAlg = global.LinAlg || {};
    global.LinAlg.Fraction = Fraction;
  }
})(typeof window !== 'undefined' ? window : globalThis);
