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
const kartla = (kart) => yeni({ kartlar: [{ id: 'x', tur: 'odul', metin: '', ...kart }] });

test('tahtada anlatılan sayıda kare var', () => {
  const say = {};
  for (const k of AYAR.tahta) say[k] = (say[k] || 0) + 1;
  assert.deepEqual(say, { baslangic: 1, kuyumcu: 2, magaza: 3, sans: 4, komur: 4, bakir: 3, bor: 1, altin: 1, elmas: 1 });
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

test('madenler yalnızca kuyumcuda satılır, kazmalar hiç satılmaz', () => {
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
  assert.equal(o.para, 100 + 300);
  assert.equal(M.kazmaSat, undefined);
});

test('mağazaya her gelişte yalnızca bir üst seviye kazma alınır', () => {
  const d = yeni();
  const o = d.oyuncular[0];
  o.para = 350;
  const yenidenGel = () => { d.asama = 'zar'; gel(d, 'magaza'); };
  gel(d, 'magaza');
  assert.equal(M.kazmaAl(d, 'tas'), false);
  assert.ok(M.kazmaAl(d, 'tahta'));
  assert.equal(M.kazmaAl(d, 'tas'), false, 'aynı gelişte ikinci kazma yok');
  yenidenGel();
  assert.ok(M.kazmaAl(d, 'tas'));
  yenidenGel();
  assert.equal(M.kazmaAl(d, 'demir'), false);
  assert.equal(o.para, 50);
  assert.ok(M.kutuAl(d, () => 0.99));
  assert.equal(o.madenler.bor, 1);
  o.para = 500;
  assert.equal(M.kutuAl(d), false, 'ziyaret başına bir kutu');
});

test('ödeyemeyen önce mallarını satar, sonra batar', () => {
  let d = kartla({ etki: { para: -100 } });
  d.oyuncular[0].para = 60; d.oyuncular[0].madenler.bakir = 1;
  gel(d, 'sans');
  assert.equal(d.oyuncular[0].para, 10);
  assert.equal(d.asama, 'karar');
  d = kartla({ etki: { para: -100 } });
  d.oyuncular[0].para = 0; d.oyuncular[0].kazmalar = ['tahta', 'tas', 'demir', 'altin'];
  gel(d, 'sans');
  assert.ok(d.oyuncular[0].batti, 'kazmalar borç için de satılmaz');
  d = kartla({ etki: { para: -100 } });
  d.oyuncular[0].para = 99;
  gel(d, 'sans');
  assert.equal(d.asama, 'bitti');
  assert.equal(d.kazanan, 1);
  assert.equal(M.sirayiBitir(d), false);
});

test('bekleyen oyuncunun sırası bir kez atlanır', () => {
  const d = kartla({ etki: { beklet: 1 } });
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

// ---- Çizilen kartlar ----
// İlk soru işaretine getirip istenen kartı çektirir; sonraki verilirse kartın istediği zarı da atar
function cek(id, hazirla = () => {}, sonraki) {
  const d = yeni();
  hazirla(d, d.oyuncular[0], d.oyuncular[1]);
  d.deste = [id];
  gel(d, 'sans');
  if (sonraki) assert.ok(M.kartZari(d, zar(sonraki)));
  return [d, d.oyuncular[0], d.oyuncular[1]];
}

test('tahta fotoğraftaki sırada (boş kareler artık mağaza)', () => {
  assert.equal(AYAR.tahta.join(' '), 'baslangic komur bakir komur magaza altin sans komur kuyumcu sans bor komur bakir magaza sans bakir magaza sans kuyumcu elmas');
});

test('9 ödül, 5 ceza, 1 soru kartı var; deste bitmeden kart tekrar gelmez', () => {
  const say = (t) => AYAR.kartlar.filter((k) => k.tur === t).length;
  assert.deepEqual([say('odul'), say('ceza'), say('soru')], [9, 5, 1]);
  const d = yeni();
  d.oyuncular[1].kartlar = [{ id: 'polis', tur: 0 }];
  let ilk = true;
  gel(d, 'sans', () => { if (!ilk) return Math.random(); ilk = false; return 0; });
  assert.equal(d.deste.length, 13);
  assert.ok(!d.deste.includes('polis'));
});

test('ödül kartları', () => {
  let [d, o] = cek('kampanya', (_, a) => { a.kazmalar = ['tahta']; });
  assert.deepEqual(o.kazmalar, ['tahta', 'tas']);
  [d, o] = cek('ilerle');
  assert.equal(o.yer, 0); assert.equal(o.madenler.komur, 2);
  [d, o] = cek('zam'); assert.equal(o.para, 300);
  [d, o] = cek('gokten'); assert.equal(o.madenler.bakir, 1);
  [d, o] = cek('zarKomur', undefined, 5); assert.equal(o.madenler.komur, 5);
  assert.equal(d.asama, 'karar');
});

test('ceza kartları', () => {
  const mal = (_, a) => { a.madenler.komur = 1; a.madenler.elmas = 1; a.kazmalar = ['tahta', 'tas']; };
  let [d, o, r] = cek('kisiyeVer', mal);
  assert.deepEqual([o.madenler.komur, r.madenler.komur, o.madenler.elmas], [0, 1, 1]);
  [d, o, r] = cek('sirket', mal); assert.deepEqual([o.madenler.komur, r.madenler.komur], [0, 0]);
  [d, o] = cek('dusur', mal); assert.deepEqual(o.kazmalar, ['tahta']);
  [d, o] = cek('cezali'); assert.equal(o.beklet, 1);
  [d, o] = cek('kisiyeVer'); assert.equal(d.asama, 'karar', 'madeni yoksa bir şey olmaz');
});

test('2 kare geri gidince çıkan maden alınmaz', () => {
  const d = yeni();
  d.oyuncular[0].yer = 8; // sıradaki soru işareti 9. karede, iki gerisi kömür
  d.deste = ['geri'];
  assert.deepEqual(M.zarAt(d, zar(1)), [9, 8, 7]);
  assert.equal(d.oyuncular[0].madenler.komur, 0);
});

test('zar isteyen kartta oyuncu zarı yeniden kendisi atar', () => {
  for (const id of ['zarKomur', 'tekCift']) {
    const [d, o] = cek(id);
    assert.deepEqual([d.asama, o.madenler.komur], ['kartzar', 0]);
    assert.equal(M.sirayiBitir(d), false, 'zar atılmadan sıra bitmez');
    assert.equal(M.zarAt(d), null, 'bu zar piyonu yürütmez');
    const { yer } = o;
    M.kartZari(d, zar(4));
    assert.deepEqual([d.asama, d.zar, o.yer], ['karar', [4], yer]);
    assert.equal(M.kartZari(d), null, 'ikinci kez atılmaz');
  }
  const [d, o] = cek('tekCift', (_, a) => { a.madenler.bakir = 1; a.kartlar = [{ id: 'kurtul', tur: 0 }]; }, 1);
  assert.equal(d.asama, 'ceza');
  M.cezaKarari(d, true);
  assert.equal(o.madenler.bakir, 1);
});

test('soru kartı: tek sayı bakır verdirir, çift sayı bakır aldırır', () => {
  const bakirlar = (_, a, b) => { a.madenler.bakir = 1; b.madenler.bakir = 1; };
  let [, o, r] = cek('tekCift', bakirlar, 3);
  assert.deepEqual([o.madenler.bakir, r.madenler.bakir], [0, 2]);
  [, o, r] = cek('tekCift', bakirlar, 4);
  assert.deepEqual([o.madenler.bakir, r.madenler.bakir], [2, 0]);
});

test('cezadan kurtul kartı sorulur ve cezayı siler', () => {
  const kurtul = (_, a) => { a.kartlar = [{ id: 'kurtul', tur: 0 }]; a.kazmalar = ['tahta']; };
  let [d, o] = cek('dusur', kurtul);
  assert.equal(d.asama, 'ceza');
  assert.equal(M.sirayiBitir(d), false);
  M.cezaKarari(d, true);
  assert.deepEqual([o.kazmalar.length, o.kartlar.length, d.asama], [1, 0, 'karar']);
  [d, o] = cek('dusur', kurtul);
  M.cezaKarari(d, false);
  assert.deepEqual([o.kazmalar.length, o.kartlar.length], [0, 1]);
  [d] = cek('sirket', kurtul);
  assert.equal(d.asama, 'karar', 'kaybedecek madeni yoksa sorulmaz');
});

test('birikim kartı yalnızca Başlangıç geçilince artar', () => {
  const [d, o] = cek('birikim');
  assert.equal(M.kartKullan(d, 'birikim'), false);
  const tur = (yer, n) => { M.sirayiBitir(d); gel(d, 'bos'); M.sirayiBitir(d); o.yer = yer; o.beklet = 0; d.deste = ['zam']; M.zarAt(d, zar(n)); };
  tur(3, 1); assert.equal(o.kartlar[0].tur, 0, 'geçmeden artmaz');
  tur(18, 6); assert.equal(o.kartlar[0].tur, 1);
  tur(19, 1); assert.equal(o.kartlar[0].tur, 2, 'tam üstüne gelmek de sayılır');
  const once = o.madenler.komur;
  assert.ok(M.kartKullan(d, 'birikim'));
  assert.equal(o.madenler.komur - once, 2);
  assert.equal(o.kartlar.length, 0);
});

test('dolandırıcı en değerli madeni alır, polis onu yakalar', () => {
  const d = yeni();
  const [o, r] = d.oyuncular;
  o.kartlar = [{ id: 'dolandirici', tur: 0 }];
  assert.equal(M.kartKullan(d, 'dolandirici'), false, 'rakibin madeni yok');
  r.madenler.komur = 1; r.madenler.altin = 1;
  assert.ok(M.kartKullan(d, 'dolandirici'));
  assert.deepEqual([o.madenler.altin, r.madenler.altin], [1, 0]);
  o.kartlar = [{ id: 'dolandirici', tur: 0 }]; r.kartlar = [{ id: 'polis', tur: 0 }];
  assert.ok(M.kartKullan(d, 'dolandirici'));
  assert.deepEqual([r.madenler.komur, r.kartlar.length, o.kartlar.length, o.beklet], [1, 0, 0, 1]);
});

// ---- Çok kişilik oyun ----
const kalabalik = (n) => M.yeniOyun(['A', 'B', 'C', 'D', 'E', 'F'].slice(0, n), { ...AYAR, baslangicParasi: 100 });

test('ikiden fazla kişide maden verilecek kişi seçilir', () => {
  const d = kalabalik(4);
  d.oyuncular[0].madenler.komur = 1;
  d.deste = ['kisiyeVer'];
  gel(d, 'sans');
  assert.equal(d.asama, 'hedef');
  assert.equal(M.sirayiBitir(d), false);
  assert.equal(M.hedefVazgec(d), false, 'cezadan vazgeçilemez');
  assert.equal(M.hedefSec(d, 0), false, 'kendini seçemez');
  assert.ok(M.hedefSec(d, 2));
  assert.deepEqual([d.oyuncular[0].madenler.komur, d.oyuncular[2].madenler.komur, d.asama], [0, 1, 'karar']);
});

test('dolandırıcı yalnızca madeni olanı seçer, vazgeçince kart elde kalır', () => {
  const d = kalabalik(4);
  d.oyuncular[0].kartlar = [{ id: 'dolandirici', tur: 0 }];
  d.oyuncular[1].madenler.elmas = 1; d.oyuncular[3].madenler.bor = 1;
  M.kartKullan(d, 'dolandirici');
  assert.deepEqual(M.hedefler(d, d.hedef.etki), [1, 3]);
  assert.ok(M.hedefVazgec(d));
  assert.deepEqual([d.asama, d.oyuncular[0].kartlar.length], ['zar', 1]);
  M.kartKullan(d, 'dolandirici');
  M.hedefSec(d, 3);
  assert.deepEqual([d.asama, d.oyuncular[0].madenler.bor, d.oyuncular[0].kartlar.length], ['zar', 1, 0]);
});

test('kalabalıkta biri batınca oyun sürer, tek kişi kalınca biter', () => {
  const d = M.yeniOyun(['A', 'B', 'C'], { ...AYAR, baslangicParasi: 0, turMasrafi: 50 });
  for (const kalan of [2, 1]) {
    M.siradaki(d).yer = 19;
    M.zarAt(d, zar(1));
    assert.equal(d.oyuncular.filter((o) => !o.batti).length, kalan);
    M.sirayiBitir(d);
  }
  assert.deepEqual([d.asama, d.kazanan], ['bitti', 2]);
});

test('2-6 kişilik rastgele oyunlar hiç takılmaz, zombiden başka hiçbir şey paradan eksiltip borca sokmaz', () => {
  const sec = (l) => l[Math.floor(Math.random() * l.length)];
  for (let i = 0; i < 300; i++) {
    const d = M.yeniOyun(['A', 'B', 'C', 'D', 'E', 'F'].slice(0, 2 + (i % 5)), { ...AYAR, turMasrafi: i % 3 ? 0 : 100 });
    for (let h = 0; h < 300 && d.asama !== 'bitti'; h++) {
      const once = d.oyuncular.map((o) => Math.min(0, o.para)); // zombiden kalan borç
      const kart = sec(['dolandirici', 'birikim']);
      if (Math.random() < 0.3) M.kartKullan(d, kart);
      if (d.asama === 'hedef') assert.ok(M.hedefSec(d, sec(M.hedefler(d, d.hedef.etki))));
      assert.ok(M.zarAt(d));
      if (d.asama === 'kartzar') assert.ok(M.kartZari(d));
      if (d.asama === 'ceza') M.cezaKarari(d, Math.random() < 0.5);
      if (d.asama === 'hedef') assert.ok(M.hedefSec(d, sec(M.hedefler(d, d.hedef.etki))));
      if (d.asama === 'bitti') break;
      for (const m in AYAR.madenler) M.madenSat(d, m);
      for (const k in AYAR.kazmalar) M.kazmaAl(d, k);
      M.kutuAl(d);
      for (const [n, o] of d.oyuncular.entries()) assert.ok(o.para >= once[n] && Object.values(o.madenler).every((n) => n >= 0));
      const elde = d.oyuncular.flatMap((o) => o.kartlar.map((k) => k.id));
      assert.equal(new Set([...elde, ...d.deste]).size, elde.length + d.deste.length, 'aynı karttan iki tane olmaz');
      assert.ok(M.sirayiBitir(d));
      if (d.asama === 'zombi') {
        if (d.saldiri.sor) assert.ok(M.zombiKarari(d, Math.random() < 0.5));
        assert.ok(M.sabahOlsun(d));
      }
      if (d.asama !== 'bitti') assert.equal(d.asama, 'zar');
    }
  }
});

// ---- Oyun sonu ----
test('oyunu bitirince elde kalan madenler 2 kat sayılır', () => {
  const d = yeni();
  d.oyuncular[0].para = 190;
  d.oyuncular[1].para = 0; d.oyuncular[1].madenler.bakir = 1;
  assert.ok(M.oyunuBitir(d));
  assert.deepEqual([d.asama, d.kazanan], ['bitti', 1]);
  assert.deepEqual(M.siralama(d).map((x) => [x.i, x.puan, x.sira]), [[1, 200, 1], [0, 190, 2]]);
  assert.equal(M.oyunuBitir(d), false);
  const e = yeni();
  M.oyunuBitir(e);
  assert.equal(e.kazanan, 'berabere');
});

test('tören ödülleri sayaçlara göre verilir ve puanı değiştirmez', () => {
  const d = kalabalik(3);
  assert.deepEqual(M.odulleriSec(d), [], 'hiçbir şey olmadıysa ödül yok');
  gel(d, 'komur'); M.sirayiBitir(d);
  gel(d, 'altin');
  const once = M.siralama(d);
  const odul = Object.fromEntries(M.odulleriSec(d, 99).map((o) => [o.ad, o]));
  assert.deepEqual([odul['Kazma Canavarı'].kimler, odul['Kazma Canavarı'].metin], [[0], '1 maden kazdı']);
  assert.deepEqual(odul['Taşa Toslayan'].kimler, [1]);
  assert.deepEqual(M.siralama(d), once);
  for (const { say } of AYAR.oduller) assert.ok(say in M.bosSayac(), say);
});

// ---- Gece, gündüz ve zombi ----
const kisilik = (n, ek = {}) => M.yeniOyun(Array.from({ length: n }, (_, i) => `O${i}`), { ...AYAR, ...ek });
// Herkes zar atmadan sırasını savar; zombi gelirse rnd kurbanı seçer
function savustur(d, rnd = () => 0) { d.asama = 'karar'; M.sirayiBitir(d, rnd); }
function geceSonu(n, hazirla, ek) { // kurban her zaman ilk oyuncu
  const d = kisilik(n, ek);
  hazirla(d.oyuncular[0], d);
  for (let k = 0; d.asama !== 'zombi'; k++) { assert.ok(k < 100); savustur(d); }
  return d;
}

test('2-4 kişide 3 gündüz 1 gece, 5-6 kişide 2 gündüz 1 gece', () => {
  for (const [n, beklenen] of [[2, 'GGGN'], [3, 'GGGN'], [4, 'GGGN'], [5, 'GGN'], [6, 'GGN']]) {
    const d = kisilik(n);
    let gorulen = '';
    for (let tur = 0; tur < beklenen.length * 3; tur++) {
      gorulen += M.geceMi(d) ? 'N' : 'G';
      for (let i = 0; i < n; i++) {
        assert.equal(d.sira, i);
        const saldiri = M.geceMi(d) && i === n - 1;
        savustur(d);
        assert.equal(d.asama, saldiri ? 'zombi' : 'zar'); // yalnızca gecenin en sonunda
        if (saldiri) assert.equal(M.sabahOlsun(d), true);
      }
    }
    assert.equal(gorulen, beklenen.repeat(3), `${n} kişi`);
  }
});

test('gece kuyumcu ve mağaza kapalı, gündüz açık', () => {
  const d = yeni();
  d.tur = 3;
  const o = d.oyuncular[0];
  o.madenler.bakir = 1; o.para = 900;
  gel(d, 'kuyumcu');
  assert.equal(M.madenSat(d, 'bakir'), false);
  assert.match(d.mesajlar.at(-1).metin, /gece kapalı/);
  d.asama = 'zar';
  gel(d, 'magaza');
  assert.equal(M.kazmaAl(d, 'tahta'), false);
  assert.equal(M.kutuAl(d), false);
  d.tur = 4;
  assert.equal(M.kazmaAl(d, 'tahta'), true);
});

test('zombi önce parayı, sonra uyan madenleri alır, kalan borç olur', () => {
  // [para, madenler] -> [para, madenler]
  for (const [para, m, sonPara, sonM] of [
    [250, { komur: 2 }, 150, { komur: 2 }],
    [50, { komur: 1 }, 0, { komur: 0 }],            // öğrencinin örneği
    [0, {}, -100, {}],
    [30, {}, -70, {}],
    [0, { altin: 1 }, -100, { altin: 1 }],          // pahalı maden verilmez
    [0, { komur: 1 }, -50, { komur: 0 }],
    [0, { komur: 1, bakir: 1 }, 0, { komur: 1, bakir: 0 }], // tam uyanı bulur
    [0, { komur: 3, bakir: 1 }, 0, { komur: 1, bakir: 1 }],
    [70, { komur: 1 }, -30, { komur: 1 }],
    [-40, { komur: 1 }, -90, { komur: 0 }],         // borçluyken yeniden saldırı
  ]) {
    const d = geceSonu(2, (o) => { o.para = para; Object.assign(o.madenler, m); });
    const o = d.oyuncular[0];
    assert.equal(o.para, sonPara, JSON.stringify([para, m]));
    for (const k in sonM) assert.equal(o.madenler[k], sonM[k], JSON.stringify([para, m, k]));
    assert.equal(o.batti, false);
    assert.equal(o.sayac.zombi, 1);
    assert.equal(d.oyuncular[1].para, AYAR.baslangicParasi);
  }
});

test('cezadan kurtul kartı zombiden de korur, istenirse saklanır', () => {
  for (const kurtul of [true, false]) {
    const d = geceSonu(3, (o) => { o.kartlar.push({ id: 'kurtul', tur: 0 }); });
    assert.equal(d.oyuncular[0].para, AYAR.baslangicParasi); // seçmeden bir şey kaybetmez
    assert.equal(M.sabahOlsun(d), false);
    assert.equal(M.zombiKarari(d, kurtul), true);
    assert.equal(M.zombiKarari(d, kurtul), false);
    assert.equal(d.oyuncular[0].para, AYAR.baslangicParasi - (kurtul ? 0 : 100));
    assert.equal(d.oyuncular[0].kartlar.length, kurtul ? 0 : 1);
    assert.equal(M.sabahOlsun(d), true);
    assert.equal(d.sira, 0);
    assert.equal(M.geceMi(d), false);
  }
});

test('zombi herkese gelebilir, batana gelmez; bekleyen oyuncu turu bozmaz', () => {
  const gorulen = new Set();
  for (let k = 0; k < 40; k++) {
    const d = kisilik(4);
    d.oyuncular[1].batti = true;
    d.oyuncular[3].beklet = 9;
    for (let n = 0; d.asama !== 'zombi'; n++) { assert.ok(n < 50); savustur(d, () => k / 40); }
    assert.equal(d.tur, 3);
    gorulen.add(d.saldiri.kurban);
  }
  assert.deepEqual([...gorulen].sort(), [0, 2, 3]);
});

test('gece turu 0 ise hiç gece olmaz', () => {
  const d = kisilik(2, { geceTuru: 0 });
  for (let k = 0; k < 30; k++) { assert.equal(M.geceMi(d), false); savustur(d); assert.equal(d.asama, 'zar'); }
});
