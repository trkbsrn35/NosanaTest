// SESLER
// Hiç ses dosyası yok: her efekt burada nota ve hışırtıdan üretilir (eski oyun konsolları gibi).
// Yeni ses eklemek için EFEKT listesine bir satır ekle, sonra Ses.cal('adi') de.

const Ses = (() => {
  const ANAHTAR = 'salla-kaz-ses';
  let acik = true;
  try { acik = localStorage.getItem(ANAHTAR) !== 'kapali'; } catch { /* kayıt kapalı olabilir */ }
  let baglam, cikis;

  const nota = (n) => 440 * 2 ** ((n - 69) / 12); // 60 = do, 69 = la

  // Tek nota. f2 verilirse ses f'den f2'ye kayar.
  function ton(c, o, { f, f2, tur = 'square', t = 0, sure = 0.1, ses = 0.2 }) {
    const [n, k] = [c.createOscillator(), c.createGain()];
    n.type = tur;
    n.frequency.setValueAtTime(f, t);
    if (f2) n.frequency.exponentialRampToValueAtTime(f2, t + sure);
    k.gain.setValueAtTime(0.0001, t);
    k.gain.exponentialRampToValueAtTime(ses, t + 0.005);
    k.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    n.connect(k).connect(o);
    n.start(t); n.stop(t + sure + 0.02);
  }

  const tamponlar = new WeakMap();
  function hisirti(c, o, { f = 1000, f2, tip = 'bandpass', q = 1, t = 0, sure = 0.1, ses = 0.3 }) {
    if (!tamponlar.has(c)) {
      const b = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const v = b.getChannelData(0);
      for (let i = 0; i < v.length; i++) v[i] = i % 4 ? v[i - 1] : Math.random() * 2 - 1; // basamaklı: pütürlü piksel sesi
      tamponlar.set(c, b);
    }
    const [n, s, k] = [c.createBufferSource(), c.createBiquadFilter(), c.createGain()];
    n.buffer = tamponlar.get(c); n.loop = true;
    s.type = tip; s.Q.value = q;
    s.frequency.setValueAtTime(f, t);
    if (f2) s.frequency.exponentialRampToValueAtTime(f2, t + sure);
    k.gain.setValueAtTime(0.0001, t);
    k.gain.exponentialRampToValueAtTime(ses, t + 0.004);
    k.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    n.connect(s).connect(k).connect(o);
    n.start(t, Math.random() * 0.5); n.stop(t + sure + 0.02);
  }
  const ezgi = (c, o, t, notalar, aralik, ek = {}) => notalar.forEach((n, i) => ton(c, o, { f: nota(n), t: t + i * aralik, sure: aralik * 1.7, ses: 0.13, ...ek }));

  const tak = (c, o, t, guc) => { // zarın tahtaya vuruşu
    hisirti(c, o, { f: 1900, q: 2.5, t, sure: 0.05, ses: 0.42 * guc });
    ton(c, o, { f: 260, f2: 90, tur: 'triangle', t, sure: 0.09, ses: 0.34 * guc });
  };
  const MADEN_NOTA = { komur: 60, bakir: 64, bor: 67, altin: 72, elmas: 76 };

  // c: ses bağlamı, o: çıkış, t: başlama zamanı, x: seçenek
  const EFEKT = {
    tik: (c, o, t) => ton(c, o, { f: 520, f2: 760, t, sure: 0.05, ses: 0.16 }),
    // Zar önce avuçta sallanır, sonra ekrandaki sekmelerle aynı anda üç kez vurur
    zar: (c, o, t, kisa) => {
      if (!kisa) {
        for (let i = 0; i < 5; i++) hisirti(c, o, { f: 2400 + (i % 2) * 700, q: 3, t: t + i * 0.07, sure: 0.035, ses: 0.22 });
        tak(c, o, t + 0.47, 1); tak(c, o, t + 0.756, 0.6); tak(c, o, t + 0.924, 0.35);
      } else tak(c, o, t, 1);
    },
    adim: (c, o, t) => { ton(c, o, { f: 230, f2: 430, tur: 'triangle', t, sure: 0.08, ses: 0.26 }); hisirti(c, o, { f: 700, t: t + 0.17, sure: 0.05, ses: 0.24 }); },
    vur: (c, o, t) => { ton(c, o, { f: 1500 + Math.random() * 250, f2: 1050, t, sure: 0.12, ses: 0.09 }); ton(c, o, { f: 2900, t, sure: 0.05, ses: 0.05 }); hisirti(c, o, { f: 1300, f2: 500, t, sure: 0.09, ses: 0.6 }); },
    kir: (c, o, t) => { for (let i = 0; i < 7; i++) hisirti(c, o, { f: 1100 - i * 110, q: 1.5, t: t + i * 0.028, sure: 0.08, ses: 0.6 - i * 0.06 }); ton(c, o, { f: 140, f2: 50, tur: 'triangle', t, sure: 0.2, ses: 0.45 }); },
    // Maden ne kadar değerliyse ses o kadar tiz ve uzun
    maden: (c, o, t, m) => { const n = MADEN_NOTA[m] || 64; ezgi(c, o, t, m === 'elmas' ? [n, n + 4, n + 7, n + 12, n + 16, n + 19] : m === 'altin' ? [n, n + 4, n + 7, n + 12] : [n, n + 7, n + 12], 0.065); },
    tok: (c, o, t) => { ton(c, o, { f: 170, f2: 95, t, sure: 0.12, ses: 0.16 }); ton(c, o, { f: 140, f2: 75, t: t + 0.14, sure: 0.16, ses: 0.16 }); },
    kart: (c, o, t) => { hisirti(c, o, { f: 500, f2: 3800, q: 1.4, t, sure: 0.3, ses: 0.4 }); hisirti(c, o, { f: 3000, t: t + 0.42, sure: 0.04, ses: 0.4 }); },
    odul: (c, o, t) => { ezgi(c, o, t, [67, 71, 74, 79], 0.08); ezgi(c, o, t, [55, 59, 62, 67], 0.08, { tur: 'triangle', ses: 0.2 }); },
    ceza: (c, o, t) => { ezgi(c, o, t, [62, 58, 55, 50], 0.13, { ses: 0.12 }); ezgi(c, o, t, [50, 46, 43, 38], 0.13, { tur: 'sawtooth', ses: 0.07 }); },
    para: (c, o, t) => { ton(c, o, { f: nota(83), t, sure: 0.07, ses: 0.13 }); ton(c, o, { f: nota(88), t: t + 0.07, sure: 0.3, ses: 0.13 }); },
    al: (c, o, t) => { hisirti(c, o, { f: 2600, q: 5, t, sure: 0.12, ses: 0.5 }); ezgi(c, o, t + 0.06, [60, 64, 67, 72, 76], 0.06); },
    kapi: (c, o, t) => { hisirti(c, o, { f: 320, f2: 900, q: 4, t, sure: 0.22, ses: 0.4 }); ezgi(c, o, t + 0.16, [88, 84], 0.16, { tur: 'triangle', ses: 0.22 }); }, // mağaza kapısının çanı
    dolandir: (c, o, t) => ezgi(c, o, t, [57, 58, 57, 60, 57, 63], 0.09, { sure: 0.07, ses: 0.12 }),
    polis: (c, o, t) => { for (let i = 0; i < 4; i++) ton(c, o, { f: i % 2 ? 880 : 640, f2: i % 2 ? 640 : 880, t: t + i * 0.2, sure: 0.21, ses: 0.12 }); },
    sira: (c, o, t) => ezgi(c, o, t, [69, 74], 0.09, { tur: 'triangle', ses: 0.24 }),
    pes: (c, o, t) => ton(c, o, { f: 420, f2: 130, t, sure: 0.4, ses: 0.24 }),
    // Zombi hırıltısı: boğuk, titrek ve kayan bir ses
    zombi: (c, o, t) => {
      for (const [f, f2, a, sure] of [[190, 120, 0, 0.5], [150, 210, 0.42, 0.35], [205, 85, 0.72, 0.8]]) {
        ton(c, o, { f, f2, tur: 'sawtooth', t: t + a, sure, ses: 0.26 }); ton(c, o, { f: f * 1.06, f2: f2 * 1.09, tur: 'square', t: t + a, sure, ses: 0.12 });
      }
      for (let i = 0; i < 18; i++) hisirti(c, o, { f: 420 + (i % 3) * 130, q: 3, t: t + i * 0.08, sure: 0.05, ses: 0.4 });
    },
    uzakZombi: (c, o, t) => { ton(c, o, { f: 165, f2: 110, tur: 'sawtooth', t, sure: 0.7, ses: 0.11 }); ton(c, o, { f: 174, f2: 119, tur: 'square', t: t + 0.05, sure: 0.6, ses: 0.04 }); for (let i = 0; i < 7; i++) hisirti(c, o, { f: 480, q: 4, t: t + i * 0.09, sure: 0.05, ses: 0.14 }); },
    toprak: (c, o, t) => { for (let i = 0; i < 9; i++) hisirti(c, o, { f: 700 - i * 45, q: 1.2, t: t + i * 0.05, sure: 0.07, ses: 0.4 }); },
    // Kurt uluması ve sabah horozu
    gece: (c, o, t) => { for (const [a, k] of [[0, 1], [1.05, 1.26]]) { ton(c, o, { f: 300 * k, f2: 560 * k, tur: 'triangle', t: t + a, sure: 0.5, ses: 0.24 }); ton(c, o, { f: 560 * k, f2: 380 * k, tur: 'triangle', t: t + a + 0.32, sure: 0.85, ses: 0.24 }); } },
    sabah: (c, o, t) => { for (const [f, f2, a, sure] of [[620, 780, 0, 0.12], [780, 980, 0.15, 0.12], [900, 1180, 0.32, 0.22], [1180, 640, 0.52, 0.5]]) { ton(c, o, { f, f2, t: t + a, sure, ses: 0.12 }); ton(c, o, { f: f / 2, f2: f2 / 2, tur: 'triangle', t: t + a, sure, ses: 0.2 }); } },
    trampet: (c, o, t) => { for (let i = 0; i < 34; i++) hisirti(c, o, { f: 900 + (i % 2) * 250, q: 1.5, t: t + i * 0.05, sure: 0.045, ses: 0.1 + i * 0.008 }); },
    alkis: (c, o, t) => { for (let i = 0; i < 46; i++) hisirti(c, o, { f: 1300 + Math.random() * 1500, q: 1.2, t: t + 0.1 + Math.random() * 1.5, sure: 0.035, ses: 0.16 }); ezgi(c, o, t, [67, 72, 76, 79], 0.09); },
    kazandi: (c, o, t) => {
      [[67, 0], [67, 0.13], [67, 0.26], [72, 0.39], [76, 0.65], [74, 0.91], [76, 1.04], [79, 1.17]].forEach(([n, a], i) => { const sure = i === 7 ? 0.9 : 0.22; ton(c, o, { f: nota(n), t: t + a, sure, ses: 0.14 }); ton(c, o, { f: nota(n - 12), tur: 'triangle', t: t + a, sure, ses: 0.24 }); });
    },
  };

  const yolKur = (c) => { const [g, s] = [c.createGain(), c.createDynamicsCompressor()]; g.gain.value = 1.6; g.connect(s).connect(c.destination); return g; };
  // Müzik dosyaları önceden indirilip hazır bekletilir, böylece tam anında çalar
  const parcalar = {};
  let calan = null;
  const hazirla = (dosya) => (parcalar[dosya] ||= fetch(dosya).then((y) => { if (!y.ok) throw y.status; return y.arrayBuffer(); })
    .then((v) => baglam.decodeAudioData(v)).catch(() => { delete parcalar[dosya]; return null; }));
  const oynatici = new Audio(); // yedek: dosya doğrudan bilgisayardan açıldıysa fetch çalışmaz
  let duzey = 0.5;              // müziğin o anki yüksekliği
  function kis(yeni, sure = 0.5) {
    duzey = yeni;
    calan?.kisma?.gain.setTargetAtTime(yeni, baglam.currentTime, sure / 3);
    oynatici.volume = yeni;
  }
  // bitti(true): parça sonuna geldi, bitti(false): susturuldu
  function sus(sure = 0.4) {
    if (!calan) return;
    const { kaynak, kisma, bitti } = calan;
    calan = null;
    if (kisma) { kisma.gain.setTargetAtTime(0, baglam.currentTime, sure / 3); kaynak.stop(baglam.currentTime + sure); } else if (kaynak) kaynak.pause();
    bitti?.(false);
  }
  // Çalmaya başlayınca, parçanın kaçıncı saniyesinde olduğunu söyleyen bir saat döndürür
  async function parcaCal(dosya, { bitti, dongu = false } = {}) {
    sus();
    if (!acik) return null;
    const bu = calan = { bitti }; // yüklenirken vazgeçilirse çalmasın
    const ses = baglam && await hazirla(dosya);
    if (calan !== bu || !acik) return null;
    const sonu = () => { if (calan === bu) { calan = null; bitti?.(true); } };
    if (!ses) {
      bu.kaynak = oynatici;
      oynatici.src = dosya; oynatici.loop = dongu; oynatici.volume = duzey; oynatici.onended = sonu;
      try { await oynatici.play(); } catch { if (calan === bu) { calan = null; bitti?.(false); } return null; }
      return () => oynatici.currentTime;
    }
    bu.kaynak = baglam.createBufferSource(); bu.kisma = baglam.createGain();
    bu.kaynak.buffer = ses; bu.kaynak.loop = dongu; bu.kaynak.onended = sonu; bu.kisma.gain.value = duzey;
    bu.kaynak.connect(bu.kisma).connect(cikis);
    const t0 = baglam.currentTime;
    bu.kaynak.start();
    return () => (baglam.currentTime - t0) % ses.duration;
  }
  // Telefon kilitlenince ya da başka sekmeye geçilince müzik beklesin
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) baglam?.suspend().catch(() => {}); else uyandir();
    if (calan?.kaynak === oynatici) { if (document.hidden) oynatici.pause(); else oynatici.play().catch(() => {}); }
  });

  // Tarayıcılar sese ancak ilk dokunuştan sonra izin verir
  function uyandir() {
    const Baglam = window.AudioContext || window.webkitAudioContext;
    if (!acik || !Baglam) return;
    try {
      if (!baglam) { baglam = new Baglam(); cikis = yolKur(baglam); }
      if (baglam.state !== 'running') baglam.resume().catch(() => {});
    } catch { /* ses açılamazsa oyun sessiz sürer */ }
  }
  for (const olay of ['pointerdown', 'pointerup', 'keydown']) addEventListener(olay, uyandir, { capture: true, passive: true });

  return {
    EFEKT, yolKur, sus, kis, parcaCal,
    get calanVar() { return Boolean(calan); },
    hazirla: (dosya) => { if (baglam) hazirla(dosya); },
    cal(ad, x) { if (acik && baglam && !document.hidden) EFEKT[ad](baglam, cikis, baglam.currentTime + 0.01, x); },
    get acik() { return acik; },
    degistir() {
      acik = !acik;
      try { localStorage.setItem(ANAHTAR, acik ? 'acik' : 'kapali'); } catch { /* kayıt kapalı olabilir */ }
      if (acik) { uyandir(); this.cal('sira'); } else sus(0.05);
    },
  };
})();
