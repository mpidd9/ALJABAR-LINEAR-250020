const F = require('../js/fraction.js');
const G = require('../js/gauss.js');
const H = require('../js/hill.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('GAGAL:', m); } };
const M = (rows) => rows.map(r => r.map(x => F.parse(x)));
const sol = (A, b) => G.solveSystem(M(A), b.map(x => F.parse(x)));

// Fraction
ok(F.parse('1/3').add(F.parse('1/3')).add(F.parse('1/3')).equalsInt(1), '1/3*3');
ok(F.parse('0.5').toString() === '1/2', 'desimal');
ok(F.parse('-4/6').toString() === '-2/3', 'sederhana');

// Solusi tunggal
let r = sol([[2,1,-1],[-3,-1,2],[-2,1,2]], [8,-11,-3]);
ok(r.analysis.status === 'unik', 'unik');
ok(r.analysis.solution.map(s => s.text).join() === '2,3,-1', 'nilai unik ' + r.analysis.solution.map(s=>s.text));

// Pivot nol -> tukar baris
r = sol([[0,1],[1,1]], [1,3]);
ok(r.analysis.status === 'unik' && r.analysis.solution.map(s=>s.text).join()==='2,1', 'tukar baris');
ok(r.steps.some(s => s.type === 'tukar'), 'ada langkah tukar');

// Tidak ada solusi
r = sol([[1,1],[2,2]], [1,3]);
ok(r.analysis.status === 'tak-ada', 'tak ada');

// Tak hingga
r = sol([[1,1,1],[1,-1,0]], [3,1]);
ok(r.analysis.status === 'tak-hingga', 'tak hingga');
console.log('tak hingga:', r.analysis.solution.map(s => s.name + '=' + s.text).join(' ; '));

// Pecahan exact
r = sol([[3,1],[1,2]], [1,1]);
ok(r.analysis.solution.map(s=>s.text).join() === '1/5,2/5', 'pecahan ' + r.analysis.solution.map(s=>s.text));

// Determinan & invers
ok(G.determinant(M([[1,2],[3,4]])).equalsInt(-2), 'det 2x2');
ok(G.determinant(M([[2,0,1],[1,3,2],[1,1,1]])).equalsInt(0*0 + 2*(3-2) - 0 + 1*(1-3)), 'det 3x3');
ok(G.determinant(M([[1,2],[2,4]])).isZero(), 'det singular');
let inv = G.inverse(M([[1,2],[3,4]]));
ok(inv.invertible && inv.inverse.map(r=>r.join('|')).join(';') === '-2|1;3/2|-1/2', 'invers');
ok(G.multiply(M([[1,2],[3,4]]), inv.inverse).every((row,i)=>row.every((v,j)=>v.equalsInt(i===j?1:0))), 'A*Ainv=I');
ok(!G.inverse(M([[1,2],[2,4]])).invertible, 'singular tak punya invers');

// Hill
ok(H.modInverse(3) === 9 && H.modInverse(2) === null, 'modInverse');
const K = [[3,3],[2,5]];
ok(H.encrypt('HELP', K).text === 'HIAT', 'enkripsi HELP -> ' + H.encrypt('HELP', K).text);
ok(H.decrypt('HIAT', K).text === 'HELP', 'dekripsi');
const K3 = [[6,24,1],[13,16,10],[20,17,15]];
const e = H.encrypt('ACT', K3);
ok(e.text === 'POH', 'K3 ACT -> ' + e.text);
ok(H.decrypt('POH', K3).text === 'ACT', 'K3 dekripsi');
const msg = 'SAMPAI JUMPA DI UJIAN';
const c = H.encrypt(msg, K3);
ok(H.decrypt(c.text, K3).text.startsWith(H.cleanText(msg)), 'roundtrip');
let thrown = false; try { H.encrypt('A', [[2,4],[1,2]]); } catch (x) { thrown = true; }
ok(thrown, 'kunci tidak valid ditolak');
ok(H.invertKey(K3).check === true, 'K*Kinv=I mod 26');

console.log(`Lulus ${pass}, gagal ${fail}`);
process.exit(fail ? 1 : 0);
