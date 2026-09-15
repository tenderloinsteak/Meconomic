'use strict';
/* MECONOMIC — 절차적 캐릭터 초상화 (Reigns 스타일 벡터 흉상) */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  root.MECO = root.MECO || {};

  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const SKIN = ['#F6CFA8', '#EDB98A', '#D89A6A', '#C07F52', '#9C6B49'];
  const HAIR = ['#232833', '#3A2C22', '#5B3A24', '#7C3A2D', '#8E929E'];
  const GRAY = '#B9BEC7';
  const TIES = ['#8C3B3B', '#3B5A8C', '#3B7A5A', '#8C6B2F', '#5A4A8C'];

  const SUITS = {
    official: ['#243043', '#1D2740'],
    banker: ['#33302B', '#28251F'],
    exec: ['#222B38', '#1B2330'],
    press: ['#463C30', '#38302A'],
    worker: ['#37505E', '#4E5D50'],
    medic: ['#E9EDF2', '#DDE3EA'],
    lawyer: ['#17181C', '#101115'],
    family: ['#6E4E3A', '#58406B']
  };

  const DOM_BG = {
    macro: ['#2E4A78', '#16233C'],
    industry: ['#6E4A16', '#33230D'],
    company: ['#1F5138', '#0F2A1D'],
    person: ['#6E2F52', '#301426'],
    crisis: ['#6E1D1D', '#301010'],
    chain: ['#4A3580', '#241840'],
    system: ['#3A4252', '#20242E']
  };

  function roleOf(a) {
    if (/주치의|의사/.test(a)) return 'medic';
    if (/변리사|법무|법률고문|회계 법인/.test(a)) return 'lawyer';
    if (/기자|언론|편집국|매체|잡지|방송|애널리스트|저널/.test(a)) return 'press';
    if (/노조|직원|개발자|엔지니어|현장|동료|비서|문화팀|첫 직원/.test(a)) return 'worker';
    if (/은행|펀드|투자자|엔젤|캐피탈|파트너|투자은행/.test(a)) return 'banker';
    if (/연준|총재|재정부|통상자원부|환경부|노동부|조정실|국세청|통계청|조달청|공정위|감독원|감사원|국회|검찰|군청|진흥공단|기금|정보통신부|평가사|협회/.test(a)) return 'official';
    return 'exec';
  }

  root.MECO.portrait = function (actor, domain) {
    actor = String(actor || '경영인');
    domain = domain || 'company';
    const seed = hash(actor + '|' + domain);
    const r = rng(seed);
    const role = roleOf(actor);
    const elder = /명예회장|총재|의장|은사|멘토|스승/.test(actor);

    const skin = SKIN[Math.floor(r() * SKIN.length)];
    const hairC = elder ? GRAY : HAIR[Math.floor(r() * HAIR.length)];
    const suitSet = SUITS[role] || SUITS.exec;
    const suit = suitSet[Math.floor(r() * suitSet.length)];
    const tie = TIES[Math.floor(r() * TIES.length)];
    const styleN = r();
    const style = elder ? (styleN < 0.5 ? 'crop' : 'bald') : styleN < 0.3 ? 'crop' : styleN < 0.55 ? 'side' : styleN < 0.75 ? 'long' : styleN < 0.88 ? 'bun' : 'bald';
    const glasses = role === 'press' ? r() < 0.85 : role === 'banker' ? r() < 0.55 : r() < 0.28;
    const beard = !elder && (style === 'bald' ? r() < 0.6 : r() < 0.22);
    const smile = r() > 0.22;
    const tieOn = (role === 'official' || role === 'exec') && r() < 0.85;
    const earring = (style === 'long' || style === 'bun') && r() < 0.4;

    const DECOR = {
      macro: '<path d="M16,40 L30,27 L42,35 L58,17 L74,26" stroke="rgba(255,255,255,0.13)" stroke-width="2" fill="none"/><circle cx="74" cy="26" r="2.2" fill="rgba(255,255,255,0.18)"/>',
      industry: '<path d="M14,30 h10 l5,-6 5,6 5,-6 5,6 h10" stroke="rgba(255,255,255,0.10)" stroke-width="2" fill="none"/>',
      company: '<g fill="rgba(255,255,255,0.09)"><rect x="16" y="22" width="9" height="20"/><rect x="28" y="15" width="11" height="27"/><rect x="42" y="24" width="8" height="18"/></g>',
      person: '<circle cx="24" cy="24" r="6" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="2"/><path d="M31,24 c4,0 4,6 8,6" stroke="rgba(255,255,255,0.12)" stroke-width="2" fill="none"/>',
      crisis: '<g stroke="rgba(255,220,120,0.14)" stroke-width="3"><path d="M12,20 l8,-8 M20,28 l8,-8 M28,36 l8,-8"/></g>',
      chain: '<g fill="none" stroke="rgba(255,255,255,0.11)" stroke-width="2"><circle cx="22" cy="22" r="5"/><circle cx="31" cy="22" r="5"/></g>',
      system: '<g stroke="rgba(255,255,255,0.08)" stroke-width="1"><path d="M14,20 H60 M14,30 H60 M14,40 H60"/></g>'
    };
    const bg = DOM_BG[domain] || DOM_BG.company;
    const gid = 'pg' + (seed % 99991);

    let hairBack = '';
    let hairFront = '';

    if (style === 'long') {
      hairBack = '<path d="M32,76 C29,52 33,27 50,27 C67,27 71,52 68,76 L61,76 C63,56 61,43 50,43 C39,43 37,56 39,76 Z" fill="' + hairC + '"/>';
      hairFront = '<path d="M36,44 C37.5,31 43,26.5 50,26.5 C57,26.5 62.5,31 64,44 C60.5,34.5 55.5,32.5 50,32.5 C44.5,32.5 39.5,34.5 36,44 Z" fill="' + hairC + '"/>';
    } else if (style === 'crop') {
      hairFront = '<path d="M36,45 C36,30.5 42,26 50,26 C58,26 64,30.5 64,45 C60.5,35 55.5,33 50,33 C44.5,33 39.5,35 36,45 Z" fill="' + hairC + '"/>';
    } else if (style === 'side') {
      hairFront = '<path d="M36,45 C36.5,31 42.5,26 50.5,26 C59,26 64.2,31.5 64,42 C60.5,33.5 54,31 47.5,32.2 C42,33.2 38.5,38 36,45 Z" fill="' + hairC + '"/>';
    } else if (style === 'bun') {
      hairFront = '<path d="M36,45 C36,30.5 42,26 50,26 C58,26 64,30.5 64,45 C60.5,35 55.5,33 50,33 C44.5,33 39.5,35 36,45 Z" fill="' + hairC + '"/>' +
        '<circle cx="50" cy="23.5" r="5.6" fill="' + hairC + '"/>';
    }

    let acc = '';
    if (tieOn) {
      acc += '<polygon points="48.4,72 51.6,72 51.2,79 50,89 48.8,79" fill="' + tie + '"/>';
    }
    if (role === 'official') {
      acc += '<rect x="56" y="74" width="3.4" height="2.2" rx="0.4" fill="#D9A441"/>';
    }
    if (role === 'medic') {
      acc += '<path d="M41.5,70 C41.5,80 45.5,84.5 50,84.5 C54.5,84.5 58.5,80 58.5,71" fill="none" stroke="#93A0B5" stroke-width="2.2" stroke-linecap="round"/>' +
        '<circle cx="50" cy="86.5" r="2.4" fill="#C0392B"/>';
    }
    if (role === 'lawyer') {
      acc += '<rect x="45.5" y="69.5" width="9" height="6.5" rx="1.6" fill="#F4F1E8"/>';
    }
    if (role === 'press') {
      acc += '<path d="M34,33 C36,25.5 43,21.5 50,21.5 C57,21.5 64,25.5 66,33 L66,35 L34,35 Z" fill="' + suit + '"/>' +
        '<ellipse cx="50" cy="35.5" rx="18" ry="2.6" fill="' + SUITS.press[1] + '"/>';
    }

    const glassesSvg = glasses
      ? '<g fill="none" stroke="#14181F" stroke-width="1.5">' +
        '<circle cx="45.3" cy="45" r="3.6"/><circle cx="54.7" cy="45" r="3.6"/>' +
        '<line x1="48.9" y1="45" x2="51.1" y2="45"/><line x1="41.7" y1="45" x2="37.5" y2="45.6"/>' +
        '<line x1="58.3" y1="45" x2="62.5" y2="45.6"/></g>'
      : '';

    const beardSvg = beard
      ? '<path d="M38.5,49 C40,62 44,66.5 50,66.5 C56,66.5 60,62 61.5,49 C59.5,58 55.5,60.5 50,60.5 C44.5,60.5 40.5,58 38.5,49 Z" fill="' + hairC + '" opacity="0.92"/>'
      : '';

    const mouth = smile
      ? '<path d="M46.5,53 Q50,55.6 53.5,53" fill="none" stroke="#7A4A38" stroke-width="1.5" stroke-linecap="round"/>'
      : '<path d="M46.5,53.6 H53.5" stroke="#7A4A38" stroke-width="1.5" stroke-linecap="round"/>';

    const earR = earring
      ? '<circle cx="63.8" cy="50" r="1.15" fill="#E8C15A"/>'
      : '';

    return '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">' +
      '<defs><radialGradient id="' + gid + '" cx="0.35" cy="0.3" r="1">' +
      '<stop offset="0" stop-color="' + bg[0] + '"/><stop offset="1" stop-color="' + bg[1] + '"/>' +
      '</radialGradient></defs>' +
      '<circle cx="50" cy="50" r="49" fill="url(#' + gid + ')"/>' +
      (DECOR[domain] || '') +
      hairBack +
      '<path d="M14,100 C16,76 34,67.5 50,67.5 C66,67.5 84,76 86,100 Z" fill="' + suit + '"/>' +
      '<path d="M43,69.5 L50,83 L57,69.5 L53,66.8 L47,66.8 Z" fill="#F4F1E8"/>' +
      '<path d="M43,69.5 L50,83 L40,77 Z" fill="#000" opacity="0.28"/>' +
      '<path d="M57,69.5 L50,83 L60,77 Z" fill="#000" opacity="0.28"/>' +
      acc +
      '<rect x="45.6" y="56" width="8.8" height="12" rx="3.2" fill="' + skin + '"/>' +
      '<path d="M45.6,58 C46.5,62 48,63.5 50,63.5 C52,63.5 53.5,62 54.4,58 Z" fill="#000" opacity="0.14"/>' +
      '<ellipse cx="50" cy="46" rx="13.6" ry="15.2" fill="' + skin + '"/>' +
      '<circle cx="36.4" cy="47.5" r="2.5" fill="' + skin + '"/>' +
      '<circle cx="63.6" cy="47.5" r="2.5" fill="' + skin + '"/>' +
      hairFront +
      '<path d="M42.6,40.6 H47.6 M52.4,40.6 H57.4" stroke="' + hairC + '" stroke-width="1.9" stroke-linecap="round"/>' +
      '<circle cx="45.2" cy="45.2" r="1.75" fill="#20242E"/>' +
      '<circle cx="54.8" cy="45.2" r="1.75" fill="#20242E"/>' +
      '<path d="M49.2,47.5 C49.4,49.4 49.8,50.4 50.6,51.2" fill="none" stroke="#00000033" stroke-width="1.3" stroke-linecap="round"/>' +
      mouth +
      beardSvg +
      glassesSvg +
      earR +
      '</svg>';
  };
})();
