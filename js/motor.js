// OYUNUN KURALLARI
// Burada ekranla ilgili hiçbir şey yok: her fonksiyon oyun durumunu (d) alır ve değiştirir.
// Böylece aynı kurallar hem ekranda hem testlerde hem de ileride internet üzerinden çalışabilir.

const Motor = (() => {
  const siradaki = (d) => d.oyuncular[d.sira];
  const kare = (d) => d.ayar.tahta[siradaki(d).yer];
  const seviye = (d, o) => Math.max(0, ...o.kazmalar.map((k) => d.ayar.kazmalar[k].seviye));
  const sec = (liste, rnd) => liste[Math.floor(rnd() * liste.length)];

  const zar1 = (rnd) => 1 + Math.floor(rnd() * 6);
  const kartBul = (d, id) => d.ayar.kartlar.find((k) => k.id === id);
  const eldeKart = (o, id) => o.kartlar.find((k) => k.id === id);
  const kartBirak = (o, id) => { o.kartlar = o.kartlar.filter((k) => k.id !== id); };
  // Eldeki madenler, ucuzdan pahalıya
  const eldekiMadenler = (d, o) => Object.keys(o.madenler).filter((m) => o.madenler[m] > 0)
    .sort((a, b) => d.ayar.madenler[a].deger - d.ayar.madenler[b].deger);

  // onemsiz: yalnızca "Neler oldu?" listesinde görünür, paneli doldurmaz
  function yaz(d, tur, metin, ek) {
    d.mesajlar.push({ tur, metin, ...ek });
    d.gunluk.push({ oyuncu: d.sira, metin });
    if (d.gunluk.length > 60) d.gunluk.shift();
  }

  function yeniOyun(isimler, ayar) {
    return {
      ayar: JSON.parse(JSON.stringify(ayar)),
      oyuncular: isimler.map((ad) => ({
        ad, para: ayar.baslangicParasi, yer: 0, kazmalar: [], kartlar: [], beklet: 0, pes: false, batti: false,
        madenler: Object.fromEntries(Object.keys(ayar.madenler).map((m) => [m, 0])),
      })),
      sira: 0,
      hamle: 1,
      asama: 'zar', // 'zar' -> ('kartzar') -> ('ceza') -> ('hedef') -> 'karar' -> sıra değişir ... -> 'bitti'
      deste: [],    // çekilmeyi bekleyen kartlar
      bekleyen: null, // 'ceza' aşamasında: kabul edilecek ya da kurtulunacak ceza; 'kartzar' aşamasında: zar bekleyen kartın id'si
      hedef: null,    // 'hedef' aşamasında: { etki, donus } — oyuncu birini seçince etki uygulanır
      zar: [],
      kutuAlindi: false,  // mağazaya her gelişte bir kutu
      kazmaAlindi: false, // ve bir kazma alınabilir
      mesajlar: [], // bu hamlede olanlar
      gunluk: [],
      kazanan: null, // oyuncu numarası, ya da 'berabere'
    };
  }

  // Eldeki her şeyin değeri. Herkes pes ederse kazananı bu belirler.
  function zenginlik(d, o) {
    let t = o.para;
    for (const m in o.madenler) t += o.madenler[m] * d.ayar.madenler[m].deger;
    for (const k of o.kazmalar) t += Math.floor(d.ayar.kazmalar[k].fiyat * d.ayar.kazmaDegerOrani);
    t += (eldeKart(o, 'birikim')?.tur || 0) * d.ayar.madenler.komur.deger;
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

  // Para yetmezse madenler ucuzdan başlayarak satılır (kazmalar satılmaz). Yine yetmezse oyuncu batar.
  function ode(d, tutar) {
    const o = siradaki(d);
    const satilan = [];
    for (const m of eldekiMadenler(d, o)) {
      while (o.para < tutar && o.madenler[m] > 0) {
        o.madenler[m]--;
        o.para += Math.floor(d.ayar.madenler[m].deger * d.ayar.borcSatisOrani);
        satilan.push(d.ayar.madenler[m].ad);
      }
    }
    if (satilan.length) yaz(d, 'kotu', `Parası yetmedi, borç için satıldı: ${satilan.join(', ')}.`);
    if (o.para >= tutar) {
      o.para -= tutar;
      return;
    }
    o.para = 0;
    o.kartlar = [];
    o.batti = true;
    yaz(d, 'kotu', `${tutar} lirayı ödeyemedi ve battı!`);
  }

  function ilerle(d, adim, yol) {
    const o = siradaki(d);
    for (let i = 0; i < adim && !o.batti; i++) {
      o.yer = (o.yer + 1) % d.ayar.tahta.length;
      yol.push(o.yer);
      if (o.yer !== 0) continue;
      const birikim = eldeKart(o, 'birikim');
      if (birikim) {
        birikim.tur++;
        yaz(d, 'iyi', `Birikim kartı: ${birikim.tur} kömür oldu.`);
      }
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

  function kartCek(d, rnd, yol) {
    const o = siradaki(d);
    if (!d.deste.length) { // deste bitti: oyuncuların elindekiler hariç hepsini karıştır
      d.deste = d.ayar.kartlar.map((k) => k.id).filter((id) => !d.oyuncular.some((x) => eldeKart(x, id)));
      for (let i = d.deste.length - 1; i > 0; i--) {
        const n = Math.floor(rnd() * (i + 1));
        [d.deste[i], d.deste[n]] = [d.deste[n], d.deste[i]];
      }
    }
    const kart = kartBul(d, d.deste.pop());
    yaz(d, 'kart', kart.ad ? `${kart.ad}: ${kart.metin}` : kart.metin, { kart: kart.id });
    if (kart.sakla) {
      o.kartlar.push({ id: kart.id, tur: 0 });
      return;
    }
    if (kart.tur === 'soru' || kart.etki.zarKadar) { // oyuncu zarı kendisi atacak
      d.bekleyen = kart.id;
      d.asama = 'kartzar';
      return;
    }
    etkile(d, kart.etki, kart.tur === 'ceza', rnd, yol);
  }

  // Çekilen kart zar istiyorsa oyuncu yeniden "Zar at"a basar
  function kartZari(d, rnd = Math.random) {
    if (d.asama !== 'kartzar') return null;
    const kart = kartBul(d, d.bekleyen);
    const z = zar1(rnd);
    const yol = [];
    d.zar = [z];
    d.bekleyen = null;
    d.asama = 'karar';
    if (kart.tur === 'soru') {
      const ceza = z % 2 === 1;
      yaz(d, ceza ? 'kotu' : 'iyi', `Zar ${z} geldi: ${ceza ? 'ceza' : 'ödül'}!`, { zar: z });
      etkile(d, ceza ? kart.tek : kart.cift, ceza, rnd, yol);
    } else {
      const m = kart.etki.zarKadar;
      siradaki(d).madenler[m] += z;
      yaz(d, 'iyi', `${z} ${d.ayar.madenler[m].ad} kazandı.`, { zar: z });
    }
    bitisKontrol(d);
    return yol;
  }

  // Kartın etkisini uygular; ceza ise ve oyuncu kurtulabiliyorsa önce sorar
  function etkile(d, etki, ceza, rnd, yol) {
    const o = siradaki(d);
    if (ceza && eldeKart(o, 'kurtul') && acitir(d, etki)) {
      d.bekleyen = etki;
      d.asama = 'ceza';
    } else uygula(d, etki, rnd, yol);
  }

  // Bu ceza oyuncuya gerçekten bir şey kaybettiriyor mu? (Boşuna "kurtul" sorulmasın.)
  function acitir(d, etki) {
    const o = siradaki(d);
    if (etki.madenVer) return eldekiMadenler(d, o).length > 0;
    if (etki.bakirVer) return o.madenler.bakir > 0;
    if (etki.kazmaDusur) return o.kazmalar.length > 0;
    return true;
  }

  // Bu etki için seçilebilecek oyuncuların numaraları
  function hedefler(d, etki) {
    const o = siradaki(d);
    const digerleri = d.oyuncular.map((_, i) => i).filter((i) => i !== d.sira && !d.oyuncular[i].batti);
    if (etki.bakirAl) return digerleri.filter((i) => d.oyuncular[i].madenler.bakir > 0);
    if (etki.dolandir) return digerleri.filter((i) => eldekiMadenler(d, d.oyuncular[i]).length > 0);
    if (etki.bakirVer) return o.madenler.bakir > 0 ? digerleri : [];
    if (etki.madenVer === 'rakip') return eldekiMadenler(d, o).length ? digerleri : [];
    return null; // kimseyi seçmek gerekmiyor
  }

  function hedefSec(d, i) {
    if (d.asama !== 'hedef' || !hedefler(d, d.hedef.etki).includes(i)) return false;
    const { etki, donus } = d.hedef;
    d.hedef = null;
    d.asama = donus;
    uygula(d, etki, null, [], d.oyuncular[i]);
    return true;
  }

  // Dolandırıcı kartını kullanmaktan vazgeçilebilir; kart cezalarından vazgeçilemez
  function hedefVazgec(d) {
    if (d.asama !== 'hedef' || !d.hedef.etki.dolandir) return false;
    d.asama = d.hedef.donus;
    d.hedef = null;
    return true;
  }

  function madenGecir(d, m, kimden, kime) {
    kimden.madenler[m]--;
    if (kime) kime.madenler[m]++;
  }

  function uygula(d, etki, rnd, yol, r) {
    const o = siradaki(d);
    if (!r) {
      const secenekler = hedefler(d, etki) || [];
      if (secenekler.length > 1) {
        d.hedef = { etki, donus: d.asama };
        d.asama = 'hedef';
        return;
      }
      r = d.oyuncular[secenekler[0]];
    }
    const ad = (m) => d.ayar.madenler[m].ad;
    if (etki.git) {
      const n = d.ayar.tahta.length;
      let adim = 1;
      while (adim < n && d.ayar.tahta[(o.yer + adim) % n] !== etki.git) adim++;
      ilerle(d, adim, yol);
      if (o.batti) return;
      kareyeGel(d, rnd, yol);
    }
    if (etki.maden) {
      o.madenler[etki.maden] += etki.adet;
      yaz(d, 'iyi', `${etki.adet} ${ad(etki.maden)} kazandı.`);
    }
    if (etki.para > 0) {
      o.para += etki.para;
      yaz(d, 'iyi', `${etki.para} lira kazandı.`);
    }
    if (etki.para < 0) {
      yaz(d, 'kotu', `${-etki.para} lira ödemesi gerekiyor.`);
      ode(d, -etki.para);
    }
    if (etki.kampanya) {
      const k = Object.keys(d.ayar.kazmalar).find((x) => d.ayar.kazmalar[x].seviye === seviye(d, o) + 1);
      if (k) {
        o.kazmalar.push(k);
        yaz(d, 'iyi', `Bedava ${d.ayar.kazmalar[k].ad} kazandı!`);
      } else yaz(d, 'notr', 'Kazması zaten en üst seviyede.');
    }
    if (etki.madenVer) {
      const m = eldekiMadenler(d, o)[0]; // en ucuzunu verir
      if (!m) yaz(d, 'notr', 'Verecek madeni yok.');
      else if (etki.madenVer === 'rakip') {
        madenGecir(d, m, o, r);
        yaz(d, 'kotu', `1 ${ad(m)} verdi, alan: ${r.ad}.`);
      } else {
        madenGecir(d, m, o);
        yaz(d, 'kotu', `Şirkete 1 ${ad(m)} geri bıraktı.`);
      }
    }
    if (etki.bakirVer) {
      if (o.madenler.bakir) {
        madenGecir(d, 'bakir', o, r);
        yaz(d, 'kotu', `1 Bakır verdi, alan: ${r.ad}.`);
      } else yaz(d, 'notr', 'Verecek bakırı yok.');
    }
    if (etki.bakirAl) {
      if (r) {
        madenGecir(d, 'bakir', r, o);
        yaz(d, 'iyi', `1 Bakır aldı, veren: ${r.ad}.`);
      } else yaz(d, 'notr', 'Kimsede bakır yok, bir şey alamadı.');
    }
    if (etki.dolandir) {
      kartBirak(o, 'dolandirici');
      if (eldeKart(r, 'polis')) {
        kartBirak(r, 'polis');
        o.beklet++;
        yaz(d, 'kotu', `${r.ad} polisi çağırdı! Dolandırıcı yakalandı, 1 tur bekleyecek.`);
      } else {
        const m = eldekiMadenler(d, r).pop();
        madenGecir(d, m, r, o);
        yaz(d, 'iyi', `Dolandırıcı kartıyla 1 ${ad(m)} aldı, veren: ${r.ad}.`);
      }
    }
    if (etki.kazmaDusur) {
      const k = [...o.kazmalar].sort((a, b) => d.ayar.kazmalar[b].seviye - d.ayar.kazmalar[a].seviye)[0];
      if (k) {
        o.kazmalar = o.kazmalar.filter((x) => x !== k);
        yaz(d, 'kotu', `${d.ayar.kazmalar[k].ad} elinden gitti.`);
      } else yaz(d, 'notr', 'Kazması yok, düşecek seviye de yok.');
    }
    if (etki.beklet) {
      o.beklet += etki.beklet;
      yaz(d, 'kotu', `${etki.beklet} tur bekleyecek.`);
    }
    if (etki.geri) {
      for (let i = 0; i < etki.geri; i++) {
        o.yer = (o.yer + d.ayar.tahta.length - 1) % d.ayar.tahta.length;
        yol.push(o.yer);
      }
      if (d.ayar.madenler[kare(d)]) yaz(d, 'notr', `${d.ayar.madenler[kare(d)].ad} çıktı ama alamaz.`);
      else kareyeGel(d, rnd, yol);
    }
  }

  // Elinde "Cezadan kurtul" kartı olan oyuncu seçer: kartı kullan ya da cezayı kabul et
  function cezaKarari(d, kurtul, rnd = Math.random) {
    if (d.asama !== 'ceza') return null;
    const yol = [];
    const etki = d.bekleyen;
    d.bekleyen = null;
    d.asama = 'karar';
    if (kurtul) {
      kartBirak(siradaki(d), 'kurtul');
      yaz(d, 'iyi', 'Cezadan kurtul kartını kullandı.');
    } else {
      uygula(d, etki, rnd, yol);
      bitisKontrol(d);
    }
    return yol;
  }

  // Eldeki kartlardan sırası gelen oyuncunun şu an kullanabildikleri
  function kartKullanilabilir(d, id) {
    if (d.asama !== 'zar' && d.asama !== 'karar') return false;
    const k = eldeKart(siradaki(d), id);
    if (!k) return false;
    if (id === 'birikim') return k.tur > 0;
    if (id === 'dolandirici') return hedefler(d, { dolandir: true }).length > 0;
    return false; // polis ve kurtul kendiliğinden devreye girer
  }

  function kartKullan(d, id) {
    if (!kartKullanilabilir(d, id)) return false;
    const o = siradaki(d);
    const { tur } = eldeKart(o, id);
    if (id === 'birikim') {
      kartBirak(o, id);
      o.madenler.komur += tur;
      yaz(d, 'iyi', `Birikim kartını bozdurdu: ${tur} Kömür kazandı.`);
      return true;
    }
    uygula(d, { dolandir: true });
    return true;
  }

  function kareyeGel(d, rnd, yol) {
    const o = siradaki(d);
    const tur = kare(d);
    const maden = d.ayar.madenler[tur];
    if (maden) {
      if (seviye(d, o) >= maden.seviye) {
        o.madenler[tur]++;
        yaz(d, 'iyi', `1 ${maden.ad} kazdı.`, { kazdi: tur });
      } else {
        const gereken = Object.values(d.ayar.kazmalar).find((k) => k.seviye === maden.seviye);
        yaz(d, 'notr', `${maden.ad} kazamadı: ${gereken.ad} gerekiyor.`);
      }
    } else if (tur === 'sans') kartCek(d, rnd, yol);
    else if (tur === 'kuyumcu') yaz(d, 'notr', 'Kuyumcuya geldi.', { onemsiz: true });
    else if (tur === 'magaza') yaz(d, 'notr', 'Mağazaya geldi.', { onemsiz: true });
    else if (tur === 'baslangic') yaz(d, 'notr', 'Başlangıçta durdu.', { onemsiz: true });
    else yaz(d, 'notr', 'Boş alanda durdu.', { onemsiz: true });
  }

  // Zarı atar, piyonu yürütür, karenin görevini yapar. Geçilen kareleri döndürür (animasyon için).
  function zarAt(d, rnd = Math.random) {
    if (d.asama !== 'zar') return null;
    d.mesajlar = [];
    d.kutuAlindi = false;
    d.kazmaAlindi = false;
    d.zar = Array.from({ length: d.ayar.zarSayisi }, () => zar1(rnd));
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
    yaz(d, 'iyi', `${adet} ${d.ayar.madenler[m].ad} sattı, ${adet * d.ayar.madenler[m].deger} lira aldı.`, { onemsiz: true });
    return true;
  }

  // Kazmalar sırayla geliştirilir: tahta -> taş -> demir -> altın. Mağazaya her gelişte yalnızca bir seviye.
  const kazmaAlinabilir = (d, k) =>
    burada(d, 'magaza') && !d.kazmaAlindi && d.ayar.kazmalar[k].seviye === seviye(d, siradaki(d)) + 1
    && siradaki(d).para >= d.ayar.kazmalar[k].fiyat;

  function kazmaAl(d, k) {
    if (!d.ayar.kazmalar[k] || !kazmaAlinabilir(d, k)) return false;
    const o = siradaki(d);
    o.para -= d.ayar.kazmalar[k].fiyat;
    o.kazmalar.push(k);
    d.kazmaAlindi = true;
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
    yeniOyun, zarAt, kartZari, madenSat, kazmaAl, kutuAl, sirayiBitir, pesEt, cezaKarari, kartKullan,
    kartKullanilabilir, kartBul, hedefler, hedefSec, hedefVazgec,
    siradaki, kare, seviye, zenginlik, kazmaAlinabilir,
  };
})();

if (typeof module !== 'undefined') module.exports = Motor;
