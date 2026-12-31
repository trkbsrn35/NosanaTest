// OYUNUN AYARLARI
// Fiyatları, tahtanın sırasını ve şans kartlarını buradan değiştirebilirsin.
// Kodun geri kalanına dokunman gerekmez.

const AYARLAR = {
  baslangicParasi: 200, // herkes oyuna bu parayla başlar
  baslangictanGecme: 0, // Başlangıç'tan her geçişte kazanılan para (0 = kapalı)
  turMasrafi: 0,        // Başlangıç'tan her geçişte ödenen masraf (0 = kapalı)
  sarki: { dosya: 'muzik/salla-kaz.mp3', vurus: 97, ilkVurus: 0.58 }, // Bonus düğmesindeki şarkı. Dans için: dakikadaki vuruş ve ilk vuruşun saniyesi
  // Kazanan kürsüye çıkarken çalan bölüm; baslangic: şarkının kaçıncı saniyesinden kesildiği
  nakarat: { dosya: 'muzik/nakarat.mp3', baslangic: 80.62 },
  zarSayisi: 1,
  // Gece ve gündüz: herkes birer kez oynayınca 1 tur olur
  gunduzTuru: { az: 3, cok: 2 }, // kaç tur gündüz: 2-4 kişi (az), 5-6 kişi (cok)
  geceTuru: 1,                   // kaç tur gece (0 = hiç gece olmasın)
  zombiZarari: 100,              // zombinin sabaha karşı birinden aldığı para
  kutuFiyati: 50,       // mağazadaki şans kutusu
  kazmaDegerOrani: 0.5, // kazmalar satılmaz; oyun sonunda zenginliğe fiyatının yarısı sayılır
  finalMadenKati: 2,    // oyun bitince elde kalan madenler kaç kat değerli sayılsın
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

  // 20 kare, çizilen tahtadaki gibi: sol alttaki Başlangıç'tan yukarı çıkıp saat yönünde döner.
  tahta: [
    'baslangic', 'komur', 'bakir', 'komur', 'magaza', 'altin', // sol kenar
    'sans', 'komur', 'kuyumcu', 'sans',                     // üst kenar
    'bor', 'komur', 'bakir', 'magaza', 'sans', 'bakir',     // sağ kenar
    'magaza', 'sans', 'kuyumcu', 'elmas',                   // alt kenar
  ],

  kareAdlari: {
    baslangic: 'Başlangıç', kuyumcu: 'Kuyumcu', magaza: 'Mağaza', sans: 'Şans', bos: 'Boş',
  },

  // Soru işareti karesinde çekilen kartlar. Her karttan destede bir tane var.
  // tur: 'odul', 'ceza' ya da 'soru' (zara göre ödül veya ceza)
  // sakla: oyuncu kartı elinde tutar, sonra kullanır
  // etki: para (+ kazanç, - ceza) | maden + adet | zarKadar | kampanya | git + maden + adet
  //       madenVer ('rakip' ya da 'sirket') | geri | beklet | kazmaDusur | bakirVer | bakirAl
  kartlar: [
    { id: 'polis', tur: 'odul', ad: 'Polis kartı', sakla: true, metin: 'Elinde tut: Dolandırıcı sana gelirse onu yakalar.' },
    { id: 'dolandirici', tur: 'odul', ad: 'Dolandırıcı kartı', sakla: true, metin: 'İstediğin zaman kullan: Seçtiğin kişinin en değerli madenini al.' },
    { id: 'kurtul', tur: 'odul', ad: 'Cezadan kurtul kartı', sakla: true, metin: 'Elinde tut: Bir cezadan kurtulmanı sağlar.' },
    { id: 'birikim', tur: 'odul', ad: 'Birikim kartı', sakla: true, metin: "Başlangıç'tan her geçişinde 1 kömür birikir. İstediğin zaman bozdur." },
    { id: 'kampanya', tur: 'odul', metin: 'Kazma şirketi kampanya yaptı, kazmanın seviyesi arttı!', etki: { kampanya: true } },
    { id: 'ilerle', tur: 'odul', metin: 'Başlangıç noktasına ilerle ama 2 katı kömür al.', etki: { git: 'baslangic', maden: 'komur', adet: 2 } },
    { id: 'zam', tur: 'odul', metin: 'Asgari ücrete zam yapıldı, 200 TL al.', etki: { para: 200 } },
    { id: 'gokten', tur: 'odul', metin: 'Gökten bakır yağıyor, 1 tane al :)', etki: { maden: 'bakir', adet: 1 } },
    { id: 'zarKomur', tur: 'odul', metin: 'Zarı at, kaç gelirse o kadar kömür al.', etki: { zarKadar: 'komur' } },
    { id: 'kisiyeVer', tur: 'ceza', metin: 'Seçtiğin kişiye 1 maden ver.', etki: { madenVer: 'rakip' } },
    { id: 'sirket', tur: 'ceza', metin: 'Madencilik şirketine 1 maden geri bırak.', etki: { madenVer: 'sirket' } },
    { id: 'geri', tur: 'ceza', metin: '2 kare geri git. Maden çıkarsa alamazsın.', etki: { geri: 2 } },
    { id: 'cezali', tur: 'ceza', metin: '1 tur cezalısın.', etki: { beklet: 1 } },
    { id: 'dusur', tur: 'ceza', metin: 'Kazma seviyeni düşür.', etki: { kazmaDusur: true } },
    { id: 'tekCift', tur: 'soru', metin: 'Zarı at. Tek: birine bakır ver. Çift: birinden bakır al.', tek: { bakirVer: true }, cift: { bakirAl: true } },
  ],

  // Oyun sonundaki tören. Yalnızca eğlence: puanı değiştirmez.
  // say: motorun tuttuğu sayaç (motor.js, bosSayac); {n} yerine o sayı yazılır
  oduller: [
    { say: 'zombi', ad: 'Zombinin Gözdesi', metin: '{n} kez zombiye yakalandı' },
    { say: 'kazilan', ad: 'Kazma Canavarı', metin: '{n} maden kazdı' },
    { say: 'ceza', ad: 'Şanssız Madenci', metin: '{n} ceza kartı çekti' },
    { say: 'odul', ad: 'Şans Yıldızı', metin: '{n} ödül kartı çekti' },
    { say: 'alti', ad: 'Altıların Efendisi', metin: '{n} kez 6 attı' },
    { say: 'bir', ad: 'Kaplumbağa', metin: '{n} kez 1 attı' },
    { say: 'kazamadi', ad: 'Taşa Toslayan', metin: '{n} kez kazması yetmedi' },
    { say: 'alinan', ad: 'Eli Uzun', metin: 'Başkalarından {n} maden aldı' },
    { say: 'verilen', ad: 'Eli Açık', metin: 'Başkalarına {n} maden kaptırdı' },
    { say: 'satis', ad: 'Kuyumcunun Gözdesi', metin: '{n} liralık maden sattı' },
    { say: 'harcama', ad: 'Alışveriş Ustası', metin: 'Mağazada {n} lira harcadı' },
    { say: 'beklenen', ad: 'Uykucu', metin: '{n} tur bekledi' },
    { say: 'bos', ad: 'Turist', metin: '{n} kez boş alanda gezdi' },
    { say: 'adim', ad: 'Maratoncu', metin: '{n} kare yürüdü' },
  ],

  // Kutudan bunlardan biri eşit olasılıkla çıkar (null = boş kutu)
  kutuIcerigi: [null, null, 'komur', 'komur', 'bakir', 'bor'],
};

if (typeof module !== 'undefined') module.exports = AYARLAR;
