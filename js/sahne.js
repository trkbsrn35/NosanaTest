// 3 BOYUTLU DÜNYA (three.js)
// Her şey kutulardan kurulur. Ölçü birimi 1 piksel: bir tahta karesi 32 birim, bir cevher bloğu 16 birim.
// Oyun kurallarını bilmez; arayuz.js "zarı yuvarla", "piyonu yürüt", "madeni kaz" der.

const Sahne = (() => {
  const { atlas, yeri, HARITA, RENK, SAP, YUZ, OYUNCU } = Cizim;
  const hareketsiz = matchMedia('(prefers-reduced-motion: reduce)');
  const KAZMA_SIRASI = [null, 'tahta', 'tas', 'demir', 'altin'];

  // ---- Tahtanın ölçüleri ----
  // Tahta iki yönde kurulabilir. Dik: çizimdeki gibi 5 sütun, 7 satır; Başlangıç sol altta (telefon).
  // Yatay: aynı tahta çeyrek tur dönmüş, 7 sütun, 5 satır; Başlangıç sağ altta (geniş ekran).
  const DIK = {
    sutun: [40, 32, 48, 32, 40], satir: [36, 32, 32, 32, 32, 32, 36],
    ada: [208, 248], dagZ: 0, ray: 78, vagon: 22, deste: [-36, 49], zar: [36, 31], dugme: [10, 0, 56],
    agac: [[-46, 16, 12], [46, 12, 15]], cicek: [[-30, 14], [34, 26], [-50, 70], [26, 74], [50, 72], [-24, 74]],
    zombi: [[-57, 72], [57, 72], [57, 54]], // zombinin dolaştığı yol
    noktalar: [[-101, 0, -120], [101, 0, -120], [-101, 0, 122], [101, 0, 122], [-80, 28, -104], [80, 28, -104]],
  };
  const YATAY = {
    sutun: [48, 32, 32, 32, 32, 32, 48], satir: [36, 32, 36, 32, 36],
    ada: [272, 188], dagZ: 14, ray: 50, vagon: 20, deste: [-56, 26], zar: [67, 8], dugme: [27, 0, 28],
    agac: [[-68, -32, 14], [66, -30, 12]], cicek: [[-30, 30], [-72, -8], [24, 44], [74, 2], [-28, 46], [60, -40]],
    zombi: [[-70, 44], [71, 44], [71, 32]],
    noktalar: [[-134, 0, -91], [134, 0, -91], [-134, 0, 92], [134, 0, 92], [-112, 28, -74], [112, 28, -74]],
  };
  let olcu = DIK;
  const topla = (l, n = l.length) => l.slice(0, n).reduce((a, b) => a + b, 0);
  function kareYeri(i) {
    // Çizimdeki yer: r satır (0 üst), s sütun (0 sol)
    const [r, s] = i <= 6 ? [6 - i, 0] : i <= 10 ? [0, i - 6] : i <= 16 ? [i - 10, 4] : [6, 20 - i];
    const [a, b] = olcu === YATAY ? [r, 4 - s] : [s, r];
    const { sutun, satir } = olcu;
    const x = topla(sutun, a) - topla(sutun) / 2; const z = topla(satir, b) - topla(satir) / 2;
    return { x, z, w: sutun[a], d: satir[b], cx: x + sutun[a] / 2, cz: z + satir[b] / 2 };
  }
  const UST = 6; // karelerin üst yüzünün yüksekliği

  let cizer, dunya, kamera, malzeme, tuval, kap, etiketKabi;
  let kip = 'giris';
  let calisiyor = false;
  let ada, adaOlcu, tahtaGrubu, piyonlar = [], zarlar = [], cevherler = {}, donenler = [], vagon, isaret, ok, cekilen, alevler = [], bulutlar = [];
  let kareler = [], etiketler = [], yazilar = [], dugme, sonZar = [6], zarRengi = 0, sonBatan = [], sonSira = -1, sonTahta;
  let kirintilar = [], kirintiAgi;
  let savrulma = 0, surukleme = null, dansSaati = null;
  const gecisler = new Set();

  // ---- Kutu yığını: birçok kutuyu tek geometriye toplar, böylece telefon da rahat çizer ----
  function yigin() {
    const poz = [], nor = [], uv = [], ren = [], ind = [];
    const boya = new THREE.Color();
    function yuz(O, U, V, w, h, n, dokuAdi, u0, v0) {
      const [ax, ay] = yeri[dokuAdi];
      const E = 0.02;
      for (let b = 0; b < h;) {
        const tv = (v0 + b) % 16; const bh = Math.min(16 - tv, h - b);
        for (let a = 0; a < w;) {
          const tu = (u0 + a) % 16; const aw = Math.min(16 - tu, w - a);
          const k = poz.length / 3;
          for (const [i, j] of [[0, 0], [0, 1], [1, 1], [1, 0]]) {
            for (let e = 0; e < 3; e++) poz.push(O[e] + U[e] * (a + i * aw) + V[e] * (b + j * bh));
            nor.push(...n);
            uv.push((ax + tu + (i ? aw - E : E)) / atlas.width, (ay + tv + (j ? bh - E : E)) / atlas.height);
            ren.push(boya.r, boya.g, boya.b);
          }
          ind.push(k, k + 1, k + 2, k, k + 2, k + 3);
          a += aw;
        }
        b += bh;
      }
    }
    const mod = (n) => ((Math.round(n) % 16) + 16) % 16;
    const y = {
      // doku: tek ad ya da { ust, alt, on, arka, sag, sol, yan }; dunyali: doku komşu kutularla birleşsin
      kutu(x, yy, z, w, h, d, doku, renk = '#ffffff', dunyali = false) {
        const D = typeof doku === 'string' ? { yan: doku, ust: doku, alt: doku } : doku;
        const al = (k) => D[k] || D.yan;
        const ox = dunyali ? mod(x) : 0; const oz = dunyali ? mod(z) : 0;
        boya.set(renk);
        yuz([x, yy + h, z + d], [1, 0, 0], [0, -1, 0], w, h, [0, 0, 1], al('on'), ox, 0);
        yuz([x + w, yy + h, z], [-1, 0, 0], [0, -1, 0], w, h, [0, 0, -1], al('arka'), ox, 0);
        yuz([x + w, yy + h, z + d], [0, 0, -1], [0, -1, 0], d, h, [1, 0, 0], al('sag'), oz, 0);
        yuz([x, yy + h, z], [0, 0, 1], [0, -1, 0], d, h, [-1, 0, 0], al('sol'), oz, 0);
        yuz([x, yy + h, z], [1, 0, 0], [0, 0, 1], w, d, [0, 1, 0], al('ust'), ox, oz);
        yuz([x, yy, z + d], [1, 0, 0], [0, 0, -1], w, d, [0, -1, 0], al('alt'), ox, oz);
        return y;
      },
      // Piksel haritasını kalınlığı olan bir nesneye çevirir (kazma, soru işareti, elmas...)
      kabart(harita, renkler, x, yy, z, kalinlik, px = 1) {
        harita.forEach((satir, r) => [...satir].forEach((k, s) => {
          if (renkler[k]) y.kutu(x + s * px, yy + (harita.length - 1 - r) * px, z, px, px, kalinlik, 'duz', renkler[k]);
        }));
        return y;
      },
      bitir(golge = true) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        g.setAttribute('color', new THREE.Float32BufferAttribute(ren, 3));
        g.setIndex(ind);
        const m = new THREE.Mesh(g, malzeme);
        m.castShadow = golge; m.receiveShadow = true;
        return m;
      },
    };
    return y;
  }
  const grup = (...n) => { const g = new THREE.Group(); g.add(...n); return g; };

  // ---- Ada, dağ ve maden girişi (hiç değişmeyen kısım) ----
  function adaKur() {
    if (ada) { dunya.remove(ada); ada.traverse((n) => n.geometry?.dispose()); }
    ada = new THREE.Group(); adaOlcu = olcu; alevler = [];
    dunya.add(ada);
    const [AW, AD] = olcu.ada; const dz = olcu.dagZ;
    let t = 11;
    const rast = () => { t = (t * 16807) % 2147483647; return t / 2147483647; };
    const y = yigin();
    y.kutu(-AW / 2, -8, -AD / 2, AW, 8, AD, { ust: 'cim', yan: 'cimYan', alt: 'toprak' }, '#ffffff', true);
    // Adanın altı: ortaya doğru uzayan taş ve toprak sütunları
    const [NA, NB] = [Math.floor(AW / 16), Math.floor(AD / 16)];
    for (let a = 0; a < NA; a++) for (let b = 0; b < NB; b++) {
      const kenar = Math.min(a, NA - 1 - a, b, NB - 1 - b);
      const boy = 8 * Math.round(1 + kenar * 1.1 + rast() * 2.2);
      y.kutu(-NA * 8 + a * 16, -8 - boy, -NB * 8 + b * 16, 16, boy, 16, kenar + rast() < 1.2 ? 'toprak' : 'tas', '#ffffff', true);
    }
    // Dağ: 8 birimlik basamaklar
    const yuk = (s, r) => {
      if (s < 0 || s > 13 || r < 0 || r > 9) return 0;
      const dr = r < 6 ? (6 - r) * 1.0 : (r - 6) * 0.35;
      return Math.max(0, Math.round(7.4 - Math.abs(s - 6.5) * 0.95 - dr + Math.sin(s * 2.1 + r * 1.7) * 0.8));
    };
    for (let s = 0; s < 14; s++) for (let r = 0; r < 10; r++) {
      if (s > 4 && s < 9 && r > 7) continue; // tünelin yeri
      if (olcu === YATAY && r < 2) continue; // yatay tahtanın ortası daha kısa
      const h = yuk(s, r);
      for (let k = 0; k < h; k++) {
        if (k < h - 1 && Math.min(yuk(s - 1, r), yuk(s + 1, r), yuk(s, r - 1), yuk(s, r + 1)) > k + 1) continue; // içeride kalan görünmez
        const x = -56 + s * 8; const z = dz - 80 + r * 8;
        const ustte = k === h - 1;
        const doku = ustte && h >= 7 ? 'kar' : ustte && h <= 3 ? { ust: 'cim', yan: 'cimYan' } : k < 2 && h <= 3 ? 'toprak' : 'tas';
        y.kutu(x, k * 8, z, 8, 8, 8, doku, '#ffffff', true);
        if (doku === 'tas' && rast() < 0.13) { // dağın yüzünde parlayan cevherler
          const r2 = RENK[['komur', 'bakir', 'altin', 'elmas', 'bor'][Math.floor(rast() * 5)]];
          y.kutu(x + 2, k * 8 + 3, z + 7.4, 3, 3, 1, 'duz', r2.m).kutu(x + 5, k * 8 + 1, z + 7.4, 2, 2, 1, 'duz', r2.l);
        }
      }
    }
    // Tünel ağzı
    y.kutu(-16, 0, dz - 17, 32, 32, 1, 'duz', '#0d0b10').kutu(-16, 0, dz - 16, 3, 32, 16, 'tas', '#55555c').kutu(13, 0, dz - 16, 3, 32, 16, 'tas', '#55555c').kutu(-16, 32, dz - 16, 32, 8, 16, 'tas');
    y.kutu(-17, 0, dz, 5, 27, 5, 'odun').kutu(12, 0, dz, 5, 27, 5, 'odun').kutu(-20, 27, dz - 1, 40, 6, 7, 'tahta').kutu(-13, 0, dz - 15, 26, 1, 15, 'duz', '#241d1a');
    // Raylar
    for (let z = dz - 12; z < olcu.ray - 3; z += 8) y.kutu(-11, 0, z, 22, 1, 4, 'odun');
    y.kutu(-8, 1, dz - 14, 2, 2, olcu.ray - dz + 14, 'metal').kutu(6, 1, dz - 14, 2, 2, olcu.ray - dz + 14, 'metal');
    // Ağaçlar, çiçekler, meşaleler
    for (const [x, z, h] of olcu.agac) y.kutu(x - 2, 0, z - 2, 4, h, 4, 'odun').kutu(x - 8, h, z - 8, 16, 8, 16, 'yaprak').kutu(x - 5, h + 8, z - 5, 10, 6, 10, 'yaprak', '#e6ffd9');
    olcu.cicek.forEach(([x, z], i) => y.kutu(x, 0, z, 1, 4, 1, 'duz', '#3f7d2b').kutu(x - 1, 4, z - 1, 3, 2, 3, 'duz', ['#ff6f91', '#ffd84a', '#ffffff'][i % 3]));
    for (const x of [-22, 21]) {
      y.kutu(x - 1, 10, dz + 1, 2, 8, 2, 'odun');
      const alev = new THREE.Mesh(new THREE.BoxGeometry(3, 4, 3), new THREE.MeshBasicMaterial({ color: '#ffd34d' }));
      alev.position.set(x, 20, dz + 2);
      alevler.push(alev);
      ada.add(alev);
    }
    ada.add(y.bitir());
  }

  function vagonVeBulutlar() {
    const v = yigin().kutu(-10, 4, -12, 20, 2, 24, 'metal', '#8b8f96').kutu(-10, 6, -12, 2, 10, 24, 'metal').kutu(8, 6, -12, 2, 10, 24, 'metal').kutu(-8, 6, -12, 16, 10, 2, 'metal').kutu(-8, 6, 10, 16, 10, 2, 'metal');
    v.kutu(-8, 6, -10, 16, 8, 20, 'tas', '#6f6f76').kutu(-6, 12, -7, 7, 7, 7, 'cevher-altin').kutu(0, 12, 0, 7, 6, 7, 'cevher-elmas').kutu(-7, 13, 2, 6, 4, 6, 'cevher-bakir').kutu(2, 13, -9, 6, 4, 6, 'cevher-komur');
    for (const [a, b] of [[-9, -8], [6, -8], [-9, 4], [6, 4]]) v.kutu(a, 1, b, 3, 5, 5, 'duz', '#2d2d33');
    vagon = v.bitir();
    dunya.add(vagon);

    for (const [x, yy, z, w, d] of [[-190, -60, -60, 64, 40], [170, -80, 40, 80, 48], [-60, -100, 170, 90, 40], [150, 60, -190, 72, 40], [-170, 80, -210, 90, 48], [10, 110, -260, 60, 32]]) {
      const b = grup(new THREE.Mesh(new THREE.BoxGeometry(w, 10, d), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 })), new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 9, d * 0.7), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 })));
      b.children[1].position.set(w * 0.1, 9, 0);
      b.position.set(x, yy, z); b.userData.x = x;
      bulutlar.push(b);
      dunya.add(b);
    }
  }

  // ---- Kareler ve üstlerindeki yapılar ----
  const ZEMIN = { baslangic: 'tugla', kuyumcu: 'mermer', magaza: 'tahta', sans: 'sansZemin', bos: 'kum' };
  const CEVHER_ZEMIN = { komur: '#77747d', bakir: '#f0a272', bor: '#dbe9f5', altin: '#ffdf70', elmas: '#7feef2' };

  // bosSira: giriş sayfasında ön sıra boş kalır, madenciler orada durur
  function tahtaKur(tahta, bosSira) {
    if (tahtaGrubu) { dunya.remove(tahtaGrubu); tahtaGrubu.traverse((n) => n.geometry?.dispose()); }
    tahtaGrubu = new THREE.Group();
    donenler = []; cevherler = {};
    const kp = yigin(); // gece dükkânların önüne çakılan tahtalar
    const kapat = (x, z) => { for (const [a, b] of [[4, '#c79a62'], [10.5, '#a97c48']]) kp.kutu(x - 13, UST + a, z, 26, 3.4, 1.4, 'odun', b); kp.kutu(x - 6, UST + 1, z + 1.2, 12, 8, 1, 'duz', '#c0271f').kutu(x - 4.5, UST + 4.2, z + 2, 9, 1.8, 0.6, 'duz', '#ffffff'); };
    kareler = tahta.map((_, i) => kareYeri(i));
    const y = yigin();
    tahta.forEach((tur, i) => {
      const { x, z, w, d, cx, cz } = kareler[i];
      y.kutu(x + 1, 0, z + 1, w - 2, UST - 2, d - 2, 'tas', '#8a8078');
      y.kutu(x + 1, UST - 2, z + 1, w - 2, 2, d - 2, ZEMIN[tur] || 'tas', CEVHER_ZEMIN[tur] || '#ffffff');
      if (bosSira && (i === 0 || i >= 16)) return;
      const ark = cz - 1; // yapılar karenin solunda, piyonlar sağında durur
      if (CEVHER_ZEMIN[tur]) {
        const blok = yigin().kutu(-8, 0, -8, 16, 16, 16, `cevher-${tur}`).bitir();
        blok.position.set(cx - 6, UST, ark);
        tahtaGrubu.add(blok);
        cevherler[i] = blok;
        y.kutu(cx + 3, UST, ark - 8, 5, 5, 5, `cevher-${tur}`).kutu(cx + 9, UST, ark - 6, 4, 2, 4, 'tas');
      } else if (tur === 'sans') {
        y.kutu(cx - 14, UST, ark - 4, 14, 2, 10, 'duz', '#8f2654');
        don(yigin().kabart(HARITA.soru, { w: '#fff4e4' }, -4, 0, -1.5, 3).bitir(), cx - 7, 10, ark + 2, 1.7);
      } else if (tur === 'kuyumcu') {
        const k = cx - 8;
        y.kutu(k - 13, UST, ark - 5, 26, 7, 8, 'tahta').kutu(k - 14, UST + 7, ark - 6, 28, 2, 10, 'mermer');
        for (const a of [-13, 11]) y.kutu(k + a, UST, ark - 8, 2, 18, 2, 'odun');
        y.kutu(k - 15, UST + 18, ark - 9, 30, 3, 9, 'tenteAltin').kutu(k - 15, UST + 16, ark, 30, 2, 2, 'tenteAltin');
        y.kutu(k - 11, UST + 9, ark - 2, 6, 4, 4, 'altinBlok').kutu(k + 6, UST + 9, ark - 2, 4, 3, 4, 'altinBlok');
        don(yigin().kabart(HARITA.elmas, RENK.elmas, -8, 0, -1, 2).bitir(), k + 1, UST + 9, ark + 2, 0.45);
        kapat(k, ark + 5);
      } else if (tur === 'magaza') {
        const k = cx - 6;
        y.kutu(k - 11, UST, ark - 8, 22, 12, 12, 'tahta', '#ffe9c4').kutu(k - 3, UST, ark + 3.4, 6, 9, 1, 'odun').kutu(k + 1, UST + 4, ark + 4.2, 1, 1, 1, 'altinBlok');
        y.kutu(k + 5, UST + 4, ark + 3.4, 4, 5, 1, 'duz', '#8fd6ee').kutu(k - 9, UST + 4, ark + 3.4, 4, 5, 1, 'duz', '#8fd6ee');
        y.kutu(k - 13, UST + 12, ark - 10, 26, 3, 15, 'tente').kutu(k - 13, UST + 10, ark + 4, 26, 3, 3, 'tente');
        kapat(k, ark + 7.5);
      } else if (tur === 'baslangic') {
        y.kutu(cx - 15, UST, ark + 4, 7, 2, 7, 'tas');
        don(yigin().kutu(-1, 0, -1, 2, 24, 2, 'odun').kutu(1, 13, -0.5, 6, 10, 1, 'bez', '#e33b32').kutu(7, 12, 0, 6, 10, 1, 'bez', '#c22d28').kutu(13, 13, -0.5, 5, 10, 1, 'bez', '#e33b32').bitir(), cx - 12, UST + 2, ark + 7, 0.95);
      } else {
        y.kutu(cx - 11, UST, ark - 4, 6, 15, 6, 'yaprak', '#c9f08c').kutu(cx - 15, UST + 6, ark - 3, 4, 3, 4, 'yaprak', '#c9f08c').kutu(cx - 15, UST + 9, ark - 3, 3, 4, 4, 'yaprak', '#c9f08c').kutu(cx - 5, UST + 8, ark - 3, 4, 3, 4, 'yaprak', '#c9f08c');
        y.kutu(cx + 5, UST, ark - 9, 8, 4, 6, 'tas').kutu(cx + 7, UST + 4, ark - 8, 4, 2, 4, 'tas');
      }
    });
    // Ortadaki kart destesi
    const [dx, dzz] = olcu.deste;
    y.kutu(dx - 13, 0, dzz - 17, 26, 2, 34, 'odun');
    tahtaGrubu.add(y.bitir());
    kepenkler = kp.bitir(); kepenkler.visible = geceOldu;
    tahtaGrubu.add(kepenkler);
    for (let k = 0; k < 6; k++) {
      const kart = kartKur();
      kart.position.set(dx + (k % 2) * 0.8, 2.8 + k * 1.6, dzz - (k % 3) * 0.7);
      kart.rotation.y = Math.sin(k * 5) * 0.05;
      tahtaGrubu.add(kart);
    }
    dunya.add(tahtaGrubu);
  }
  function kartKur() {
    const k = yigin().kutu(-8, -0.5, -8, 16, 1, 16, { ust: 'kart', alt: 'kart', yan: 'duz' }).bitir();
    k.scale.set(1.35, 1.4, 1.8);
    return k;
  }
  function don(n, x, yy, z, olcek) {
    n.position.set(x, yy, z); n.scale.setScalar(olcek);
    n.userData = { y: yy, faz: x * 0.05 + z * 0.03 };
    n.rotation.x = -0.75; // yukarıdan bakan kameraya dönük
    donenler.push(n);
    tahtaGrubu.add(n);
  }

  // ---- Madenciler ----
  function piyonKur(sira, { yuz, renk: renkNo }) {
    const [ana, koyu] = OYUNCU[renkNo];
    const { renk } = YUZ[yuz];
    const bacak = () => yigin().kutu(-2, -5, -2.5, 4, 5, 5, 'bez', koyu).kutu(-2.2, -5, -2.7, 4.4, 2, 6, 'duz', '#33261d').bitir();
    const kol = () => yigin().kutu(-1.5, -8, -2, 3, 8, 4, 'bez', ana).kutu(-1.6, -8.5, -2.1, 3.2, 2.5, 4.2, 'duz', renk.s).bitir();
    const [solB, sagB, solK, sagK] = [bacak(), bacak(), kol(), kol()];
    solB.position.set(-2.6, 5, 0); sagB.position.set(2.6, 5, 0);
    solK.position.set(-6.6, 12.5, 0); sagK.position.set(6.6, 12.5, 0);
    const g = yigin().kutu(-5, 5, -3, 10, 8, 6, { yan: `govde${renkNo}` });
    if (yuz === 8) g.kutu(-1, 6, -7, 2, 2, 4, 'bez', renk.s).kutu(-1, 6, -8.5, 2, 7, 2, 'bez', renk.h); // kedinin kuyruğu
    const govde = g.bitir();
    const b = yigin().kutu(-5, 0, -4.5, 10, 9, 9, { on: `yuz${yuz}`, sag: `yan${yuz}`, sol: `yan${yuz}`, yan: 'duz', arka: 'duz', ust: 'duz' }, '#ffffff');
    b.kutu(-5.1, 0.5, -4.7, 10.2, 8, 2.5, 'bez', renk.h); // ense saçı
    if (yuz === 0) b.kutu(-4, -1.5, 3, 8, 2.5, 2, 'bez', renk.h);
    if (yuz === 1) b.kutu(-5.4, -5, -5, 10.8, 9, 2.5, 'bez', renk.h).kutu(-5.6, -2, -4, 1.4, 8, 6, 'bez', renk.h).kutu(4.2, -2, -4, 1.4, 8, 6, 'bez', renk.h);
    if (yuz === 2) b.kutu(-3, 1.4, 4.2, 6, 1.4, 1, 'duz', renk.h);
    if (yuz === 5) b.kutu(-5, -3, 3, 10, 5, 2.4, 'bez', renk.h).kutu(-3, -6, 3, 6, 3, 2, 'bez', renk.H);
    if (yuz === 6) b.kutu(-8.4, 0, -4, 4, 6.5, 6.5, 'bez', renk.h).kutu(4.4, 0, -4, 4, 6.5, 6.5, 'bez', renk.h).kutu(-5.4, -1.5, -6, 10.8, 7, 3, 'bez', renk.H);
    if (yuz === 7) b.kutu(-6.8, 2, -1.8, 2, 3.6, 3.6, 'metal').kutu(4.8, 2, -1.8, 2, 3.6, 3.6, 'metal').kutu(-0.5, 11.5, -0.5, 1, 4, 1, 'metal').kutu(-1.3, 15, -1.3, 2.6, 2.6, 2.6, 'duz', '#ff5b4d');
    if (yuz === 8) for (const x of [-5.4, 2.2]) b.kutu(x, 10, -1.6, 3.2, 3, 2, 'bez', renk.s).kutu(x + 0.8, 13, -1.6, 1.6, 1.8, 2, 'bez', renk.h).kutu(x + 0.8, 10.6, 0.2, 1.6, 2, 0.5, 'duz', renk.S);
    if (yuz === 9) for (const x of [-3.4, 2.4]) b.kutu(x, 11, -0.5, 1, 4.5, 1, 'duz', renk.S).kutu(x - 0.8, 15, -1.3, 2.6, 2.6, 2.6, 'duz', '#c9ff8f');
    // Baret ve lambası
    b.kutu(-5.6, 6.6, -5.1, 11.2, 3.8, 10.2, 'bez', ana).kutu(-4, 10.4, -3.6, 8, 1.4, 7.2, 'bez', ana).kutu(-6.4, 6, -5.8, 12.8, 1, 12.8, 'bez', koyu);
    b.kutu(-2, 7.4, 5, 4, 3.4, 1.2, 'duz', '#4a4a52').kutu(-1, 8.2, 5.8, 2, 2, 0.8, 'duz', '#fff6b0');
    const kafa = b.bitir();
    kafa.position.y = 13;
    const p = grup(solB, sagB, solK, sagK, govde, kafa);
    p.userData = { solB, sagB, solK, sagK, kafa, faz: sira * 1.3, alet: undefined };
    dunya.add(p);
    return p;
  }
  function aletVer(p, k) {
    if (p.userData.alet === k) return;
    p.userData.alet = k;
    const { sagK } = p.userData;
    while (sagK.children.length) sagK.children[0].removeFromParent();
    if (!k) return;
    // Sapın ucu (haritada sol alt köşe) elde olacak şekilde yerleştir
    const a = yigin().kabart(HARITA.kazma, { ...RENK[k], ...SAP }, -3, -3, -0.6, 1.2).bitir();
    a.scale.setScalar(0.95);
    a.position.set(0, -7, 1);
    a.rotation.set(0, -0.75, 0);
    sagK.add(a);
  }

  // ---- Zombi: eski bir madenci. Oyun boyunca ortada dolaşır, gece gözleri kızarır ve hızlanır. ----
  let zombi, zombiGoz, kepenkler, isikGun, isikGunes, mesaleler = [];
  let geceOldu = false, zombiYol = 40, zombiMesgul = false, kurban = -1; // kurban: zombinin yanında durduğu oyuncu, yoksa -1
  function zombiKur() {
    const [ten, koyuTen, bez, koyuBez] = ['#7fa35c', '#58763d', '#7a5a3c', '#4b3725'];
    const bacak = (k) => yigin().kutu(-2.2, -7, -2.5, 4.4, 7, 5, 'bez', '#3d4657').kutu(-2, -7 - k, -2.3, 4, k + 0.5, 4.6, 'duz', ten).kutu(-2.2, -9, -2.7, 4.4, 2, 6.4, 'duz', koyuTen).bitir();
    const kol = (k) => yigin().kutu(-1.6, -k, -2, 3.2, k, 4, 'bez', bez).kutu(-1.4, -12, -1.8, 2.8, 12 - k, 3.6, 'duz', ten).kutu(-1.6, -14, -2, 1, 2.4, 1, 'duz', '#e9e2c8').kutu(0.6, -14, -2, 1, 2.4, 1, 'duz', '#e9e2c8').kutu(-1.6, -13.6, 1, 1, 2, 1, 'duz', '#e9e2c8').bitir();
    const [solB, sagB, solK, sagK] = [bacak(2), bacak(1), kol(6), kol(3)];
    solB.position.set(-2.8, 9, 0); sagB.position.set(2.8, 9, 0);
    solK.position.set(-7, 19, 0); sagK.position.set(7, 19, 0);
    const govde = yigin().kutu(-5.4, 9, -3.2, 10.8, 11, 6.4, 'bez', bez).kutu(-5.5, 9, -3.3, 11, 1.6, 6.6, 'bez', koyuBez);
    govde.kutu(0.4, 11, 3, 4, 6, 0.6, 'duz', '#2a1c16'); // yırtık gömlekten görünen kaburgalar
    for (const yy of [11.6, 13.4, 15.2]) govde.kutu(0.6, yy, 3.4, 3.6, 0.9, 0.5, 'duz', '#e9e2c8');
    const b = yigin().kutu(-5, 0, -4.5, 10, 9, 9, 'duz', ten).kutu(-5.1, 0.4, -4.7, 10.2, 7, 2, 'duz', koyuTen);
    b.kutu(-4, 3.6, 4.1, 3.2, 3, 0.7, 'duz', '#1a1512').kutu(0.8, 3.6, 4.1, 3.2, 3, 0.7, 'duz', '#1a1512'); // göz çukurları
    b.kutu(-3.2, 0.3, 4.1, 6.6, 2.4, 0.7, 'duz', '#1a1512').kutu(-2.6, 1.7, 4.6, 1.2, 1, 0.5, 'duz', '#e9e2c8').kutu(0.8, 1.7, 4.6, 1.2, 1, 0.5, 'duz', '#e9e2c8').kutu(-1, 0.3, 4.6, 1.2, 1, 0.5, 'duz', '#e9e2c8');
    // Paslı, kırık baret: arkaya kaymış, alnı ve gözleri yukarıdan da görünsün
    b.kutu(-5.6, 7, -5.8, 11.2, 3.4, 7.4, 'bez', '#857a63').kutu(-4, 10.4, -5, 5.4, 1.4, 5.4, 'bez', '#857a63').kutu(-6.2, 6.4, -6.4, 12.4, 1, 8.4, 'bez', '#5a5141').kutu(2, 9.5, -4, 2.6, 1.2, 4, 'duz', '#3b3226').kutu(-3, 9, 1.6, 2, 0.6, 2.6, 'duz', koyuTen).kutu(1.4, 9, 2, 1.6, 0.6, 1.6, 'duz', '#8f2f2a');
    const kafa = b.bitir();
    zombiGoz = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#d9d6b0' }));
    const goz2 = new THREE.Mesh(zombiGoz.geometry, zombiGoz.material);
    zombiGoz.position.set(-2.4, 5, 4.9); goz2.position.set(2.4, 5, 4.9);
    kafa.add(zombiGoz, goz2);
    kafa.position.y = 20;
    zombi = grup(solB, sagB, solK, sagK, govde.bitir(), kafa);
    zombi.userData = { solB, sagB, solK, sagK, kafa };
    zombi.scale.setScalar(1.45);
    dunya.add(zombi);
  }
  // Yol üstünde gidip gelirken bulunduğu yer: [x, z, yön]
  function zombiYeri(yol) {
    const p = olcu.zombi;
    const boylar = p.slice(1).map((n, i) => Math.hypot(n[0] - p[i][0], n[1] - p[i][1]));
    const tum = topla(boylar);
    let u = yol % (tum * 2); const geri = u > tum;
    if (geri) u = tum * 2 - u;
    let i = 0;
    while (i < boylar.length - 1 && u > boylar[i]) u -= boylar[i++];
    const [dx, dz] = [(p[i + 1][0] - p[i][0]) / boylar[i], (p[i + 1][1] - p[i][1]) / boylar[i]];
    return [p[i][0] + dx * u, p[i][1] + dz * u, geri ? Math.atan2(-dx, -dz) : Math.atan2(dx, dz)];
  }
  const ZOMBI_BAS = -0.62; // başını kaldırır, yüzü yukarıdaki kameradan görünür
  function zombiKoy() { // ortadaki yoluna ya da kurbanının yanına
    const k = zombi.userData;
    zombi.visible = kip === 'oyun';
    zombi.rotation.set(-0.1, 0, 0); k.kafa.rotation.set(ZOMBI_BAS, 0, 0);
    k.solB.rotation.x = k.sagB.rotation.x = 0; k.solK.rotation.x = -1.45; k.sagK.rotation.x = -1.25;
    if (kurban >= 0) {
      const p = piyonlar[kurban].position;
      zombi.position.set(Math.max(p.x - 18, olcu === YATAY ? -130 : -88), UST, p.z + 4); zombi.rotation.y = 0.65;
      return;
    }
    const [x, z] = zombiYeri(zombiYol);
    zombi.position.set(x, 0, z); zombi.rotation.y = 0.3;
  }
  function zombiGez(s, dt) {
    if (kurban >= 0 || zombiMesgul || !zombi.visible) return;
    const k = zombi.userData;
    const yuruyor = Math.sin(s * 0.5) > (geceOldu ? -0.85 : -0.35); // ara sıra durup bakınır
    if (yuruyor) zombiYol += dt * (geceOldu ? 17 : 7);
    const [x, z, yon] = zombiYeri(zombiYol);
    zombi.position.set(x, 0, z);
    const fark = (yuruyor ? Math.max(-0.95, Math.min(0.95, yon)) : 0) - zombi.rotation.y; // sırtını oyunculara dönmez
    zombi.rotation.y += fark * Math.min(1, dt * 4);
    const a = zombiYol * 0.32;
    k.solB.rotation.x = yuruyor ? Math.sin(a) * 0.55 : 0; k.sagB.rotation.x = -k.solB.rotation.x;
    zombi.rotation.z = Math.sin(a) * 0.07;
    k.solK.rotation.x = -1.45 + Math.sin(s * 2.1) * 0.12; k.sagK.rotation.x = -1.25 + Math.sin(s * 1.7 + 1) * 0.14;
    // Gece başı hep sırası gelen oyuncuya döner
    const av = geceOldu && piyonlar[sonSira]?.position;
    let bak = av ? Math.atan2(av.x - x, av.z - z) - zombi.rotation.y : Math.sin(s * 0.7) * 0.4;
    bak = Math.max(-1 - zombi.rotation.y, Math.min(1 - zombi.rotation.y, Math.atan2(Math.sin(bak), Math.cos(bak))));
    k.kafa.rotation.y += (bak - k.kafa.rotation.y) * Math.min(1, dt * 3);
    k.kafa.rotation.z = Math.sin(s * 1.3) * 0.12;
  }
  const TOPRAK = ['#7a5230', '#5d3d22', '#6fae3f', '#93683f'];
  const batCik = (cik, ms) => { // toprağa gömülür ya da topraktan çıkar
    const { x, y, z } = zombi.position;
    Ses.cal('toprak');
    let n = 0;
    return gecis(ms, (t) => {
      zombi.position.y = y - 52 * (cik ? 1 - yumusak(t) : t * t);
      if (t * 5 > n) { n++; kirinti(x, y + 3, z, TOPRAK, 9); }
    });
  };
  // Kurbanın yanında topraktan fırlar ve saldırır
  async function zombiSaldir(i) {
    if (!calisiyor) return;
    hepsiniBitir();
    if (hareketsiz.matches) { kurban = i; zombiKoy(); boya(); return; }
    kurban = i; // gezinmeyi durdur
    const [x, z] = zombiYeri(zombiYol);
    zombi.position.set(x, 0, z);
    await batCik(false, 520);
    zombiKoy();
    isaretle(i);
    const cikis = batCik(true, 750);
    zombi.position.y = -60;
    await cikis;
    Ses.cal('zombi');
    const p = piyonlar[i]; const k = zombi.userData; const [px, x0] = [p.position.x, zombi.position.x];
    await gecis(380, () => {});
    for (let v = 0; v < 3; v++) {
      Ses.cal('vur');
      kirinti(px, UST + 12, p.position.z + 4, ['#ffd23d', '#fff2a8', '#c98a12', '#d9302c'], 12);
      await gecis(300, (t) => {
        const g = Math.sin(t * Math.PI);
        zombi.position.x = x0 + g * 6;
        k.solK.rotation.x = -1.45 - g * 1.1; k.sagK.rotation.x = -1.25 - Math.sin(Math.min(1, t * 1.3) * Math.PI) * 1.2;
        p.rotation.z = -g * 0.3; p.position.x = px + g * 2.5;
      });
    }
    p.rotation.z = 0; p.position.x = px;
  }
  // Sabah: zombi toprağa girip ortadaki yoluna döner
  async function zombiDon() {
    if (!calisiyor || kurban < 0) return;
    if (!hareketsiz.matches) await batCik(false, 480);
    kurban = -1;
    zombiKoy();
    if (hareketsiz.matches) { boya(); return; }
    zombiMesgul = true;
    const cikis = batCik(true, 600);
    zombi.position.y = -60;
    await cikis;
    zombiMesgul = false;
  }

  // ---- Gece ve gündüz ışığı ----
  // [gökten gelen ışık, yerden yansıyan, gücü, güneş ya da ay, gücü, meşale gücü, bulut]
  const ISIK = {
    gunduz: ['#e8f4ff', '#b09a80', 2.1, '#fff0d0', 2.5, 0, '#ffffff'],
    gece: ['#a3b5ff', '#4a5080', 1.6, '#b9c8ff', 1.15, 1, '#59648c'],
  };
  let isikDurum = 0; // 0 gündüz, 1 gece
  function isikla(n) {
    isikDurum = n;
    const [A, B] = [ISIK.gunduz, ISIK.gece];
    const renk = (h, k) => h.set(A[k]).lerp(new THREE.Color(B[k]), n);
    const say = (k) => A[k] + (B[k] - A[k]) * n;
    renk(isikGun.color, 0); renk(isikGun.groundColor, 1); isikGun.intensity = say(2);
    renk(isikGunes.color, 3); isikGunes.intensity = say(4);
    mesaleler.forEach((m) => { m.intensity = say(5) * 45; });
    bulutlar.forEach((b) => b.children.forEach((c) => renk(c.material.color, 6)));
    zombiGoz.material.color.set(n > 0.5 ? '#ff2a1a' : '#d9d6b0');
    zombiGoz.parent.children.forEach((g) => g.scale.set(...(n > 0.5 ? [2.6, 2.2, 1.4] : [1.3, 1.3, 1])));
  }
  let isikGecis = false; // hava şu an kararıyor ya da aydınlanıyor
  function geceYap(gece, hemen) {
    if (!calisiyor) return;
    const degisti = gece !== geceOldu;
    geceOldu = gece;
    kepenkler.visible = gece;
    if (hemen) isikGecis = false;
    if (hemen || (!degisti && !isikGecis)) { isikla(gece ? 1 : 0); return; }
    if (!degisti) return;
    const bas = isikDurum;
    isikGecis = true;
    gecis(1600, (t) => isikla(bas + ((gece ? 1 : 0) - bas) * t)).then(() => { isikGecis = false; });
  }

  // Bir karede duran n oyuncudan sira'ncısının yeri
  function durak(kareNo, sira, n) {
    const { cx, cz, w } = kareler[kareNo];
    if (n <= 1) return [cx + w * 0.25, cz + 6, 1];
    if (n === 2) return [cx + (sira ? w * 0.3 : w * 0.3 - 13), cz + (sira ? 4 : 8), 0.85];
    const sutunda = Math.min(3, n);
    return [cx + ((sira % 3) - (sutunda - 1) / 2) * 11, cz + (sira < 3 && n > 3 ? -1 : 9), 0.68];
  }
  let sonYerler = [];
  function piyonlariYerlestir(yerler, batanlar, sira) {
    sonYerler = [...yerler]; sonBatan = batanlar; sonSira = sira;
    piyonlar.forEach((p, i) => {
      p.visible = !batanlar[i];
      const ayni = yerler.map((_, n) => n).filter((n) => yerler[n] === yerler[i] && !batanlar[n]);
      const [x, z, o] = durak(yerler[i], ayni.indexOf(i), ayni.length);
      p.position.set(x, UST, z); p.scale.setScalar(o); p.rotation.set(-0.12, 0, 0);
      p.userData.kafa.rotation.x = -0.42; // yüzleri yukarıdaki kameraya baksın
      poz(p, 0);
    });
    isaretle(sira);
  }
  function isaretle(sira) {
    const acik = sira >= 0;
    isaret.visible = ok.visible = acik;
    if (!acik) return;
    const { cx, cz, w, d } = kareler[sonYerler[sira]];
    isaret.position.set(cx, UST, cz); isaret.scale.set(w / 32, 1, d / 32);
    ok.userData.p = piyonlar[sira];
    okKoy(0);
  }
  function okKoy(yukari) { const { position: k, scale } = ok.userData.p; ok.position.set(k.x, k.y + 30 * scale.x + 3 + yukari, k.z); }
  // Yürüyüş pozu: a = kol ve bacak açısı
  function poz(p, a) {
    const { solB, sagB, solK, sagK } = p.userData;
    solB.rotation.x = a; sagB.rotation.x = -a; solK.rotation.x = -a; sagK.rotation.x = a;
  }

  // ---- Hareketler ----
  function gecis(ms, f) {
    if (!calisiyor || hareketsiz.matches || document.hidden) { if (calisiyor) { f(1); boya(); } return Promise.resolve(); }
    return new Promise((bitti) => { gecisler.add({ t0: performance.now(), ms, f, bitti }); });
  }
  const yumusak = (t) => 1 - (1 - t) ** 3;

  // Hangi sayı üste gelsin: zarın yüzleri üst 1, alt 6, ön 2, arka 5, sağ 3, sol 4
  const ZAR_ACI = { 1: [0, 0], 6: [Math.PI, 0], 2: [-Math.PI / 2, 0], 5: [Math.PI / 2, 0], 3: [0, Math.PI / 2], 4: [0, -Math.PI / 2] };
  const zarBoy = () => (zarlar.length > 1 ? 0.84 : 1.02); // zarın büyüklüğü
  const zarYeri = (i, n) => {
    const [x, z] = olcu.zar;
    if (n < 2) return [x, z];
    return olcu === YATAY ? [x, z + (i ? 2 : -20)] : [x + (i ? 11 : -11), z + (i ? 3 : -3)]; // yatayda dağın eteğine girmesin diye arka arkaya
  };
  // Eğik duran küpün en alt köşesi tam yere değsin, çimene gömülmesin
  const zarYuksek = (q) => { const e = new THREE.Matrix4().makeRotationFromQuaternion(q).elements; return 7.5 * zarBoy() * (Math.abs(e[1]) + Math.abs(e[5]) + Math.abs(e[9])); };
  function zarDurus(i, sayi) {
    const [x, z] = ZAR_ACI[sayi];
    return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i ? -0.3 : 0.25).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x, 0, z)));
  }
  const zarKutusu = {}; // "renk-sıra" -> zar
  function zarAl(renk, i) {
    return (zarKutusu[`${renk}-${i}`] ||= (() => {
      const y = (n) => `zar${n}-${renk}`;
      const z = yigin().kutu(-7.5, -7.5, -7.5, 15, 15, 15, { ust: y(1), alt: y(6), on: y(2), arka: y(5), sag: y(3), sol: y(4) }).bitir();
      dunya.add(z);
      return z;
    })());
  }
  // Zar, sırası gelen oyuncunun rengindedir
  function zarlariKoy(sayilar, renk = zarRengi) {
    if (!calisiyor) return;
    const degisti = renk !== zarRengi && kip === 'oyun';
    sonZar = sayilar; zarRengi = renk;
    zarlar.forEach((z) => { z.visible = false; });
    zarlar = sayilar.map((_, i) => zarAl(renk, i));
    zarlar.forEach((z, i) => {
      const n = sayilar[i];
      const [x, zz] = zarYeri(i, sayilar.length);
      z.visible = true;
      z.quaternion.copy(zarDurus(i, n));
      z.position.set(x, zarYuksek(z.quaternion), zz);
      z.scale.setScalar(zarBoy());
    });
    if (degisti) { // sıra değişince yeni renkli zar hoplayarak gelir
      const bunlar = zarlar;
      gecis(380, (t) => bunlar.forEach((z) => { z.position.y = zarYuksek(z.quaternion) + Math.sin(t * Math.PI) * 14; z.scale.setScalar(zarBoy() * Math.min(1, 0.4 + t)); }));
    }
    boya();
  }
  function zarYuvarla(sayilar, renk) {
    zarlariKoy(sayilar, renk);
    if (!calisiyor) return Promise.resolve();
    const eksen = new THREE.Vector3(1, 0.3, 0.7).normalize();
    const donus = new THREE.Quaternion();
    return gecis(1050, (t) => {
      const e = yumusak(t);
      sayilar.forEach((s, i) => {
        const [x, z] = zarYeri(i, sayilar.length);
        const sek = t < 0.45 ? 48 * (1 - (t / 0.45) ** 2) : t < 0.72 ? 16 * (1 - ((t - 0.585) / 0.135) ** 2) : t < 0.88 ? 5 * (1 - ((t - 0.8) / 0.08) ** 2) : 0;
        donus.setFromAxisAngle(eksen, (1 - e) * (13 + i * 3));
        zarlar[i].quaternion.copy(donus).multiply(zarDurus(i, s));
        zarlar[i].position.set(x + (1 - e) * 8, zarYuksek(zarlar[i].quaternion) + Math.max(0, sek), z + (1 - e) * 24);
      });
    }).then(() => gecis(220, () => {}));
  }

  function yuru(i, kareNo) {
    if (!calisiyor) return Promise.resolve();
    const p = piyonlar[i];
    const [x0, z0] = [p.position.x, p.position.z];
    const [x1, z1] = durak(kareNo, 0, 1);
    const o = p.scale.x;
    p.rotation.y = Math.atan2(x1 - x0, z1 - z0);
    sonYerler[i] = kareNo;
    if (!hareketsiz.matches) Ses.cal('adim');
    return gecis(230, (t) => {
      p.position.set(x0 + (x1 - x0) * t, UST + Math.sin(t * Math.PI) * 13, z0 + (z1 - z0) * t);
      p.scale.setScalar(o + (1 - o) * t);
      poz(p, Math.sin(t * Math.PI) * 0.9);
      if (t === 1) isaretle(i);
    });
  }

  function kirinti(x, yy, z, renkler, n = 16) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * 6.283; const h = 14 + Math.random() * 30;
      kirintilar.push({ x, y: yy, z, vx: Math.cos(a) * h, vz: Math.sin(a) * h, vy: 40 + Math.random() * 50, b: 1.6 + Math.random() * 2.2, omur: 0.9, renk: renkler[k % renkler.length] });
    }
    kirintilar = kirintilar.slice(-160);
  }
  // Kazmayı üç kez vurur, cevher kırılır ve yenisi çıkar
  async function kaz(i, kareNo, tur) {
    const blok = cevherler[kareNo];
    if (!calisiyor || !blok || hareketsiz.matches) return;
    const p = piyonlar[i];
    const r = [RENK[tur].m, RENK[tur].l, RENK[tur].d, '#85858b'];
    p.rotation.y = -Math.PI / 2 - 0.2; // cevher solunda
    for (let v = 0; v < 3; v++) {
      await gecis(230, (t) => { p.userData.sagK.rotation.x = -2.5 * Math.sin(Math.min(1, t * 1.5) * Math.PI) - 0.2; });
      Ses.cal(v === 2 ? 'kir' : 'vur');
      kirinti(blok.position.x + 8, UST + 9, blok.position.z + 2, r, v === 2 ? 34 : 9);
      blok.scale.setScalar(v === 2 ? 0.01 : 0.94 - v * 0.08);
    }
    await gecis(420, (t) => { p.position.y = UST + Math.abs(Math.sin(t * Math.PI * 2)) * 5; p.rotation.y = (-Math.PI / 2 - 0.2) * (1 - t); p.userData.solK.rotation.x = -2.8 * Math.sin(t * Math.PI); });
    await gecis(260, (t) => { blok.scale.setScalar(Math.max(0.01, t < 0.7 ? (t / 0.7) * 1.12 : 1.12 - (t - 0.7) * 0.4)); });
    blok.scale.setScalar(1);
  }

  // Destenin üstündeki kart havalanıp döner
  function kartCek() {
    if (!calisiyor || hareketsiz.matches) return Promise.resolve();
    cekilen.visible = true;
    const hedef = kamera.position.clone().multiplyScalar(0.32);
    const [dx, dz] = olcu.deste;
    return gecis(850, (t) => {
      const e = yumusak(Math.min(1, t * 1.25));
      cekilen.position.set(dx + (hedef.x - dx) * e, 13 + (hedef.y - 13) * e, dz + (hedef.z - dz) * e);
      cekilen.rotation.set(0.55 * e, 0, 0);
      cekilen.rotateY(e * Math.PI * 2);
      cekilen.scale.set(1.35 + e * 0.7, 1.4, 1.8 + e * 0.9);
      if (t === 1) cekilen.visible = false;
    });
  }

  // ---- Ödül töreni ----
  let toren, kursu, kaide, kupa, torenSira = [];
  const KURSU = [[0, 24, 'altinBlok'], [-25, 16, 'mermer'], [25, 10, 'tahta']]; // [x, boy, doku]: birinci ortada
  function torenKur() {
    const y = yigin();
    y.kutu(-84, -10, -46, 168, 10, 112, { yan: 'toprak', ust: 'cim' }).kutu(-72, 0, -38, 144, UST, 92, 'tahta', '#ffe2b8');
    for (let k = 0; k < 18; k++) y.kutu(-72 + k * 8, UST, -36 + (k % 2) * 2, 8, 74, 3, 'bez', k % 2 ? '#a3252a' : '#8a1d24'); // perde
    y.kutu(-76, UST + 74, -38, 152, 8, 9, 'tenteAltin');
    for (const x of [-68, 62]) y.kutu(x, UST, -26, 6, 34, 6, 'odun').kutu(x + 1, UST + 34, -25, 4, 6, 4, 'duz', '#ffd84a');
    const k = yigin();
    KURSU.forEach(([x, boy, doku], i) => k.kutu(x - 12, UST, -20, 24, boy, 22, doku).kabart(HARITA[i + 1], { w: '#3b2a1a' }, x - 2.4, UST + boy / 2 - 4, 1.5, 1, 1.6));
    kursu = k.bitir();
    kaide = yigin().kutu(-26, UST, 14, 52, 5, 24, 'altinBlok').kutu(-30, UST, 11, 60, 2.5, 30, 'mermer').bitir();
    kupa = yigin().kabart(HARITA.kupa, { y: '#ffcf33', Y: '#fff2a8', o: '#c98a12' }, -5.5, 0, -1, 2, 1).bitir();
    toren = grup(y.bitir(), kursu, kaide, kupa);
    dunya.add(toren);
  }
  const konfeti = (n = 60) => {
    if (hareketsiz.matches) return;
    for (const x of [-40, 0, 40]) kirinti(x, 70, 10, ['#ff6f91', '#ffd84a', '#62c7ff', '#7ed957', '#ffffff'], n / 3);
  };
  const kollar = (p, a) => { p.userData.solK.rotation.x = p.userData.sagK.rotation.x = a; };

  // Kazananlar kürsüye üçüncüden birinciye doğru çıkar. siralama: oyuncu numaraları, birinciden sona
  // birinciCikarken: birinci tırmanmaya başladığı anda çağrılır (nakarat o an başlar)
  async function kursuyeCik(siralama, birinciCikarken = () => {}) {
    if (!calisiyor) { birinciCikarken(); return; }
    hepsiniBitir();
    kursu.visible = true; kaide.visible = kupa.visible = false; torenSira = [];
    const altta = siralama.slice(3);
    piyonlar.forEach((p) => { p.scale.setScalar(1.1); p.rotation.set(0, 0, 0); p.userData.kafa.rotation.x = -0.08; poz(p, 0); });
    altta.forEach((i, n) => piyonlar[i].position.set(altta.length === 3 ? (n - 1) * 24 : n ? -41 : 41, UST, 32)); // kürsünün önünü kapatmasınlar
    siralama.slice(0, 3).forEach((i, n) => piyonlar[i].position.set(KURSU[n][0], UST, 14));
    boya();
    for (let n = Math.min(3, siralama.length) - 1; n >= 0; n--) {
      const p = piyonlar[siralama[n]]; const [, boy] = KURSU[n];
      await gecis(n ? 420 : 650, () => {}); // birinciden önce biraz merak
      if (!n) birinciCikarken();
      await gecis(420, (t) => {
        p.position.y = UST + boy * Math.min(1, t * 1.6) + Math.sin(t * Math.PI) * 16;
        p.position.z = 14 - 23 * t;
        if (t === 1) kollar(p, n ? -0.4 : -2.9);
      });
    }
    torenSira = [siralama[0]];
    konfeti(90);
  }
  // Ödülü alanlar öne çıkar, ötekiler arkada alkışlar
  async function odulVer(kimler) {
    if (!calisiyor) return;
    hepsiniBitir();
    kursu.visible = false; kaide.visible = kupa.visible = true; torenSira = [];
    const arka = piyonlar.map((_, i) => i).filter((i) => !kimler.includes(i));
    // Arkadakiler sağa sola dizilir, öndekinin ardında kalmazlar
    arka.forEach((i, n) => { const p = piyonlar[i]; p.scale.setScalar(0.88); p.position.set((n % 2 ? 1 : -1) * ((kimler.length > 1 ? 28 : 21) + Math.floor(n / 2) * 12.5), UST, -8); p.rotation.set(0, 0, 0); poz(p, 0); kollar(p, -1.1); });
    const o = kimler.length > 2 ? 1 : 1.45; const ara = kimler.length > 2 ? 48 / kimler.length : 23;
    kupa.position.set(0, UST + 6 + 29 * o, 25);
    await gecis(520, (t) => {
      kimler.forEach((i, n) => {
        const p = piyonlar[i];
        p.scale.setScalar(o); p.rotation.set(0, (1 - t) * 6.28, 0);
        p.position.set((n - (kimler.length - 1) / 2) * ara, UST + 5 + Math.sin(t * Math.PI) * 20, 25);
        kollar(p, -2.8 * t);
      });
      kupa.scale.setScalar(Math.max(0.01, t * 1.25));
    });
    torenSira = kimler;
    konfeti();
  }

  // ---- Mağazanın içi ----
  // Geniş ekranda dört kazma tek rafta, dar ekranda ikişerli iki rafta durur. Şans kutusu tezgâhtadır.
  const ODA_GENIS = {
    alan: [-0.97, 0.97, -0.68, 0.86], raflar: [74], rafEn: 184, yuvalar: [[-66, 74], [-22, 74], [22, 74], [66, 74]], tezgah: [-30, 82], kutu: 54, satici: 4, oyuncu: -56,
    noktalar: [[-90, UST - 2, 26], [90, UST - 2, 26], [-94, 124, -20], [94, 124, -20]],
  };
  const ODA_DAR = {
    alan: [-0.97, 0.97, -0.6, 0.86], raflar: [136, 79], rafEn: 96, yuvalar: [[-24, 136], [24, 136], [-24, 79], [24, 79]], tezgah: [-20, 50], kutu: 29, satici: -4, oyuncu: -36,
    noktalar: [[-48, UST - 2, 26], [50, UST - 2, 26], [-50, 186, -20], [50, 186, -20]],
  };
  let odaOlcu, oda, urunler = {}, satici, solukMalzeme, urunDugmeleri = {}, vitrin = null;
  const odaSec = () => (kap.clientWidth / kap.clientHeight < 0.95 ? ODA_DAR : ODA_GENIS);
  function odaKur() {
    if (oda) { if (satici) oda.remove(satici); dunya.remove(oda); oda.traverse((n) => n.geometry?.dispose()); }
    const { raflar, rafEn, yuvalar, tezgah: [t0, t1], kutu: kx, satici: sx } = odaOlcu;
    solukMalzeme ||= Object.assign(malzeme.clone(), { color: new THREE.Color('#a39b92'), transparent: true, opacity: 0.6 });
    const kabuk = yigin(); // duvarlar ve yer gölge düşürmez
    kabuk.kutu(-240, UST - 8, -40, 480, 8, 160, 'tahta', '#c9a377', true).kutu(-240, UST, -44, 480, 260, 4, 'tahta', '#7d5f45', true).kutu(-240, UST, -40, 480, 12, 1, 'tas', '#8d8880');
    const y = yigin();
    y.kutu(-52, UST, 14, 104, 0.6, 46, 'bez', '#8a62c4').kutu(-47, UST + 0.6, 18, 94, 0.3, 38, 'bez', '#a3b23e'); // halı
    // Raf dolabı
    const ust = raflar[0] + 42;
    for (const x of [-rafEn / 2 - 4, rafEn / 2]) y.kutu(x, UST, -40, 4, ust - UST, 18, 'odun');
    y.kutu(-rafEn / 2, UST, -40, rafEn, ust - UST, 2, 'tahta', '#f0d9b8', true);
    for (const r of raflar) y.kutu(-rafEn / 2, r - 3, -40, rafEn, 3, 18, 'tahta', '#ffe9c4');
    y.kutu(-rafEn / 2 - 8, ust, -41, rafEn + 16, 4, 24, 'odun').kutu(-rafEn / 2 - 8, ust + 4, -41, rafEn + 16, 7, 22, 'tente', '#ffffff', true);
    // Yanlardaki eşyalar (geniş ekranda görünür): fıçı, sandıklar, cevher yığını, pencere
    for (const x of [-124, -146]) y.kutu(x, UST, -30, 18, 24, 18, 'odun', '#d8b48a').kutu(x - 1, UST + 5, -31, 20, 2, 20, 'metal').kutu(x - 1, UST + 17, -31, 20, 2, 20, 'metal');
    y.kutu(112, UST, -32, 22, 20, 22, 'tahta').kutu(136, UST, -30, 18, 16, 18, 'tahta', '#e3c497').kutu(115, UST + 20, -30, 16, 16, 16, 'cevher-altin').kutu(137, UST + 16, -29, 14, 14, 14, 'cevher-elmas');
    for (const x of [-150, 112]) y.kutu(x, 62, -40, 38, 34, 1.5, 'odun').kutu(x + 3, 65, -39, 32, 28, 1, 'duz', '#8fd6ee').kutu(x + 18, 65, -38.4, 2, 28, 1, 'odun').kutu(x + 3, 78, -38.4, 32, 2, 1, 'odun');
    // Tezgâh
    y.kutu(t0 + 2, UST, 8, t1 - t0 - 4, 20, 16, 'odun').kutu(t0, UST + 20, 6, t1 - t0, 3, 20, 'tahta', '#ffe9c4');
    const [tavan, dolap] = [kabuk.bitir(false), y.bitir()];
    oda = grup(tavan, dolap);
    // Ürünler: arkalarında alınabilirse yanan sarı bir pano
    urunler = {};
    const pano = (w, h) => new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.6), new THREE.MeshBasicMaterial({ color: '#ffd84a', transparent: true, opacity: 0.6 }));
    KAZMA_SIRASI.slice(1).forEach((k, i) => {
      const [x, r] = yuvalar[i];
      const n = yigin().kabart(HARITA.kazma, { ...RENK[k], ...SAP }, -16, -16, -1.5, 3, 2).bitir();
      const isik = pano(37, 37);
      isik.position.set(x, r + 19, -37);
      n.position.set(x, r + 17, -29);
      urunler[k] = { n, isik, x, y: r + 17, z: -29, kose: [x - 19, x + 19, r - 17, r + 38, -21] };
      oda.add(n, isik);
    });
    const govde = yigin().kutu(-12, 0, -8, 24, 10, 16, 'tahta').kutu(-12.5, 0, -8.5, 3, 10.4, 17, 'metal').kutu(9.5, 0, -8.5, 3, 10.4, 17, 'metal').bitir();
    const kapak = yigin().kutu(-12, 0, 0, 24, 6, 16, 'tahta', '#ffdca8').kutu(-12.5, 0, -0.5, 3, 6.5, 17, 'metal').kutu(9.5, 0, -0.5, 3, 6.5, 17, 'metal').kutu(-2.5, -3, 16, 5, 6, 1, 'altinBlok').bitir();
    kapak.position.set(0, 10, -8);
    const sandik = grup(govde, kapak);
    const isik = pano(30, 21);
    sandik.position.set(kx, UST + 23, 16); isik.position.set(kx, UST + 33.5, 7);
    sandik.scale.setScalar(0.9);
    urunler.kutu = { n: sandik, kapak, isik, x: kx, y: UST + 23, z: 16, kose: [kx - 18, kx + 18, UST - 2, UST + 42, 26] };
    oda.add(sandik, isik);
    // Dükkâncı tezgâhın arkasında
    satici ||= piyonKur(9, { yuz: 5, renk: 4 });
    satici.position.set(sx, UST + 13, -6); satici.scale.setScalar(1.25); satici.rotation.set(0, 0, 0); satici.userData.kafa.rotation.x = -0.05;
    oda.add(satici);
    dunya.add(oda);
    vitriniBoya();
  }
  const malzemeVer = (n, m) => n.traverse((x) => { if (x.isMesh) x.material = m; });
  function vitriniBoya() {
    if (!vitrin) return;
    for (const k in urunler) {
      const acik = vitrin.acik[k];
      malzemeVer(urunler[k].n, acik ? malzeme : solukMalzeme);
      urunler[k].isik.visible = Boolean(acik);
    }
    piyonlar.forEach((p, i) => {
      p.visible = i === vitrin.sira;
      if (!p.visible) return;
      p.position.set(odaOlcu.oyuncu, UST, 20); p.scale.setScalar(1.25); p.rotation.set(0, 0.35, 0); p.userData.kafa.rotation.x = -0.05; poz(p, 0);
      aletVer(p, KAZMA_SIRASI[vitrin.seviye]);
    });
  }
  // Mağazadaki durumu gösterir. acik: { tahta: true, ... kutu: true } alınabilenler; dugmeler: aynı adlarla HTML düğmeleri
  function vitrinKur(sira, seviye, acik, dugmeler) {
    vitrin = { sira, seviye, acik }; urunDugmeleri = dugmeler;
    if (!calisiyor) return;
    vitriniBoya(); etiketleriYerlestir(); boya();
  }
  // Satın alınan kazma raftan madencinin eline uçar
  async function kazmaGetir(k) {
    if (!calisiyor || hareketsiz.matches) return;
    const { n, isik, x, y, z } = urunler[k]; const p = piyonlar[vitrin.sira];
    isik.visible = false;
    await gecis(700, (t) => {
      const e = yumusak(t);
      n.position.set(x + (p.position.x + 9 - x) * e, y + (UST + 16 - y) * e + Math.sin(t * Math.PI) * 22, z + (26 - z) * e);
      n.rotation.y = t * Math.PI * 4; n.scale.setScalar(1 - e * 0.6);
    });
    kirinti(p.position.x + 8, UST + 20, 26, ['#ffd84a', '#ffffff', RENK[k].m, RENK[k].l], 30);
    aletVer(p, k);
    n.position.set(x, y, z); n.rotation.y = 0; n.scale.setScalar(1);
    malzemeVer(n, solukMalzeme);
    await gecis(520, (t) => { p.position.y = UST + Math.abs(Math.sin(t * Math.PI * 2)) * 8; p.userData.solK.rotation.x = p.userData.sagK.rotation.x = -2.6 * Math.sin(t * Math.PI); });
  }
  // Sandık sallanıp açılır, içinden maden fırlar (cikan boşsa yalnızca toz)
  async function kutuAc(cikan) {
    if (!calisiyor || hareketsiz.matches) return;
    const { n, kapak, x, y, z } = urunler.kutu;
    await gecis(600, (t) => { n.rotation.z = Math.sin(t * Math.PI * 8) * 0.12 * (1 - t); });
    await gecis(260, (t) => { kapak.rotation.x = -1.9 * t; });
    kirinti(x, y + 14, z, cikan ? [RENK[cikan].m, RENK[cikan].l, '#ffd84a'] : ['#9b9088', '#cfc6ba'], cikan ? 36 : 14);
    if (cikan) {
      const b = yigin().kutu(-8, -8, -8, 16, 16, 16, `cevher-${cikan}`).bitir();
      oda.add(b);
      Ses.cal('maden', cikan);
      await gecis(1000, (t) => { b.position.set(x, y + 10 + Math.sin(Math.min(1, t * 1.6) * Math.PI / 2) * 24, z + 6); b.rotation.y = t * 7; b.scale.setScalar(0.4 + Math.min(1, t * 2) * 0.6); });
      oda.remove(b); b.geometry.dispose();
    } else { Ses.cal('tok'); await gecis(600, () => {}); }
    await gecis(200, (t) => { kapak.rotation.x = -1.9 * (1 - t); });
  }

  // ---- Kamera ----
  const POZ = {
    // aci: yukarıdan bakış; alan: görüntünün ekranda kaplayacağı yer [sol, sağ, alt, üst] (-1..1)
    oyun: { aci: 1.02, bakisAcisi: 15, alan: [-0.985, 0.985, -0.96, 0.98] },
    giris: { aci: 0.27, bakisAcisi: 34, noktalar: [[-57, 0, 104], [57, 0, 104], [-10, 58, -28], [10, 58, -28]], alan: [-0.95, 0.95, -0.86, 0.06] },
    dukkan: { aci: 0.13, bakisAcisi: 26 },
    toren: { aci: 0.2, bakisAcisi: 28, noktalar: [[-44, 0, 40], [44, 0, 40], [-38, 74, -20], [38, 74, -20]], alan: [-0.96, 0.96, -0.62, 0.34] },
  };
  const v3 = (() => { const v = []; return (i) => (v[i] ||= new THREE.Vector3()); })();
  // Ekranda üstte altta boşluk kalıyorsa kamera biraz daha tepeden bakar, tahta büyür
  let egim, egimBoy;
  function kamerayiKur(yon) {
    const boy = `${kip}${kamera.aspect.toFixed(3)}${olcu === YATAY}`;
    if (egimBoy !== boy) {
      egimBoy = boy;
      egim = POZ[kip].aci;
      while (kip === 'oyun' && kamerayiSigdir(0) < 0.99 && egim < 1.2) egim += 0.03;
    }
    kamerayiSigdir(yon);
    etiketleriYerlestir();
  }
  function kamerayiSigdir(yon) {
    const aci = egim; const { alan } = kip === 'dukkan' ? odaOlcu : POZ[kip];
    let doluluk = 1; // boy / en: 1'den küçükse yükseklikte yer var
    const noktalar = POZ[kip].noktalar || (kip === 'dukkan' ? odaOlcu : olcu).noktalar;
    const bakis = v3(0).set(Math.sin(yon) * Math.cos(aci), Math.sin(aci), Math.cos(yon) * Math.cos(aci));
    const hedef = v3(1).set(0, 10, 0);
    let uzak = 500;
    const tan = Math.tan((kamera.fov * Math.PI) / 360);
    for (let k = 0; k < 9; k++) {
      kamera.position.copy(hedef).addScaledVector(bakis, uzak);
      kamera.lookAt(hedef); kamera.updateMatrixWorld();
      let [a, b, c, e] = [9, -9, 9, -9];
      for (const n of noktalar) { const q = v3(2).set(...n).project(kamera); a = Math.min(a, q.x); b = Math.max(b, q.x); c = Math.min(c, q.y); e = Math.max(e, q.y); }
      const [en, dik] = [(b - a) / (alan[1] - alan[0]), (e - c) / (alan[3] - alan[2])];
      const oran = Math.max(en, dik); doluluk = dik / en;
      const sag = v3(3).setFromMatrixColumn(kamera.matrixWorld, 0); const yukari = v3(4).setFromMatrixColumn(kamera.matrixWorld, 1);
      hedef.addScaledVector(sag, ((a + b) / 2 - ((alan[0] + alan[1]) / 2) * oran) * uzak * tan * kamera.aspect);
      hedef.addScaledVector(yukari, ((c + e) / 2 - ((alan[2] + alan[3]) / 2) * oran) * uzak * tan);
      uzak *= oran;
    }
    kamera.position.copy(hedef).addScaledVector(bakis, uzak);
    kamera.lookAt(hedef); kamera.updateMatrixWorld();
    return doluluk;
  }
  function etiketleriYerlestir() {
    if (kip === 'dukkan') { // ürün düğmeleri raftaki yerlerinin tam üstüne oturur
      const [w, h] = [tuval.clientWidth, tuval.clientHeight];
      for (const k in urunDugmeleri) {
        const [x0, x1, y0, y1, z] = urunler[k].kose; const st = urunDugmeleri[k].style;
        const a = v3(2).set(x0, y1, z).project(kamera); const [sol, tepe] = [((a.x + 1) * w) / 2, ((1 - a.y) * h) / 2];
        const b = v3(2).set(x1, y0, z).project(kamera); const [sag, dip] = [((b.x + 1) * w) / 2, ((1 - b.y) * h) / 2];
        st.transform = `translate(${sol.toFixed(1)}px, ${tepe.toFixed(1)}px)`; st.width = `${(sag - sol).toFixed(1)}px`; st.height = `${(dip - tepe).toFixed(1)}px`;
      }
      return;
    }
    if (kip !== 'oyun') return;
    const [w, h] = [tuval.clientWidth, tuval.clientHeight];
    if (!etiketKabi) return;
    const ekranda = (x, y, z) => { const q = v3(2).set(x, y, z).project(kamera); return [((q.x + 1) * w) / 2, ((1 - q.y) * h) / 2]; };
    const kareEni = ekranda(16, 0, 0)[0] - ekranda(-16, 0, 0)[0]; // bir karenin ekrandaki eni
    etiketKabi.style.fontSize = `${Math.max(14, Math.min(24, kareEni * 0.17)).toFixed(1)}px`;
    etiketKabi.classList.toggle('dar', kareEni < 74);
    for (const { el, x, y, z } of etiketler) {
      const [a, b] = ekranda(x, y, z);
      el.style.transform = `translate(${a.toFixed(1)}px, ${b.toFixed(1)}px) translate(-50%, -50%)`;
    }
  }

  // ---- Çizim döngüsü ----
  let onceki = 0, sonYon = null, kare = 0;
  function boya() { if (calisiyor) cizer.render(dunya, kamera); }
  function dongu(simdi) {
    requestAnimationFrame(dongu);
    if (!kap?.clientWidth || (hareketsiz.matches && !surukleme && savrulma === 0)) return;
    kare++;
    const yogun = gecisler.size || kirintilar.length || surukleme;
    if (!yogun && kare % 2) return; // boş dururken yarı hızda çiz, telefonun pili bitmesin
    const dt = Math.min(0.05, (simdi - onceki) / 1000); onceki = simdi;
    const s = simdi / 1000;
    for (const g of [...gecisler]) {
      const t = Math.min(1, Math.max(0, (simdi - g.t0) / g.ms));
      g.f(t);
      if (t === 1) { gecisler.delete(g); g.bitti(); }
    }
    donenler.forEach((n) => { n.rotation.y = Math.sin(s * 1.2 + n.userData.faz) * 0.7; n.position.y = n.userData.y + Math.sin(s * 2 + n.userData.faz) * 1.2; });
    alevler.forEach((a, i) => { const b = 1 + Math.sin(s * 11 + i * 2) * 0.18; a.scale.set(b, 1 + Math.sin(s * 9 + i) * 0.25, b); });
    bulutlar.forEach((b, i) => { b.position.x = b.userData.x + Math.sin(s * 0.06 + i) * 40; });
    if (ok.visible) { okKoy(Math.abs(Math.sin(s * 3.5)) * 4); }
    if (kip === 'giris') {
      vagon.position.z = 6 + Math.sin(s * 0.5) * 14; // tünelden çıkıp girer
      piyonlar.forEach((p, i) => {
        const v = dansSaati?.(); // şarkı çalıyorsa kaçıncı vuruştayız
        p.rotation.z = v === undefined ? 0 : Math.sin(v * Math.PI) * 0.12;
        if (v !== undefined) {
          p.position.y = UST + Math.abs(Math.sin(v * Math.PI)) * (i % 2 ? 7 : 4);
          const el = Math.floor(v / 4 + i / 2) % 2; // dört vuruşta bir kol değiştirirler
          p.userData.sagK.rotation.x = el ? -2.6 + Math.sin(v * Math.PI * 2) * 0.4 : -0.5;
          p.userData.solK.rotation.x = el ? -0.5 : -2.6 - Math.sin(v * Math.PI * 2) * 0.4;
          return;
        }
        const f = (s * 0.9 + p.userData.faz) % 6; // sırayla kazma sallarlar
        p.userData.sagK.rotation.x = f < 1.5 ? -2.4 * Math.abs(Math.sin(f * 2 * Math.PI / 1.5)) - 0.2 : -0.2;
        p.userData.solK.rotation.x = Math.sin(s * 2 + p.userData.faz) * 0.12;
        p.position.y = f > 3 && f < 3.6 ? UST + Math.sin((f - 3) / 0.6 * Math.PI) * 5 : UST;
      });
    } else if (kip === 'toren') {
      const v = dansSaati?.(); // nakarat çalarken herkes vuruşa uyar
      torenSira.forEach((i, n) => { const p = piyonlar[i]; p.position.y = (kursu.visible ? UST + KURSU[0][1] : UST + 5) + Math.abs(Math.sin(v === undefined ? s * 5 + n : v * Math.PI)) * 5; });
      piyonlar.forEach((p, i) => {
        const dans = v !== undefined && kursu.visible && torenSira.length;
        p.rotation.z = dans ? Math.sin(v * Math.PI) * 0.12 : 0;
        if (dans && !torenSira.includes(i)) kollar(p, -1.4 - Math.abs(Math.sin(v * Math.PI)));
      });
      if (kaide.visible) piyonlar.forEach((p, i) => { if (!torenSira.includes(i) && torenSira.length) kollar(p, -1.1 - Math.abs(Math.sin(s * 9 + i)) * 0.5); });
      kupa.rotation.y = Math.sin(s * 1.6) * 0.7;
    } else if (kip === 'dukkan') {
      for (const k in urunler) {
        const { n, isik } = urunler[k];
        if (gecisler.size || !vitrin?.acik[k]) continue; // yalnızca alınabilenler kıpırdar ve yanar
        if (k !== 'kutu') n.rotation.y = Math.sin(s * 1.6 + n.position.x) * 0.45;
        isik.material.opacity = 0.5 + Math.sin(s * 4.8) * 0.25;
      }
      satici.userData.kafa.rotation.y = Math.sin(s * 0.9) * 0.3; satici.userData.solK.rotation.x = Math.min(0, Math.sin(s * 1.1)) * 1.2;
    } else { vagon.position.z = olcu.vagon + Math.sin(s * 0.4) * 5; zombiGez(s, dt); }
    piyonlar.forEach((p) => { p.userData.kafa.rotation.y = Math.sin(s * 0.8 + p.userData.faz * 2) * 0.25; });

    kirintilar = kirintilar.filter((k) => (k.omur -= dt) > 0);
    const M = new THREE.Matrix4(); const renk = new THREE.Color();
    kirintilar.forEach((k, i) => {
      k.vy -= 190 * dt; k.x += k.vx * dt; k.z += k.vz * dt; k.y += k.vy * dt;
      if (k.y < UST + k.b / 2) { k.y = UST + k.b / 2; k.vy *= -0.35; k.vx *= 0.6; k.vz *= 0.6; }
      kirintiAgi.setMatrixAt(i, M.makeScale(k.b, k.b, k.b).setPosition(k.x, k.y, k.z));
      kirintiAgi.setColorAt(i, renk.set(k.renk));
    });
    kirintiAgi.count = kirintilar.length;
    kirintiAgi.instanceMatrix.needsUpdate = true;
    if (kirintiAgi.instanceColor) kirintiAgi.instanceColor.needsUpdate = true;

    if (!surukleme) savrulma = Math.abs(savrulma) < 0.002 ? 0 : savrulma * (1 - Math.min(1, dt * 5));
    const yon = kip === 'dukkan' ? savrulma * 0.3 : (kip !== 'oyun' ? Math.sin(s * 0.18) * 0.16 : 0) + savrulma;
    if (yon !== sonYon) { sonYon = yon; kamerayiKur(yon); }
    boya();
  }

  const olcuSec = () => (kip === 'oyun' && kap.clientWidth / kap.clientHeight > 1.1 ? YATAY : DIK);
  function dunyaKur(tahta) {
    sonTahta = tahta;
    olcu = olcuSec();
    if (adaOlcu !== olcu) adaKur();
    tahtaKur(tahta, kip === 'giris');
    vagon.position.z = olcu.vagon;
    mesaleler.forEach((m, i) => m.position.set(i ? 21 : -22, 24, olcu.dagZ + 8));
    sonYon = null;
  }
  // Yarım kalan hareketleri son haline getirir
  function hepsiniBitir() { for (const g of [...gecisler]) { gecisler.delete(g); g.f(1); g.bitti(); } }

  function boyutla() {
    if (!calisiyor || !kap?.clientWidth || !kap.clientHeight) return;
    if (kip === 'oyun' && olcuSec() !== olcu) { // telefon çevrildi ya da pencere değişti: tahtayı öbür yönde kur
      hepsiniBitir();
      dunyaKur(sonTahta);
      zarlariKoy(sonZar);
      piyonlariYerlestir(sonYerler, sonBatan, sonSira);
      zombiKoy();
      etiketleriKur();
    }
    if (kip === 'dukkan' && odaSec() !== odaOlcu) { hepsiniBitir(); odaOlcu = odaSec(); odaKur(); }
    cizer.setPixelRatio(Math.min(devicePixelRatio, 2));
    cizer.setSize(kap.clientWidth, kap.clientHeight, false);
    kamera.aspect = kap.clientWidth / kap.clientHeight;
    kamera.updateProjectionMatrix();
    kamerayiKur(savrulma);
    boya();
  }

  function kur() {
    cizer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    tuval = cizer.domElement;
    cizer.shadowMap.enabled = true;
    cizer.shadowMap.type = THREE.BasicShadowMap; // keskin kenarlı, piksel gibi gölge
    dunya = new THREE.Scene();
    kamera = new THREE.PerspectiveCamera(28, 1, 20, 3000);
    const doku = new THREE.CanvasTexture(atlas);
    doku.flipY = false; doku.generateMipmaps = false;
    doku.magFilter = doku.minFilter = THREE.NearestFilter;
    doku.colorSpace = THREE.SRGBColorSpace;
    malzeme = new THREE.MeshLambertMaterial({ map: doku, vertexColors: true });
    isikGun = new THREE.HemisphereLight();
    dunya.add(isikGun);
    const gunes = new THREE.DirectionalLight();
    isikGunes = gunes;
    gunes.position.set(-110, 230, 150);
    gunes.castShadow = true;
    gunes.shadow.mapSize.set(2048, 2048);
    Object.assign(gunes.shadow.camera, { left: -170, right: 170, top: 170, bottom: -170, near: 20, far: 620 });
    gunes.shadow.normalBias = 0.6;
    dunya.add(gunes);
    mesaleler = [-22, 21].map(() => new THREE.PointLight('#ffb347', 0, 110, 1));
    dunya.add(...mesaleler);
    vagonVeBulutlar();
    torenKur();
    zombiKur();

    const cerceve = yigin();
    for (const [x, z, w, d] of [[-16, -16, 32, 2], [-16, 14, 32, 2], [-16, -14, 2, 28], [14, -14, 2, 28]]) cerceve.kutu(x, -0.5, z, w, 1.2, d, 'duz', '#fff04a');
    isaret = cerceve.bitir(false);
    isaret.material = new THREE.MeshBasicMaterial({ color: '#fff04a' });
    ok = yigin().kabart(HARITA.ok, { y: '#ffffff' }, -3.5, 0, -1, 2, 1).bitir(false);
    ok.material = new THREE.MeshBasicMaterial({ color: '#fff04a' });
    ok.scale.setScalar(1.3);
    cekilen = kartKur(); cekilen.visible = false;
    kirintiAgi = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), 160);
    kirintiAgi.count = 0; kirintiAgi.frustumCulled = false;
    dunya.add(isaret, ok, cekilen, kirintiAgi);

    // Yana sürükleyince dünya döner, bırakınca geri gelir
    tuval.addEventListener('pointerdown', (e) => { surukleme = { x: e.clientX, s: savrulma }; });
    addEventListener('pointermove', (e) => { if (surukleme) savrulma = Math.max(-0.7, Math.min(0.7, surukleme.s - (e.clientX - surukleme.x) * 0.005)); });
    for (const o of ['pointerup', 'pointercancel']) addEventListener(o, () => { surukleme = null; });
    // Sekme arkaya geçerse yarım kalan hareketi bitir, oyun takılmasın
    document.addEventListener('visibilitychange', () => { if (document.hidden) hepsiniBitir(); });
    new ResizeObserver(boyutla).observe(tuval);
    hareketsiz.addEventListener('change', boyutla);
    calisiyor = true;
    requestAnimationFrame(dongu);
  }

  // Sahneyi bir kutunun içine taşır. kip: 'giris', 'oyun' ya da 'toren'
  // gorunusler: her oyuncu için { yuz, renk }
  function goster(yeniKap, yeniKip, tahta, gorunusler) {
    if (!cizer) {
      try { kur(); } catch (e) { console.warn('3 boyutlu çizim açılamadı:', e); calisiyor = false; }
    }
    document.documentElement.classList.toggle('ucboyutsuz', !calisiyor);
    if (!calisiyor) return;
    kap = yeniKap; kip = yeniKip; kamera.fov = POZ[kip].bakisAcisi; savrulma = 0; sonYon = null;
    kap.prepend(tuval);
    gecisler.clear(); kirintilar = [];
    dunyaKur(tahta);
    toren.visible = kip === 'toren';
    ada.visible = tahtaGrubu.visible = vagon.visible = kip === 'giris' || kip === 'oyun';
    bulutlar.forEach((b) => { b.visible = kip !== 'dukkan'; });
    vitrin = null; urunDugmeleri = {};
    piyonlar.forEach((p) => dunya.remove(p));
    piyonlar = gorunusler.map((g, i) => piyonKur(i, g));
    kurban = -1; zombiMesgul = false; zombiKoy();
    if (kip !== 'oyun') geceYap(false, true);
    zarlariKoy(kip === 'giris' ? [6, 5] : [6]);
    cekilen.visible = false;
    if (kip === 'dukkan') { odaOlcu = odaSec(); odaKur(); }
    if (oda) oda.visible = kip === 'dukkan';
    if (kip !== 'oyun') {
      isaret.visible = ok.visible = false;
      zarlar.forEach((z) => { z.visible = false; });
    }
    if (kip === 'giris') {
      piyonlar.forEach((p, i) => { p.position.set((i - 2.5) * 20, UST, 94 + (i % 2) * 6); p.rotation.y = (2.5 - i) * 0.1; aletVer(p, KAZMA_SIRASI[1 + (i % 4)]); });
    }
    boyutla();
  }

  // Karelerin üstündeki yazılar HTML'dir: her boyutta keskin kalır, ekran okuyucu da okur
  function etiketle(kutu, liste, zarDugmesi) {
    etiketKabi = kutu; yazilar = liste; dugme = zarDugmesi;
    etiketleriKur();
  }
  function etiketleriKur() {
    etiketKabi.innerHTML = '';
    etiketler = yazilar.map(({ html, i }) => {
      const el = document.createElement('div');
      el.innerHTML = html;
      etiketKabi.append(el);
      const k = kareYeri(i);
      return { el, x: k.cx, y: UST, z: k.z + k.d - 5 };
    });
    if (!calisiyor) return;
    const [x, y, z] = olcu.dugme;
    etiketler.push({ el: dugme, x, y, z });
    etiketleriYerlestir();
  }

  return {
    dans: (saat) => { dansSaati = saat; }, // giriş sayfasındaki madenciler şarkıyla dans eder
    goster, vitrinKur, kazmaGetir, kutuAc, etiketle, zombiSaldir, zombiDon, kursuyeCik,
    gece: geceYap,
    // Sayfa saldırı sırasında yenilendiyse zombi kurbanın yanında dursun
    zombiYaninda: (i) => { if (calisiyor && kurban !== i) { kurban = i; zombiKoy(); boya(); } }, odulVer, yuru, kaz, kartCek, zarlariKoy, zarYuvarla,
    yerlestir: (...a) => { if (calisiyor) { piyonlariYerlestir(...a); if (hareketsiz.matches) { boya(); } } },
    aletler: (seviyeler) => { if (calisiyor) seviyeler.forEach((s, i) => aletVer(piyonlar[i], KAZMA_SIRASI[s])); },
  };
})();
