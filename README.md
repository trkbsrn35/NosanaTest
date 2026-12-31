# Salla Kaz

Oğuzhan'ın fikirleri ve yapay zekanın desteğiyle yapılmış, 2-6 kişilik, sırayla oynanan bir maden kazma masa oyunu. Zar at, maden kaz, kuyumcuda sat, daha iyi kazma al.

**Oynamak için:** `index.html` dosyasını tarayıcıda aç. Kurulum gerekmez, ama 3 boyutlu çizim (three.js) ve yazı tipi
internetten yüklendiği için bağlantı gerekir.

## Dosyalar

| Dosya | Ne işe yarar? |
| --- | --- |
| `js/ayarlar.js` | Fiyatlar, tahtanın sırası, şans kartları. **Oyunu değiştirmek için ilk bakılacak yer.** |
| `js/motor.js` | Oyunun kuralları (ekrandan bağımsız) |
| `js/pikseller.js` | Piksel dokular, yüzler ve simgeler. Harflerle çizilmiş haritaları değiştirerek yeni çizim yapabilirsin. |
| `js/sahne.js` | three.js ile 3 boyutlu dünya: ada, tahta, madenciler, zar ve hareketler |
| `js/sesler.js` | Ses efektleri. Dosya yok, hepsi notalardan üretilir; `EFEKT` listesine satır ekleyerek yeni ses yapabilirsin. |
| `muzik/salla-kaz.mp3` | Oğuzhan'ın yazdığı şarkı, giriş sayfasındaki Bonus düğmesiyle çalar |
| `muzik/nakarat.mp3` | Aynı şarkının son nakaratı, kazanan kürsüye çıkarken çalar; ardından tören boyunca şarkının tamamı döner |
| `js/arayuz.js`, `stil.css` | Menüler, düğmeler ve oyunun akışı |
| `test/motor.test.js` | Kuralların testleri: `node --test` |
| `araclar/simulasyon.js` | Binlerce oyun oynatıp ekonomiyi ölçer: `node araclar/simulasyon.js` |

## Kartlar

Soru işareti karelerinde çekilen 15 kart (9 ödül, 5 ceza, 1 "ya ödül ya ceza") elle yazılan kartlardan alındı.
Yeni kart eklemek için `js/ayarlar.js` içindeki `kartlar` listesine bir satır ekle.

## Mağazalar

Tahtada 3 mağaza var (eski boş karelerin yerinde de). Mağazaya gelen oyuncu içeri girer ve parlayan ürüne basıp satın alır.

## Gece, gündüz ve zombi

- Herkes birer kez oynayınca 1 tur olur. 2-4 kişide 3 tur gündüz 1 tur gece, 5-6 kişide 2 tur gündüz 1 tur gece.
- Gece kuyumcular ve mağazalar kapalıdır; mağazanın içine girilmez.
- Zombi oyun boyunca ortada gezer. Sabah olmadan hemen önce rastgele bir oyuncuya saldırır ve 100 lira ister.
- Önce para gider, eksik kalan madenle tamamlanır (en ucuzundan). Eksik kalandan pahalı maden alınmaz; ödenemeyen kısım borç olur (para eksiye düşer).
- "Cezadan kurtul" kartı zombiden de kurtarır.
- Sayılar yeni oyun penceresindeki "Fiyatlar ve diğer ayarlar"dan ya da `js/ayarlar.js` içinden değişir (`gunduzTuru`, `geceTuru`, `zombiZarari`).

## Henüz kesinleşmeyenler

- Polis ve Dolandırıcı kartlarının üstünde açıklama yok. Varsayım: Dolandırıcı seçilen kişinin en değerli madenini alır;
  o kişide Polis varsa dolandırıcı yakalanır ve 1 tur bekler.
- "2 katı kömür": 2 kömür olarak sayıldı.
- Birikim kartı: Başlangıç'tan her geçişte (ya da tam üstüne gelince) 1 kömür birikir.
- Maden verme cezalarında oyuncu en ucuz madenini verir.
- Para ödeten ceza kartı şimdilik yok; bu yüzden oyun batarak değil, herkes pes edince bitiyor.
- Şans kutusunun içi, demir kazma, başlangıç parası (200) ve tek zar varsayım.
- Kazmalar satılmaz (borç için de). Oyun sonunda puan hesaplanırken fiyatlarının yarısı sayılır.

## Oyunun sonu

"Oyunu bitir" düğmesine basılınca (ya da herkes pes edince) para + madenler (2 kat) + kazmaların yarısı toplanır.
Ardından ödül töreni yapılır; ödüller `js/ayarlar.js` içindeki `oduller` listesindedir ve puanı etkilemez.
