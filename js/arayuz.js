// EKRAN: oyunun durumunu çizer, düğmeleri motordaki kurallara bağlar.
{
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const KAYIT = 'maden-oyunu-2';
  const TERCIH = 'maden-oyunu-ayar-1';
  const oku = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const sakla = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* kayıt kapalıysa oyun yine çalışır */ } };

  let d;
  let acikEkran = 'giris'; // açık olan ekran: 'giris', 'oyun', 'dukkan' ya da 'toren'
  let hareketli = false; // piyon yürürken düğmeler kapalı
  const yerler = [];     // piyonların ekrandaki yeri (yürürken motordan geride kalır)

  const kareAdi = (t) => (d.ayar.madenler[t] || { ad: d.ayar.kareAdlari[t] }).ad;

  // Saldırı varsa göz kurbanda, yoksa sırası gelen oyuncudadır
  const oyundaki = () => (d.asama === 'zombi' ? d.saldiri.kurban : d.sira);

  // Tahtada yalnızca gereken yazılar: madenlerin fiyatı ile dükkânların ve Başlangıç'ın adı.
  // Soru işareti ve boş kareler zaten görünüşünden belli.
  function tahtaCiz() {
    Sahne.goster($('#tahta'), 'oyun', d.ayar.tahta, d.oyuncular.map((_, i) => bak(i)));
    Sahne.gece(Motor.geceMi(d), true);
    etiketleriCiz();
  }
  let etiketGece; // yazılar en son gece mi gündüz mü çizildi
  function etiketleriCiz() {
    etiketGece = Motor.geceMi(d);
    Sahne.etiketle($('#etiketler'), d.ayar.tahta.flatMap((t, i) => {
      const m = d.ayar.madenler[t];
      if (m) return [{ i, html: `<small>${m.deger}</small>` }];
      return t === 'sans' || t === 'bos' ? [] : [{ i, html: etiketGece && ['kuyumcu', 'magaza'].includes(t) ? '<em>Kapalı</em>' : kareAdi(t) }];
    }), $('#at'));
  }

  function piyonlariCiz() {
    Sahne.aletler(d.oyuncular.map((o) => Motor.seviye(d, o)));
    Sahne.yerlestir(yerler, d.oyuncular.map((o) => o.batti), d.asama === 'bitti' ? -1 : oyundaki());
    if (d.asama === 'zombi') Sahne.zombiYaninda(d.saldiri.kurban);
  }

  // Oyuncunun seçtiği karakter ve renk (eski kayıtlarda yoktur, sırasına göre verilir)
  const bak = (i) => d.oyuncular[i].gorunus || { yuz: i, renk: i };
  const piyon = (i) => Cizim.piyon(bak(i));
  const rengi = (i) => Cizim.OYUNCU[bak(i).renk];
  const NEON_SURE = 2600; // ışığın kartın çevresini bir kez dolaşma süresi (ms)
  const kisaAd = (id) => Motor.kartBul(d, id).ad.replace(' kartı', '');

  function oyuncularCiz() {
    $('#oyuncular').innerHTML = d.oyuncular.map((o, i) => {
      const madenler = Object.keys(o.madenler).map((m) =>
        `<li class="${o.madenler[m] ? '' : 'yok'}" title="${d.ayar.madenler[m].ad}">${Cizim.maden(m)}<b aria-label="${d.ayar.madenler[m].ad}: ${o.madenler[m]}">${o.madenler[m]}</b></li>`).join('');
      const enIyi = [...o.kazmalar].sort((a, b) => d.ayar.kazmalar[b].seviye - d.ayar.kazmalar[a].seviye)[0];
      const kazma = enIyi ? `<span title="${d.ayar.kazmalar[enIyi].ad}" aria-label="${d.ayar.kazmalar[enIyi].ad}">${Cizim.kazma(enIyi)}</span>` : '';
      const durum = o.batti ? '<small>battı</small>' : o.beklet ? `<small>${o.beklet} tur bekler</small>` : '';
      const pes = `${esc(o.ad)}: ${o.pes ? 'pes etmekten vazgeç' : 'pes et'}`;
      const sirada = i === oyundaki() && d.asama !== 'bitti';
      // Kart her yenilendiğinde ışık başa dönmesin diye kaldığı yerden sürdürülür
      const neon = sirada ? `<svg class="neon" aria-hidden="true" style="--an:-${Math.round(performance.now() % NEON_SURE)}ms;--sure:${NEON_SURE}ms"><rect class="iz" pathLength="100"/><rect class="isik" pathLength="100"/><rect class="oz" pathLength="100"/></svg>` : '';
      return `<article class="${sirada ? 'sirada' : ''}" ${sirada ? 'aria-current="true"' : ''} style="--renk:${rengi(i)[0]};--koyu-renk:${rengi(i)[1]}">${neon}
        ${piyon(i)}<h3><button class="ad" data-ad="${i}" title="İsmi değiştir" aria-label="${esc(o.ad)}: ismi değiştir">${esc(o.ad)}${Cizim.simge('kalem')}</button>${kazma}${durum}</h3><p class="para ${o.para < 0 ? 'borclu' : ''}" aria-label="${o.para < 0 ? `${-o.para} lira borçlu` : `${o.para} lira`}">${o.para}</p>
        <ul>${madenler}</ul>
        ${d.asama === 'bitti' || o.batti ? '' : `<button class="pes" data-pes="${i}" aria-pressed="${o.pes}" aria-label="${pes}" title="${pes}">${Cizim.simge('bayrak')}</button>`}
        ${o.kartlar.length ? `<p class="eldekiler">${o.kartlar.map((k) => `<span>${kisaAd(k.id)}${k.id === 'birikim' ? ` ${k.tur}` : ''}</span>`).join('')}</p>` : ''}
      </article>`;
    }).join('');
  }

  const KART_TURU = { odul: 'Ödül', ceza: 'Ceza', soru: 'Ödül mü, ceza mı?' };

  const dugme = (veri, simge, ad, fiyat, acik = true) =>
    `<button class="satir" ${veri} ${acik ? '' : 'disabled'}>${simge}<span>${ad}</span><b>${fiyat}</b></button>`;

  // Kaçıncı turdayız: güneşler gündüz, ay gece
  function zamanCiz() {
    const { gunduz, gece, n, geceMi } = Motor.zaman(d);
    if (!gece || gunduz + gece > 8) return geceMi ? `<p class="zaman" role="img" aria-label="Gece">${Cizim.simge('ay')}</p>` : '';
    const yazi = geceMi ? 'Gece: dükkânlar kapalı' : `Gündüz. Geceye ${gunduz - n} tur var`;
    return `<p class="zaman" role="img" aria-label="${yazi}" title="${yazi}">${Array.from({ length: gunduz + gece }, (_, i) => `<span class="${i === n ? 'simdi' : ''}">${Cizim.simge(i < gunduz ? 'gunes' : 'ay')}</span>`).join('')}</p>`;
  }

  function panelCiz() {
    panelIciCiz();
    if (d.asama !== 'bitti') $('#panel').insertAdjacentHTML('afterbegin', zamanCiz());
  }
  function panelIciCiz() {
    const o = Motor.siradaki(d);
    const olanlar = `<ul class="mesajlar">${d.mesajlar.filter((m) => !m.onemsiz).map((m) => {
      const kart = m.kart && Motor.kartBul(d, m.kart);
      if (kart) return `<li class="kart k-${kart.tur}"><small>${KART_TURU[kart.tur]}</small>${kart.ad ? `<b>${esc(kart.ad)}</b>` : ''}${esc(kart.metin)}</li>`;
      return `<li class="${m.tur}">${m.zar ? Cizim.zar(m.zar, bak(d.sira).renk) : ''}${esc(m.metin)}</li>`;
    }).join('')}</ul>`;
    // Polis ve "Cezadan kurtul" kendiliğinden devreye girer, düğmesi yoktur
    const kartlar = ['zar', 'karar'].includes(d.asama) ? o.kartlar.filter(({ id }) => Motor.kartKullanilabilir(d, id)).map(({ id, tur }) =>
      dugme(`data-kart="${id}"`, Cizim.kare('sans'), `${kisaAd(id)} kartını kullan`, id === 'birikim' ? `+${tur}` : '')).join('') : '';
    if (d.asama === 'bitti') {
      $('#panel').innerHTML = `<h2>Oyun bitti</h2><button class="ana" data-toren>Sonuçları göster</button>`;
      return;
    }
    if (d.asama === 'zombi') {
      const { kurban, sor } = d.saldiri;
      $('#panel').innerHTML = `<h2>${Cizim.simge('zombi')}Zombi saldırdı: ${esc(d.oyuncular[kurban].ad)}</h2>${sor
        ? `<p>${d.ayar.zombiZarari} lira isteyecek!</p><button class="ana" data-zombi="1">Kartla kurtul</button><button class="sade" data-zombi="0">Kartı sakla, öde</button>`
        : `${olanlar}<button class="ana" data-sabah>Sabah olsun</button>`}`;
      return;
    }
    if (d.asama === 'zar' || d.asama === 'kartzar') {
      $('#panel').innerHTML = `<h2>${piyon(d.sira)}Sıra: ${esc(o.ad)}</h2>${olanlar}${kartlar}`;
      return;
    }
    if (d.asama === 'ceza') {
      $('#panel').innerHTML = `<h2>${esc(o.ad)}: ceza geldi!</h2>${olanlar}<button class="ana" data-karar="1">Cezadan kurtul</button><button class="sade" data-karar="0">Cezayı kabul et</button>`;
      return;
    }
    if (d.asama === 'hedef') {
      const { etki } = d.hedef;
      const soru = etki.dolandir ? 'Kimin madenini alacaksın?' : etki.bakirAl ? 'Bakırı kimden alacaksın?' : etki.bakirVer ? 'Bakırı kime vereceksin?' : 'Madeni kime vereceksin?';
      $('#panel').innerHTML = `<h2>${soru}</h2>${olanlar}${Motor.hedefler(d, etki).map((i) =>
        dugme(`data-hedef="${i}"`, piyon(i), esc(d.oyuncular[i].ad), '')).join('')}${etki.dolandir ? '<button class="sade" data-hedefyok>Vazgeç</button>' : ''}`;
      return;
    }
    const tur = Motor.kare(d);
    let ic = '';
    const kapali = Motor.geceMi(d); // gece dükkânlar kapalı
    if (tur === 'kuyumcu' && !kapali) {
      const satis = Object.keys(o.madenler).filter((m) => o.madenler[m]).map((m) =>
        dugme(`data-sat="${m}"`, Cizim.maden(m), `${d.ayar.madenler[m].ad} sat`, `+${d.ayar.madenler[m].deger}`));
      if (Object.values(o.madenler).reduce((a, b) => a + b) > 1) satis.unshift(`<button class="ana" data-hepsi>Hepsini sat: +${Object.keys(o.madenler).reduce((t, m) => t + o.madenler[m] * d.ayar.madenler[m].deger, 0)}</button>`);
      ic = satis.join('') || '<p>Satacak madenin yok.</p>';
    }
    if (tur === 'magaza' && !kapali) {
      ic = '<button data-gir>Mağazaya gir</button>'; // alışveriş mağazanın içinde yapılır
    }
    $('#panel').innerHTML = `<h2>${piyon(d.sira)}${esc(o.ad)}: ${kareAdi(tur)}</h2>${olanlar}${ic}${kartlar}<button class="${ic.includes('data-hepsi') ? 'sade' : 'ana'}" data-bitir>Sırayı bitir</button>`;
  }

  function merdivenCiz() {
    const madenler = Object.keys(d.ayar.madenler);
    $('#merdiven').innerHTML = madenler.map((m) => {
      const { ad, deger, seviye } = d.ayar.madenler[m];
      const k = Object.keys(d.ayar.kazmalar).find((x) => d.ayar.kazmalar[x].seviye === seviye);
      return `<li>${Cizim.maden(m)}<h3>${ad}</h3><p class="deger">${deger} lira</p>
        <p class="gerek">${k ? `${Cizim.kazma(k)}<span>${d.ayar.kazmalar[k].ad}<br>${d.ayar.kazmalar[k].fiyat} lira</span>` : '<span>Kazmasız</span>'}</p></li>`;
    }).join('');
  }

  function ciz() {
    d.oyuncular.forEach((o, i) => { yerler[i] = o.yer; });
    const gece = Motor.geceMi(d);
    $('#tahta').classList.toggle('gece', gece);
    Sahne.gece(gece);
    if (gece !== etiketGece) etiketleriCiz();
    piyonlariCiz();
    Sahne.zarlariKoy(d.zar.length ? d.zar : Array.from({ length: d.ayar.zarSayisi }, (_, i) => 6 - i), bak(d.sira).renk);
    oyuncularCiz();
    panelCiz();
    $('#at').disabled = !zarBekliyor();
    $('#at').style.setProperty('--renk', rengi(d.sira)[0]);
    $('#at').classList.toggle('acikrenk', Boolean(rengi(d.sira)[3])); // açık renklerde koyu yazı okunur
    $('#bitir').hidden = d.asama === 'bitti';
    $('#gunluk').innerHTML = [...d.gunluk].reverse().map((g) =>
      g.oyuncu === null ? `<li>${esc(g.metin)}</li>` : `<li><b style="color:color-mix(in srgb, ${rengi(g.oyuncu)[0]} 55%, #fff)">${esc(d.oyuncular[g.oyuncu].ad)}</b> ${esc(g.metin.replace(`${d.oyuncular[g.oyuncu].ad} `, ''))}</li>`).join('') || '<li>Oyun yeni başladı. İlk zarı atın.</li>';
    sakla(KAYIT, d);
  }

  const zarBekliyor = () => d.asama === 'zar' || d.asama === 'kartzar';

  async function zarAt() {
    if (hareketli || !zarBekliyor()) return;
    hareketli = true;
    $('#at').disabled = true;
    const karttan = d.asama === 'kartzar'; // çekilen kart için atılan zar piyonu yürütmez
    const yol = karttan ? Motor.kartZari(d) : Motor.zarAt(d);
    sakla(KAYIT, d); // sayfa yürürken yenilenirse zar yeniden atılamasın
    Ses.cal('zar', matchMedia('(prefers-reduced-motion: reduce)').matches);
    await Sahne.zarYuvarla(d.zar, bak(d.sira).renk);
    if (karttan) Ses.cal(d.mesajlar.some((m) => m.zar && m.tur === 'kotu') ? 'ceza' : 'odul');
    await oynat(yol, karttan ? 0 : d.zar.reduce((a, b) => a + b, 0));
  }

  // Bu hamlede olanları 3 boyutlu sahnede sırayla gösterir, sonra ekranı yeniler.
  // zarAdimi: yolun ne kadarı zarla yüründü (gerisi çekilen kartın hareketi)
  async function oynat(yol, zarAdimi = 0) {
    hareketli = true;
    const i = d.sira;
    for (const y of yol.slice(0, zarAdimi)) await Sahne.yuru(i, y);
    const kart = zarAdimi && d.mesajlar.find((m) => m.kart);
    if (kart) {
      Ses.cal('kart');
      await Sahne.kartCek();
      Ses.cal({ odul: 'odul', ceza: 'ceza', soru: 'sira' }[Motor.kartBul(d, kart.kart).tur]);
    }
    for (const y of yol.slice(zarAdimi)) await Sahne.yuru(i, y);
    const kazi = d.mesajlar.find((m) => m.kazdi);
    if (kazi) {
      await Sahne.kaz(i, d.oyuncular[i].yer, kazi.kazdi);
      Ses.cal('maden', kazi.kazdi);
    } else if (!kart && d.ayar.madenler[Motor.kare(d)]) Ses.cal('tok'); // kazması yetmedi
    hareketli = false;
    ciz();
    if (d.asama === 'bitti') torenAc();
    else if (yol.length && Motor.magazada(d)) { // biraz durup içeri girer
      hareketli = true;
      await bekle(450);
      hareketli = false;
      if (acikEkran === 'oyun' && Motor.magazada(d)) dukkanAc();
    }
  }

  // ---- Mağazanın içi: bütün ürünler raflarda durur, yalnızca alınabilenler parlar ve tıklanır ----
  function urunListesi() {
    const o = Motor.siradaki(d);
    const sv = Motor.seviye(d, o);
    const eksik = (fiyat) => (o.para < fiyat ? 'Paran yetmiyor' : '');
    const kazmalar = Object.keys(d.ayar.kazmalar).map((k) => {
      const { ad, fiyat, seviye } = d.ayar.kazmalar[k];
      const onceki = Object.values(d.ayar.kazmalar).find((x) => x.seviye === seviye - 1);
      const var_ = seviye <= sv;
      return { k, ad, fiyat, simge: Cizim.kazma(k), var_, acik: Motor.kazmaAlinabilir(d, k),
        neden: var_ ? 'Sende var' : seviye > sv + 1 ? `Önce ${onceki.ad.replace(' kazma', '').toLocaleLowerCase('tr')}` : d.kazmaAlindi ? 'Gelecek sefere' : eksik(fiyat) };
    });
    const f = d.ayar.kutuFiyati;
    return [...kazmalar, { k: 'kutu', ad: 'Şans kutusu', fiyat: f, simge: Cizim.kare('kutu'), acik: !d.kutuAlindi && o.para >= f, neden: d.kutuAlindi ? 'Gelecek sefere' : eksik(f) }];
  }
  function dukkanCiz(soz) {
    const o = Motor.siradaki(d);
    const liste = urunListesi();
    $('#dukkanAd').innerHTML = `${piyon(d.sira)}<span>${esc(o.ad)}</span>`;
    const para = $('#dukkanPara');
    const yazi = `${o.para} lira`;
    if (para.textContent && para.textContent !== yazi && soz) { para.classList.remove('degisti'); void para.offsetWidth; para.classList.add('degisti'); }
    para.textContent = yazi;
    $('#urunler').innerHTML = liste.map(({ k, ad, fiyat, simge, var_, acik, neden }) =>
      `<button class="urun ${acik ? 'alinir' : ''} ${var_ ? 'var' : ''}" data-urun="${k}" ${acik ? '' : 'disabled'} aria-label="${ad}, ${fiyat} lira. ${acik ? 'Satın al' : neden}">${simge}<span class="etiket"><span>${ad}</span>${var_ ? '' : `<b>${fiyat}</b>`}<small>${acik ? 'Satın al' : neden}</small></span></button>`).join('');
    $('#dukkanSoz').textContent = soz || (liste.some((x) => x.acik) ? `Hoş geldin ${o.ad}! Parlayan ürünlere basıp alabilirsin.` : 'Hoş geldin! Şimdilik alabileceğin bir şey yok, yine bekleriz.');
    $('#dukkanCik').textContent = kartVar() ? 'Mağazadan çık' : 'Çık ve sırayı bitir';
    Sahne.vitrinKur(d.sira, Motor.seviye(d, o), Object.fromEntries(liste.map((x) => [x.k, x.acik])), Object.fromEntries([...document.querySelectorAll('.urun')].map((b) => [b.dataset.urun, b])));
    sakla(KAYIT, d);
  }
  // Kullanabileceği kartı olan oyuncu çıkınca tahtaya döner, sırası bitmez
  const kartVar = () => Motor.siradaki(d).kartlar.some(({ id }) => Motor.kartKullanilabilir(d, id));
  function dukkanAc() {
    ekran('dukkan');
    Sahne.goster($('#dukkanSahne'), 'dukkan', d.ayar.tahta, d.oyuncular.map((_, i) => bak(i)));
    Ses.cal('kapi');
    dukkanCiz();
  }
  async function urunAl(k) {
    const once = { ...Motor.siradaki(d).madenler };
    if (!(k === 'kutu' ? Motor.kutuAl(d) : Motor.kazmaAl(d, k))) return;
    sakla(KAYIT, d); // sayfa o sırada yenilenirse alışveriş kaybolmasın
    hareketli = true;
    const o = Motor.siradaki(d);
    $('#dukkanPara').textContent = `${o.para} lira`;
    document.querySelectorAll('.urun').forEach((b) => { b.disabled = true; b.classList.remove('alinir'); });
    let soz;
    if (k === 'kutu') {
      const cikan = Object.keys(once).find((m) => o.madenler[m] > once[m]);
      Ses.cal('para');
      await Sahne.kutuAc(cikan);
      soz = cikan ? `Kutudan 1 ${d.ayar.madenler[cikan].ad} çıktı!` : 'Kutu boş çıktı. Bir dahaki sefere!';
    } else {
      Ses.cal('al');
      await Sahne.kazmaGetir(k);
      soz = `${d.ayar.kazmalar[k].ad} artık senin. Güle güle kullan!`;
    }
    hareketli = false;
    if (acikEkran === 'dukkan') dukkanCiz(soz);
  }
  function dukkandanCik() {
    if (!kartVar()) Motor.sirayiBitir(d);
    Ses.cal(Motor.geceMi(d) ? 'gece' : 'sira'); // mağaza gece kapalı, yani hava şimdi karardı
    ekran('oyun');
  }

  async function saldiriyiOynat() {
    hareketli = true;
    sakla(KAYIT, d); // sayfa yenilenirse kurban değişmesin
    $('#panel').innerHTML = `<h2>${Cizim.simge('zombi')}Zombi geliyor...</h2>`;
    await Sahne.zombiSaldir(d.saldiri.kurban);
    if (!d.saldiri.sor) Ses.cal('ceza');
    hareketli = false;
    ciz();
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b?.matches('[data-ses]')) {
      Ses.degistir(); sesDugmeleri();
      if (acikEkran === 'toren' && Ses.acik && !Ses.calanVar) sarkiyiDondur(); // törende ses açılınca müzik de gelsin
      return;
    }
    if (b?.id === 'yardim') {
      const { gunduz, gece } = Motor.zaman(d);
      $('#geceKurali').textContent = `Herkes birer kez oynayınca 1 tur olur. ${gunduz} tur gündüz, ${gece} tur gecedir. Gece dükkânlar kapanır.`;
      $('#zarar').textContent = d.ayar.zombiZarari;
      document.querySelectorAll('.gecelik').forEach((x) => { x.hidden = !gece; });
      Ses.cal('tik'); $('#bilgi').showModal(); return;
    }
    if (!b || hareketli) return;
    if (b.dataset.urun) { urunAl(b.dataset.urun); return; }
    if ('cik' in b.dataset) { dukkandanCik(); return; }
    if ('gir' in b.dataset) { dukkanAc(); return; }
    if (b.dataset.ad) { Ses.cal('tik'); oyundaIsimAc(Number(b.dataset.ad)); return; }
    const { sat, pes, kart, karar, hedef } = b.dataset;
    if (karar) {
      const yol = Motor.cezaKarari(d, karar === '1');
      sakla(KAYIT, d);
      Ses.cal(karar === '1' ? 'odul' : 'ceza');
      oynat(yol);
      return;
    }
    const sonuncu = () => d?.mesajlar.at(-1)?.tur;
    const dolandirici = d?.hedef?.etki.dolandir || kart === 'dolandirici';
    let oldu; let ses;
    if (sat) { oldu = Motor.madenSat(d, sat); ses = 'para'; }
    else if (kart || hedef) {
      oldu = kart ? Motor.kartKullan(d, kart) : Motor.hedefSec(d, Number(hedef));
      ses = d.asama === 'hedef' ? 'tik' : kart === 'birikim' ? 'maden' : dolandirici ? (sonuncu() === 'kotu' ? 'polis' : 'dolandir') : sonuncu() === 'iyi' ? 'maden' : 'tok';
    } else if ('hedefyok' in b.dataset) { oldu = Motor.hedefVazgec(d); ses = 'tik'; }
    else if (pes) { oldu = Motor.pesEt(d, Number(pes)); ses = d.oyuncular[pes].pes ? 'pes' : 'tik'; }
    else if ('hepsi' in b.dataset) {
      const o = Motor.siradaki(d);
      for (const m in o.madenler) oldu = Motor.madenSat(d, m, o.madenler[m]) || oldu;
      ses = 'para';
    } else if ('bitir' in b.dataset) {
      const once = Motor.geceMi(d);
      oldu = Motor.sirayiBitir(d);
      const gece = Motor.geceMi(d);
      ses = gece && !once ? 'gece' : 'sira';
      if (d.asama === 'zombi') { saldiriyiOynat(); return; }
      if (gece && once) Ses.cal('uzakZombi'); // gece her sırada uzaktan hırlar
    } else if ('zombi' in b.dataset) { oldu = Motor.zombiKarari(d, b.dataset.zombi === '1'); ses = b.dataset.zombi === '1' ? 'odul' : 'ceza'; }
    else if ('sabah' in b.dataset) { oldu = Motor.sabahOlsun(d); ses = 'sabah'; Sahne.zombiDon(); }
    else {
      if (b.id !== 'at') Ses.cal('tik');
      if ('yeni' in b.dataset) ayarlariAc();
      if ('toren' in b.dataset) torenAc();
      return;
    }
    if (oldu) Ses.cal(ses);
    ciz();
    if (pes && d.asama === 'bitti') torenAc();
  });

  // ---- Oyun sonu: önce kazanan ve puanlar, sonra tek tek eğlence ödülleri, en sonda hepsinin listesi ----
  const bekle = (ms) => new Promise((r) => { setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms); });
  const adlar = (kimler) => kimler.map((i) => esc(d.oyuncular[i].ad)).join(', ').replace(/, ([^,]*)$/, ' ve $1');

  function torenAc() {
    ekran('toren');
    Sahne.goster($('#torenSahne'), 'toren', d.ayar.tahta, d.oyuncular.map((_, i) => bak(i)));
    Sahne.aletler(d.oyuncular.map((o) => Motor.seviye(d, o)));
    kazananiGoster(Motor.odulleriSec(d));
  }

  // Törenin müziği Oğuzhan'ın şarkısı: kazanan kürsüye çıkarken nakarat, ardından tören kapanana kadar
  // şarkının tamamı döner. Madenciler hep vuruşa uyar. Ödül açıklanırken kısılır, alkış duyulsun.
  const MUZIK = { acik: 0.5, kisik: 0.16 };
  async function torenMuzigi({ dosya, baslangic = 0 }, secenek) {
    const { vurus, ilkVurus } = AYARLAR.sarki;
    const saat = await Ses.parcaCal(dosya, secenek);
    if (saat) Sahne.dans(() => ((saat() + baslangic - ilkVurus) * vurus) / 60);
    return saat;
  }
  const sarkiyiDondur = () => torenMuzigi(AYARLAR.sarki, { dongu: true, bitti: () => Sahne.dans(null) });
  async function nakaratCal() {
    if (acikEkran !== 'toren') return;
    Ses.kis(MUZIK.acik);
    const saat = await torenMuzigi(AYARLAR.nakarat, { bitti: (sonunda) => { Sahne.dans(null); if (sonunda && acikEkran === 'toren') sarkiyiDondur(); } });
    if (saat) Ses.hazirla(AYARLAR.sarki.dosya); // nakarat çalarken gerisi insin
    else if (acikEkran === 'toren') Ses.cal('kazandi');
  }

  function torenEkrani(yazi, dugmeler) {
    $('#torenYazi').innerHTML = yazi;
    $('#torenDugme').innerHTML = dugmeler.map(([ad, renk]) => `<button class="${renk}">${ad}</button>`).join('');
    [...$('#torenDugme').children].forEach((b, i) => { b.onclick = dugmeler[i][2]; });
    $('#torenDugme button')?.focus({ preventScroll: true });
  }
  const SON_DUGMELER = [['Yeni oyun', 'ana', () => ayarlariAc()], ['Ana sayfa', 'sade', () => ekran('giris')]];

  async function kazananiGoster(oduller) {
    const l = Motor.siralama(d);
    torenEkrani('<h2>Ve kazanan...</h2>', []);
    Ses.cal('trampet');
    await Promise.all([Sahne.kursuyeCik(l.map((x) => x.i), nakaratCal), bekle(1700)]);
    if (acikEkran !== 'toren') return;
    const satirlar = l.map((x) => `<li>${piyon(x.i)}<span>${x.sira}. ${esc(d.oyuncular[x.i].ad)}</span><b>${x.batti ? 'battı' : x.puan}</b></li>`).join('');
    torenEkrani(`<h2>${d.kazanan === 'berabere' ? `Berabere: ${adlar(l.filter((x) => x.sira === 1).map((x) => x.i))}` : `${esc(d.oyuncular[d.kazanan].ad)} kazandı!`}</h2>
      <ol class="siralama">${satirlar}</ol>`, oduller.length ? [['Ödül töreni', 'ana', () => odulGoster(oduller, 0)]] : SON_DUGMELER);
  }

  let muzikAc;
  async function odulGoster(oduller, n) {
    const o = oduller[n];
    clearTimeout(muzikAc);
    Ses.kis(MUZIK.kisik, 0.3);
    torenEkrani(`<p>Ödül ${n + 1} / ${oduller.length}</p><h2>${o.ad}</h2>`, []);
    Ses.cal('kart');
    await bekle(900);
    if (acikEkran !== 'toren') return;
    Ses.cal('alkis');
    await Sahne.odulVer(o.kimler);
    if (acikEkran !== 'toren') return;
    clearTimeout(muzikAc);
    muzikAc = setTimeout(() => Ses.kis(MUZIK.acik, 1.2), 900); // alkış bitince müzik yükselir
    torenEkrani(`<p>Ödül ${n + 1} / ${oduller.length}</p><h2>${o.ad}</h2><p class="odullu">${o.kimler.map(piyon).join('')}<b>${adlar(o.kimler)}</b></p><p>${o.metin}</p>`,
      [n + 1 < oduller.length ? ['Sıradaki ödül', 'ana', () => odulGoster(oduller, n + 1)] : ['Bütün sonuçlar', 'ana', () => torenSonu(oduller)]]);
  }

  function torenSonu(oduller) {
    Ses.cal('odul');
    Sahne.kursuyeCik(Motor.siralama(d).map((x) => x.i));
    torenEkrani(`<h2>${d.kazanan === 'berabere' ? 'Berabere!' : `${esc(d.oyuncular[d.kazanan].ad)} kazandı!`}</h2>
      <ul class="siralama kucuk">${oduller.map((o) => `<li>${o.kimler.map(piyon).join('')}<span>${o.ad}</span></li>`).join('')}</ul><p>Ödüller sadece eğlence için, puanı değiştirmez.</p>`, SON_DUGMELER);
  }

  // ---- Bonus: Oğuzhan'ın yazdığı şarkı. Dosya ancak düğmeye basılınca iner. ----
  const sarki = new Audio();
  sarki.preload = 'none';
  sarki.src = AYARLAR.sarki.dosya;
  function bonusCiz(yazi) {
    const caliyor = !sarki.paused;
    $('#bonus').innerHTML = `${Cizim.simge(caliyor ? 'durdur' : 'nota')}<span>${yazi || 'Bonus'}</span>`;
    $('#bonus').setAttribute('aria-pressed', caliyor);
    $('#bonus').title = caliyor ? 'Şarkıyı durdur' : "Oğuzhan'ın yazdığı şarkıyı çal";
    Sahne.dans(caliyor ? () => ((sarki.currentTime - AYARLAR.sarki.ilkVurus) * AYARLAR.sarki.vurus) / 60 : null);
  }
  $('#bonus').onclick = () => {
    if (!sarki.paused) { sarki.pause(); return; }
    if (!Ses.acik) { Ses.degistir(); sesDugmeleri(); } // şarkıyı isteyen duymak ister
    sarki.play().catch((e) => { if (e.name !== 'AbortError') bonusCiz('Şarkı açılamadı'); });
  };
  for (const olay of ['play', 'pause', 'ended']) sarki.addEventListener(olay, () => bonusCiz());
  bonusCiz();

  function sesDugmeleri() {
    sarki.muted = !Ses.acik;
    document.querySelectorAll('[data-ses]').forEach((b) => {
      b.innerHTML = Cizim.ses(Ses.acik);
      b.setAttribute('aria-label', Ses.acik ? 'Sesi kapat' : 'Sesi aç');
      b.title = b.getAttribute('aria-label');
    });
  }
  sesDugmeleri();

  // ---- Yeni oyun ve ayarlar ----
  // [yol, etiket]: yol, AYARLAR içindeki değerin yeri
  const SAYILAR = [
    ['Madenlerin satış değeri', Object.keys(AYARLAR.madenler).map((m) => [`madenler.${m}.deger`, AYARLAR.madenler[m].ad])],
    ['Mağaza fiyatları', [...Object.keys(AYARLAR.kazmalar).map((k) => [`kazmalar.${k}.fiyat`, AYARLAR.kazmalar[k].ad]), ['kutuFiyati', 'Şans kutusu']]],
    ['Genel', [['baslangicParasi', 'Başlangıç parası'], ['zarSayisi', 'Zar sayısı'], ['finalMadenKati', 'Sonda madenler kaç kat'], ['baslangictanGecme', "Başlangıç'tan geçme ödülü"], ['turMasrafi', "Başlangıç'tan geçme masrafı"]]],
    ['Gece ve zombi', [['gunduzTuru.az', 'Gündüz kaç tur (2-4 kişi)'], ['gunduzTuru.cok', 'Gündüz kaç tur (5-6 kişi)'], ['geceTuru', 'Gece kaç tur (0: gece yok)'], ['zombiZarari', 'Zombinin aldığı para']]],
  ];
  const al = (n, yol) => yol.split('.').reduce((x, k) => x?.[k], n);
  const koy = (n, yol, v) => { const p = yol.split('.'); const son = p.pop(); p.reduce((x, k) => x[k], n)[son] = v; };
  const kimlik = (yol) => `a-${yol.replaceAll('.', '-')}`;

  const EN_COK = 6; // oyuncu
  const herOyuncu = (f) => Array.from({ length: EN_COK }, (_, i) => f(i));
  const renkAdi = (g) => Cizim.OYUNCU[g.renk][2]; // isim verilmezse oyuncunun adı renginin adıdır
  // Kayıttaki görünüşleri denetler: olmayan karakter ya da iki kez kullanılan renk varsa ilk hâline döner
  function gorunusKur(g) {
    const olur = Array.isArray(g) && g.length === EN_COK && g.every((x) => Cizim.YUZ[x?.yuz] && Cizim.OYUNCU[x.renk]) && new Set(g.map((x) => x.renk)).size === EN_COK;
    return herOyuncu((i) => (olur ? { yuz: g[i].yuz, renk: g[i].renk } : { yuz: i, renk: i }));
  }
  // Adı yazılmayan madenci renginin adıyla oynar

  // ---- İsim yazma penceresi: kendi harf tuşları var, telefonun klavyesi gerekmez. Gerçek klavyeyle de yazılır. ----
  const HARFLER = 'ABCÇDEFGĞHIİJKLMNOÖPQRSŞTUÜVWXYZ';
  const EN_UZUN = 14;
  let formIsim = [];    // yeni oyun penceresindeki isimler (boş = renginin adı)
  let formGor = [];     // ve görünüşler: { yuz, renk }
  let isimIsi = null;   // { i, formda, sirada: sonraki oyuncunun numarası ya da null, kaydet }
  const duzelt = (s) => s.replace(/\s+/g, ' ').replace(/^ /, '').slice(0, EN_UZUN);
  // Kelimelerin ilk harfi büyük, gerisi küçük (I -> ı, İ -> i)
  const harfEkle = (s, h) => duzelt(s + (!s || s.endsWith(' ') ? h : h.toLocaleLowerCase('tr')));

  function isimleriCiz() {
    herOyuncu((i) => {
      const [yuz, ad] = document.querySelectorAll(`[data-satir="${i}"] button`);
      const kim = `${i + 1}. oyuncu`;
      yuz.innerHTML = `${Cizim.piyon(formGor[i])}${Cizim.simge('firca')}`;
      yuz.setAttribute('aria-label', `${kim}: karakter ve renk seç (${Cizim.YUZ[formGor[i].yuz].ad}, ${renkAdi(formGor[i])})`);
      yuz.style.setProperty('--renk', Cizim.OYUNCU[formGor[i].renk][0]);
      ad.innerHTML = `<span class="${formIsim[i] ? '' : 'bos'}">${esc(formIsim[i] || 'İsim ver')}</span>${Cizim.simge('kalem')}`;
      ad.setAttribute('aria-label', `${kim}: ${formIsim[i] || 'isim ver'}`);
    });
  }
  const formSayi = () => Number($('#kisi input:checked').value);

  // ---- Karakter ve renk seçimi ----
  function gorunusCiz() {
    const { i } = isimIsi;
    const g = formGor[i];
    $('#isimYuz').innerHTML = Cizim.piyon(g);
    $('#isimKutu').placeholder = renkAdi(g);
    $('#karakterler').innerHTML = Cizim.YUZ.map((y, yuz) =>
      `<button type="button" data-yuz="${yuz}" aria-pressed="${yuz === g.yuz}" aria-label="${y.ad}" title="${y.ad}">${Cizim.piyon({ yuz, renk: g.renk })}</button>`).join('');
    // Rengin üstündeki küçük yüz: o rengi şu an kullanan öteki oyuncu
    $('#renkler').innerHTML = Cizim.OYUNCU.map(([ana, , ad], renk) => {
      const k = formGor.findIndex((x, n) => x.renk === renk && n !== i && n < formSayi());
      return `<button type="button" data-renk="${renk}" style="background:${ana}" aria-pressed="${renk === g.renk}" aria-label="${ad}${k >= 0 ? ` (${k + 1}. oyuncuda, yer değiştirir)` : ''}" title="${ad}">${k >= 0 ? Cizim.piyon(formGor[k]) : ''}</button>`;
    }).join('');
  }
  $('#gorunus').onclick = (e) => {
    const { yuz, renk } = e.target.closest('button')?.dataset || {};
    const g = formGor[isimIsi.i];
    if (yuz) g.yuz = Number(yuz);
    if (renk) { // iki oyuncu aynı renkte olamaz: rengi kullanan varsa yer değiştirirler
      const oteki = formGor.find((x) => x.renk === Number(renk));
      if (oteki) oteki.renk = g.renk;
      g.renk = Number(renk);
    }
    if (!yuz && !renk) return;
    Ses.cal('tik');
    gorunusCiz();
    isimleriCiz();
    $(yuz ? `[data-yuz="${yuz}"]` : `[data-renk="${renk}"]`).focus();
  };
  function sekmeAc(ad) {
    $('#tuslar').hidden = ad !== 'isim';
    $('#gorunus').hidden = ad !== 'gorunus';
    document.querySelectorAll('[data-sekme]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.sekme === ad));
    if (ad === 'isim' && !matchMedia('(pointer: coarse)').matches) $('#isimKutu').focus();
  }
  $('#sekmeler').onclick = (e) => { const b = e.target.closest('[data-sekme]'); if (b) sekmeAc(b.dataset.sekme); };

  function isimAc(is, ad, sekme = 'isim') {
    isimIsi = { sirada: null, ...is };
    $('#isimKutu').value = ad;
    $('#isimSirada').hidden = isimIsi.sirada === null;
    $('#sekmeler').hidden = !isimIsi.formda;
    if (!$('#isimSor').open) $('#isimSor').showModal();
    sekmeAc(sekme);
  }
  function isimBitir() {
    isimIsi.kaydet($('#isimKutu').value.trim());
    return isimIsi;
  }
  // Yeni oyun penceresinden: bir madenciden ötekine geçerek hazırlanabilir
  function formdaIsimAc(i, sekme) {
    isimAc({ i, formda: true, sirada: i + 1 < formSayi() ? i + 1 : null, kaydet: (ad) => { formIsim[i] = ad; isimleriCiz(); } }, formIsim[i] || '', sekme);
    gorunusCiz();
  }
  // Oyun sürerken: oyuncunun adına basınca yalnızca isim değişir
  function oyundaIsimAc(i) {
    const ilk = renkAdi(bak(i));
    $('#isimYuz').innerHTML = piyon(i);
    $('#isimKutu').placeholder = ilk;
    isimAc({ i, kaydet: (ad) => {
      d.oyuncular[i].ad = ad || ilk;
      const t = oku(TERCIH) || {};
      t.isimler = herOyuncu((k) => (k === i ? ad : t.isimler?.[k] || ''));
      sakla(TERCIH, t);
      ciz();
    } }, d.oyuncular[i].ad === ilk ? '' : d.oyuncular[i].ad);
  }
  $('#tuslar').innerHTML = [...HARFLER].map((h) => `<button type="button" data-harf="${h}">${h}</button>`).join('')
    + '<button type="button" class="genis" data-harf=" ">Boşluk</button><button type="button" class="genis" data-sil>Sil</button>';
  $('#tuslar').onpointerdown = (e) => e.preventDefault(); // yazı kutusu seçili kalsın
  $('#tuslar').onclick = (e) => {
    const { harf, sil } = e.target.closest('button')?.dataset || {};
    const kutu = $('#isimKutu');
    if (harf) kutu.value = harfEkle(kutu.value, harf);
    if (sil !== undefined) kutu.value = [...kutu.value].slice(0, -1).join('');
  };
  $('#isimForm').onsubmit = (e) => { e.preventDefault(); isimBitir(); $('#isimSor').close(); };
  $('#isimSirada').onclick = () => formdaIsimAc(isimBitir().sirada, $('#gorunus').hidden ? 'isim' : 'gorunus');

  function formCiz({ isimler, gorunus, sayi = 2, degerler = {} }) {
    formGor = gorunusKur(gorunus);
    formIsim = herOyuncu((i) => (isimler?.[i] && isimler[i] !== Cizim.OYUNCU[i][2] ? isimler[i] : ''));
    const alan = (id, etiket, ek) => `<label for="${id}">${etiket}<input id="${id}" ${ek}></label>`;
    $('#alanlar').innerHTML = `<fieldset id="kisi"><legend>Kaç kişi oynuyorsunuz?</legend>${[2, 3, 4, 5, 6].map((n) =>
      `<label for="kisi-${n}"><input type="radio" name="kisi" id="kisi-${n}" value="${n}" ${n === sayi ? 'checked' : ''}><span>${n}</span></label>`).join('')}</fieldset>
      <fieldset id="isimler"><legend>Madencilerinizi hazırlayın</legend>${herOyuncu((i) =>
        `<div class="isimsatir" data-satir="${i}" ${i < sayi ? '' : 'hidden'}><button type="button" class="yuzsec" data-gorunus="${i}"></button><button type="button" class="isimsec" data-isim="${i}"></button></div>`).join('')}</fieldset>
      <details><summary>Fiyatlar ve diğer ayarlar</summary>${SAYILAR.map(([baslik, liste]) => `<fieldset><legend>${baslik}</legend>${liste.map(([yol, etiket]) =>
        alan(kimlik(yol), etiket, `type="number" inputmode="numeric" required step="1" ${yol === 'zarSayisi' ? 'min="1" max="2"' : yol.startsWith('gunduz') ? 'min="1" max="20"' : yol === 'geceTuru' ? 'min="0" max="20"' : 'min="0" max="9999"'} value="${esc(degerler[yol] ?? al(AYARLAR, yol))}"`)).join('')}</fieldset>`).join('')}
        <button type="button" id="varsayilan" class="sade">İlk değerlere dön</button></details>`;
    isimleriCiz();
  }

  const formOku = () => ({
    isimler: [...formIsim],
    gorunus: formGor.map((g) => ({ ...g })),
    sayi: formSayi(),
    degerler: Object.fromEntries(SAYILAR.flatMap(([, l]) => l).map(([yol]) => [yol, Number($(`#${kimlik(yol)}`).value)])),
  });

  const yarimOyun = () => d && d.asama !== 'bitti' && d.hamle + d.gunluk.length > 1;

  function ayarlariAc() {
    formCiz(oku(TERCIH) || {});
    $('#uyari').hidden = !yarimOyun();
    $('#ayarlar').showModal();
  }

  function ayarKur(deger) {
    const ayar = JSON.parse(JSON.stringify(AYARLAR));
    for (const [yol] of SAYILAR.flatMap(([, l]) => l)) if (Number.isFinite(deger(yol))) koy(ayar, yol, deger(yol));
    return ayar;
  }

  function baslat({ isimler = [], gorunus, sayi = 2, degerler = {} }) {
    const g = gorunusKur(gorunus).slice(0, sayi);
    d = Motor.yeniOyun(g.map((x, i) => isimler[i] || renkAdi(x)), ayarKur((yol) => degerler[yol]));
    d.oyuncular.forEach((o, i) => { o.gorunus = g[i]; });
    ekran('oyun');
  }

  // Ekranlar arasında geçiş: 'giris', 'oyun', 'dukkan', 'toren'
  function ekran(ad) {
    acikEkran = ad;
    if (ad !== 'giris') sarki.pause(); // oyunda kendi sesleri duyulsun
    if (ad !== 'toren') Ses.sus();
    if (ad === 'oyun') Ses.hazirla(AYARLAR.nakarat.dosya); // tören gelince beklemesin
    for (const e of ['giris', 'oyun', 'dukkan', 'toren']) $(`#${e}`).hidden = e !== ad;
    if (ad === 'giris') {
      $('#devam').hidden = !yarimOyun();
      $('#basla').className = yarimOyun() ? 'sade' : 'ana';
      $('#basla').textContent = yarimOyun() ? 'Yeni oyun' : 'Oyuna başla';
      Sahne.goster($('#sahne'), 'giris', AYARLAR.tahta, gorunusKur(oku(TERCIH)?.gorunus));
    }
    if (ad === 'oyun') hepsiniCiz();
    scrollTo(0, 0);
  }

  function hepsiniCiz() {
    tahtaCiz();
    merdivenCiz();
    ciz();
  }

  $('#ad').append(Cizim.yazi('SALLA', 'tas', '#45454c'), Cizim.yazi('KAZ', 'altinBlok', '#8a5c0a'));
  document.documentElement.style.setProperty('--toprak', `url(${Cizim.dokuUrl('toprak')})`);
  document.documentElement.style.setProperty('--tahta', `url(${Cizim.dokuUrl('tahta')})`);
  document.documentElement.style.setProperty('--tas', `url(${Cizim.dokuUrl('tas')})`);
  $('#at').onclick = zarAt;
  $('#basla').onclick = ayarlariAc;
  $('#devam').onclick = () => ekran('oyun');
  $('#anasayfa').onclick = () => { if (!hareketli) ekran('giris'); };
  $('#anasayfa').innerHTML = Cizim.simge('ev');
  $('#bitir').onclick = () => { if (!hareketli) { $('#kat').textContent = d.ayar.finalMadenKati; $('#bitirSor').showModal(); } };
  $('#bitirHayir').onclick = () => $('#bitirSor').close();
  $('#bitirEvet').onclick = () => { $('#bitirSor').close(); Motor.oyunuBitir(d); ciz(); torenAc(); };
  $('#bilgiKapat').onclick = () => $('#bilgi').close();
  $('#vazgec').onclick = () => $('#ayarlar').close();
  $('#alanlar').onclick = (e) => {
    const { isim, gorunus } = e.target.closest('.isimsatir button')?.dataset || {};
    if (isim) formdaIsimAc(Number(isim));
    if (gorunus) formdaIsimAc(Number(gorunus), 'gorunus');
    if (e.target.id === 'varsayilan') { formCiz({ ...formOku(), degerler: {} }); $('#alanlar details').open = true; } };
  $('#alanlar').onchange = (e) => {
    if (e.target.name === 'kisi') herOyuncu((i) => { $(`[data-satir="${i}"]`).hidden = i >= formSayi(); });
  };
  $('#ayarForm').addEventListener('invalid', () => { $('#alanlar details').open = true; }, true); // hatalı sayı kapalı bölümde kalmasın
  $('#ayarForm').onsubmit = (e) => {
    e.preventDefault();
    const t = formOku();
    sakla(TERCIH, t);
    $('#ayarlar').close();
    baslat(t);
  };

  const gorunusTamam = ({ oyuncular }) => oyuncular.every(({ gorunus: g }) => Cizim.YUZ[g?.yuz] && Cizim.OYUNCU[g.renk]);
  // Yarım kalan oyun varsa hatırla (tahta değiştiyse eski kayıt geçersizdir; boş kareler mağaza olmadan önceki oyunlar sürer)
  const tahtaYazi = (t) => t?.map((x) => (x === 'bos' ? 'magaza' : x)).join();
  const uygun = (k) => k?.oyuncular?.length >= 2 && k.oyuncular[0].kartlar && tahtaYazi(k.ayar?.tahta) === tahtaYazi(AYARLAR.tahta);
  const ac = (sicakKayit) => {
    d = [sicakKayit?.d, oku(KAYIT)].find(uygun);
    if (d) d.ayar = ayarKur((yol) => al(d.ayar, yol)); // yarım kalan oyun yeni kurallarla ve kendi fiyatlarıyla sürsün
    if (d && !gorunusTamam(d)) d.oyuncular.forEach((o) => { delete o.gorunus; });
    if (d) d.tur ??= 0; // gece gelmeden önceki kayıtlar
    d?.oyuncular.forEach((o) => { o.sayac = { ...Motor.bosSayac(), ...o.sayac }; });
    ekran(d && ['oyun', 'dukkan', 'toren'].includes(sicakKayit?.acikEkran) ? 'oyun' : 'giris'); // oyun sırasında sayfa yenilendiyse doğrudan oyuna dön
  };
  const sicak = window.claude?.hot;
  sicak?.snapshot(() => ({ d, acikEkran }));
  if (sicak?.ready) sicak.ready(ac); else ac(sicak?.data);
}
