// OYUNUN AYARLARI
// Fiyatları, tahtanın sırasını ve şans kartlarını buradan değiştirebilirsin.
// Kodun geri kalanına dokunman gerekmez.

const AYARLAR = {
  baslangicParasi: 200, // herkes oyuna bu parayla başlar
  baslangictanGecme: 0, // Başlangıç'tan her geçişte kazanılan para (0 = kapalı)
  turMasrafi: 0,        // Başlangıç'tan her geçişte ödenen masraf (0 = kapalı)
  zarSayisi: 1,
  kutuFiyati: 50,       // mağazadaki şans kutusu
  kazmaSatisOrani: 0.5, // kuyumcu kazmayı fiyatının yarısına alır
  borcSatisOrani: 0.5,  // borç yüzünden zorla satılan madenler yarı fiyatına gider

  // seviye: bu madeni kazmak için gereken kazma seviyesi (0 = kazmasız)
  madenler: {
    komur: { ad: 'Kömür', deger: 50, seviye: 0 },
    bakir: { ad: 'Bakır', deger: 100, seviye: 1 },
    bor: { ad: 'Bor', deger: 150, seviye: 2 },
    altin: { ad: 'Altın', deger: 200, seviye: 3 },
    elmas: { ad: 'Elmas', deger: 500, seviye: 4 },
  },

  kazmalar: {
    tahta: { ad: 'Tahta kazma', fiyat: 100, seviye: 1 },
    tas: { ad: 'Taş kazma', fiyat: 200, seviye: 2 },
    demir: { ad: 'Demir kazma', fiyat: 300, seviye: 3 },
    altin: { ad: 'Altın kazma', fiyat: 400, seviye: 4 },
  },

  // 20 kare, Başlangıç'tan saat yönünde. SIRA GEÇİCİ: tahta fotoğrafına göre düzeltilecek.
  tahta: [
    'baslangic', 'komur', 'sans', 'bakir', 'komur',
    'kuyumcu', 'sans', 'bakir', 'bor', 'bos',
    'magaza', 'komur', 'sans', 'altin', 'bakir',
    'kuyumcu', 'komur', 'bos', 'sans', 'elmas',
  ],

  kareAdlari: {
    baslangic: 'Başlangıç', kuyumcu: 'Kuyumcu', magaza: 'Mağaza', sans: 'Şans', bos: 'Boş',
  },

  // para: + kazanç, - ceza | maden: 1 adet kazan | madenKaybi: en değerli madenini kaybet
  // git: o türden ilk kareye ilerle | beklet: kaç tur bekleyeceksin
  sansKartlari: [
    { metin: 'Eski bir sandıkta para buldun.', para: 50 },
    { metin: 'Yılın madencisi seçildin!', para: 100 },
    { metin: 'Yolda bir parça kömür buldun.', maden: 'komur' },
    { metin: 'Bir arkadaşın sana bakır hediye etti.', maden: 'bakir' },
    { metin: 'Kuyumcu seni çağırıyor.', git: 'kuyumcu' },
    { metin: 'Mağazada yeni ürünler var, hemen git.', git: 'magaza' },
    { metin: 'Vagonun tekerleği kırıldı.', para: -50 },
    { metin: 'Madende su baskını var, pompa kirala.', para: -100 },
    { metin: 'Baretini kaybettin, yenisini al.', para: -50 },
    { metin: 'Çantan delinmiş! En değerli madenin düştü.', madenKaybi: 1 },
    { metin: 'Tünel çöktü, yol açılana kadar bekle.', beklet: 1 },
  ],

  // Kutudan bunlardan biri eşit olasılıkla çıkar (null = boş kutu)
  kutuIcerigi: [null, null, 'komur', 'komur', 'bakir', 'bor'],
};

if (typeof module !== 'undefined') module.exports = AYARLAR;
