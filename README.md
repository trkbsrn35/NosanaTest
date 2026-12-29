# Maden oyunu

İki kişilik, sırayla oynanan bir maden kazma masa oyunu. Zar at, maden kaz, kuyumcuda sat, daha iyi kazma al.

**Oynamak için:** `index.html` dosyasını tarayıcıda aç. Kurulum gerekmez.

## Dosyalar

| Dosya | Ne işe yarar? |
| --- | --- |
| `js/ayarlar.js` | Fiyatlar, tahtanın sırası, şans kartları. **Oyunu değiştirmek için ilk bakılacak yer.** |
| `js/motor.js` | Oyunun kuralları (ekrandan bağımsız) |
| `js/arayuz.js`, `js/cizimler.js`, `stil.css` | Ekran ve çizimler |
| `test/motor.test.js` | Kuralların testleri: `node --test` |
| `araclar/simulasyon.js` | Binlerce oyun oynatıp ekonomiyi ölçer: `node araclar/simulasyon.js` |

## Kartlar

Soru işareti karelerinde çekilen 15 kart (9 ödül, 5 ceza, 1 "ya ödül ya ceza") elle yazılan kartlardan alındı.
Yeni kart eklemek için `js/ayarlar.js` içindeki `kartlar` listesine bir satır ekle.

## Henüz kesinleşmeyenler

- Polis ve Dolandırıcı kartlarının üstünde açıklama yok. Varsayım: Dolandırıcı rakibin en değerli madenini alır;
  rakipte Polis varsa dolandırıcı yakalanır ve 1 tur bekler.
- "2 katı kömür": 2 kömür olarak sayıldı.
- Maden verme cezalarında oyuncu en ucuz madenini verir.
- Bu kartlarla kimse para ödemediği için oyun batarak bitmiyor (`node araclar/simulasyon.js`).
- Şans kutusunun içi, demir kazma, kazma satış fiyatı (yarı fiyat), başlangıç parası (200) ve tek zar varsayım.
