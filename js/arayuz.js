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

  // 5 sütun, 7 satırlık ızgaranın kenarı; 0 numara sol alt köşe, yukarı ve saat yönünde
  function hucre(i) {
    if (i <= 6) return [7 - i, 1];
    if (i <= 10) return [1, i - 5];
    if (i <= 16) return [i - 9, 5];
    return [7, 21 - i];
  }

  function tahtaCiz() {
    $('#tahta').innerHTML = d.ayar.tahta.map((t, i) => {
      const [r, c] = hucre(i);
      const m = d.ayar.madenler[t];
      return `<div class="kare ${t}" data-i="${i}" style="grid-area:${r}/${c}">${Cizim.kare(t)}<b>${kareAdi(t)}</b>${m ? `<span>${m.deger}</span>` : ''}<i></i></div>`;
    }).join('') + `<div id="orta">${Cizim.manzara}<div id="ust"><div id="deste">${Cizim.kare('sans')}<b>Şans kartları</b></div><div id="zarlar"></div></div><button id="at" class="ana">Zar at</button></div>`;
    $('#at').onclick = zarAt;
  }

  function piyonlariCiz() {
    document.querySelectorAll('.kare').forEach((k) => {
      const i = Number(k.dataset.i);
      const burada = d.oyuncular.map((_, n) => n).filter((n) => yerler[n] === i && !d.oyuncular[n].batti);
      k.lastElementChild.innerHTML = burada.map(Cizim.piyon).join('');
      k.lastElementChild.className = burada.length > 2 ? 'cok' : '';
      k.classList.toggle('aktif', d.asama !== 'bitti' && yerler[d.sira] === i);
    });
  }

  const zarlariCiz = (z) => { $('#zarlar').innerHTML = z.map(Cizim.zar).join(''); };

  function oyuncularCiz() {
    $('#oyuncular').className = d.oyuncular.length > 2 ? 'kalabalik' : '';
    $('#oyuncular').innerHTML = d.oyuncular.map((o, i) => {
      const madenler = Object.keys(o.madenler).map((m) =>
        `<li class="${o.madenler[m] ? '' : 'yok'}" title="${d.ayar.madenler[m].ad}">${Cizim.maden(m)}<b aria-label="${d.ayar.madenler[m].ad}: ${o.madenler[m]}">${o.madenler[m]}</b></li>`).join('');
      const enIyi = [...o.kazmalar].sort((a, b) => d.ayar.kazmalar[b].seviye - d.ayar.kazmalar[a].seviye)[0];
      const durum = o.batti ? 'Battı' : o.beklet ? `${o.beklet} tur bekleyecek` : enIyi ? d.ayar.kazmalar[enIyi].ad : 'Kazması yok';
      return `<article class="${i === d.sira && d.asama !== 'bitti' ? 'sirada' : ''}" style="--koyu-renk:${Cizim.OYUNCU[i][1]}">
        <h3>${Cizim.piyon(i)}<span>${esc(o.ad)}<small>${durum}</small></span></h3>
        <p class="para">${o.para} <small>lira</small></p>
        <ul>${madenler}</ul>
        ${o.kartlar.length ? `<p class="eldekiler">${o.kartlar.map((k) => `<span>${Motor.kartBul(d, k.id).ad}</span>`).join('')}</p>` : ''}
        ${d.asama === 'bitti' || o.batti ? '' : `<button class="sade pes" data-pes="${i}" aria-pressed="${o.pes}">${o.pes ? 'Pes etti, geri al' : 'Pes et'}</button>`}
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
    if (d.zar.length) zarlariCiz(d.zar); else zarlariCiz(Array.from({ length: d.ayar.zarSayisi }, (_, i) => 6 - i));
    oyuncularCiz();
    panelCiz();
    $('#at').disabled = d.asama !== 'zar';
    $('#gunluk').innerHTML = [...d.gunluk].reverse().map((g) =>
      `<li><b style="color:color-mix(in srgb, ${Cizim.OYUNCU[g.oyuncu][0]} 55%, #fff)">${esc(d.oyuncular[g.oyuncu].ad)}</b> ${esc(g.metin.replace(`${d.oyuncular[g.oyuncu].ad} `, ''))}</li>`).join('') || '<li>Oyun yeni başladı. İlk zarı atın.</li>';
    sakla(KAYIT, d);
  }

  const bekle = (ms) => new Promise((r) => { setTimeout(r, ms); });

  async function zarAt() {
    if (hareketli || d.asama !== 'zar') return;
    const hizli = matchMedia('(prefers-reduced-motion: reduce)').matches;
    hareketli = true;
    $('#at').disabled = true;
    const yol = Motor.zarAt(d);
    sakla(KAYIT, d); // sayfa yürürken yenilenirse zar yeniden atılamasın
    if (!hizli) {
      for (let i = 0; i < 7; i++) {
        zarlariCiz(d.zar.map(() => 1 + Math.floor(Math.random() * 6)));
        await bekle(70);
      }
      zarlariCiz(d.zar);
      await bekle(250);
    }
    await yuru(yol);
  }

  // Piyonu geçtiği karelerden yürütür, sonra ekranı yeniler
  async function yuru(yol) {
    hareketli = true;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const y of yol) {
        yerler[d.sira] = y;
        piyonlariCiz();
        await bekle(190);
      }
    }
    hareketli = false;
    ciz();
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || hareketli) return;
    const { sat, ksat, al, pes, kart, karar, hedef } = b.dataset;
    if (karar) {
      const yol = Motor.cezaKarari(d, karar === '1');
      sakla(KAYIT, d);
      yuru(yol);
      return;
    }
    if (sat) Motor.madenSat(d, sat);
    else if (ksat) Motor.kazmaSat(d, ksat);
    else if (al) Motor.kazmaAl(d, al);
    else if (kart) Motor.kartKullan(d, kart);
    else if (hedef) Motor.hedefSec(d, Number(hedef));
    else if ('hedefyok' in b.dataset) Motor.hedefVazgec(d);
    else if (pes) Motor.pesEt(d, Number(pes));
    else if ('kutu' in b.dataset) Motor.kutuAl(d);
    else if ('hepsi' in b.dataset) {
      const o = Motor.siradaki(d);
      for (const m in o.madenler) Motor.madenSat(d, m, o.madenler[m]);
    } else if ('bitir' in b.dataset) Motor.sirayiBitir(d);
    else if ('yeni' in b.dataset) { ayarlariAc(); return; } else return;
    ciz();
  });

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
    } else hepsiniCiz();
    scrollTo(0, 0);
  }

  function hepsiniCiz() {
    tahtaCiz();
    merdivenCiz();
    ciz();
  }

  $('#sahne').innerHTML = Cizim.giris;
  $('#ekip').innerHTML = ILK.map((_, i) => Cizim.piyon(i)).join('');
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
