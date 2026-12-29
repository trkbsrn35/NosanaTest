// EKRAN: oyunun durumunu çizer, düğmeleri motordaki kurallara bağlar.
{
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const KAYIT = 'maden-oyunu-2';
  const TERCIH = 'maden-oyunu-ayar-1';
  const oku = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const sakla = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* kayıt kapalıysa oyun yine çalışır */ } };

  let d;
  let giriste = true;    // giriş sayfası açık mı?
  let hareketli = false; // piyon yürürken düğmeler kapalı
  const yerler = [];     // piyonların ekrandaki yeri (yürürken motordan geride kalır)

  const kareAdi = (t) => (d.ayar.madenler[t] || { ad: d.ayar.kareAdlari[t] }).ad;

  function tahtaCiz() {
    Sahne.goster($('#tahta'), 'oyun', d.ayar.tahta, d.oyuncular.length);
    Sahne.etiketle($('#etiketler'), [
      ...d.ayar.tahta.map((t, i) => {
        const m = d.ayar.madenler[t];
        return { i, html: `${kareAdi(t)}${m ? ` <small>${m.deger}</small>` : ''}` };
      }),
      { html: 'Şans kartları' },
    ], $('#at'));
  }

  function piyonlariCiz() {
    Sahne.aletler(d.oyuncular.map((o) => Motor.seviye(d, o)));
    Sahne.yerlestir(yerler, d.oyuncular.map((o) => o.batti), d.asama === 'bitti' ? -1 : d.sira);
  }

  function oyuncularCiz() {
    $('#oyuncular').innerHTML = d.oyuncular.map((o, i) => {
      const madenler = Object.keys(o.madenler).map((m) =>
        `<li class="${o.madenler[m] ? '' : 'yok'}" title="${d.ayar.madenler[m].ad}">${Cizim.maden(m)}<b aria-label="${d.ayar.madenler[m].ad}: ${o.madenler[m]}">${o.madenler[m]}</b></li>`).join('');
      const enIyi = [...o.kazmalar].sort((a, b) => d.ayar.kazmalar[b].seviye - d.ayar.kazmalar[a].seviye)[0];
      const durum = o.batti ? 'Battı' : o.beklet ? `${o.beklet} tur bekleyecek` : enIyi ? d.ayar.kazmalar[enIyi].ad : 'Kazması yok';
      return `<article class="${i === d.sira && d.asama !== 'bitti' ? 'sirada' : ''}" style="--koyu-renk:${Cizim.OYUNCU[i][1]}">
        ${Cizim.piyon(i)}<h3>${esc(o.ad)}<small>${durum}</small></h3><p class="para" aria-label="${o.para} lira">${o.para}</p>
        <ul>${madenler}</ul>
        ${d.asama === 'bitti' || o.batti ? '' : `<button class="pes" data-pes="${i}" aria-pressed="${o.pes}" aria-label="${esc(o.ad)}: ${o.pes ? 'pes etmekten vazgeç' : 'pes et'}">${o.pes ? 'Geri al' : 'Pes et'}</button>`}
        ${o.kartlar.length ? `<p class="eldekiler">${o.kartlar.map((k) => `<span>${Motor.kartBul(d, k.id).ad}</span>`).join('')}</p>` : ''}
      </article>`;
    }).join('');
  }

  const KART_TURU = { odul: 'Ödül kartı', ceza: 'Ceza kartı', soru: 'Ya ödül ya ceza' };

  const dugme = (veri, simge, ad, fiyat, acik = true) =>
    `<button class="satir" ${veri} ${acik ? '' : 'disabled'}>${simge}<span>${ad}</span><b>${fiyat}</b></button>`;

  function panelCiz() {
    const o = Motor.siradaki(d);
    const olanlar = `<ul class="mesajlar">${d.mesajlar.map((m) => {
      const kart = m.kart && Motor.kartBul(d, m.kart);
      if (kart) return `<li class="kart k-${kart.tur}"><small>${KART_TURU[kart.tur]}</small>${kart.ad ? `<b>${esc(kart.ad)}</b>` : ''}${esc(kart.metin)}</li>`;
      return `<li class="${m.tur}">${m.zar ? Cizim.zar(m.zar) : ''}${esc(m.metin)}</li>`;
    }).join('')}</ul>`;
    const kartlar = ['bitti', 'ceza', 'hedef'].includes(d.asama) ? '' : o.kartlar.map(({ id, tur }) => {
      if (id === 'polis' || id === 'kurtul') return `<p class="bilgi"><b>${Motor.kartBul(d, id).ad}</b> elinde. Gerekince devreye girer.</p>`;
      const acik = Motor.kartKullanilabilir(d, id);
      const [ad, sag] = id === 'birikim'
        ? ['Birikim kartını bozdur', `+${tur} kömür`]
        : ['Dolandırıcı kartını kullan', acik ? '' : 'Kimsede maden yok'];
      return dugme(`data-kart="${id}"`, Cizim.kare('sans'), ad, sag, acik);
    }).join('');
    if (d.asama === 'bitti') {
      const satirlar = d.oyuncular.map((x, i) => [i, Motor.zenginlik(d, x)]).sort((a, b) => b[1] - a[1])
        .map(([i, z]) => `<li>${Cizim.piyon(i)}<span>${esc(d.oyuncular[i].ad)}</span><b>${z} lira</b></li>`).join('');
      $('#panel').innerHTML = `<h2>${d.kazanan === 'berabere' ? 'Berabere!' : `${esc(d.oyuncular[d.kazanan].ad)} kazandı!`}</h2>${olanlar}
        <p>Herkesin parası ve mallarının değeri:</p><ol class="siralama">${satirlar}</ol><button class="ana" data-yeni>Yeni oyun</button>`;
      return;
    }
    if (d.asama === 'zar') {
      $('#panel').innerHTML = `<h2>Sıra ${esc(o.ad)} oyuncusunda</h2>${olanlar}<p>Zarı at ve madene doğru ilerle.</p>${kartlar}`;
      return;
    }
    if (d.asama === 'ceza') {
      $('#panel').innerHTML = `<h2>${esc(o.ad)}: ceza geldi!</h2>${olanlar}<button class="ana" data-karar="1">Cezadan kurtul kartını kullan</button><button class="sade" data-karar="0">Cezayı kabul et, kartı sakla</button>`;
      return;
    }
    if (d.asama === 'hedef') {
      const { etki } = d.hedef;
      const soru = etki.dolandir ? 'Kimin madenini alacaksın?' : etki.bakirAl ? 'Bakırı kimden alacaksın?' : etki.bakirVer ? 'Bakırı kime vereceksin?' : 'Madeni kime vereceksin?';
      $('#panel').innerHTML = `<h2>${soru}</h2>${olanlar}${Motor.hedefler(d, etki).map((i) =>
        dugme(`data-hedef="${i}"`, Cizim.piyon(i), esc(d.oyuncular[i].ad), '')).join('')}${etki.dolandir ? '<button class="sade" data-hedefyok>Vazgeç</button>' : ''}`;
      return;
    }
    const tur = Motor.kare(d);
    let ic = '';
    if (tur === 'kuyumcu') {
      const satis = Object.keys(o.madenler).filter((m) => o.madenler[m]).map((m) =>
        dugme(`data-sat="${m}"`, Cizim.maden(m), `1 ${d.ayar.madenler[m].ad} sat (${o.madenler[m]} var)`, `+${d.ayar.madenler[m].deger}`));
      if (Object.values(o.madenler).reduce((a, b) => a + b) > 1) satis.unshift('<button class="ana" data-hepsi>Bütün madenleri sat</button>');
      satis.push(...o.kazmalar.map((k) => dugme(`data-ksat="${k}"`, Cizim.kazma(k), `${d.ayar.kazmalar[k].ad} sat`, `+${Motor.kazmaSatisFiyati(d, k)}`)));
      ic = satis.join('') || '<p>Satacak bir şeyin yok.</p>';
    }
    if (tur === 'magaza') {
      ic = Object.keys(d.ayar.kazmalar).filter((k) => !(d.ayar.kazmalar[k].seviye <= Motor.seviye(d, o))).map((k) =>
        dugme(`data-al="${k}"`, Cizim.kazma(k), d.ayar.kazmalar[k].ad, d.ayar.kazmalar[k].fiyat, Motor.kazmaAlinabilir(d, k))).join('')
        + dugme('data-kutu', Cizim.kare('kutu'), d.kutuAlindi ? 'Şans kutusu (bu tur aldın)' : 'Şans kutusu', d.ayar.kutuFiyati, !d.kutuAlindi && o.para >= d.ayar.kutuFiyati);
    }
    $('#panel').innerHTML = `<h2>${esc(o.ad)}: ${kareAdi(tur)}</h2>${olanlar}${ic}${kartlar}<button class="${ic.includes('data-hepsi') ? 'sade' : 'ana'}" data-bitir>Sırayı bitir</button>`;
  }

  function merdivenCiz() {
    const madenler = Object.keys(d.ayar.madenler);
    $('#merdiven').innerHTML = madenler.map((m) => {
      const { ad, deger, seviye } = d.ayar.madenler[m];
      const k = Object.keys(d.ayar.kazmalar).find((x) => d.ayar.kazmalar[x].seviye === seviye);
      return `<li>${Cizim.maden(m)}<h3>${ad}</h3><p class="deger">${deger} lira</p>
        <p class="gerek">${k ? `${Cizim.kazma(k)}<span>${d.ayar.kazmalar[k].ad}<br>${d.ayar.kazmalar[k].fiyat} lira</span>` : '<span>Kazma<br>gerekmez</span>'}</p></li>`;
    }).join('');
  }

  function ciz() {
    d.oyuncular.forEach((o, i) => { yerler[i] = o.yer; });
    piyonlariCiz();
    Sahne.zarlariKoy(d.zar.length ? d.zar : Array.from({ length: d.ayar.zarSayisi }, (_, i) => 6 - i));
    oyuncularCiz();
    panelCiz();
    $('#at').disabled = d.asama !== 'zar';
    $('#gunluk').innerHTML = [...d.gunluk].reverse().map((g) =>
      `<li><b style="color:color-mix(in srgb, ${Cizim.OYUNCU[g.oyuncu][0]} 55%, #fff)">${esc(d.oyuncular[g.oyuncu].ad)}</b> ${esc(g.metin.replace(`${d.oyuncular[g.oyuncu].ad} `, ''))}</li>`).join('') || '<li>Oyun yeni başladı. İlk zarı atın.</li>';
    sakla(KAYIT, d);
  }

  async function zarAt() {
    if (hareketli || d.asama !== 'zar') return;
    hareketli = true;
    $('#at').disabled = true;
    const yol = Motor.zarAt(d);
    sakla(KAYIT, d); // sayfa yürürken yenilenirse zar yeniden atılamasın
    Ses.cal('zar', matchMedia('(prefers-reduced-motion: reduce)').matches);
    await Sahne.zarYuvarla(d.zar);
    await oynat(yol, d.zar.reduce((a, b) => a + b, 0));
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
      const { tur } = Motor.kartBul(d, kart.kart);
      const kotu = tur === 'ceza' || (tur === 'soru' && d.mesajlar.some((m) => m.zar && m.tur === 'kotu'));
      Ses.cal(kotu ? 'ceza' : 'odul');
    }
    for (const y of yol.slice(zarAdimi)) await Sahne.yuru(i, y);
    const kazi = d.mesajlar.find((m) => m.kazdi);
    if (kazi) {
      await Sahne.kaz(i, d.oyuncular[i].yer, kazi.kazdi);
      Ses.cal('maden', kazi.kazdi);
    } else if (!kart && d.ayar.madenler[Motor.kare(d)]) Ses.cal('tok'); // kazması yetmedi
    if (d.asama === 'bitti') Ses.cal('kazandi');
    hareketli = false;
    ciz();
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b?.matches('[data-ses]')) { Ses.degistir(); sesDugmeleri(); return; }
    if (!b || hareketli) return;
    const { sat, ksat, al, pes, kart, karar, hedef } = b.dataset;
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
    else if (ksat) { oldu = Motor.kazmaSat(d, ksat); ses = 'para'; }
    else if (al) { oldu = Motor.kazmaAl(d, al); ses = 'al'; }
    else if (kart || hedef) {
      oldu = kart ? Motor.kartKullan(d, kart) : Motor.hedefSec(d, Number(hedef));
      ses = d.asama === 'hedef' ? 'tik' : kart === 'birikim' ? 'maden' : dolandirici ? (sonuncu() === 'kotu' ? 'polis' : 'dolandir') : sonuncu() === 'iyi' ? 'maden' : 'tok';
    } else if ('hedefyok' in b.dataset) { oldu = Motor.hedefVazgec(d); ses = 'tik'; }
    else if (pes) { oldu = Motor.pesEt(d, Number(pes)); ses = d.asama === 'bitti' ? 'kazandi' : d.oyuncular[pes].pes ? 'pes' : 'tik'; }
    else if ('kutu' in b.dataset) { oldu = Motor.kutuAl(d); ses = sonuncu() === 'iyi' ? 'odul' : 'tok'; }
    else if ('hepsi' in b.dataset) {
      const o = Motor.siradaki(d);
      for (const m in o.madenler) oldu = Motor.madenSat(d, m, o.madenler[m]) || oldu;
      ses = 'para';
    } else if ('bitir' in b.dataset) { oldu = Motor.sirayiBitir(d); ses = 'sira'; }
    else {
      if (b.id !== 'at') Ses.cal('tik');
      if ('yeni' in b.dataset) ayarlariAc();
      return;
    }
    if (oldu) Ses.cal(ses);
    ciz();
  });

  function sesDugmeleri() {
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
    ['Genel', [['baslangicParasi', 'Başlangıç parası'], ['zarSayisi', 'Zar sayısı'], ['baslangictanGecme', "Başlangıç'tan geçme ödülü"], ['turMasrafi', "Başlangıç'tan geçme masrafı"]]],
  ];
  const al = (n, yol) => yol.split('.').reduce((x, k) => x[k], n);
  const koy = (n, yol, v) => { const p = yol.split('.'); const son = p.pop(); p.reduce((x, k) => x[k], n)[son] = v; };
  const kimlik = (yol) => `a-${yol.replaceAll('.', '-')}`;

  const ILK = ['Mavi', 'Pembe', 'Yeşil', 'Turuncu', 'Mor', 'Sarı'];
  const tumIsimler = (isimler = []) => ILK.map((ad, i) => isimler[i] || ad);

  function formCiz({ isimler, sayi = 2, degerler = {} }) {
    const alan = (id, etiket, ek) => `<label for="${id}">${etiket}<input id="${id}" ${ek}></label>`;
    $('#alanlar').innerHTML = `<fieldset id="kisi"><legend>Kaç kişi oynuyorsunuz?</legend>${[2, 3, 4, 5, 6].map((n) =>
      `<label for="kisi-${n}"><input type="radio" name="kisi" id="kisi-${n}" value="${n}" ${n === sayi ? 'checked' : ''}><span>${n}</span></label>`).join('')}</fieldset>
      <fieldset id="isimler"><legend>Oyuncuların adları</legend>${tumIsimler(isimler).map((ad, i) =>
        `<label for="ad-${i}" ${i < sayi ? '' : 'hidden'}>${Cizim.piyon(i)}<input id="ad-${i}" type="text" maxlength="14" aria-label="${i + 1}. oyuncunun adı" value="${esc(ad)}"></label>`).join('')}</fieldset>
      <details><summary>Fiyatlar ve diğer ayarlar</summary>${SAYILAR.map(([baslik, liste]) => `<fieldset><legend>${baslik}</legend>${liste.map(([yol, etiket]) =>
        alan(kimlik(yol), etiket, `type="number" inputmode="numeric" required step="1" ${yol === 'zarSayisi' ? 'min="1" max="2"' : 'min="0" max="9999"'} value="${esc(degerler[yol] ?? al(AYARLAR, yol))}"`)).join('')}</fieldset>`).join('')}
        <button type="button" id="varsayilan" class="sade">İlk değerlere dön</button></details>`;
  }

  const formOku = () => ({
    isimler: tumIsimler(ILK.map((_, i) => $(`#ad-${i}`).value.trim())),
    sayi: Number($('#kisi input:checked').value),
    degerler: Object.fromEntries(SAYILAR.flatMap(([, l]) => l).map(([yol]) => [yol, Number($(`#${kimlik(yol)}`).value)])),
  });

  const yarimOyun = () => d && d.asama !== 'bitti' && d.hamle + d.gunluk.length > 1;

  function ayarlariAc() {
    formCiz(oku(TERCIH) || {});
    $('#uyari').hidden = !yarimOyun();
    $('#ayarlar').showModal();
  }

  function baslat({ isimler, sayi = 2, degerler = {} }) {
    const ayar = JSON.parse(JSON.stringify(AYARLAR));
    for (const [yol] of SAYILAR.flatMap(([, l]) => l)) if (Number.isFinite(degerler[yol])) koy(ayar, yol, degerler[yol]);
    d = Motor.yeniOyun(tumIsimler(isimler).slice(0, sayi), ayar);
    ekran(false);
  }

  // Giriş sayfası ile oyun arasında geçiş
  function ekran(giris) {
    giriste = giris;
    $('#giris').hidden = !giris;
    $('#oyun').hidden = giris;
    if (giris) {
      $('#devam').hidden = !yarimOyun();
      $('#basla').className = yarimOyun() ? 'sade' : 'ana';
      $('#basla').textContent = yarimOyun() ? 'Yeni oyun' : 'Oyuna başla';
      Sahne.goster($('#sahne'), 'giris', AYARLAR.tahta, 6);
    } else hepsiniCiz();
    scrollTo(0, 0);
  }

  function hepsiniCiz() {
    tahtaCiz();
    merdivenCiz();
    ciz();
  }

  $('#ad').append(Cizim.yazi('SALLA', 'tas', '#45454c'), Cizim.yazi('KAZ', 'altinBlok', '#8a5c0a'));
  document.documentElement.style.setProperty('--toprak', `url(${Cizim.dokuUrl('toprak')})`);
  document.documentElement.style.setProperty('--tas', `url(${Cizim.dokuUrl('tas')})`);
  $('#at').onclick = zarAt;
  $('#basla').onclick = ayarlariAc;
  $('#devam').onclick = () => ekran(false);
  $('#anasayfa').onclick = () => { if (!hareketli) ekran(true); };
  $('#yeni').onclick = () => { if (!hareketli) ayarlariAc(); };
  $('#vazgec').onclick = () => $('#ayarlar').close();
  $('#alanlar').onclick = (e) => { if (e.target.id === 'varsayilan') { formCiz({ ...formOku(), degerler: {} }); $('#alanlar details').open = true; } };
  $('#alanlar').onchange = (e) => {
    if (e.target.name === 'kisi') ILK.forEach((_, i) => { $(`#ad-${i}`).parentNode.hidden = i >= Number(e.target.value); });
  };
  $('#ayarForm').addEventListener('invalid', () => { $('#alanlar details').open = true; }, true); // hatalı sayı kapalı bölümde kalmasın
  $('#ayarForm').onsubmit = (e) => {
    e.preventDefault();
    const t = formOku();
    sakla(TERCIH, t);
    $('#ayarlar').close();
    baslat(t);
  };

  // Yarım kalan oyun varsa hatırla (tahta değiştiyse eski kayıt geçersizdir)
  const uygun = (k) => k?.oyuncular?.length >= 2 && k.oyuncular[0].kartlar && JSON.stringify(k.ayar?.tahta) === JSON.stringify(AYARLAR.tahta);
  const ac = (sicakKayit) => {
    d = [sicakKayit?.d, oku(KAYIT)].find(uygun);
    ekran(!(d && sicakKayit?.giriste === false)); // oyun sırasında sayfa yenilendiyse doğrudan oyuna dön
  };
  const sicak = window.claude?.hot;
  sicak?.snapshot(() => ({ d, giriste }));
  if (sicak?.ready) sicak.ready(ac); else ac(sicak?.data);
}
