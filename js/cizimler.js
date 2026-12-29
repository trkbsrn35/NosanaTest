// OYUNUN ÇİZİMLERİ (hepsi SVG)

const Cizim = (() => {
  const svg = (ic, kutu = '0 0 48 48') => `<svg viewBox="${kutu}" aria-hidden="true">${ic}</svg>`;

  // [ana renk, gölge, ışık]
  const RENK = {
    komur: ['#4a4750', '#2b2930', '#77737f'],
    bakir: ['#d2703d', '#97431f', '#f5a475'],
    bor: ['#e9eef2', '#aebbc6', '#ffffff'],
    altin: ['#f5bd2e', '#b97c0c', '#ffe48a'],
    elmas: ['#4fd2e2', '#1b8fa6', '#c5f7fb'],
    tahta: ['#b98148', '#80522a', '#dcab74'],
    tas: ['#9a9ca3', '#666870', '#c9cbd1'],
    demir: ['#cfd8e0', '#8795a3', '#ffffff'],
  };

  const parca = ([a, g, i]) => `
    <ellipse cx="24" cy="41" rx="18" ry="3.5" fill="#0003"/>
    <path d="M6 34 11 20l9-6 8 5 5 12-6 9H11z" fill="${a}"/><path d="M20 14l8 5 5 12-6 9-9-9z" fill="${g}"/><path d="M11 20l9-6-2 11-8 3z" fill="${i}"/>
    <path d="M27 40l1-10 7-5 7 6 1 7-4 3H28z" fill="${a}"/><path d="M35 25l7 6 1 7-4 3-5-9z" fill="${g}"/><path d="M28 30l7-5-1 7-5 2z" fill="${i}"/>`;
  const tas = ([a, g, i]) => `
    <ellipse cx="24" cy="43" rx="13" ry="3" fill="#0003"/>
    <path d="M12 9h24l8 11-20 23L4 20z" fill="${a}"/><path d="M36 9l8 11-20 23 8-23z" fill="${g}"/><path d="M12 9h12l-8 11H4z" fill="${i}"/><path d="M16 20h16l-8 23z" fill="${i}" opacity=".55"/>`;
  const maden = (m) => svg(m === 'elmas' ? tas(RENK.elmas) : parca(RENK[m]));

  function kazma(k) {
    const [a, g, i] = RENK[k];
    return svg(`<path d="M32 13l4 4-24 26-5-5z" fill="#8a5a30"/><path d="M36 17L12 43l-2-2 24-26z" fill="#5d3a1c"/>
      <path d="M13 8C25 3 39 8 43 34c-6-11-14-18-30-26z" fill="${a}"/><path d="M43 34c-6-11-14-18-30-26 14 5 24 11 30 26z" fill="${g}"/><path d="M13 8c10-4 20-1 26 11C33 11 25 7 13 8z" fill="${i}"/>`);
  }

  const KARE = {
    baslangic: `<ellipse cx="22" cy="43" rx="14" ry="3" fill="#0003"/><path d="M13 5h4v38h-4z" fill="#f7ead7"/><path d="M17 7c8-4 14 4 24 0v17c-10 4-16-4-24 0z" fill="#e8453c"/><path d="M29 8c4 1 8 1 12-1v17c-4 2-8 2-12 1z" fill="#b52a2c"/>`,
    kuyumcu: `<ellipse cx="24" cy="44" rx="13" ry="3" fill="#0003"/><circle cx="24" cy="30" r="11.5" fill="none" stroke="#b97c0c" stroke-width="5"/><circle cx="24" cy="29.5" r="11.5" fill="none" stroke="#f9cc4d" stroke-width="3.5"/><path d="M17 4h14l5 6-12 11L12 10z" fill="#4fd2e2"/><path d="M31 4l5 6-12 11 4-11z" fill="#1b8fa6"/><path d="M17 4h7l-4 6h-8z" fill="#c5f7fb"/>`,
    magaza: `<path d="M7 20h34v23H7z" fill="#f7ead7"/><path d="M27 20h14v23H27z" fill="#dcc3a2"/><path d="M12 26h12v17H12z" fill="#6b3b22"/><path d="M28 26h10v9H28z" fill="#4fb6c9"/><path d="M5 8h38l3 13H2z" fill="#8a6fc4"/><path d="M13 8h7l-1 13h-9zM28 8h7l3 13h-9z" fill="#a3ad3f"/>`,
    sans: `<ellipse cx="24" cy="43" rx="9" ry="2.500" fill="#0003"/><path d="M13 17C13 8 18 4 25 4s12 4 12 11c0 9-9 9-9 16h-7c0-10 8-11 8-16 0-2-1-4-4-4s-5 2-5 6z" fill="#fffaf2"/><path d="M21 35h7v7h-7z" fill="#fffaf2"/>`,
    kutu: `<ellipse cx="24" cy="43" rx="19" ry="3" fill="#0003"/><path d="M6 21h36v21H6z" fill="#a3602c"/><path d="M6 21C6 9 12 7 18 7h12c6 0 12 2 12 14z" fill="#c67c3e"/><path d="M34 21h8v21h-8zM36 9c4 2 6 5 6 12h-6z" fill="#7a431b"/><path d="M4 19h40v5H4z" fill="#f5bd2e"/><path d="M18 17h12v14H18z" fill="#f5bd2e"/><path d="M24 20a3 3 0 011.500 5.600V29h-3v-3.400A3 3 0 0124 20z" fill="#5d3a1c"/>`,
    bos: `<ellipse cx="25" cy="42" rx="17" ry="3" fill="#0002"/><path d="M10 41c0-8 4-11 9-11s9 4 9 11z" fill="#c79a6b"/><path d="M20 30c5 0 8 4 8 11h-7z" fill="#a37849"/><path d="M27 41c0-5 3-7 6-7s7 2 7 7z" fill="#d9b184"/><path d="M34 34c4 0 6 3 6 7h-5z" fill="#b38a5c"/>`,
  };
  const kare = (t) => (KARE[t] ? svg(KARE[t]) : maden(t));

  // Oyuncu renkleri: [ana renk, koyu ton]
  const OYUNCU = [['#1f7ae0', '#124f9c'], ['#e23d6d', '#9c1f47'], ['#3fae52', '#1f6b30'], ['#f08a1c', '#9c5207'], ['#8f5fdd', '#5a2f9c'], ['#f4d533', '#7d6405']];

  // Baretli madenci piyonu
  const piyon = (i) => {
    const [a, g] = OYUNCU[i];
    return svg(`<ellipse cx="24" cy="44" rx="14" ry="3.500" fill="#0004"/><path d="M11 43c0-11 5-16 13-16s13 5 13 16z" fill="${a}"/><path d="M27 27c7 1 10 7 10 16h-8z" fill="${g}"/>
      <circle cx="24" cy="21" r="9.500" fill="#f2c39b"/><path d="M27 12a9.500 9.500 0 010 18c3-5 3-12 0-18z" fill="#d79d70"/><circle cx="21" cy="22" r="1.500" fill="#33201a"/><circle cx="28" cy="22" r="1.500" fill="#33201a"/>
      <path d="M12 18C12 8 17 4 24 4s12 4 12 14z" fill="${a}"/><path d="M28 5c5 1 8 5 8 13h-6z" fill="${g}"/><path d="M9 17h30v3.500H9z" fill="${g}"/><circle cx="24" cy="12" r="4" fill="#fff6c9"/>`);
  };

  const NOKTA = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const zar = (n) => `<svg viewBox="0 0 48 48" role="img" aria-label="Zar: ${n}"><rect x="2" y="4" width="44" height="43" rx="10" fill="#cbb9a5"/><rect x="2" y="1" width="44" height="43" rx="10" fill="#fffaf2"/>${
    NOKTA[n].map((p) => `<circle cx="${12 + (p % 3) * 12}" cy="${10.5 + Math.floor(p / 3) * 12}" r="4.200" fill="#3a1f2b"/>`).join('')}</svg>`;

  const tunel = `<path d="M118 322v-54c0-34 22-54 52-54s52 20 52 54v54z" fill="#8a5a30"/><path d="M130 322v-52c0-28 16-44 40-44s40 16 40 44v52z" fill="#220d18"/>
    <path d="M108 262h124v13H108z" fill="#b07a45"/><path d="M108 271h124v4H108z" fill="#6b3f1f"/><circle cx="170" cy="244" r="8" fill="#ffe48a"/><circle cx="170" cy="244" r="17" fill="#ffe48a" opacity=".25"/>
    <path d="M150 318h9L118 400H96zM181 318h9l54 82h-22z" fill="#b9a79c"/><path d="M143 334h54l4 7h-62zM130 356h81l6 9h-94zM114 382h114l7 11H106z" fill="#7a4a28"/>`;
  const vagon = `<path d="M262 286h92l-11 40h-70z" fill="#8795a3"/><path d="M322 286h32l-11 40h-26z" fill="#5a6673"/><path d="M257 280h102v9H257z" fill="#cfd8e0"/>
    <path d="M266 280l12-20 16-4 10 14 13-17 18 9 12 18z" fill="#f5bd2e"/><path d="M304 270l13-17 18 9 12 18h-36z" fill="#b97c0c"/><path d="M286 280l8-14 14 1 6 13z" fill="#4fd2e2"/>
    <circle cx="282" cy="330" r="11" fill="#2b1520"/><circle cx="282" cy="330" r="4.500" fill="#cfd8e0"/><circle cx="334" cy="330" r="11" fill="#2b1520"/><circle cx="334" cy="330" r="4.500" fill="#cfd8e0"/>`;

  // Tahtanın ortasındaki dağ ve maden girişi
  const manzara = `<svg viewBox="62 0 306 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="gok" x2="0" y2="1"><stop stop-color="#f58f6c"/><stop offset="1" stop-color="#ffd9a0"/></linearGradient>
    <linearGradient id="dag" x2="0" y2="1"><stop stop-color="#a24f4a"/><stop offset="1" stop-color="#7a3440"/></linearGradient></defs>
    <path fill="url(#gok)" d="M0 0h400v400H0z"/><circle cx="292" cy="92" r="38" fill="#fff1cd"/>
    <path d="M0 210c40-50 70-70 100-40s50-60 90-50 40 60 80 40 80-10 130 40v200H0z" fill="#e08a68"/>
    <path d="M-10 300C40 230 80 130 150 108c30-10 44 18 70 26 50 16 110 100 190 170v100H-10z" fill="url(#dag)"/>
    <path d="M150 108c30-10 44 18 70 26 50 16 110 100 190 170v20C330 270 300 260 262 218c-24-28-50-20-64-50-10-22-28-34-48-60z" fill="#5c2536"/>
    <path d="M150 108c-40 14-70 60-96 104 34-30 60-40 74-66 8-14 12-26 22-38z" fill="#c9705c"/>
    <path d="M0 318c90-24 300-24 400 0v82H0z" fill="#4a1f2e"/>
    ${tunel}${vagon}
  </svg>`;

  // Giriş sayfasının sahnesi. Telefonda yalnızca ortası görünür: tünel x=600'de.
  const taslar = (liste) => liste.map(([x, y, b, m]) => `<svg x="${x}" y="${y}" width="${b}" height="${b}" viewBox="0 0 48 48">${m === 'elmas' ? tas(RENK.elmas) : parca(RENK[m])}</svg>`).join('');
  const giris = `<svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="gok2" x2="0" y2="1"><stop stop-color="#ef7a5f"/><stop offset=".7" stop-color="#ffd59a"/></linearGradient>
    <linearGradient id="dag2" x2="0" y2="1"><stop stop-color="#a24f4a"/><stop offset="1" stop-color="#6b2b3a"/></linearGradient></defs>
    <path fill="url(#gok2)" d="M0 0h1200v700H0z"/><circle cx="905" cy="215" r="78" fill="#fff1cd"/>
    <path d="M0 430c90-120 170-150 260-70s130 40 210-10 190-60 280 10 170 50 240 0 130-60 210 20v320H0z" fill="#e89a72"/>
    <path d="M-20 560C70 430 130 330 215 320s120 90 210 130 140 60 240 110v140H-20z" fill="#c4685a"/><path d="M215 320c50-6 90 40 130 80-20 60 20 120 90 180H300c-20-90-10-190-85-260z" fill="#8f4048"/>
    <path d="M1220 520c-60-90-130-150-190-140s-90 70-170 100-150 50-220 90v130h580z" fill="#c4685a"/><path d="M1030 380c60-10 130 50 190 140v80h-90c0-90-30-170-100-220z" fill="#8f4048"/>
    <path d="M250 620C370 500 450 300 560 262c50-16 80 26 130 44 100 36 170 200 300 314z" fill="url(#dag2)"/><path d="M560 262c50-16 80 26 130 44 100 36 170 200 300 314H820c-30-90-60-150-110-180-60-34-60-120-150-178z" fill="#54212f"/><path d="M560 262c-80 28-140 140-200 236 60-60 110-80 140-130 24-40 30-70 60-106z" fill="#c9705c"/>
    <path d="M0 590c240-50 940-54 1200 0v110H0z" fill="#4a1f2e"/><path d="M0 640c300-30 900-30 1200 0v60H0z" fill="#3b1c2b"/>
    <g transform="translate(396 212) scale(1.2)">${tunel}</g>
    <g transform="translate(470 196) scale(1.25)">${vagon}</g>
    ${taslar([[290, 556, 84, 'altin'], [220, 580, 64, 'komur'], [365, 590, 52, 'elmas'], [90, 590, 90, 'bakir'], [985, 584, 86, 'bor'], [1080, 600, 62, 'elmas']])}
  </svg>`;

  return { maden, kazma, kare, piyon, zar, manzara, giris, OYUNCU };
})();
