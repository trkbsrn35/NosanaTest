// PİKSEL ÇİZİMLER
// Oyundaki bütün dokular ve simgeler burada piksel piksel çizilir. Dışarıdan resim kullanılmaz.
// Haritalarda her harf bir pikseldir; '.' boş demektir. Aynı haritalar menüde simge,
// 3 boyutlu sahnede (sahne.js) blok olur.

const Cizim = (() => {
  // Her açılışta aynı görünsün diye sabit tohumlu rastgele sayı
  let tohum = 7;
  const rast = () => { tohum = (tohum * 16807) % 2147483647; return tohum / 2147483647; };
  const sec = (l) => l[Math.floor(rast() * l.length)];

  // Oyuncu renkleri: [ana renk, koyu ton]
  // Seçilebilen renkler: ana, koyu, ad, (açık renklerde üstüne koyu yazı ve koyu zar noktası gelir)
  const OYUNCU = [
    ['#2f7de1', '#1b4c91', 'Mavi'], ['#e2487a', '#94274c', 'Pembe'], ['#43a047', '#25632a', 'Yeşil'], ['#ee8a22', '#96500c', 'Turuncu', true], ['#8e5bd0', '#573289', 'Mor'],
    ['#edc92b', '#7a6209', 'Sarı', true], ['#cf2b26', '#7d1a17', 'Kırmızı'], ['#27bdb4', '#0f6660', 'Turkuaz', true], ['#ece8df', '#77726a', 'Beyaz', true], ['#4b4b5a', '#25252e', 'Siyah'],
  ];

  // ---- Haritalar ----
  const HARITA = {
    maden: [
      '................',
      '.......oooo.....',
      '.....oolllmo....',
      '....olwlllmmo...',
      '...olwlllmmmdo..',
      '...ollllmmmmdo..',
      '..olllmmmmmddo..',
      '..ollmmmmmdddo..',
      '..omlmmmmddddo..',
      '.ooommmmddddo...',
      'olloommddddooo..',
      'olwlmoodddolmmo.',
      'ollmmdooooollmdo',
      'ommmddo..ommmddo',
      '.ooooo....ooooo.',
      '................'],
    elmas: [
      '................',
      '....oooooooo....',
      '...owwllllmmo...',
      '..owwlwlllmmmo..',
      '.owwlwllllmmmdo.',
      'owllwllllmmmmddo',
      'oddddddddddddddo',
      '.olllmmmmmmdddo.',
      '..ollmmmmmdddo..',
      '...ollmmmdddo...',
      '....olmmmddo....',
      '.....olmddo.....',
      '......olmo......',
      '.......oo.......',
      '................',
      '................'],
    kazma: [
      '................',
      '...ooooooo......',
      '..owlllmmmoo....',
      '...oooommmmmoo..',
      '......oooommtTo.',
      '.........ottTmo.',
      '.........tTommo.',
      '........tT.ommdo',
      '.......tT..olmdo',
      '......tT....omdo',
      '.....tT.....omdo',
      '....tT......omdo',
      '...tT.......odo.',
      '..tT.........o..',
      '.tT.............',
      '................'],
    soru: ['.wwwwww.', 'wwwwwwww', 'ww....ww', '......ww', '....www.', '...ww...', '...ww...', '........', '...ww...', '...ww...'],
    hoparlor: ['.....w......', '....ww..w...', '...www...w..', 'wwwwww.w..w.', 'wwwwww..w.w.', 'wwwwww..w.w.', 'wwwwww..w.w.', 'wwwwww.w..w.', '...www...w..', '....ww..w...', '.....w......', '............'],
    sessiz: ['.....w......', '....ww......', '...www......', 'wwwwww.r...r', 'wwwwww..r.r.', 'wwwwww...r..', 'wwwwww..r.r.', 'wwwwww.r...r', '...www......', '....ww......', '.....w......', '............'],
    nota: ['....wwwwwwww', '....wwwwwwww', '....w......w', '....w......w', '....w......w', '....w......w', '....w......w', '.wwww...wwww', 'wwwww..wwwww', 'wwwww..wwwww', '.www....www.', '............'],
    durdur: ['............', '..www..www..', '..www..www..', '..www..www..', '..www..www..', '..www..www..', '..www..www..', '..www..www..', '..www..www..', '..www..www..', '..www..www..', '............'],
    firca: ['.........kk.', '........kkk.', '.......kkk..', '......kkk...', '.....kkk....', '....wkk.....', '...www......', '..rrww......', '.rrrr.......', '.rrrr.......', 'rrrr........', 'rr..........'],
    kalem: ['.........ww.', '........wwww', '.......w.www', '......www.w.', '.....wwwww..', '....wwwww...', '...wwwww....', '..wwwww.....', '.w.www......', '.ww.w.......', 'wwww........', 'www.........'],
    gunes: ['.....yy.....', '.y...yy...y.', '..y......y..', '....yyyy....', '...yyyyyy...', 'yy.yyyyyy.yy', 'yy.yyyyyy.yy', '...yyyyyy...', '....yyyy....', '..y......y..', '.y...yy...y.', '.....yy.....'],
    ay: ['....aaaa....', '..aaaaa.....', '.aaaaa......', '.aaaa.......', 'aaaaa.......', 'aaaaa.......', 'aaaaa.......', 'aaaaaa.....a', '.aaaaaa..aaa', '.aaaaaaaaaa.', '..aaaaaaaa..', '....aaaa....'],
    zombi: ['..hhhhhhhh..', '.hhhhkhhhhh.', '.hhhhhkhhhh.', 'hhhhhhhhhhhh', '..gggggggg..', '.grrggggrrg.', '.grrggggrrg.', '.gggGggGggg.', '..ggkkkkgg..', '..gkwkkwkg..', '...gggggg...', '....gGGg....'],
    ev: ['.....rr.....', '....rrrr....', '...rrrrrr...', '..rrrrrrrr..', '.rrrrrrrrrr.', 'rrrrrrrrrrrr', '.wwwwwwwwww.', '.ww..wwwwww.', '.ww..ww..ww.', '.wwwwww..ww.', '.wwwwww..ww.', '.wwwwww..ww.'],
    bayrak: ['.k..........', '.kwwww...ww.', '.kwwwwwwwww.', '.kwwwwwwwww.', '.kwwwwwwwww.', '.kwwwwwwwww.', '.kww..wwwww.', '.k......www.', '.k..........', '.k..........', '.k..........', '.k..........'],
    kupa: ['.yyyyyyyyy.', 'yyYyyyyyoyy', 'y.Yyyyyyo.y', 'y.Yyyyyyo.y', '.yYyyyyyoy.', '...yyyyo...', '....yyo....', '.....y.....', '.....y.....', '...ooooo...', '...ooooo...'],
    1: ['.w.', 'ww.', '.w.', '.w.', 'www'],
    2: ['ww.', '..w', '.w.', 'w..', 'www'],
    3: ['ww.', '..w', '.w.', '..w', 'ww.'],
    ok: ['yyyyyyy', '.yyyyy.', '..yyy..', '...y...'],
  };

  // o: kenar, d: gölge, m: ana, l: açık, w: parlak
  const RENK = {
    komur: { o: '#17161a', d: '#26252b', m: '#38373f', l: '#53515c', w: '#7b7986' },
    bakir: { o: '#5f2a14', d: '#94431f', m: '#c4632f', l: '#e58a52', w: '#ffc096' },
    bor: { o: '#6b7785', d: '#a4b1bf', m: '#d3dce4', l: '#eef3f6', w: '#ffffff' },
    altin: { o: '#7a4c06', d: '#c2850f', m: '#efb722', l: '#ffdc56', w: '#fff6b8' },
    elmas: { o: '#0f5966', d: '#1f9aab', m: '#3fcbd6', l: '#83ecee', w: '#e6ffff' },
    tahta: { o: '#4a2f16', d: '#7d5329', m: '#a5733c', l: '#c99654', w: '#e4b878' },
    tas: { o: '#3c3c42', d: '#66666d', m: '#8b8b92', l: '#adadb4', w: '#cfcfd4' },
    demir: { o: '#58616b', d: '#98a3ad', m: '#ccd4da', l: '#eaeff2', w: '#ffffff' },
  };
  const SAP = { t: '#94683a', T: '#5f3f1f' };

  // Madencilerin yüzleri (10x9). s: ten, S: ten gölgesi, h: saç/sakal, H: koyu saç, e: göz akı, p: göz bebeği
  const YUZ = [
    { renk: { s: '#e0a878', S: '#c48a5c', h: '#6b4423', H: '#4f3118', m: '#8a3b2e', p: '#2c4a7a' },
      harita: ['hhhhhhhhhh', 'hhhhhhhhhh', 'hssssssssh', 'hhhsssshhh', 'hsepsspesh', 'hsssSSsssh', 'hhhhhhhhhh', 'hHhmmmmhHh', 'hhHhhhhHhh'] },
    { renk: { s: '#f3c9a5', S: '#d9a680', h: '#e8bf52', H: '#c0922f', m: '#b8434f', p: '#3b7a3f', c: '#ee9f8c' },
      harita: ['hhhhhhhhhh', 'hhhhhhhhhh', 'hhhhssshhh', 'hhssssssHh', 'hsepsspesH', 'hsssSSsssH', 'hcssssssch', 'hsssmmsssH', 'HhssssssHH'] },
    { renk: { s: '#8a5a3a', S: '#6d432a', h: '#221813', H: '#15100c', m: '#5a2a22', p: '#2a1a12' },
      harita: ['hhhhhhhhhh', 'hhhhhhhhhh', 'ssssssssss', 'shhhsshhhs', 'ssepsspess', 'ssssSSssss', 'sshhhhhhss', 'shhsmmshhs', 'ssssssssSS'] },
    { renk: { s: '#f0c09a', S: '#d39c74', h: '#c2501f', H: '#963a12', m: '#7a2b22', p: '#2f6b5c', f: '#c98256' },
      harita: ['hhhhhhhhhh', 'hhhhhhhhhh', 'hhsshhsshh', 'hssssssssh', 'hsepsspesh', 'sfsfSSfsfs', 'ssfssssfss', 'ssmeeeemss', 'sssmmmmsss'] },
    { renk: { s: '#d99f6c', S: '#b87f50', h: '#2a2430', H: '#1b1720', m: '#8a3f35', p: '#2a2430', g: '#1f1f26', w: '#bfe6f2' },
      harita: ['hhhhhhhhhh', 'hhhhhhhhhh', 'hhhhhhsssh', 'hsssssssSh', 'ggggssgggg', 'gwpggggpwg', 'ggggSSgggg', 'ssssssssss', 'sssmmmmsSS'] },
    { renk: { s: '#e6b08c', S: '#c98f6b', h: '#e9e6de', H: '#c4c0b5', m: '#8a4a3c', p: '#4a5a6b' },
      harita: ['ssssssssss', 'ssssssssss', 'ssssssssss', 'shhhsshhhs', 'ssepsspess', 'hsssSSsssh', 'hhhhhhhhhh', 'hHhhmmhhHh', 'hhHhhhhHhh'] },
  ];
  YUZ.push(
    { renk: { s: '#a86f47', S: '#875433', h: '#2b1a12', H: '#1c100a', m: '#a63d3d', p: '#2a1a12', c: '#c67a58' },
      harita: ['hhhhhhhhhh', 'hhhhhhhhhh', 'hhHhhhHhhh', 'hhssssssHh', 'hsepsspesH', 'hsssSSsssH', 'hcssssssch', 'hssmeemssH', 'HsssmmsssH'] },
    { renk: { s: '#b9c2cc', S: '#8d98a5', h: '#9aa5b1', H: '#76818d', m: '#3b434d', k: '#1c2730', e: '#57e3ff' },
      harita: ['hhhhhhhhhh', 'hhhhhhhhhh', 'ssssssssss', 'SkkkkkkkkS', 'SkeekkeekS', 'SkeekkeekS', 'SkkkkkkkkS', 'ssmsmmsmss', 'sSSSSSSSSs'] },
    { renk: { s: '#e79a4b', S: '#d9626e', h: '#c9772c', H: '#a55c1c', m: '#6b3a22', k: '#7a4a22', w: '#fff3e2', p: '#1f2a1c', e: '#c4ec7c' },
      harita: ['ssssssssss', 'ssssssssss', 'sshshhshss', 'hssshhsssh', 'sepsssspes', 'hsswSSwssh', 'kwwwwwwwwk', 'sswwmmwwss', 'hssswwsssh'], kulak: true },
    { renk: { s: '#8fd46a', S: '#6fb34d', h: '#7cc45a', H: '#5f9f42', m: '#3f6e2c', p: '#15131c' },
      harita: ['ssssssssss', 'ssssssssss', 'ssssssssss', 'sppsssspps', 'seppssppes', 'ssppssppss', 'ssssSSssss', 'sssmmmmsss', 'ssssssssss'] },
  );
  ['Sakallı', 'Sarışın', 'Bıyıklı', 'Çilli', 'Gözlüklü', 'Dede', 'Kıvırcık', 'Robot', 'Kedi', 'Uzaylı'].forEach((ad, i) => { YUZ[i].ad = ad; YUZ[i].renk.e ||= '#ffffff'; });

  // ---- Doku tablosu (atlas): 16x16'lık karelerden oluşan tek resim ----
  // Her karenin çevresinde 2 piksellik pay var; uzaktan bakınca komşu doku sızmasın diye
  const EN = 14;
  const HUCRE = 20;
  const atlas = document.createElement('canvas');
  atlas.width = atlas.height = EN * HUCRE;
  const c = atlas.getContext('2d');
  const yeri = {};
  let sayac = 0;
  function doku(ad, ciz) {
    const x = (sayac % EN) * HUCRE + 2;
    const y = Math.floor(sayac / EN) * HUCRE + 2;
    if (y >= EN * HUCRE) throw new Error('atlas doldu');
    sayac++;
    yeri[ad] = [x, y];
    ciz((px, py, renk, w = 1, h = 1) => { c.fillStyle = renk; c.fillRect(x + px, y + py, w, h); });
    for (const k of [1, 2]) { // kenar piksellerini paya doğru uzat
      c.drawImage(atlas, x, y, 16, 1, x, y - k, 16, 1); c.drawImage(atlas, x, y + 15, 16, 1, x, y + 15 + k, 16, 1);
    }
    for (const k of [1, 2]) {
      c.drawImage(atlas, x, y - 2, 1, 20, x - k, y - 2, 1, 20); c.drawImage(atlas, x + 15, y - 2, 1, 20, x + 15 + k, y - 2, 1, 20);
    }
  }
  const serp = (p, renkler) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) p(x, y, sec(renkler)); };
  const haritala = (p, harita, renk, dx = 0, dy = 0) => harita.forEach((s, y) => [...s].forEach((k, x) => { if (renk[k]) p(x + dx, y + dy, renk[k]); }));

  const TAS = ['#85858b', '#85858b', '#7d7d84', '#8f8f95', '#76767d'];
  const TOPRAK = ['#805a3a', '#805a3a', '#74502f', '#8d6644', '#694628'];
  const CIM = ['#64a83c', '#64a83c', '#5a9b35', '#70b547', '#528f30'];
  function tasCiz(p) {
    serp(p, TAS);
    for (let i = 0; i < 9; i++) p(Math.floor(rast() * 12), Math.floor(rast() * 16), sec(['#6b6b72', '#9a9aa0']), 2 + Math.floor(rast() * 3), 1);
  }
  doku('duz', (p) => p(0, 0, '#fff', 16, 16));
  doku('bez', (p) => serp(p, ['#ffffff', '#f4f4f4', '#ffffff', '#e9e9e9']));
  doku('tas', tasCiz);
  doku('toprak', (p) => { serp(p, TOPRAK); for (let i = 0; i < 5; i++) p(Math.floor(rast() * 15), Math.floor(rast() * 15), '#9b9088', 2, 1); });
  doku('cim', (p) => serp(p, CIM));
  doku('cimYan', (p) => { serp(p, TOPRAK); for (let x = 0; x < 16; x++) for (let y = 0; y < 3 + Math.floor(rast() * 3); y++) p(x, y, sec(CIM)); });
  doku('kum', (p) => serp(p, ['#e2cf94', '#e2cf94', '#d8c386', '#ecdca6', '#cfb878']));
  doku('kar', (p) => serp(p, ['#ffffff', '#f3f8fb', '#ffffff', '#e4eef4']));
  doku('tahta', (p) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) p(x, y, sec(['#a87b47', '#a87b47', '#b58651', '#9c703e']));
    for (const y of [3, 7, 11, 15]) p(0, y, '#6d4b27', 16, 1);
    [[3, 0], [11, 4], [6, 8], [13, 12]].forEach(([x, y]) => p(x, y, '#6d4b27', 1, 3));
  });
  doku('odun', (p) => { for (let x = 0; x < 16; x++) { const r = sec(['#6b4a2a', '#5d3f22', '#795633']); for (let y = 0; y < 16; y++) p(x, y, rast() < 0.15 ? '#4c321a' : r); } });
  doku('yaprak', (p) => serp(p, ['#3f7d2b', '#356d24', '#4a8c33', '#2c5c1d']));
  doku('metal', (p) => { serp(p, ['#9aa3ad', '#a6afb8', '#8f98a2']); p(0, 0, '#c9d1d8', 16, 2); p(0, 14, '#6b747e', 16, 2); });
  doku('mermer', (p) => { serp(p, ['#efe6d2', '#f6eedd', '#e8dcc4']); for (const [x, y] of [[0, 0], [8, 8]]) for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) p(x + i, y + j, sec(['#d9c39a', '#e0cba4'])); });
  doku('tugla', (p) => { serp(p, ['#b4503a', '#a84832', '#bf5b44']); for (const y of [3, 7, 11, 15]) p(0, y, '#d8c5b0', 16, 1); [[7, 0], [15, 4], [7, 8], [15, 12]].forEach(([x, y]) => p(x, y, '#d8c5b0', 1, 3)); });
  doku('tente', (p) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) p(x, y, x % 8 < 4 ? sec(['#8a62c4', '#7f58b8']) : sec(['#a3b23e', '#97a636'])); });
  doku('tenteAltin', (p) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) p(x, y, x % 8 < 4 ? sec(['#e8b02c', '#dca422']) : sec(['#fbf3df', '#f1e7cd'])); });
  doku('altinBlok', (p) => { serp(p, ['#f3c12f', '#f8cc42', '#ebb524']); p(0, 0, '#ffe98c', 16, 1); p(0, 0, '#ffe98c', 1, 16); p(0, 15, '#a8740c', 16, 1); p(15, 0, '#a8740c', 1, 16); for (let i = 3; i < 9; i++) p(i, 11 - i, '#fff6c4', 2, 1); });
  doku('kart', (p) => { p(0, 0, '#fff4e4', 16, 16); p(1, 1, '#c43d72', 14, 14); p(2, 2, '#d9548a', 12, 12); haritala(p, HARITA.soru, { w: '#fff4e4' }, 4, 3); });
  doku('sansZemin', (p) => { serp(p, ['#c9497d', '#d1548a', '#bf4074']); p(0, 0, '#e883ad', 16, 1); p(0, 15, '#96295a', 16, 1); });
  doku('sandik', (p) => {
    p(1, 3, '#3d2611', 14, 12); p(2, 4, '#9a6a34', 12, 4); p(2, 4, '#b98347', 12, 1); p(2, 9, '#855827', 12, 5); p(2, 13, '#6b451c', 12, 1);
    p(1, 8, '#3d2611', 14, 1); p(7, 6, '#3d2611', 3, 5); p(7, 7, '#e6ecf0', 2, 3); p(8, 9, '#8f9aa3', 1, 1);
  });

  // Cevher dokuları: taşın içinde ışığı sol üstten alan parçalar
  const KUME = [[2, 2], [9, 1], [5, 6], [12, 7], [1, 10], [8, 11]];
  for (const m of ['komur', 'bakir', 'bor', 'altin', 'elmas']) {
    doku(`cevher-${m}`, (p) => {
      const r = RENK[m];
      tasCiz(p);
      KUME.forEach(([x, y], i) => {
        p(x, y + 1, r.o, 4, 2); p(x + 1, y, r.o, 2, 4);
        p(x + 1, y + 1, r.m, 2, 2); p(x + 1, y + 1, r.w, 1, 1); p(x + (i % 2 ? 0 : 2), y + 2, r.l, 1, 1);
      });
    });
  }

  const NOKTA = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  for (let n = 1; n <= 6; n++) {
    // Her rengin kendi zarı var: zar3-0 = mavi zarda 3
    OYUNCU.forEach(([ana, koyu, , acik], i) => doku(`zar${n}-${i}`, (p) => {
      const nokta = acik ? '#2e2408' : '#ffffff'; // açık rengin üstünde beyaz nokta okunmaz
      p(0, 0, koyu, 16, 16); p(0, 0, ana, 15, 15); p(0, 0, '#ffffff66', 15, 1); p(0, 0, '#ffffff66', 1, 15); p(0, 14, koyu, 15, 1); p(14, 0, koyu, 1, 15);
      NOKTA[n].forEach((k) => p(2 + (k % 3) * 4, 2 + Math.floor(k / 3) * 4, nokta, 3, 3));
    }));
  }
  YUZ.forEach(({ renk, harita }, i) => {
    doku(`yuz${i}`, (p) => { p(0, 0, renk.s, 16, 16); haritala(p, harita, renk); });
    // Başın yanı: arka yarısı saç
    doku(`yan${i}`, (p) => { p(0, 0, renk.s, 16, 16); for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) if (y < 3 || x < 4) p(x, y, sec([renk.h, renk.h, renk.H])); });
  });
  OYUNCU.forEach(([ana, koyu], i) => {
    // Gömlek üstüne iş tulumu
    doku(`govde${i}`, (p) => {
      p(0, 0, ana, 16, 16);
      p(1, 3, koyu, 8, 5); p(2, 0, koyu, 1, 3); p(7, 0, koyu, 1, 3);
      p(2, 3, '#ffe27a'); p(7, 3, '#ffe27a'); p(4, 5, ana, 2, 1); p(0, 7, '#3a2a1c', 10, 1); p(4, 7, '#ffe27a', 2, 1);
    });
  });

  // ---- Menü simgeleri ----
  const saklanan = {};
  const kaydet = (ad, w, h, ciz) => {
    if (!saklanan[ad]) {
      const k = document.createElement('canvas');
      k.width = w; k.height = h;
      const x = k.getContext('2d');
      ciz((px, py, renk, a = 1, b = 1) => { x.fillStyle = renk; x.fillRect(px, py, a, b); }, x);
      saklanan[ad] = k.toDataURL();
    }
    return saklanan[ad];
  };
  const img = (url, alt = '') => `<img class="px" src="${url}" alt="${alt}">`;
  const dokuUrl = (ad, w = 16, h = 16) => kaydet(`doku-${ad}`, w, h, (_, x) => x.drawImage(atlas, ...yeri[ad], w, h, 0, 0, w, h));

  const maden = (m) => img(kaydet(m, 16, 16, (p) => haritala(p, HARITA[m === 'elmas' ? 'elmas' : 'maden'], RENK[m])));
  const kazma = (k) => img(kaydet(`kazma-${k}`, 16, 16, (p) => haritala(p, HARITA.kazma, { ...RENK[k], ...SAP })));
  const kare = (t) => img(dokuUrl({ sans: 'kart', kutu: 'sandik' }[t]));
  const simge = (ad) => img(kaydet(`simge-${ad}`, 12, 12, (p) => haritala(p, HARITA[ad], { w: '#ffffff', r: '#ff6b5e', k: ad === 'zombi' ? '#1a1512' : '#c79a62', y: '#ffd23d', a: '#cfdcff', g: '#7fa35c', G: '#58763d', h: '#6d6455' })));
  const ses = (acik) => img(kaydet(`ses-${acik}`, 12, 12, (p) => haritala(p, HARITA[acik ? 'hoparlor' : 'sessiz'], { w: '#ffffff', r: '#ff6b5e' })));
  const zar = (n, renk = 0) => img(dokuUrl(`zar${n}-${renk}`, 15, 15), `Zar: ${n}`);
  // yuz: hangi karakter, renk: baret ve tulum rengi
  const piyon = ({ yuz, renk }) => img(kaydet(`piyon${yuz}-${renk}`, 14, 14, (p) => {
    const [ana, koyu] = OYUNCU[renk]; const y = YUZ[yuz];
    haritala(p, y.harita.slice(2), y.renk, 2, 6);
    p(2, 1, ana, 10, 4); p(3, 0, ana, 8, 1); p(9, 1, koyu, 3, 4); p(1, 5, koyu, 12, 1);
    p(5, 1, '#4a4a52', 4, 4); p(6, 2, '#fff3a8', 2, 2);
    if (y.kulak) { p(1, 0, y.renk.s, 2, 3); p(11, 0, y.renk.s, 2, 3); p(2, 1, y.renk.S, 1, 2); p(11, 1, y.renk.S, 1, 2); }
  }));

  // Blok harflerle oyunun adı: her hücre dokulu bir küp
  const HARF = {
    S: ['#####', '#....', '#####', '....#', '#####'], A: ['#####', '#...#', '#####', '#...#', '#...#'],
    L: ['#...', '#...', '#...', '#...', '####'], K: ['#..#', '#.#.', '##..', '#.#.', '#..#'], Z: ['#####', '...#.', '..#..', '.#...', '#####'],
  };
  function yazi(kelime, dokuAdi, golge) {
    const H = 8;
    const en = [...kelime].reduce((t, h) => t + HARF[h][0].length + 1, -1);
    const k = document.createElement('canvas');
    k.width = en * H + 2; k.height = 5 * H + 7;
    const x = k.getContext('2d');
    const her = (f) => { let bx = 0; for (const h of kelime) { HARF[h].forEach((s, y) => [...s].forEach((b, i) => { if (b === '#') f((bx + i) * H + 1, y * H + 1); })); bx += HARF[h][0].length + 1; } };
    her((a, b) => { x.fillStyle = '#17120e'; x.fillRect(a - 1, b - 1, H + 2, H + 7); });
    her((a, b) => { x.fillStyle = golge; x.fillRect(a, b, H, H + 5); });
    her((a, b) => {
      x.drawImage(atlas, yeri[dokuAdi][0] + ((a >> 3) % 2) * 8, yeri[dokuAdi][1] + ((b >> 3) % 2) * 8, 8, 8, a, b, H, H);
      x.fillStyle = '#ffffff66'; x.fillRect(a, b, H, 1); x.fillStyle = '#00000033'; x.fillRect(a, b + H - 1, H, 1);
    });
    return k;
  }

  return { maden, kazma, kare, piyon, zar, ses, simge, yazi, dokuUrl, OYUNCU, RENK, SAP, HARITA, YUZ, atlas, yeri };
})();
