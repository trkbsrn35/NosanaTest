// Bilgisayara binlerce oyun oynatıp ekonomiyi ölçer.  Kullanım: node araclar/simulasyon.js
const AYAR = require('../js/ayarlar.js');
const M = require('../js/motor.js');

// Basit oyuncu: kuyumcuda her madeni satar, alabildiği her kazmayı alır, dolandırıcıyı hemen kullanır,
// birikim kartını kuyumcuya gelince bozdurur, cezadan her zaman kurtulur.
function oyna(ayar, enFazlaTur) {
  const d = M.yeniOyun(['A', 'B'], ayar);
  const kazma = {};
  while (d.asama !== 'bitti' && d.hamle <= enFazlaTur * 2) {
    M.zarAt(d);
    M.kartZari(d);
    M.cezaKarari(d, true);
    if (d.asama === 'bitti') break;
    const o = M.siradaki(d);
    M.kartKullan(d, 'dolandirici');
    if (M.kare(d) === 'kuyumcu') M.kartKullan(d, 'birikim');
    for (const m in o.madenler) M.madenSat(d, m, o.madenler[m]);
    for (const k in ayar.kazmalar) if (M.kazmaAl(d, k)) kazma[d.sira + k] ??= Math.ceil(d.hamle / 2);
    M.sirayiBitir(d);
    M.zombiKarari(d, true); // gece saldıran zombi
    M.sabahOlsun(d);
  }
  return { d, tur: Math.ceil(d.hamle / 2), kazma };
}

const ortanca = (l) => l.sort((a, b) => a - b)[Math.floor(l.length / 2)];

function olc(ad, ek = {}, enFazlaTur = 200, n = 5000) {
  const ayar = { ...AYAR, ...ek };
  const s = Array.from({ length: n }, () => oyna(ayar, enFazlaTur));
  const batan = s.filter((x) => x.d.asama === 'bitti');
  const yuzde = (l) => `%${Math.round((100 * l.length) / n)}`;
  console.log(`\n${ad}`);
  console.log(`  batarak biten: ilk 10 turda ${yuzde(batan.filter((x) => x.tur <= 10))}, 50 turda ${yuzde(batan.filter((x) => x.tur <= 50))}, ${enFazlaTur} turda ${yuzde(batan)}`);
  for (const k in ayar.kazmalar) {
    const t = s.flatMap((x) => [x.kazma[0 + k], x.kazma[1 + k]]).filter(Boolean);
    console.log(`  ${ayar.kazmalar[k].ad}: ortanca ${ortanca(t)}. turda alınıyor (oyuncuların %${Math.round((100 * t.length) / (2 * n))}'i)`);
  }
}

module.exports = { olc };
if (require.main === module) {
  olc('Şimdiki ayarlar');
  for (const turMasrafi of [50, 100, 150]) olc(`Başlangıç'tan her geçişte ${turMasrafi} lira masraf olsaydı`, { turMasrafi });
  const paraCezasi = (tutar) => [1, 2, 3].map((n) => ({ id: `para${n}`, tur: 'ceza', metin: '', etki: { para: -tutar } }));
  for (const t of [100, 200, 300]) olc(`Desteye 3 tane "${t} TL öde" kartı eklenseydi`, { kartlar: [...AYAR.kartlar, ...paraCezasi(t)] });
}
