const test = require('node:test');
const assert = require('node:assert/strict');
const AYAR = require('../js/ayarlar.js');
const M = require('../js/motor.js');

const yeni = (ek = {}) => M.yeniOyun(['A', 'B'], { ...AYAR, baslangicParasi: 100, ...ek });
const zar = (n) => () => (n - 1) / 6 + 0.01;
// Verilen kare türünün hemen gerisine koyup 1 attırır
function gel(d, tur, rnd = zar(1)) {
  M.siradaki(d).yer = d.ayar.tahta.indexOf(tur) - 1;
  return M.zarAt(d, rnd);
}
const kartla = (kart) => yeni({ sansKartlari: [kart] });

test('tahtada anlatılan sayıda kare var', () => {
  const say = {};
  for (const k of AYAR.tahta) say[k] = (say[k] || 0) + 1;
  assert.deepEqual(say, { baslangic: 1, kuyumcu: 2, magaza: 1, sans: 4, bos: 2, komur: 4, bakir: 3, bor: 1, altin: 1, elmas: 1 });
});

test('her kazma tam bir maden açar', () => {
  const sirayla = [null, 'tahta', 'tas', 'demir', 'altin'];
  Object.keys(AYAR.madenler).forEach((m, i) => {
    for (let s = 0; s < 5; s++) {
      const d = yeni();
      d.oyuncular[0].kazmalar = sirayla.slice(1, s + 1);
      gel(d, m);
      assert.equal(d.oyuncular[0].madenler[m], s >= i ? 1 : 0, `${m}, seviye ${s}`);
    }
  });
});

test('madenler ve kazmalar yalnızca kuyumcuda satılır', () => {
  const d = yeni();
  const o = d.oyuncular[0];
  o.madenler.bakir = 3; o.kazmalar = ['tahta'];
  gel(d, 'bos');
  assert.equal(M.madenSat(d, 'bakir', 1), false);
  d.asama = 'zar';
  gel(d, 'kuyumcu');
  assert.equal(M.madenSat(d, 'bakir', 4), false);
  assert.equal(M.madenSat(d, 'bakir', -1), false);
  assert.ok(M.madenSat(d, 'bakir', 3));
  assert.ok(M.kazmaSat(d, 'tahta'));
  assert.equal(o.para, 100 + 300 + 50);
  assert.deepEqual(o.kazmalar, []);
});

test('mağazada kazmalar sırayla ve parayla alınır', () => {
  const d = yeni();
  const o = d.oyuncular[0];
  o.para = 350;
  gel(d, 'magaza');
  assert.equal(M.kazmaAl(d, 'tas'), false);
  assert.ok(M.kazmaAl(d, 'tahta'));
  assert.ok(M.kazmaAl(d, 'tas'));
  assert.equal(M.kazmaAl(d, 'demir'), false);
  assert.equal(o.para, 50);
  assert.ok(M.kutuAl(d, () => 0.99));
  assert.equal(o.madenler.bor, 1);
  o.para = 500;
  assert.equal(M.kutuAl(d), false, 'ziyaret başına bir kutu');
});

test('ödeyemeyen önce mallarını satar, sonra batar', () => {
  let d = kartla({ metin: '', para: -100 });
  d.oyuncular[0].para = 60; d.oyuncular[0].madenler.bakir = 1;
  gel(d, 'sans');
  assert.equal(d.oyuncular[0].para, 10);
  assert.equal(d.asama, 'karar');
  d = kartla({ metin: '', para: -100 });
  d.oyuncular[0].para = 99;
  gel(d, 'sans');
  assert.equal(d.asama, 'bitti');
  assert.equal(d.kazanan, 1);
  assert.equal(M.sirayiBitir(d), false);
});

test('şans kartı kuyumcuya götürür ve satış yapılabilir', () => {
  const d = kartla({ metin: '', git: 'kuyumcu' });
  d.oyuncular[0].madenler.komur = 1;
  const yol = gel(d, 'sans');
  assert.deepEqual(yol, [2, 3, 4, 5]);
  assert.ok(M.madenSat(d, 'komur'));
});

test('bekleyen oyuncunun sırası bir kez atlanır', () => {
  const d = kartla({ metin: '', beklet: 1 });
  gel(d, 'sans'); M.sirayiBitir(d);
  assert.equal(d.sira, 1);
  gel(d, 'bos'); M.sirayiBitir(d);
  assert.equal(d.sira, 1);
  gel(d, 'bos'); M.sirayiBitir(d);
  assert.equal(d.sira, 0);
});

test('herkes pes edince en zengin kazanır', () => {
  const d = yeni();
  d.oyuncular[1].madenler.elmas = 1;
  M.pesEt(d, 0);
  assert.equal(d.asama, 'zar');
  M.pesEt(d, 0); M.pesEt(d, 1);
  assert.equal(d.asama, 'zar', 'vazgeçen sayılmaz');
  M.pesEt(d, 0);
  assert.equal(d.kazanan, 1);
});

test('tur masrafı Başlangıç geçilince alınır', () => {
  const d = yeni({ turMasrafi: 30, baslangictanGecme: 10 });
  d.oyuncular[0].yer = 19;
  M.zarAt(d, zar(1));
  assert.equal(d.oyuncular[0].para, 80);
});
