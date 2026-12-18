/**
 * gauss.js
 * ------------------------------------------------------------
 * KONSEP ALJABAR LINIER: Sistem Persamaan Linier (SPL), Operasi Baris
 * Elementer (OBE), Eliminasi Gauss-Jordan, Determinan, dan Invers Matriks.
 *
 * Semua ditulis dari nol (tanpa NumPy / math.js). Seluruh angka memakai
 * kelas Fraction supaya hitungannya exact.
 *
 * Tiga jenis OBE (Operasi Baris Elementer) yang dipakai:
 *   1) Tukar dua baris                 : Ri <-> Rj
 *   2) Kalikan baris dengan skalar != 0: Ri <- k * Ri
 *   3) Tambah kelipatan baris lain     : Ri <- Ri + k * Rj
 * Ketiganya TIDAK mengubah himpunan solusi SPL, karena masing-masing
 * dapat dibalik (invertible) dan hanya menghasilkan persamaan yang
 * ekuivalen.
 */
(function (global) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const Fraction = isNode ? require('./fraction.js') : global.LinAlg.Fraction;

  const ZERO = new Fraction(0);
  const ONE = new Fraction(1);

  const cloneMatrix = (M) => M.map((r) => r.slice());
  const R = (i) => 'R' + (i + 1); // label baris untuk penjelasan

  // Tampilkan koefisien: 1 -> "", bulat -> "2", pecahan -> "(1/3)"
  function coefText(f) {
    if (f.equalsInt(1)) return '';
    return f.isInteger() ? f.toString() : '(' + f.toString() + ')';
  }

  /**
   * Bentuk teks "c + a1*t1 + a2*t2 ..." untuk solusi parametrik.
   * @param {Fraction} c konstanta
   * @param {{coef: Fraction, name: string}[]} terms
   */
  function formatLinear(c, terms) {
    let out = '';
    if (!c.isZero()) out = c.toString();
    for (const t of terms) {
      if (t.coef.isZero()) continue;
      const neg = t.coef.isNegative();
      const abs = t.coef.abs();
      const body = coefText(abs) + t.name;
      if (out === '') {
        out = (neg ? '−' : '') + body;
      } else {
        out += (neg ? ' − ' : ' + ') + body;
      }
    }
    return out === '' ? '0' : out;
  }

  /**
   * ELIMINASI GAUSS-JORDAN
   * Mengubah matriks M menjadi bentuk eselon baris tereduksi (RREF)
   * dengan OBE, dan mencatat SETIAP langkah untuk ditampilkan.
   *
   * @param {Fraction[][]} M       matriks (boleh matriks augmented)
   * @param {number}       nCoef   banyak kolom yang boleh jadi pivot
   *                               (kolom sisanya = ruas kanan / augmented)
   * @returns {{matrix, steps, pivots, rank}}
   */
  function gaussJordan(M, nCoef) {
    const A = cloneMatrix(M);
    const m = A.length;
    const steps = [];
    const pivots = []; // {row, col}

    steps.push({
      type: 'awal',
      desc: 'Matriks awal',
      reason: 'Matriks augmented [A | b] dari sistem persamaan.',
      matrix: cloneMatrix(A),
      rows: [],
      pivot: null,
    });

    let row = 0; // baris pivot yang sedang dicari
    for (let col = 0; col < nCoef && row < m; col++) {
      // 1) Cari baris (dari 'row' ke bawah) dengan elemen kolom ini != 0
      let p = -1;
      for (let r = row; r < m; r++) {
        if (!A[r][col].isZero()) {
          p = r;
          break;
        }
      }
      if (p === -1) continue; // tidak ada pivot -> kolom ini variabel bebas

      // 2) OBE jenis 1: tukar baris bila pivot belum di posisi 'row'
      if (p !== row) {
        const tmp = A[row];
        A[row] = A[p];
        A[p] = tmp;
        steps.push({
          type: 'tukar',
          desc: R(row) + ' ↔ ' + R(p),
          reason:
            'Elemen pada baris ' + (row + 1) + ', kolom ' + (col + 1) +
            ' bernilai 0, jadi baris ditukar dengan baris yang elemennya tidak nol.',
          matrix: cloneMatrix(A),
          rows: [row, p],
          pivot: { row, col },
        });
      }

      // 3) OBE jenis 2: jadikan pivot = 1 dengan membagi seluruh baris
      const pv = A[row][col];
      if (!pv.equalsInt(1)) {
        A[row] = A[row].map((x) => x.div(pv));
        steps.push({
          type: 'normalisasi',
          desc: R(row) + ' ← ' + R(row) + ' ÷ ' + (pv.isNegative() || !pv.isInteger() ? '(' + pv + ')' : pv),
          reason:
            'Membagi seluruh baris dengan pivot (' + pv + ') agar pivot menjadi 1.',
          matrix: cloneMatrix(A),
          rows: [row],
          pivot: { row, col },
        });
      }

      // 4) OBE jenis 3: nolkan semua elemen lain di kolom pivot
      //    (di atas DAN di bawah -> ini yang membedakan Gauss-Jordan)
      for (let r = 0; r < m; r++) {
        if (r === row) continue;
        const f = A[r][col];
        if (f.isZero()) continue;
        A[r] = A[r].map((x, j) => x.sub(f.mul(A[row][j])));
        const sign = f.isNegative() ? '+' : '−';
        steps.push({
          type: 'eliminasi',
          desc:
            R(r) + ' ← ' + R(r) + ' ' + sign + ' ' + coefText(f.abs()) +
            (f.abs().equalsInt(1) ? '' : '·') + R(row),
          reason:
            'Membuat elemen baris ' + (r + 1) + ', kolom ' + (col + 1) +
            ' (sebelumnya ' + f + ') menjadi 0.',
          matrix: cloneMatrix(A),
          rows: [r],
          pivot: { row, col },
        });
      }

      pivots.push({ row, col });
      row++;
    }

    return { matrix: A, steps, pivots, rank: pivots.length };
  }

  /**
   * Menganalisis hasil RREF dari matriks augmented [A | b].
   * Tiga kemungkinan: solusi tunggal, tak hingga banyak, atau tidak ada.
   * (Teorema Kronecker-Capelli: bandingkan rank(A) dengan rank([A|b]).)
   */
  function analyzeSystem(rref, pivots, nVars) {
    const m = rref.length;

    // Baris [0 0 ... 0 | c] dengan c != 0  =>  0 = c  =>  kontradiksi
    for (let r = 0; r < m; r++) {
      let allZero = true;
      for (let c = 0; c < nVars; c++) {
        if (!rref[r][c].isZero()) {
          allZero = false;
          break;
        }
      }
      if (allZero && !rref[r][nVars].isZero()) {
        return {
          status: 'tak-ada',
          message:
            'Baris ' + (r + 1) + ' menjadi 0 = ' + rref[r][nVars] +
            ' (kontradiksi), sehingga sistem tidak punya solusi.',
          solution: [],
        };
      }
    }

    const names = [];
    for (let j = 0; j < nVars; j++) names.push('x' + (j + 1));

    if (pivots.length === nVars) {
      // Setiap variabel punya pivot -> solusi tunggal
      const solution = names.map((name) => ({ name, text: '', value: null }));
      for (const pv of pivots) {
        const val = rref[pv.row][nVars];
        solution[pv.col].value = val;
        solution[pv.col].text = val.toString();
      }
      return {
        status: 'unik',
        message: 'Sistem punya tepat satu solusi (rank = banyak variabel = ' + nVars + ').',
        solution,
      };
    }

    // Ada kolom tanpa pivot -> variabel bebas -> solusi tak hingga banyak
    const pivotCol = new Set(pivots.map((p) => p.col));
    const freeCols = [];
    for (let j = 0; j < nVars; j++) if (!pivotCol.has(j)) freeCols.push(j);

    const solution = names.map((name, j) => {
      if (!pivotCol.has(j)) {
        const idx = freeCols.indexOf(j) + 1;
        return { name, text: 't' + idx + ' (bebas)', value: null };
      }
      const pv = pivots.find((p) => p.col === j);
      const terms = freeCols.map((fc, i) => ({
        coef: rref[pv.row][fc].neg(),
        name: 't' + (i + 1),
      }));
      return { name, text: formatLinear(rref[pv.row][nVars], terms), value: null };
    });

    return {
      status: 'tak-hingga',
      message:
        'Sistem punya tak hingga banyak solusi (rank = ' + pivots.length +
        ' < ' + nVars + ' variabel, ada ' + freeCols.length + ' variabel bebas).',
      solution,
    };
  }

  /**
   * Menyelesaikan SPL  A x = b  dengan Gauss-Jordan.
   * @param {Fraction[][]} A  matriks koefisien (m x n)
   * @param {Fraction[]}   b  ruas kanan (panjang m)
   */
  function solveSystem(A, b) {
    const m = A.length;
    const n = A[0].length;
    const aug = A.map((row, i) => row.concat([b[i]]));
    const gj = gaussJordan(aug, n);
    const analysis = analyzeSystem(gj.matrix, gj.pivots, n);
    return Object.assign({}, gj, { analysis, nVars: n, nEq: m });
  }

  /**
   * DETERMINAN lewat eliminasi (matriks segitiga atas).
   *  - tukar dua baris  -> tanda determinan berganti
   *  - OBE jenis 3      -> determinan tidak berubah
   *  - det = hasil kali diagonal * (tanda)
   */
  function determinant(A) {
    const n = A.length;
    const M = cloneMatrix(A);
    let det = ONE;
    for (let c = 0; c < n; c++) {
      let p = -1;
      for (let r = c; r < n; r++) {
        if (!M[r][c].isZero()) {
          p = r;
          break;
        }
      }
      if (p === -1) return ZERO; // kolom nol -> determinan 0
      if (p !== c) {
        const tmp = M[c];
        M[c] = M[p];
        M[p] = tmp;
        det = det.neg();
      }
      det = det.mul(M[c][c]);
      for (let r = c + 1; r < n; r++) {
        const f = M[r][c].div(M[c][c]);
        if (f.isZero()) continue;
        M[r] = M[r].map((x, j) => x.sub(f.mul(M[c][j])));
      }
    }
    return det;
  }

  function identity(n) {
    const I = [];
    for (let i = 0; i < n; i++) {
      const row = [];
      for (let j = 0; j < n; j++) row.push(i === j ? ONE : ZERO);
      I.push(row);
    }
    return I;
  }

  /** Perkalian matriks: C[i][j] = sum_k A[i][k] * B[k][j] */
  function multiply(A, B) {
    const m = A.length;
    const p = B.length;
    const n = B[0].length;
    const C = [];
    for (let i = 0; i < m; i++) {
      const row = [];
      for (let j = 0; j < n; j++) {
        let s = ZERO;
        for (let k = 0; k < p; k++) s = s.add(A[i][k].mul(B[k][j]));
        row.push(s);
      }
      C.push(row);
    }
    return C;
  }

  /**
   * INVERS MATRIKS dengan metode Gauss-Jordan:
   *   [ A | I ]  --OBE-->  [ I | A^-1 ]
   * Bila bagian kiri tidak bisa menjadi I, matriks singular (tidak punya invers).
   */
  function inverse(A) {
    const n = A.length;
    const I = identity(n);
    const aug = A.map((row, i) => row.concat(I[i]));
    const gj = gaussJordan(aug, n);
    const invertible = gj.rank === n;
    return {
      invertible,
      inverse: invertible ? gj.matrix.map((row) => row.slice(n)) : null,
      steps: gj.steps,
      rank: gj.rank,
    };
  }

  const api = {
    gaussJordan,
    analyzeSystem,
    solveSystem,
    determinant,
    identity,
    multiply,
    inverse,
    formatLinear,
  };

  if (isNode) {
    module.exports = api;
  } else {
    global.LinAlg = global.LinAlg || {};
    global.LinAlg.Gauss = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
