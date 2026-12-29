// OYUNUN KURALLARI
// Burada ekranla ilgili hiçbir şey yok: her fonksiyon oyun durumunu (d) alır ve değiştirir.
// Böylece aynı kurallar hem ekranda hem testlerde hem de ileride internet üzerinden çalışabilir.

const Motor = (() => {
  const siradaki = (d) => d.oyuncular[d.sira];
  const kare = (d) => d.ayar.tahta[siradaki(d).yer];
  const seviye = (d, o) => Math.max(0, ...o.kazmalar.map((k) => d.ayar.kazmalar[k].seviye));
  const kazmaSatisFiyati = (d, k) => Math.floor(d.ayar.kazmalar[k].fiyat * d.ayar.kazmaSatisOrani);
  const sec = (liste, rnd) => liste[Math.floor(rnd() * liste.length)];

  function yaz(d, tur, metin) {
    d.mesajlar.push({ tur, metin });
    d.gunluk.push({ oyuncu: d.sira, metin });
    if (d.gunluk.length > 60) d.gunluk.shift();
  }

  function yeniOyun(isimler, ayar) {
    return {
      ayar: JSON.parse(JSON.stringify(ayar)),
      oyuncular: isimler.map((ad) => ({
        ad, para: ayar.baslangicParasi, yer: 0, kazmalar: [], beklet: 0, pes: false, batti: false,
        madenler: Object.fromEntries(Object.keys(ayar.madenler).map((m) => [m, 0])),
      })),
      sira: 0,
      hamle: 1,
      asama: 'zar', // 'zar' -> 'karar' -> sıra değişir ... -> 'bitti'
      zar: [],
      kutuAlindi: false,
      mesajlar: [], // bu hamlede olanlar
      gunluk: [],
      kazanan: null, // oyuncu numarası, ya da 'berabere'
    };
  }

  // Eldeki her şeyin değeri. Herkes pes ederse kazananı bu belirler.
  function zenginlik(d, o) {
    let t = o.para;
    for (const m in o.madenler) t += o.madenler[m] * d.ayar.madenler[m].deger;
    for (const k of o.kazmalar) t += kazmaSatisFiyati(d, k);
    return t;
  }

  function bitisKontrol(d) {
    const ayakta = d.oyuncular.filter((o) => !o.batti);
    if (ayakta.length === 1) {
      d.kazanan = d.oyuncular.indexOf(ayakta[0]);
    } else if (ayakta.every((o) => o.pes)) {
      const enCok = Math.max(...ayakta.map((o) => zenginlik(d, o)));
      const enler = ayakta.filter((o) => zenginlik(d, o) === enCok);
      d.kazanan = enler.length > 1 ? 'berabere' : d.oyuncular.indexOf(enler[0]);
    } else return;
    d.asama = 'bitti';
  }

  // Para yetmezse önce madenler, sonra kazmalar ucuzdan başlayarak satılır. Yine yetmezse oyuncu batar.
  function ode(d, tutar) {
    const o = siradaki(d);
    const satilan = [];
    const madenler = Object.keys(o.madenler).sort((a, b) => d.ayar.madenler[a].deger - d.ayar.madenler[b].deger);
    for (const m of madenler) {
      while (o.para < tutar && o.madenler[m] > 0) {
        o.madenler[m]--;
        o.para += Math.floor(d.ayar.madenler[m].deger * d.ayar.borcSatisOrani);
        satilan.push(d.ayar.madenler[m].ad);
      }
    }
    const kazmalar = [...o.kazmalar].sort((a, b) => d.ayar.kazmalar[a].fiyat - d.ayar.kazmalar[b].fiyat);
    for (const k of kazmalar) {
      if (o.para >= tutar) break;
      o.kazmalar.splice(o.kazmalar.indexOf(k), 1);
      o.para += kazmaSatisFiyati(d, k);
      satilan.push(d.ayar.kazmalar[k].ad);
    }
    if (satilan.length) yaz(d, 'kotu', `Parası yetmedi, borç için satıldı: ${satilan.join(', ')}.`);
    if (o.para >= tutar) {
      o.para -= tutar;
      return;
    }
    o.para = 0;
    o.batti = true;
    yaz(d, 'kotu', `${tutar} lirayı ödeyemedi ve battı!`);
  }

  function ilerle(d, adim, yol) {
    const o = siradaki(d);
    for (let i = 0; i < adim && !o.batti; i++) {
      o.yer = (o.yer + 1) % d.ayar.tahta.length;
      yol.push(o.yer);
      if (o.yer !== 0) continue;
      if (d.ayar.baslangictanGecme) {
        o.para += d.ayar.baslangictanGecme;
        yaz(d, 'iyi', `Başlangıç'tan geçti, ${d.ayar.baslangictanGecme} lira aldı.`);
      }
      if (d.ayar.turMasrafi) {
        yaz(d, 'kotu', `Tur masrafı: ${d.ayar.turMasrafi} lira.`);
        ode(d, d.ayar.turMasrafi);
      }
    }
  }

  function sansKarti(d, rnd, yol) {
    const o = siradaki(d);
    const kart = sec(d.ayar.sansKartlari, rnd);
    yaz(d, 'kart', kart.metin);
    if (kart.para > 0) {
      o.para += kart.para;
      yaz(d, 'iyi', `${kart.para} lira kazandı.`);
    }
    if (kart.para < 0) {
      yaz(d, 'kotu', `${-kart.para} lira ödemesi gerekiyor.`);
      ode(d, -kart.para);
    }
    if (kart.maden) {
      o.madenler[kart.maden]++;
      yaz(d, 'iyi', `1 ${d.ayar.madenler[kart.maden].ad} kazandı.`);
    }
    if (kart.madenKaybi) {
      const eldeki = Object.keys(o.madenler).filter((m) => o.madenler[m] > 0)
        .sort((a, b) => d.ayar.madenler[b].deger - d.ayar.madenler[a].deger);
      if (eldeki.length) {
        o.madenler[eldeki[0]]--;
        yaz(d, 'kotu', `1 ${d.ayar.madenler[eldeki[0]].ad} kaybetti.`);
      } else yaz(d, 'notr', 'Çantası zaten boştu, bir şey kaybetmedi.');
    }
    if (kart.beklet) {
      o.beklet += kart.beklet;
      yaz(d, 'kotu', `${kart.beklet} tur bekleyecek.`);
    }
    if (kart.git) {
      const n = d.ayar.tahta.length;
      let adim = 1;
      while (adim < n && d.ayar.tahta[(o.yer + adim) % n] !== kart.git) adim++;
      ilerle(d, adim, yol);
      if (!o.batti) kareyeGel(d, rnd, yol);
    }
  }

  function kareyeGel(d, rnd, yol) {
    const o = siradaki(d);
    const tur = kare(d);
    const maden = d.ayar.madenler[tur];
    if (maden) {
      if (seviye(d, o) >= maden.seviye) {
        o.madenler[tur]++;
        yaz(d, 'iyi', `1 ${maden.ad} kazdı.`);
      } else {
        const gereken = Object.values(d.ayar.kazmalar).find((k) => k.seviye === maden.seviye);
        yaz(d, 'notr', `${maden.ad} kazamadı: ${gereken.ad} gerekiyor.`);
      }
    } else if (tur === 'sans') sansKarti(d, rnd, yol);
    else if (tur === 'kuyumcu') yaz(d, 'notr', 'Kuyumcuya geldi.');
    else if (tur === 'magaza') yaz(d, 'notr', 'Mağazaya geldi.');
    else if (tur === 'baslangic') yaz(d, 'notr', 'Başlangıçta durdu.');
    else yaz(d, 'notr', 'Boş alan: hiçbir şey olmadı.');
  }

  // Zarı atar, piyonu yürütür, karenin görevini yapar. Geçilen kareleri döndürür (animasyon için).
  function zarAt(d, rnd = Math.random) {
    if (d.asama !== 'zar') return null;
    d.mesajlar = [];
    d.kutuAlindi = false;
    d.zar = Array.from({ length: d.ayar.zarSayisi }, () => 1 + Math.floor(rnd() * 6));
    const yol = [];
    d.asama = 'karar';
    ilerle(d, d.zar.reduce((a, b) => a + b, 0), yol);
    if (!siradaki(d).batti) kareyeGel(d, rnd, yol);
    bitisKontrol(d);
    return yol;
  }

  const burada = (d, tur) => d.asama === 'karar' && kare(d) === tur && !siradaki(d).batti;

  function madenSat(d, m, adet = 1) {
    const o = siradaki(d);
    if (!burada(d, 'kuyumcu') || !(adet > 0) || !(o.madenler[m] >= adet)) return false;
    o.madenler[m] -= adet;
    o.para += adet * d.ayar.madenler[m].deger;
    yaz(d, 'iyi', `${adet} ${d.ayar.madenler[m].ad} sattı, ${adet * d.ayar.madenler[m].deger} lira aldı.`);
    return true;
  }

  function kazmaSat(d, k) {
    const o = siradaki(d);
    if (!burada(d, 'kuyumcu') || !o.kazmalar.includes(k)) return false;
    o.kazmalar.splice(o.kazmalar.indexOf(k), 1);
    o.para += kazmaSatisFiyati(d, k);
    yaz(d, 'notr', `${d.ayar.kazmalar[k].ad} sattı, ${kazmaSatisFiyati(d, k)} lira aldı.`);
    return true;
  }

  // Kazmalar sırayla geliştirilir: tahta -> taş -> demir -> altın
  const kazmaAlinabilir = (d, k) =>
    burada(d, 'magaza') && d.ayar.kazmalar[k].seviye === seviye(d, siradaki(d)) + 1
    && siradaki(d).para >= d.ayar.kazmalar[k].fiyat;

  function kazmaAl(d, k) {
    if (!d.ayar.kazmalar[k] || !kazmaAlinabilir(d, k)) return false;
    const o = siradaki(d);
    o.para -= d.ayar.kazmalar[k].fiyat;
    o.kazmalar.push(k);
    yaz(d, 'iyi', `${d.ayar.kazmalar[k].ad} aldı!`);
    return true;
  }

  function kutuAl(d, rnd = Math.random) {
    const o = siradaki(d);
    if (!burada(d, 'magaza') || d.kutuAlindi || o.para < d.ayar.kutuFiyati) return false;
    o.para -= d.ayar.kutuFiyati;
    d.kutuAlindi = true;
    const cikan = sec(d.ayar.kutuIcerigi, rnd);
    if (cikan) {
      o.madenler[cikan]++;
      yaz(d, 'iyi', `Şans kutusundan 1 ${d.ayar.madenler[cikan].ad} çıktı!`);
    } else yaz(d, 'notr', 'Şans kutusu boş çıktı.');
    return true;
  }

  function sirayiBitir(d) {
    if (d.asama !== 'karar') return false;
    d.mesajlar = [];
    for (;;) {
      d.sira = (d.sira + 1) % d.oyuncular.length;
      const o = siradaki(d);
      if (o.batti) continue;
      if (!o.beklet) break;
      o.beklet--;
      yaz(d, 'notr', `${o.ad} bu tur bekledi.`);
    }
    d.hamle++;
    d.asama = 'zar';
    return true;
  }

  // Pes eden fikrini değiştirebilir. Oyun ancak herkes pes edince biter.
  function pesEt(d, i) {
    if (d.asama === 'bitti' || d.oyuncular[i].batti) return false;
    d.oyuncular[i].pes = !d.oyuncular[i].pes;
    bitisKontrol(d);
    return true;
  }

  return {
    yeniOyun, zarAt, madenSat, kazmaSat, kazmaAl, kutuAl, sirayiBitir, pesEt,
    siradaki, kare, seviye, zenginlik, kazmaSatisFiyati, kazmaAlinabilir,
  };
})();

if (typeof module !== 'undefined') module.exports = Motor;
