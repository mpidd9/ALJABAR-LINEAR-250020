/**
 * app.js
 * ------------------------------------------------------------
 * Lapisan tampilan (UI). Tidak ada perhitungan aljabar linier di sini;
 * semua hitungan dipanggil dari gauss.js, hill.js, dan fraction.js.
 */
(function () {
  'use strict';

  const { Fraction, Gauss, Hill } = window.LinAlg;
  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (s) =>
    String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ------------------------------------------------------------
   * Tampilan angka & matriks
   * ---------------------------------------------------------- */

  // "-1/3" -> pecahan bertingkat; bilangan lain apa adanya
  function fracHTML(text) {
    const s = String(text);
    const m = /^(-?\d+)\/(\d+)$/.exec(s);
    if (!m) return esc(s);
    return '<span class="frac"><span>' + m[1] + '</span><span>' + m[2] + '</span></span>';
  }

  /**
   * @param {Array<Array>} M     matriks (Fraction atau angka)
   * @param {object} o           { sep: indeks kolom pertama bagian kanan,
   *                               rows: baris yang di-highlight,
   *                               pivot: {row, col} }
   */
  function matrixHTML(M, o = {}) {
    const hi = o.rows || [];
    const sep = o.sep == null ? -1 : o.sep;
    let h = '<div class="mx-wrap"><table class="mx">';
    M.forEach((row, i) => {
      h += '<tr' + (hi.includes(i) ? ' class="hi"' : '') + '>';
      row.forEach((v, j) => {
        const cls = [];
        if (j === sep) cls.push('sep');
        if (o.pivot && o.pivot.row === i && o.pivot.col === j) cls.push('pivot');
        h += '<td' + (cls.length ? ' class="' + cls.join(' ') + '"' : '') + '>' + fracHTML(v) + '</td>';
      });
      h += '</tr>';
    });
    return h + '</table></div>';
  }

  /* ------------------------------------------------------------
   * Grid input matriks
   * ---------------------------------------------------------- */

  function buildGrid(container, rows, cols, o = {}) {
    container.style.setProperty('--cols', cols);
    container.innerHTML = '';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.autocomplete = 'off';
        inp.spellcheck = false;
        inp.value = o.values && o.values[r] && o.values[r][c] != null ? String(o.values[r][c]) : '0';
        const isB = o.augmented && c === cols - 1;
        inp.setAttribute('aria-label', isB ? 'b' + (r + 1) : (o.name || 'a') + (r + 1) + (c + 1));
        if (isB) inp.className = 'aug';
        container.appendChild(inp);
      }
    }
  }

  function readGrid(container, rows, cols) {
    const inputs = container.querySelectorAll('input');
    const out = [];
    for (let r = 0; r < rows; r++) {
      const row = [];
      for (let c = 0; c < cols; c++) row.push(inputs[r * cols + c].value);
      out.push(row);
    }
    return out;
  }

  function parseFractions(strs) {
    return strs.map((row, i) =>
      row.map((s, j) => {
        try {
          return Fraction.parse(s);
        } catch (e) {
          throw new Error('Baris ' + (i + 1) + ', kolom ' + (j + 1) + ': ' + e.message);
        }
      })
    );
  }

  function fillSelect(sel, from, to, selected) {
    sel.innerHTML = '';
    for (let i = from; i <= to; i++) {
      const o = document.createElement('option');
      o.value = i;
      o.textContent = i;
      if (i === selected) o.selected = true;
      sel.appendChild(o);
    }
  }

  function showError(el, msg) {
    el.textContent = msg;
    el.hidden = false;
  }
  function clearError(el) {
    el.hidden = true;
    el.textContent = '';
  }

  /* ------------------------------------------------------------
   * Penampil langkah (Langkah berikutnya / mundur / semua)
   * ---------------------------------------------------------- */

  const STEP_LABEL = { awal: 'Awal', tukar: 'Tukar baris', normalisasi: 'Normalisasi', eliminasi: 'Eliminasi' };

  function createViewer(container) {
    container.innerHTML =
      '<div class="viewer-controls">' +
      '<button data-act="prev">← Mundur</button>' +
      '<button data-act="next" class="primary">Langkah berikutnya →</button>' +
      '<button data-act="all">Langsung ke hasil</button>' +
      '<button data-act="reset">Ulangi</button>' +
      '<span class="counter"></span></div>' +
      '<div class="stage"></div>' +
      '<details class="log" open><summary>Riwayat operasi baris</summary><ol class="log-list"></ol></details>' +
      '<div class="final"></div>';

    const stage = $('.stage', container);
    const logEl = $('.log-list', container);
    const finalEl = $('.final', container);
    const counter = $('.counter', container);
    const btn = (a) => $('[data-act="' + a + '"]', container);
    let data = null;
    let idx = 0;

    function render() {
      if (!data) {
        container.hidden = true;
        return;
      }
      container.hidden = false;
      const last = data.steps.length - 1;
      const s = data.steps[idx];
      stage.innerHTML =
        '<div class="step-head"><span class="badge b-' + s.type + '">' + STEP_LABEL[s.type] + '</span>' +
        '<code class="op">' + esc(s.desc) + '</code></div>' +
        '<p class="reason">' + esc(s.reason) + '</p>' +
        matrixHTML(s.matrix, { sep: data.sep, rows: s.rows, pivot: s.pivot });
      logEl.innerHTML = data.steps
        .slice(1, idx + 1)
        .map((t, i) => '<li' + (i + 1 === idx ? ' class="now"' : '') + '><code>' + esc(t.desc) + '</code></li>')
        .join('');
      counter.textContent = 'Langkah ' + idx + ' dari ' + last;
      btn('prev').disabled = idx === 0;
      btn('next').disabled = idx === last;
      btn('all').disabled = idx === last;
      finalEl.innerHTML = idx === last ? data.final : '';
    }

    container.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b || !data) return;
      const last = data.steps.length - 1;
      const act = b.dataset.act;
      if (act === 'next') idx = Math.min(last, idx + 1);
      else if (act === 'prev') idx = Math.max(0, idx - 1);
      else if (act === 'all') idx = last;
      else if (act === 'reset') idx = 0;
      render();
    });

    return {
      load(d) {
        data = d;
        idx = 0;
        render();
      },
      hide() {
        data = null;
        render();
      },
    };
  }

  /* ------------------------------------------------------------
   * Tab
   * ---------------------------------------------------------- */
  const tabs = document.querySelectorAll('[role="tab"]');
  tabs.forEach((t) =>
    t.addEventListener('click', () => {
      tabs.forEach((x) => {
        const on = x === t;
        x.setAttribute('aria-selected', String(on));
        document.getElementById(x.dataset.panel).hidden = !on;
      });
    })
  );

  /* ============================================================
   * MODUL 1: SOLVER SPL
   * ========================================================== */
  const SPL_PRESETS = {
    unik: { label: 'Solusi tunggal (3 × 3)', A: [[2, 1, -1], [-3, -1, 2], [-2, 1, 2]], b: [8, -11, -3] },
    tukar: { label: 'Pivot nol, perlu tukar baris', A: [[0, 2, 1], [1, 1, 1], [2, 1, -1]], b: [4, 6, 1] },
    pecahan: { label: 'Jawaban berupa pecahan', A: [[3, 1], [1, 2]], b: [1, 1] },
    taktunggal: { label: 'Tak hingga banyak solusi', A: [[1, 1, 1], [1, -1, 0]], b: [3, 1] },
    takada: { label: 'Tidak ada solusi', A: [[1, 1], [2, 2]], b: [1, 3] },
  };

  const splRows = $('#spl-rows');
  const splCols = $('#spl-cols');
  const splPreset = $('#spl-preset');
  const splGrid = $('#spl-grid');
  const splError = $('#spl-error');
  const splViewer = createViewer($('#spl-viewer'));

  fillSelect(splRows, 1, 6, 3);
  fillSelect(splCols, 1, 6, 3);
  Object.keys(SPL_PRESETS).forEach((k) => {
    const o = document.createElement('option');
    o.value = k;
    o.textContent = SPL_PRESETS[k].label;
    splPreset.appendChild(o);
  });

  function loadSplPreset(key) {
    const p = SPL_PRESETS[key];
    const m = p.A.length;
    const n = p.A[0].length;
    splRows.value = m;
    splCols.value = n;
    buildGrid(splGrid, m, n + 1, { augmented: true, values: p.A.map((row, i) => row.concat([p.b[i]])) });
    clearError(splError);
    splViewer.hide();
  }

  function resizeSplGrid() {
    const oldM = splGrid.querySelectorAll('input').length;
    const m = +splRows.value;
    const n = +splCols.value;
    // pertahankan isi lama bila masih muat
    const oldCols = +splGrid.style.getPropertyValue('--cols') || n + 1;
    const oldRows = oldCols ? oldM / oldCols : 0;
    const old = oldRows ? readGrid(splGrid, oldRows, oldCols) : [];
    const values = [];
    for (let r = 0; r < m; r++) {
      const row = [];
      for (let c = 0; c < n; c++) row.push(old[r] && c < oldCols - 1 ? old[r][c] : '0');
      row.push(old[r] ? old[r][oldCols - 1] : '0');
      values.push(row);
    }
    buildGrid(splGrid, m, n + 1, { augmented: true, values });
    splViewer.hide();
  }

  splRows.addEventListener('change', resizeSplGrid);
  splCols.addEventListener('change', resizeSplGrid);
  splPreset.addEventListener('change', () => loadSplPreset(splPreset.value));

  const STATUS_LABEL = {
    unik: 'Solusi tunggal',
    'tak-ada': 'Tidak ada solusi',
    'tak-hingga': 'Solusi tak hingga banyak',
  };

  function splFinalHTML(res, A, b) {
    const a = res.analysis;
    let h = '<div class="result ' + a.status + '"><strong>' + STATUS_LABEL[a.status] + '</strong>';
    h += '<p>' + esc(a.message) + '</p>';
    if (a.solution.length) {
      h += '<ul class="sol">';
      a.solution.forEach((s) => {
        h += '<li>' + esc(s.name) + ' = ' + (s.value ? fracHTML(s.text) : esc(s.text)) + '</li>';
      });
      h += '</ul>';
    }
    if (a.status === 'unik') {
      h += '<div class="check"><div>Verifikasi (substitusi ke persamaan awal):</div>';
      A.forEach((row, i) => {
        let sum = new Fraction(0);
        row.forEach((v, j) => {
          sum = sum.add(v.mul(a.solution[j].value));
        });
        const ok = sum.equals(b[i]);
        h += '<div>Persamaan ' + (i + 1) + ': ' + esc(sum.toString()) + ' = ' + esc(b[i].toString()) +
          ' <span class="' + (ok ? 'ok' : '') + '">' + (ok ? '✓' : '✗') + '</span></div>';
      });
      h += '</div>';
    }
    h += '<p class="check">rank(A) = ' + res.rank + ', banyak variabel = ' + res.nVars + '</p></div>';
    return h;
  }

  $('#spl-solve').addEventListener('click', () => {
    clearError(splError);
    try {
      const m = +splRows.value;
      const n = +splCols.value;
      const M = parseFractions(readGrid(splGrid, m, n + 1));
      const A = M.map((row) => row.slice(0, n));
      const b = M.map((row) => row[n]);
      const res = Gauss.solveSystem(A, b);
      splViewer.load({ steps: res.steps, sep: n, final: splFinalHTML(res, A, b) });
      $('#spl-viewer').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (e) {
      splViewer.hide();
      showError(splError, e.message);
    }
  });

  loadSplPreset('unik');

  /* ============================================================
   * MODUL 2: DETERMINAN & INVERS
   * ========================================================== */
  const mxSize = $('#mx-size');
  const mxGrid = $('#mx-grid');
  const mxError = $('#mx-error');
  const mxDetOut = $('#mx-det-out');
  const mxViewer = createViewer($('#mx-viewer'));

  fillSelect(mxSize, 1, 5, 3);
  const MX_DEFAULT = [[2, 1, 1], [1, 3, 2], [1, 0, 0]];

  function resetMxGrid() {
    const n = +mxSize.value;
    const vals = [];
    for (let i = 0; i < n; i++) {
      const row = [];
      for (let j = 0; j < n; j++) {
        row.push(n === 3 ? MX_DEFAULT[i][j] : i === j ? 2 : j === i + 1 ? 1 : 0);
      }
      vals.push(row);
    }
    buildGrid(mxGrid, n, n, { values: vals });
    mxViewer.hide();
    mxDetOut.hidden = true;
    clearError(mxError);
  }
  mxSize.addEventListener('change', resetMxGrid);
  resetMxGrid();

  function readSquare() {
    const n = +mxSize.value;
    return parseFractions(readGrid(mxGrid, n, n));
  }

  $('#mx-det').addEventListener('click', () => {
    clearError(mxError);
    try {
      const A = readSquare();
      const d = Gauss.determinant(A);
      mxDetOut.hidden = false;
      mxDetOut.innerHTML =
        '<strong>det(A) = ' + fracHTML(d.toString()) + '</strong>' +
        '<p>' + (d.isZero()
          ? 'Determinan nol, jadi A singular: tidak punya invers, dan baris-barisnya bergantung linier.'
          : 'Determinan tidak nol, jadi A punya invers (kolom-kolomnya bebas linier).') + '</p>' +
        '<p class="hint small">Dihitung dengan eliminasi ke bentuk segitiga atas: hasil kali diagonal, dan tanda berganti setiap kali dua baris ditukar.</p>';
    } catch (e) {
      mxDetOut.hidden = true;
      showError(mxError, e.message);
    }
  });

  $('#mx-inv').addEventListener('click', () => {
    clearError(mxError);
    try {
      const A = readSquare();
      const n = A.length;
      const res = Gauss.inverse(A);
      let fin;
      if (res.invertible) {
        const prod = Gauss.multiply(A, res.inverse);
        fin = '<div class="result unik"><strong>A⁻¹ ditemukan</strong>' +
          '<p>Bagian kiri [A | I] berhasil menjadi I, sehingga bagian kanan adalah A⁻¹.</p>' +
          matrixHTML(res.inverse) +
          '<div class="check">Verifikasi A · A⁻¹ = I:</div>' + matrixHTML(prod) + '</div>';
      } else {
        fin = '<div class="result tak-ada"><strong>Tidak punya invers</strong>' +
          '<p>Hanya ' + res.rank + ' pivot dari ' + n + ' kolom (rank &lt; n), jadi A singular dan det(A) = 0.</p></div>';
      }
      mxViewer.load({ steps: res.steps, sep: n, final: fin });
    } catch (e) {
      mxViewer.hide();
      showError(mxError, e.message);
    }
  });

  /* ============================================================
   * MODUL 3: HILL CIPHER
   * ========================================================== */
  const HILL_KEYS = {
    2: [[3, 3], [2, 5]],
    3: [[6, 24, 1], [13, 16, 10], [20, 17, 15]],
    4: [[1, 2, 3, 4], [0, 1, 5, 6], [0, 0, 1, 7], [0, 0, 0, 1]],
  };
  const hillSize = $('#hill-size');
  const hillGrid = $('#hill-grid');
  const hillError = $('#hill-error');
  const hillOut = $('#hill-out');

  fillSelect(hillSize, 2, 4, 2);

  function resetHillKey() {
    const n = +hillSize.value;
    buildGrid(hillGrid, n, n, { values: HILL_KEYS[n], name: 'k' });
    hillOut.hidden = true;
    clearError(hillError);
  }
  hillSize.addEventListener('change', resetHillKey);
  resetHillKey();

  function readKey() {
    const n = +hillSize.value;
    return readGrid(hillGrid, n, n).map((row, i) =>
      row.map((s, j) => {
        const t = s.trim();
        if (!/^-?\d+$/.test(t)) {
          throw new Error('Kunci harus berisi bilangan bulat (baris ' + (i + 1) + ', kolom ' + (j + 1) + ').');
        }
        return parseInt(t, 10);
      })
    );
  }

  function keyInfoHTML(info) {
    let h = '<h3>Kunci dan inversnya (mod 26)</h3><dl class="kv">';
    h += '<dt>det(K)</dt><dd>' + info.det + ' ≡ ' + info.detMod + ' (mod 26)</dd>';
    h += '<dt>gcd(' + info.detMod + ', 26)</dt><dd>' + info.gcd + ' ' +
      (info.invertible ? '<span class="pill ok">punya invers</span>' : '<span class="pill bad">tidak punya invers</span>') + '</dd>';
    if (info.invertible) {
      h += '<dt>(det K)⁻¹</dt><dd>' + info.detInverse + ' &nbsp;(karena ' + info.detMod + ' · ' + info.detInverse + ' ≡ 1 mod 26)</dd>';
    }
    h += '</dl>';
    if (info.invertible) {
      h += '<div class="row" style="align-items:flex-start;gap:28px">' +
        '<div><div class="label">adj(K)</div>' + matrixHTML(info.adjugate) + '</div>' +
        '<div><div class="label">K⁻¹ = (det K)⁻¹ · adj(K) mod 26</div>' + matrixHTML(info.inverse) + '</div></div>';
      h += '<p class="check">Verifikasi K · K⁻¹ ≡ I (mod 26): <span class="' + (info.check ? 'ok' : '') + '">' + (info.check ? '✓' : '✗') + '</span></p>';
    }
    return h;
  }

  function blocksTableHTML(blocks, M, label) {
    let h = '<h3>Perhitungan tiap blok</h3><div class="table-scroll"><table class="plain"><thead><tr>' +
      '<th>Blok</th><th>Vektor</th><th>' + label + ' · vektor</th><th>mod 26</th><th>Huruf</th></tr></thead><tbody>';
    blocks.forEach((b) => {
      const raw = M.map((row) => row.reduce((s, v, k) => s + v * b.vector[k], 0));
      h += '<tr><td class="num">' + esc(b.input) + '</td><td class="num">[' + b.vector.join(', ') + ']</td>' +
        '<td class="num">[' + raw.join(', ') + ']</td><td class="num">[' + b.result.join(', ') + ']</td>' +
        '<td class="num">' + esc(b.output) + '</td></tr>';
    });
    return h + '</tbody></table></div>';
  }

  function runHill(mode) {
    clearError(hillError);
    try {
      const K = readKey();
      const raw = $('#hill-text').value;
      if (Hill.cleanText(raw) === '') throw new Error('Teks kosong. Masukkan minimal satu huruf A–Z.');

      let res, M, title, label;
      if (mode === 'enc') {
        res = Hill.encrypt(raw, K);
        M = K;
        title = 'Ciphertext';
        label = 'K';
      } else {
        res = Hill.decrypt(raw, K);
        M = res.keyInfo.inverse;
        title = 'Plaintext';
        label = 'K⁻¹';
      }
      const info = mode === 'enc' ? Hill.invertKey(K) : res.keyInfo;

      let h = '<div class="out-head"><div><div class="label">' + title + '</div>' +
        '<div class="big mono" id="hill-result">' + esc(res.text) + '</div></div>' +
        '<button id="hill-copy">Salin</button></div>';
      h += '<p class="hint">Teks yang diproses: <code>' + esc(res.cleaned) + '</code>' +
        (res.padded ? ' (ditambah ' + res.padded + ' huruf X sebagai padding)' : '') + '</p>';
      h += blocksTableHTML(res.blocks, M, label);
      h += keyInfoHTML(info);

      hillOut.innerHTML = h;
      hillOut.hidden = false;
      $('#hill-copy').addEventListener('click', () => {
        try {
          navigator.clipboard.writeText(res.text);
          $('#hill-copy').textContent = 'Tersalin ✓';
        } catch (e) {
          $('#hill-copy').textContent = 'Salin manual';
        }
      });
    } catch (e) {
      hillOut.hidden = true;
      showError(hillError, e.message);
    }
  }

  $('#hill-enc').addEventListener('click', () => runHill('enc'));
  $('#hill-dec').addEventListener('click', () => runHill('dec'));
})();
