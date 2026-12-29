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

## Henüz kesinleşmeyenler

- Karelerin sırası geçici, tahta fotoğrafına göre düzeltilecek (`tahta` listesi).
- Şans kartları ve şans kutusunun içi örnek.
- Demir kazma, elması ayrı bir seviyeye koymak için eklendi.
- Kazma satış fiyatı (yarı fiyat), başlangıç parası (200) ve tek zar varsayım.
