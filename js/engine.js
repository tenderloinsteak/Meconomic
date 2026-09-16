'use strict';
/* MECONOMIC — 게임 엔진 v3
 * 엔딩 도감 · 업적 · 사운드 · 햅틱 · 경영 일지 · 튜토리얼 · 덱 로테이션
 * 구역: 명성·업그레이드 | 사운드 | 기록 | 상태 | 드로우 | 판정 | 결정처리
 *       렌더 | 오버레이 | 업그레이드 본부 | 튜토리얼 | 저장 | 초기화 */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;

  const METERS = [
    { k: 'cash', name: '현금', cls: 'cash',
      icon: '<svg viewBox="0 0 24 24"><rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.8"/></svg>' },
    { k: 'growth', name: '성장률', cls: 'growth',
      icon: '<svg viewBox="0 0 24 24"><path d="M3 17l5.5-5.5 4 4L21 7"/><path d="M15.5 7H21v5.5"/></svg>' },
    { k: 'share', name: '점유율', cls: 'share',
      icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 3v9l6.4 4.2"/></svg>' },
    { k: 'risk', name: '리스크', cls: 'risk',
      icon: '<svg viewBox="0 0 24 24"><path d="M12 3l7.5 2.8V12c0 4.6-3.2 7.6-7.5 9-4.3-1.4-7.5-4.4-7.5-9V5.8L12 3z"/><line x1="12" y1="9.5" x2="12" y2="13.5"/><line x1="12" y1="16.2" x2="12" y2="16.3"/></svg>' }
  ];

  const START = { cash: 52, growth: 48, share: 44, risk: 32 };
  const COOLDOWN = 12;
  const WARN_ZONE = 18;
  const BIAS_START = 4;

  const SKELETON =
    '<span class="corner cL"></span><span class="corner cR"></span><i class="accent"></i>' +
    '<div class="tag-row"><span class="tag d-macro t-domain"></span><span class="tag kind t-kind"></span></div>' +
    '<div class="actor-row"><span class="avatar av-macro t-avatar"></span><span class="t-actor"></span></div>' +
    '<h2 class="t-title"></h2><p class="c-text"></p><div class="swipe-hint">← 밀어서 결정 →</div>';

  let S = null;
  let cards = [];
  let busy = false;
  let overlayOpen = false;
  let drag = null;
  let dragEl = null;
  let pendingEnd = null;

  let runActive = false;
  let meterBar, clock, chips, overlay, panel, toastEl, stack, tierChip, bannerEl, coach, sndBtn;
  let lblLeft, lblRight, dragPreview;

  const clamp = v => Math.min(100, Math.max(0, v));

  /* 시드 가능 난수 — 데일리 도전용 */
  let RNGF = Math.random;
  function srand(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function todayKey() {
    const d = new Date();
    return '' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  }
  const ri = (a, b) => Math.round(a + RNGF() * (b - a));
  const byId = id => root.MECO.cards.find(x => x.id === id);
  const meterName = k => (METERS.find(m => m.k === k) || {}).name || k;
  const END = () => root.MECO.ENDINGS;

  /* ================= 명성 · 업그레이드 ================= */
  const SKILLS = () => root.MECO.SKILLS;
  const LEGACY = () => root.MECO.LEGACY;
  function hasSk(id) { return loadLS('meco_skills', []).indexOf(id) >= 0; }
  function getFame() { return loadLS('meco_fame', 0); }
  function addFame(n) {
    const v = Math.max(0, Math.round(n * (hasSk('sk_network') ? 1.25 : 1)));
    if (!v) return;
    saveLS('meco_fame', getFame() + v);
    saveLS('meco_ftotal', loadLS('meco_ftotal', 0) + v);
  }
  function getEquity() { return loadLS('meco_equity', 0); }
  function addEquity(n) {
    const v = Math.max(0, Math.round(n));
    if (!v) return;
    saveLS('meco_equity', getEquity() + v);
    saveLS('meco_eqlt', loadLS('meco_eqlt', 0) + v);
  }
  function hasLeg(id) { return loadLS('meco_leg', []).indexOf(id) >= 0; }
  function getDiff() {
    const d = loadLS('meco_diff', 'normal');
    return d === 'easy' || d === 'hard' ? d : 'normal';
  }
  function reorgCd() { return hasLeg('lg_ins') ? 28 : REORG_COOLDOWN; }

  function avgDev() {
    return (Math.abs(S.meters.cash - 50) + Math.abs(S.meters.growth - 50) +
      Math.abs(S.meters.share - 50) + Math.abs(S.meters.risk - 50)) / 4;
  }
  function loadLS(k, d) {
    try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
  }
  function saveLS(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ================= 사운드 (WebAudio 합성) ================= */
  const SND = {
    on: loadLS('meco_sound', true),
    ctx: null,
    ensure() {
      if (!this.ctx) {
        try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    },
    tone(f, d, type, g, delay, slide) {
      if (!this.on) return;
      this.ensure();
      if (!this.ctx) return;
      try {
        const t = this.ctx.currentTime + (delay || 0);
        const o = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(f, t);
        if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(g || 0.06, t + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(gain).connect(this.ctx.destination);
        o.start(t);
        o.stop(t + d + 0.03);
      } catch (e) {}
    },
    swipe() { this.tone(240, .09, 'triangle', .05, 0, -140); },
    select() { this.tone(540, .07, 'sine', .05); this.tone(810, .1, 'sine', .04, .06); },
    warn() { this.tone(150, .22, 'square', .05); this.tone(120, .26, 'square', .04, .16); },
    bias() { this.tone(210, .2, 'sawtooth', .05, 0, 170); },
    tier() { [392, 494, 587, 784].forEach((f, i) => this.tone(f, .13, 'sine', .055, i * .075)); },
    death() { [330, 262, 196].forEach((f, i) => this.tone(f, .24, 'sine', .07, i * .15, -40)); this.tone(70, .9, 'sine', .08, .1); },
    story() { [440, 554, 659].forEach((f, i) => this.tone(f, .15, 'sine', .05, i * .09)); },
    win() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, .17, 'triangle', .06, i * .11)); },
    ach() { this.tone(660, .09, 'sine', .06); this.tone(990, .15, 'sine', .05, .08); },
    click() { this.tone(600, .04, 'sine', .035); }
  };
  function play(name) { if (SND.on && SND[name]) SND[name](); }

  let musicTension = false;
  const BGM = {
    on: loadLS('meco_bgm', true),
    timer: 0, master: null,
    chords: [
      [110, 130.8, 164.8], [87.3, 110, 130.8],
      [98, 123.5, 146.8], [82.4, 98, 123.5]
    ],
    step: 0
  };
  function startBgm() {
    if (!BGM.on || !SND.on || SND.ctx === null && !window.AudioContext) return;
    SND.ensure();
    if (!SND.ctx || BGM.timer) return;
    const ctx = SND.ctx;
    const master = ctx.createGain();
    master.gain.value = 0.05;
    master.connect(ctx.destination);
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 850;
    filt.connect(master);
    const DARK = [
      [103.8, 123.5, 155.6], [92.5, 110, 138.6],
      [87.3, 110, 130.8], [77.8, 98, 116.5]
    ];
    const chord = () => {
      const set = musicTension ? DARK : BGM.chords;
      const c = set[BGM.step % set.length];
      BGM.step++;
      c.forEach((f, i) => {
        try {
          const o = ctx.createOscillator();
          o.type = i === 2 ? 'triangle' : 'sine';
          o.frequency.value = f / 2;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, ctx.currentTime);
          g.gain.exponentialRampToValueAtTime(0.5, ctx.currentTime + 1.4);
          g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 4.6);
          o.connect(g).connect(filt);
          o.start();
          o.stop(ctx.currentTime + 4.8);
        } catch (e) {}
      });
    };
    chord();
    BGM.timer = setInterval(chord, 4300);
    BGM.master = master;
  }
  function stopBgm() {
    if (BGM.timer) { clearInterval(BGM.timer); BGM.timer = 0; }
    if (BGM.master) { try { BGM.master.disconnect(); } catch (e) {} BGM.master = null; }
  }

  let hapOn = loadLS('meco_hap', true);
  function buzz(p) {
    if (!hapOn) return;
    try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {}
  }

  /* ================= 기록 ================= */
  function recordEnd(key) {
    const list = loadLS('meco_endings', []);
    if (list.indexOf(key) < 0) {
      list.push(key); saveLS('meco_endings', list); addFame(10);
      const e = END()[key];
      if (e && e.type !== 'fall') addEquity(30);
    }
  }
  function recordAch(id) {
    const list = loadLS('meco_ach', []);
    if (list.indexOf(id) >= 0) return false;
    list.push(id);
    saveLS('meco_ach', list);
    const a = root.MECO.ACHIEVEMENTS.find(x => x.id === id);
    if (a) { toast('업적 해금 · ' + a.t); play('ach'); buzz(50); addFame(10); addEquity(2); }
    return true;
  }
  function checkAchievements() {
    if (!S) return;
    const got = loadLS('meco_ach', []);
    const endingsAll = loadLS('meco_endings', []);
    const falls = endingsAll.filter(k => root.MECO.FALL_KEYS.indexOf(k) >= 0);
    const storiesAll = endingsAll.filter(k => END()[k] && END()[k].type !== 'fall');
    const term = S.quarter - S.termStart;
    const qt = loadLS('meco_qtotal', 0);

    const cond = {
      ach_year: term >= 8,
      ach_daily: loadLS('meco_dlast', '') === todayKey(),
      ach_story3: storiesAll.length >= 3,
      ach_listed: !!S.flags.listed,
      ach_firstfall: falls.length >= 1,
      ach_qc1: loadLS('meco_qcrisis', 0) >= 1,
      ach_sme: S.tier >= 2,
      ach_term30: term >= 30,
      ach_grade_s: loadLS('meco_scount', 0) >= 1,
      ach_stories6: storiesAll.length >= 6,
      ach_skiller: loadLS('meco_skills', []).length >= 3,
      ach_pure: term >= 20 && !S.biasEver,
      ach_tier3: S.tier >= 3,
      ach_bigcorp: S.tier >= 4,
      ach_dynasty: S.gen >= 5,
      ach_crisis10: loadLS('meco_qcrisis', 0) >= 10,
      ach_recover: loadLS('meco_recdone', 0) > 0,
      ach_reorg: loadLS('meco_reorgdone', 0) > 0,
      ach_stories_all: storiesAll.length >= 9,
      ach_decade: qt >= 40,
      ach_fame200: loadLS('meco_ftotal', 0) >= 200,
      ach_worldclass: !!S.won || endingsAll.indexOf('win_worldclass') >= 0,
      ach_century: qt >= 100,
      ach_all8: falls.length >= root.MECO.FALL_KEYS.length,
      ach_rich: loadLS('meco_ftotal', 0) >= 500,
      ach_meta: got.length >= 15
    };

    root.MECO.ACHIEVEMENTS.forEach(a => {
      if (cond[a.id] && (!a.pre || a.pre.every(p => got.indexOf(p) >= 0))) recordAch(a.id);
    });

  }

  /* ================= 상태 ================= */
  function newState() {
    return {
      meters: Object.assign({}, START),
      quarter: 1,
      gen: 1,
      tier: 1,
      flags: {},
      onceUsed: {},
      recent: [],
      domains: [],
      chainNext: null,
      sinceReport: 0,
      termStart: 1,
      won: false,
      daily: false,
      reorgUsed: 0,
      lastReorgQ: -999,
      biasSide: null,
      biasCount: 0,
      biasEver: false,
      sinceChain: 0,
      log: [],
      runCrises: 0,
      gradeStreak: 0,
      newSeen: 0
    };
  }

  /* ================= 드로우 ================= */
  function resolveFx(fx) {
    const out = {};
    for (const k in fx) {
      const v = fx[k];
      out[k] = Array.isArray(v) ? ri(v[0], v[1]) : v;
    }
    return out;
  }

  function eligible(card) {
    if (card.once && S.onceUsed[card.id]) return false;
    if (card.follow) return false;
    if (card.tiers && card.tiers.indexOf(S.tier) < 0) return false;
    if (card.u && loadLS('meco_qtotal', 0) < card.u.q) return false;
    if (S.recent.indexOf(card.id) >= 0) return false;
    if (card.cond && !card.cond(S)) return false;
    return true;
  }

  function saveRun() {
    if (!S || S.daily) return;
    try {
      saveLS('meco_save', {
        v: 2,
        S: JSON.parse(JSON.stringify(S)),
        deck: cards.map(x => x.card.id)
      });
    } catch (e) {}
  }
  function clearRunSave() { try { localStorage.removeItem('meco_save'); } catch (e) {} }

  function markSeen() {
    const cd = current().card;
    if (!cd || overlayOpen) return;
    const seen = loadLS('meco_seen', []);
    if (seen.indexOf(cd.id) >= 0) return;
    seen.push(cd.id);
    saveLS('meco_seen', seen);
    S.newSeen++;
    if (cd.u) {
      toast('새 사건 해금 · ' + cd.title);
      play('story');
      buzz(30);
    }
  }

  function weightOf(card) {
    let w = card.weight != null ? card.weight : (card.kind === 'chain' ? 30 : 10);
    const last = S.domains[S.domains.length - 1];
    const prev = S.domains[S.domains.length - 2];
    if (last === card.domain && prev === card.domain) w *= 0.35;
    else if (last === card.domain) w *= 0.75;
    if (card.kind === 'chain') {
      let coef = hasSk('sk_story') ? 0.55 : 0.35;
      let cap = hasSk('sk_story') ? 3.4 : 2.8;
      if (hasLeg('lg_pity')) { coef += 0.15; cap += 0.8; }
      w *= 1 + Math.min((S.sinceChain || 0) * coef, cap);
    }
    return w;
  }

  function notePicked(card) {
    if (card.kind === 'chain') S.sinceChain = 0;
    else S.sinceChain = (S.sinceChain || 0) + 1;
    return card;
  }

  function pick() {
    if (S.chainNext) {
      const id = S.chainNext;
      S.chainNext = null;
      return notePicked(byId(id));
    }
    if (S.sinceReport >= 4) {
      S.sinceReport = 0;
      return notePicked(earningsCard());
    }
    let pool = root.MECO.cards.filter(eligible);
    if (!pool.length) { S.recent = []; pool = root.MECO.cards.filter(eligible); }
    if (!pool.length) pool = root.MECO.cards.filter(x => !(x.once && S.onceUsed[x.id]));
    if (!pool.length) pool = root.MECO.cards.slice();
    const weights = pool.map(weightOf);
    const total = weights.reduce((a, b) => a + b, 0);
    let r = RNGF() * total;
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) return notePicked(pool[i]);
    }
    return notePicked(pool[pool.length - 1]);
  }

  function earningsCard() {
    const dev = Math.max(0, avgDev() - (hasLeg('lg_earn') ? 3 : 0));
    const DIF = getDiff();
    const gi = dev < 14 ? 0 : dev < 22 ? 1 : dev < 30 ? 2 : dev < 38 ? 3 : 4;
    const grades = ['S', 'A', 'B', 'C', 'D'];
    const comments = [
      '완벽에 가까운 분기입니다. 애널리스트들이 절찬하고 있습니다.',
      '탄탄한 실적입니다. 시장의 신뢰가 두텁습니다.',
      '무난한 분기입니다. 다만 안심은 금물입니다.',
      '흔들리는 재무제표입니다. 어딘가 반듯하지 않습니다.',
      '결산이라 부르기 민망한 숫자들입니다.'
    ];
    let warn = '';
    for (const key of ['cash', 'growth', 'share', 'risk']) {
      if (S.meters[key] <= WARN_ZONE || S.meters[key] >= 100 - WARN_ZONE) {
        warn += ' 특히 ' + meterName(key) + ' 지표가 위험 구역입니다.';
        break;
      }
    }

    const FLOW = gi === 0 ? 5 : gi === 1 ? 3 : gi === 2 ? 1 : gi === 4 ? -3 : 0;
    const flow = {};
    if (FLOW !== 0 && !(S.meters.cash >= 70 && FLOW > 0)) flow.cash = FLOW;

    const stab = {};
    let pullAbs = 0;
    const THR = DIF === 'easy' ? 24 : DIF === 'hard' ? 14 : 18;
    for (const key of ['cash', 'growth', 'share', 'risk']) {
      const dev = S.meters[key] - 50;
      const d = Math.abs(dev) > THR ? -Math.sign(dev) * Math.max(1, Math.round(Math.abs(dev) * 0.1)) : 0;
      if (d !== 0) { stab[key] = d; pullAbs += Math.abs(d); }
    }
    if (pullAbs) {
      warn += ' 조직이 균형을 찾지만, 그 반동도 함께 옵니다.';
      stab.risk = (stab.risk || 0) + Math.max(1, Math.round(pullAbs * 0.25));
    }
    const taxN = S.quarter >= 40 ? Math.min(3, 1 + Math.floor((S.quarter - 40) / 80)) : 0;
    if (taxN) {
      warn += ' 규모는 곧 관리 난이도입니다.';
      for (let i = 0; i < taxN; i++) {
        let mag = Math.min(2 + Math.floor(S.quarter / 100), 7);
        if (hasLeg('lg_tax')) mag = Math.max(1, Math.round(mag * 0.7));
        mag = Math.max(1, Math.round(mag * (DIF === 'easy' ? 0.5 : DIF === 'hard' ? 1.3 : 1)));
        const k = ['cash', 'growth', 'share', 'risk'][Math.floor(RNGF() * 4)];
        const dir = RNGF() < 0.5 ? -1 : 1;
        stab[k] = (stab[k] || 0) + dir * mag;
      }
    }
    const mergeFx = base => {
      const out = Object.assign({}, base);
      for (const k in flow) out[k] = (out[k] || 0) + flow[k];
      for (const k in stab) out[k] = (out[k] || 0) + stab[k];
      for (const k in out) if (!out[k]) delete out[k];
      return out;
    };

    return {
      id: 'earnings',
      domain: 'system',
      kind: 'system',
      actor: 'CFO',
      _gi: gi,
      title: grades[gi] + ' 등급 결산 보고',
      text: comments[gi] + warn,
      report: '',
      left: { label: '주주 설명회 열기', fx: mergeFx(gi <= 2 ? { share: 2 } : { share: -2 }) },
      _report: '현금 ' + Math.round(S.meters.cash) + ' · 성장률 ' + Math.round(S.meters.growth) + ' · 점유율 ' + Math.round(S.meters.share) + ' · 리스크 ' + Math.round(S.meters.risk),
      right: { label: '조용히 넘어가기', fx: mergeFx({}) }
    };
  }

  /* ================= 판정 ================= */
  function checkWin() {
    if (!S.flags.listed || S.won || S.quarter < 16) return false;
    const m = S.meters;
    return [m.cash, m.growth, m.share, m.risk].every(v => v >= 30 && v <= 80);
  }

  function checkDeath() {
    for (const m of METERS) {
      const v = S.meters[m.k];
      if (v <= 0) return m.k + '_low';
      if (v >= 100) return m.k + '_high';
    }
    return null;
  }

  /* ================= 결정 처리 ================= */
  let pendT1 = 0, pendT2 = 0;
  function cancelPending() {
    clearTimeout(pendT1);
    clearTimeout(pendT2);
  }
  function commit(side) {
    if (!runActive) { toast('먼저 경영을 시작하세요'); return; }
    if (busy || overlayOpen || !current()) return;
    busy = true;
    hidePreview();
    play('swipe');
    const fe = current().el;
    fe.classList.remove('fly-left', 'fly-right');
    void fe.offsetWidth;
    fe.classList.add(side === 'left' ? 'fly-left' : 'fly-right');
    pendT1 = setTimeout(() => mutate(side), 150);
    pendT2 = setTimeout(() => settle(), 620);
  }

  function mutate(side) {
    const card = current().card;
    const opt = card[side];
    const fx = resolveFx(opt.fx || {});

    if (side === S.biasSide) S.biasCount++;
    else { S.biasSide = side; S.biasCount = 1; }
    let bias = null;
    const baseBias = ({ easy: 7, normal: BIAS_START, hard: 3 })[getDiff()];
    const biasAt = hasSk('sk_stabil') ? Math.max(6, baseBias === 3 ? 5 : baseBias) : baseBias;
    if (S.biasCount >= biasAt) {
      const p = S.biasCount - (biasAt - 1);
      let tk = 'cash';
      let bd = 101;
      for (const m of METERS) {
        const v = S.meters[m.k];
        const d = Math.min(v, 100 - v);
        if (d < bd) { bd = d; tk = m.k; }
      }
      const dv = (S.meters[tk] < 50 ? -1 : 1) * p;
      S.meters[tk] = clamp(S.meters[tk] + dv);
      bias = { k: tk, v: dv };
      S.biasEver = true;
      play('bias');
      buzz(60);
      if (!S.flags._biasWarn) {
        S.flags._biasWarn = true;
        toast('시장이 당신의 경향성을 주목합니다');
      }
    } else {
      play('select');
    }

    for (const k in fx) S.meters[k] = clamp(S.meters[k] + fx[k]);
    (opt.flags || []).forEach(f => {
      if (f === 'listed' && !S.flags.listed) S.flags.listedQ = S.quarter;
      S.flags[f] = true;
    });
    if (opt.next) S.chainNext = opt.next;
    if (card.once) S.onceUsed[card.id] = true;
    S.recent.push(card.id);
    if (S.recent.length > COOLDOWN) S.recent.shift();
    S.domains.push(card.domain);
    if (S.domains.length > 2) S.domains.shift();

    if (opt.end && (!opt.endIf || opt.endIf(S))) pendingEnd = opt.end;
    let crisisBonus = null;
    if (card.kind === 'crisis') {
      S.runCrises++;
      addFame(5);
      addEquity(2);
      saveLS('meco_qcrisis', loadLS('meco_qcrisis', 0) + 1);
      crisisBonus = '위기 관리 +5 명성 · +2 지분';
    }

    S.quarter++;
    S.sinceReport++;
    saveLS('meco_qtotal', loadLS('meco_qtotal', 0) + 1);
    addFame(1);
    S.log.unshift({ q: S.quarter - 1, t: card.title, s: side === 'left' ? '◀ ' + opt.label : opt.label + ' ▶' });
    if (S.log.length > 40) S.log.pop();

    const totalQ = S.quarter - 1;
    if (totalQ >= 100 && loadLS('meco_endings', []).indexOf('st_legend') < 0 && !pendingEnd) pendingEnd = 'st_legend';
    else if (totalQ >= 40 && loadLS('meco_endings', []).indexOf('st_decade') < 0 && !pendingEnd) pendingEnd = 'st_decade';

    checkPromotion();
    saveBestLive();
    showChips(fx, bias, crisisBonus);
    updateMeters();
    updateClock();
    updateTierChip();
    if (avgDev() > 34) { play('warn'); buzz(35); }
    checkAchievements();
  }

  function settle() {
    const deathKey = checkDeath();
    if (pendingEnd) {
      const id = pendingEnd;
      pendingEnd = null;
      const e = END()[id];
      recordEnd(id);
      checkAchievements();
      if (e.type !== 'fall' && deathKey) {
        recordEnd(deathKey);
        play('death');
        buzz([90, 60, 130]);
        showDeath(deathKey);
        return;
      }
      if (e.type === 'fall') {
        play('death');
        buzz([90, 60, 130]);
        showFallPanel(id);
        return;
      }
      rotateDeck();
      busy = false;
      play(e.type === 'win' ? 'win' : 'story');
      buzz([25, 45, 25]);
      showStoryPanel(id);
      return;
    }
    if (deathKey) {
      recordEnd(deathKey);
      checkAchievements();
      play('death');
      buzz([90, 60, 130]);
      showDeath(deathKey);
      return;
    }
    if (current().card.kind === 'system' && checkWin()) {
      S.won = true;
      recordEnd('win_worldclass');
      checkAchievements();
      play('win');
      buzz([20, 40, 20, 40, 80]);
      rotateDeck();
      showEnding();
      return;
    }
    if (current().card.kind === 'system' && current().card._gi != null) {
      if (current().card._gi === 0) { addEquity(5); saveLS('meco_scount', loadLS('meco_scount', 0) + 1); }
      else if (current().card._gi === 1) { addEquity(3); }
      if (current().card._gi <= 1) {
        S.gradeStreak++;
        if (S.gradeStreak >= 2) {
          const m = Math.min(4 + S.gradeStreak * 2, 20);
          addFame(m);
          toast('실적 콤보 ×' + S.gradeStreak + ' · 명성 +' + m);
          play('ach');
        } else {
          toast('우수 실적 흐름 유지 중');
        }
      } else {
        S.gradeStreak = 0;
      }
    }
    rotateDeck();
    busy = false;
  }

  function rotateDeck() {
    const old = cards.shift();
    setPose(old.el, 'pos-deep', true);
    renderInto(old.el, pick());
    cards.push(old);
    setPose(current().el, 'pos-front', true);
    setPose(cards[1].el, 'pos-mid', true);
    clearFly(old.el);
    updateBtns();
    markSeen();
    saveRun();
  }

  function current() { return cards[0]; }

  function checkPromotion() {
    const T = root.MECO.TIERS;
    let nt = 1;
    for (let i = 0; i < T.length; i++) if (S.quarter >= T[i].at) nt = i + 1;
    if (nt > S.tier && avgDev() <= 36) {
      S.tier = nt;
      addFame(15);
      addEquity(25);
      if (S.flags._downsized) { saveLS('meco_recdone', 1); S.flags._downsized = false; }
      showBanner(T[nt - 1].name + '(으)로 성장했습니다', nt - 1);
      play('tier');
      buzz([30, 50, 30]);
      if (root.MECO.sky && root.MECO.sky.setTier) root.MECO.sky.setTier(nt);
    }
  }

  /* ================= 렌더 ================= */
  function mkCard() {
    const el = document.createElement('article');
    el.className = 'card pos-deep';
    el.innerHTML = SKELETON;
    return el;
  }

  function renderInto(el, card) {
    const D = root.MECO.DOMAINS[card.domain] || { name: card.domain, kindLabel: '' };
    el.dataset.domain = card.domain;
    el.querySelector('.t-domain').textContent = D.name;
    el.querySelector('.t-domain').className = 'tag d-' + card.domain + ' t-domain';
    el.querySelector('.t-kind').textContent = D.kindLabel;
    const av = el.querySelector('.t-avatar');
    av.className = 'avatar av-' + card.domain + ' t-avatar';
    if (root.MECO.portrait) {
      try {
        av.innerHTML = root.MECO.portrait(card.actor || '경영인', card.domain);
      } catch (err) {
        av.textContent = (card.actor || '?').charAt(0);
      }
    } else {
      av.textContent = (card.actor || '?').charAt(0);
    }
    el.querySelector('.t-actor').textContent = card.actor || '';
    el.querySelector('.t-title').textContent = card.title;
    el.querySelector('.c-text').textContent = card.text + (card._report ? '\n\n〔 ' + card._report + ' 〕' : '');
    el.querySelector('.corner.cL').textContent = card.left.label;
    el.querySelector('.corner.cR').textContent = card.right.label;
  }

  function setPose(el, pose, instant) {
    const apply = () => {
      el.classList.remove('pos-front', 'pos-mid', 'pos-deep');
      el.classList.add(pose);
    };
    if (instant) {
      el.classList.add('no-anim');
      apply();
      void el.offsetWidth;
      requestAnimationFrame(() => el.classList.remove('no-anim'));
    } else apply();
  }

  function clearFly(el) {
    el.classList.remove('fly-left', 'fly-right', 'dragging');
    el.style.transform = '';
    const l = el.querySelector('.corner.cL');
    const r = el.querySelector('.corner.cR');
    if (l) l.style.opacity = 0;
    if (r) r.style.opacity = 0;
  }

  function dealAllFromIds(ids) {
    stack.innerHTML = '';
    cards = [];
    ids.forEach(id => {
      const el = mkCard();
      let card = null;
      if (id === 'earnings') card = earningsCard();
      else card = byId(id) || pick();
      renderInto(el, card);
      cards.push({ el, card });
      stack.appendChild(el);
    });
    setPose(cards[0].el, 'pos-front', true);
    setPose(cards[1].el, 'pos-mid', true);
    setPose(cards[2].el, 'pos-deep', true);
    updateBtns();
    stack.classList.remove('deal');
    void stack.offsetWidth;
    stack.classList.add('deal');
  }

  function resumeRun(d) {
    if (!d || !d.S || !Array.isArray(d.deck) || d.deck.length !== 3) {
      toast('저장 정보가 손상되어 복구할 수 없습니다');
      return;
    }
    cancelPending();
    hidePreview();
    S = Object.assign(newState(), d.S);
    S.daily = false;
    RNGF = Math.random;
    busy = false;
    runActive = true;
    dealAllFromIds(d.deck);
    startBgm();
    updateMeters();
    updateClock();
    updateTierChip();
    toast('경영 복귀 · ' + Math.floor((S.quarter - 1) / 4) + '년차');
  }

  function dealAll() {
    stack.innerHTML = '';
    cards = [];
    for (let i = 0; i < 3; i++) {
      const el = mkCard();
      const card = pick();
      renderInto(el, card);
      cards.push({ el, card });
      stack.appendChild(el);
    }
    setPose(cards[0].el, 'pos-front', true);
    setPose(cards[1].el, 'pos-mid', true);
    setPose(cards[2].el, 'pos-deep', true);
    updateBtns();
    markSeen();
  }

  function updateBtns() {
    const c = current().card;
    lblLeft.textContent = c.left.label;
    lblRight.textContent = c.right.label;
  }

  function bindDrag() {
    const down = e => {
      if (busy || overlayOpen || e.target.closest('.card') !== current().el) return;
      drag = { id: e.pointerId, x0: e.clientX, dx: 0, lx: e.clientX, lt: performance.now(), vx: 0 };
      dragEl = current().el;
      dragEl.classList.add('dragging');
      try { dragEl.setPointerCapture(e.pointerId); } catch (err) {}
    };
    const move = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const now = performance.now();
      const dt = Math.max(now - drag.lt, 1);
      drag.vx = (e.clientX - drag.lx) / dt;
      drag.lx = e.clientX;
      drag.lt = now;
      drag.dx = e.clientX - drag.x0;
      dragEl.style.transform = 'translateX(' + drag.dx + 'px) rotate(' + (drag.dx * 0.05).toFixed(2) + 'deg) scale(1.03)';
      const a = Math.min(Math.abs(drag.dx) / 70, 1);
      dragEl.querySelector('.corner.cL').style.opacity = drag.dx < 0 ? a : 0;
      dragEl.querySelector('.corner.cR').style.opacity = drag.dx > 0 ? a : 0;
      updatePreview(drag.dx);
    };
    const up = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = drag.dx;
      const vx = drag.vx;
      drag = null;
      hidePreview();
      const flick = Math.abs(vx) > 0.55 && Math.abs(dx) > 36;
      if (Math.abs(dx) > 90 || flick) {
        dragEl.classList.remove('dragging');
        commit(dx < 0 ? 'left' : 'right');
      } else {
        dragEl.classList.remove('dragging');
        dragEl.style.transform = '';
        dragEl.querySelector('.corner.cL').style.opacity = 0;
        dragEl.querySelector('.corner.cR').style.opacity = 0;
      }
    };
    stack.addEventListener('pointerdown', down);
    stack.addEventListener('pointermove', move);
    stack.addEventListener('pointerup', up);
    stack.addEventListener('pointercancel', () => {
      if (drag) { drag = null; if (dragEl) { clearFly(dragEl); dragEl = null; } }
      hidePreview();
    });
  }

  function hidePreview() {
    dragPreview.classList.remove('show', 'to-left', 'to-right');
    dragPreview.style.opacity = '0';
  }

  function updatePreview(dx) {
    if (!current() || Math.abs(dx) < 18) { hidePreview(); return; }
    const side = dx < 0 ? 'left' : 'right';
    const opt = current().card[side];
    const fx = opt.fx || {};
    const showNum = hasSk('sk_forecast');
    const order = ['cash', 'growth', 'share', 'risk'];
    let chips = '';
    for (const k of order) {
      const raw = fx[k];
      if (!raw) continue;
      const v = Array.isArray(raw) ? Math.round((raw[0] + raw[1]) / 2) : raw;
      chips += '<span class="dp-chip c-' + k + '">' + meterName(k) +
        ' <b>' + (v > 0 ? '▲' : '▼') + (showNum ? Math.abs(v) : '') + '</b></span>';
    }
    if (!chips) chips = '<span class="dp-chip">미미한 영향</span>';
    dragPreview.innerHTML =
      '<em>' + (side === 'left' ? '◀' : '') + ' ' + opt.label + (side === 'right' ? ' ▶' : '') + '</em>' +
      '<div class="dp-row">' + chips + '</div>';
    dragPreview.classList.add('show');
    dragPreview.style.opacity = '1';
    dragPreview.classList.toggle('to-left', side === 'left');
    dragPreview.classList.toggle('to-right', side === 'right');
  }

  function buildMeterBar() {
    meterBar.innerHTML = '';
    METERS.forEach(m => {
      const div = document.createElement('div');
      div.className = 'meter ' + m.cls;
      div.title = m.name;
      div.innerHTML =
        '<span class="m-icon">' + m.icon + '</span>' +
        '<span class="m-name">' + m.name + '</span>' +
        '<span class="m-track"><i class="mid"></i><b class="dot"></b></span>' +
        '<b class="m-val"></b>';
      meterBar.appendChild(div);
    });
  }

  function updateMeters() {
    let anyWarn = false;
    const nodes = meterBar.querySelectorAll('.meter');
    const exact = hasSk('sk_exact');
    const approx = hasSk('sk_ledger');
    METERS.forEach((m, i) => {
      const v = S.meters[m.k];
      const node = nodes[i];
      node.querySelector('.dot').style.left = v + '%';
      const val = node.querySelector('.m-val');
      const txt = exact ? String(Math.round(v)) : approx ? '≈' + Math.round(v / 10) * 10 : '';
      val.textContent = txt;
      val.classList.toggle('show', !!txt);
      const warnNow = v <= WARN_ZONE || v >= 100 - WARN_ZONE;
      if (warnNow && hasSk('sk_alert') && !S._warned) S._warned = {};
      if (warnNow && hasSk('sk_alert') && !S._warned[m.k]) {
        S._warned[m.k] = true;
        toast('경고 · ' + m.name + ' 위험 구역 진입');
        play('warn');
        buzz(40);
      }
      if (!warnNow && S._warned) delete S._warned[m.k];
      node.classList.toggle('warn', warnNow);
      if (warnNow) anyWarn = true;
    });
    musicTension = anyWarn;
  }

  function updateClock() {
    const year = Math.floor((S.quarter - 1) / 4) + 1;
    const q = ((S.quarter - 1) % 4) + 1;
    clock.textContent = year + '년 · Q' + q;
  }

  function updateTierChip() {
    const T = root.MECO.TIERS[S.tier - 1] || root.MECO.TIERS[0];
    tierChip.textContent = T.name;
    tierChip.dataset.tier = String(S.tier - 1);
  }

  function showChips(fx, bias, extra) {
    let i = 0;
    const emit = (cls, txt) => {
      const chip = document.createElement('div');
      chip.className = cls;
      chip.textContent = txt;
      chip.style.marginTop = (i * 34) + 'px';
      chip.style.setProperty('--tl', ((Math.random() * 5 - 2.5).toFixed(1)) + 'deg');
      chips.appendChild(chip);
      setTimeout(() => chip.remove(), 1350);
      i++;
    };
    for (const k in fx) {
      const v = fx[k];
      if (!v) continue;
      emit('chip c-' + k + ' ' + (v > 0 ? 'pos' : 'neg'), (v > 0 ? '+' : '') + v + ' ' + meterName(k));
    }
    if (bias && bias.v) emit('chip c-bias neg', '편향 ' + (bias.v > 0 ? '+' : '') + bias.v);
    if (extra) emit('chip c-gold pos', extra);
  }

  const toastQ = [];
  let toastBusy = false;
  function toast(msg) {
    if (toastQ.length > 4) return;
    toastQ.push(msg);
    pumpToast();
  }
  function pumpToast() {
    if (toastBusy || !toastQ.length) return;
    toastBusy = true;
    toastEl.textContent = toastQ.shift();
    toastEl.classList.add('show');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(() => {
      toastEl.classList.remove('show');
      setTimeout(() => { toastBusy = false; pumpToast(); }, 240);
    }, 1500);
  }

  function showBanner(msg, tierIdx) {
    bannerEl.textContent = msg;
    bannerEl.dataset.tier = String(tierIdx != null ? tierIdx : 0);
    bannerEl.classList.remove('show');
    void bannerEl.offsetWidth;
    bannerEl.classList.add('show');
  }

  function goHome() {
    runActive = false;
    cancelPending();
    hidePreview();
    pendingEnd = null;
    busy = false;
    closePanel();
    finishTutorial();
    RNGF = Math.random;
    S = newState();
    dealAll();
    updateMeters();
    updateClock();
    updateTierChip();
    showIntro();
  }

  /* ================= 오버레이 ================= */
  function openPanel(html) {
    const wasShown = overlay.classList.contains('show');
    panel.innerHTML = html;
    overlay.classList.add('show');
    if (wasShown) {
      panel.classList.remove('swap');
      void panel.offsetWidth;
      panel.classList.add('swap');
    }
    overlayOpen = true;
  }
  function closePanel() {
    overlay.classList.remove('show');
    overlayOpen = false;
  }
  function panelBtn(id, fn) {
    const b = panel.querySelector('#' + id);
    if (b) b.addEventListener('click', () => { play('click'); fn(); });
  }

  function showIntro() {
    const best = loadLS('meco_best', 0);
    openPanel(
      '<h1 class="p-logo">MECONOMIC</h1>' +
      '<p class="p-tag">스와이프로 쓰는 나의 경제 시대</p>' +
      '<div class="p-body"><p>당신은 <b>CEO</b>. 모든 결정은 카드를 좌우로 미는 것에서 시작됩니다.</p>' +
      '<ul class="p-list">' +
      '<li><b>현금 · 성장률 · 점유율 · 리스크</b>, 네 개의 저울이 무너지면 몰락합니다.</li>' +
      '<li>양쪽 극단은 모두 죽음. 균형만이 살길입니다.</li>' +
      '<li>회사는 <b>스타트업에서 대기업으로</b> 자라며, 마주하는 사건도 바뀝니다.</li>' +
      '<li>같은 방향만 밀면 시장이 당신의 <b>편향</b>을 응징합니다.</li>' +
      '</ul></div>' +
      (best > 0 ? '<p class="p-best">최고 기록 · ' + best + '분기 생존</p>' : '') +
      '<div class="p-diff"><span>난이도</span>' +
      [['easy', '관대함'], ['normal', '보통'], ['hard', '치열함']].map(d =>
        '<button class="p-mini dif' + (getDiff() === d[0] ? ' on' : '') + '" data-d="' + d[0] + '">' + d[1] + '</button>'
      ).join('') + '</div>' +
      (loadLS('meco_save', null) ? '<button class="p-btn primary" id="pbResume">이어하기</button>' : '') +
      '<button class="p-btn ' + (loadLS('meco_save', null) ? 'ghost' : 'primary') + '" id="pbStart">새 경영 시작</button>' +
      '<button class="p-btn ghost" id="pbDaily">오늘의 도전</button>' +
      '<button class="p-btn ghost" id="pbHub">업그레이드 본부</button>'
    );
    panelBtn('pbResume', () => {
      const d = loadLS('meco_save', null);
      if (d && d.S && d.deck) { closePanel(); resumeRun(d); }
    });
    panelBtn('pbStart', () => { closePanel(); startRun(); });
    panel.querySelectorAll('.dif').forEach(b => b.addEventListener('click', () => {
      saveLS('meco_diff', b.dataset.d);
      play('click');
      showIntro();
    }));
    panelBtn('pbDaily', () => { closePanel(); startRun(true); });
    panelBtn('pbHub', () => { closePanel(); showHub(); });
  }

  function startRun(daily) {
    cancelPending();
    hidePreview();
    clearRunSave();
    S = newState();
    S.daily = !!daily;
    RNGF = daily ? srand(hashStr(todayKey())) : Math.random;
    bumpStat('ceos', 1);
    if (daily) recordAch('ach_daily');
    if (!daily && hasLeg('lg_start')) {
      ['cash', 'growth', 'share'].forEach(k => { S.meters[k] = Math.min(70, clamp(S.meters[k] + 5)); });
      S.meters.risk = clamp(S.meters.risk - 4);
    }
    if (!daily) {
      const bs = loadLS('meco_boosts', []);
      if (bs.length) {
        let n = 0;
        bs.forEach(id => {
          const b = root.MECO.BOOSTS && root.MECO.BOOSTS.find(x => x.id === id);
          if (!b) return;
          for (const k in b.fx) S.meters[k] = Math.min(70, clamp(S.meters[k] + b.fx[k]));
          n++;
        });
        saveLS('meco_boosts', []);
        if (n) toast('컨설팅 효과 적용 · ' + n + '건');
      }
    }
    busy = false;
    runActive = true;
    dealAll();
    updateMeters();
    updateClock();
    updateTierChip();
    startBgm();
    toast(daily ? '오늘의 도전 시작' : '제 1대 CEO 취임 · ' + root.MECO.TIERS[0].name);
    if (!loadLS('meco_tut', 0)) runTutorial();
  }

  function runSummary() {
    if (!S.runCrises && !S.newSeen) return '';
    return '<div class="p-stats"><span>위기 대응 ' + S.runCrises + '건</span><span>새 사건 ' + S.newSeen + '종</span></div>';
  }

  function yesterdayKey() {
    const d = new Date(Date.now() - 86400000);
    return '' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  }
  function touchDailyStreak() {
    const t = todayKey();
    const last = loadLS('meco_dlast', '');
    let st = loadLS('meco_dstreak', 0);
    if (last !== t) {
      st = last === yesterdayKey() ? st + 1 : 1;
      saveLS('meco_dlast', t);
      saveLS('meco_dstreak', st);
    }
    return st;
  }

  function dailyLine() {
    const k = 'meco_d_' + todayKey();
    const prev = loadLS(k, 0);
    const total = S.quarter - 1;
    if (total > prev) saveLS(k, total);
    const st = touchDailyStreak();
    return '<p class="p-best">오늘의 도전 · 이번 ' + total + '분기 / 최고 ' + Math.max(prev, total) + '분기 · 연속 ' + st + '일</p>';
  }

  function endingHeader(iconType, title) {
    const cls = iconType === 'win' ? 'win' : 'death';
    const svg = iconType === 'win'
      ? '<svg viewBox="0 0 24 24"><path d="M3 20h18"/><path d="M5 20v-8l4 3V8l4 3V4l5 16"/></svg>'
      : '<svg viewBox="0 0 24 24"><path d="M12 3l7.5 2.8V12c0 4.6-3.2 7.6-7.5 9-4.3-1.4-7.5-4.4-7.5-9V5.8L12 3z"/></svg>';
    return '<div class="p-icon ' + cls + '">' + svg + '</div><h2 class="p-title">' + title + '</h2>';
  }

  function termChips() {
    return '<div class="p-stats"><span>제 ' + S.gen + '대 CEO</span><span>누적 ' + (S.quarter - 1) + '분기</span><span>' +
      root.MECO.TIERS[S.tier - 1].name + '</span></div>';
  }

  const COMPANY_FATE = ['cash_low', 'share_low'];
  const REORG_TEXT = {
    cash_low: '회사는 법원에 회생절차를 신청했다. 채권자들과의 긴 협상 끝에 부채가 정리되고, 감당할 수 없던 사업장들이 정리된다. 간판은 남았지만 규모는 한 단계 작아진다.',
    share_low: '시장에서 밀려난 회사는 구조조정에 들어갔다. 인수단은 핵심 사업만 남기고 나머지를 매각했다. 작아진 몸으로, 남은 사람들과 다시 시작한다.'
  };

  const REORG_COOLDOWN = 40;
  const FINAL_TEXT = {
    cash_low: '이번에는 은행이 문을 열어주지 않았다. 회생 요건도 넘기지 못했다. 법정관리 절차에서 회사의 자산은 채권자들에게 분배되고, 간판은 역사 속으로 사라진다.',
    share_low: '마지막 남은 고객마저 떠났다. 인수단은 잔존 가치만 쪼개갔고, 브랜드는 소멸했다. 이 왕조의 이야기는 여기서 끝난다.'
  };

  function canReorg() {
    if (S.daily) return false;
    return S.reorgUsed === 0 || (S.quarter - S.lastReorgQ) >= reorgCd();
  }

  function showFallPanel(key) {
    const e = END()[key];
    const companyFate = COMPANY_FATE.indexOf(key) >= 0;
    const reorg = companyFate && canReorg();
    const title = reorg ? '파산 · 회생절차' : companyFate ? '최종 청산 · ' + e.t : '몰락 · ' + e.t;
    const bodyTxt = reorg ? REORG_TEXT[key] : companyFate ? FINAL_TEXT[key] : e.d;
    const btn = reorg ? '회생절차 신청' : companyFate ? '새 회사 세우기' : '후계자에게 바통 넘기기';
    let note = '';
    if (companyFate && !reorg) {
      note = '<p class="p-best">회생 한도 소진 — 다음 회생까지 ' + Math.max(0, reorgCd() - (S.quarter - S.lastReorgQ)) + '분기 필요</p>';
    } else if (reorg) {
      note = S.reorgUsed > 0
        ? '<p class="p-best">다음 회생은 ' + (S.quarter - S.lastReorgQ >= reorgCd() ? '언제든' : '') + ' 가능 · 이용 후 ' + Math.round(reorgCd() / 4) + '년 대기</p>'
        : '';
    }
    openPanel(
      endingHeader('death', title) +
      '<p class="p-body">' + bodyTxt + '</p>' +
      termChips() +
      runSummary() +
      (S.daily ? dailyLine() : '') +
      note +
      '<button class="p-btn primary" id="pbNext">' + btn + '</button>'
    );
    panelBtn('pbNext', () => {
      if (reorg) succession(true);
      else if (companyFate && S.daily) {
        closePanel();
        cancelPending();
        RNGF = Math.random;
        stopBgm();
        S = newState();
        dealAll();
        updateMeters();
        updateClock();
        updateTierChip();
        showIntro();
      }
      else if (companyFate) { closePanel(); startRun(); }
      else succession(false);
    });
  }

  function showDeath(key) {
    showFallPanel(key);
  }

  function showStoryPanel(key) {
    const e = END()[key];
    openPanel(
      endingHeader('win', '서사 종결 · ' + e.t) +
      '<p class="p-body">' + e.d + '</p>' +
      '<p class="p-best">엔딩 도감에 기록되었습니다</p>' +
      '<button class="p-btn primary" id="pbCont">경영 계속하기</button>'
    );
    panelBtn('pbCont', closePanel);
  }

  function succession(downsize) {
    cancelPending();
    S.gen++;
    bumpStat('ceos', 1);
    if (downsize) {
      S.reorgUsed = (S.reorgUsed || 0) + 1;
      S.lastReorgQ = S.quarter;
    }
    if (downsize && S.tier > 1) {
      S.tier--;
      S.meters = { cash: ri(26, 42), growth: ri(26, 42), share: ri(24, 40), risk: ri(20, 36) };
    } else if (hasSk('sk_heir')) {
      S.meters = { cash: ri(38, 62), growth: ri(38, 62), share: ri(36, 60), risk: ri(26, 44) };
    } else {
      S.meters = { cash: ri(32, 58), growth: ri(32, 58), share: ri(32, 58), risk: ri(22, 42) };
    }
    S.flags = downsize ? { _downsized: true } : {};
    if (downsize) saveLS('meco_reorgdone', 1);
    S.onceUsed = {};
    S.recent = [];
    S.domains = [];
    S.chainNext = null;
    S.sinceReport = 0;
    S.termStart = S.quarter;
    S.biasSide = null;
    S.biasCount = 0;
    S.biasEver = false;
    S.won = false;
    S.gradeStreak = 0;
    S._warned = {};
    closePanel();
    busy = false;
    dealAll();
    updateMeters();
    updateClock();
    updateTierChip();
    toast('제 ' + S.gen + '대 CEO 즉위');
  }

  function showEnding() {
    openPanel(
      endingHeader('win', '월드클래스 엔딩') +
      '<p class="p-body">' + END().win_worldclass.d + '</p>' +
      termChips() +
      runSummary() +
      '<button class="p-btn primary" id="pbKeep">계속 경영하기</button>' +
      '<button class="p-btn ghost" id="pbNew">새 회사 세우기</button>'
    );
    panelBtn('pbKeep', () => { closePanel(); busy = false; });
    panelBtn('pbNew', () => { closePanel(); startRun(); });
  }

  /* ================= 업그레이드 본부 ================= */
  const BOOSTS = () => root.MECO.BOOSTS;

  function showHub() {
    const fame = getFame();
    const owned = loadLS('meco_skills', []);
    const pending = loadLS('meco_boosts', []);
    const branches = [['intel', '정보 · INTEL'], ['ops', '경영 · OPS'], ['grow', '성장 · GROWTH']];
    let body = '';
    for (const pair of branches) {
      body += '<p class="p-sub">' + pair[1] + '</p><div class="skl-branch">';
      SKILLS().filter(s => s.br === pair[0]).forEach(sk => {
        const own = owned.indexOf(sk.id) >= 0;
        const reqOk = !sk.req || owned.indexOf(sk.req) >= 0;
        const can = !own && reqOk && fame >= sk.cost;
        const st = own ? 'owned' : can ? 'avail' : reqOk ? 'poor' : 'locked';
        body += '<div class="node ' + st + '" data-sk="' + sk.id + '">' +
          '<div class="n-head"><b>' + sk.t + '</b>' +
          (own ? '<i class="owned-tag">보유</i>' : '<i class="cost">' + sk.cost + ' 명성</i>') +
          '</div><span class="n-desc">' + sk.d + '</span>' +
          (!own && !reqOk ? '<em class="n-req">선행 · ' + SKILLS().find(x => x.id === sk.req).t + '</em>' : '') +
          '</div>';
      });
      body += '</div>';
    }
    body += '<p class="p-sub">유산 경영 · 지분으로 영구 강화</p><div class="skl-branch">';
    LEGACY().forEach(l => {
      const own = hasLeg(l.id);
      const can = !own && getEquity() >= l.cost;
      body += '<div class="node ' + (own ? 'owned boost-done' : can ? 'avail' : 'poor') + '" data-lg="' + l.id + '">' +
        '<div class="n-head"><b>' + l.t + '</b>' +
        (own ? '<i class="owned-tag">보유</i>' : '<i class="cost">' + l.cost + ' 지분</i>') +
        '</div><span class="n-desc">' + l.d + '</span></div>';
    });
    body += '</div>';
    body += '<p class="p-sub">컨설팅 계약 · 다음 경영 시작에 자동 적용 (일일 도전 제외)</p><div class="skl-branch">';
    BOOSTS().forEach(b => {
      const has = pending.indexOf(b.id) >= 0;
      const can = !has && fame >= b.cost;
      body += '<div class="node ' + (has ? 'owned boost-done' : can ? 'avail' : 'poor') + '" data-bo="' + b.id + '">' +
        '<div class="n-head"><b>' + b.t + '</b>' +
        (has ? '<i class="owned-tag">계약됨</i>' : '<i class="cost">' + b.cost + ' 명성</i>') +
        '</div><span class="n-desc">' + b.d + '</span></div>';
    });
    body += '</div>';
    if (pending.length) {
      body += '<p class="fame-hint" style="margin-top:10px">대기 중 계약 ' + pending.length + '/3건 — 다음 경영 시작 시 자동 반영됩니다</p>';
    }
    openPanel(
      '<button class="p-back" id="pbBack">← 돌아가기</button>' +
      '<h2 class="p-title sm">업그레이드 본부</h2>' +
      '<p class="fame-line">명성 <b>' + fame + '</b><span class="fame-hint">분기+1 · 엔딩+10 · 업적+10</span> · 지분 <b class="eq">' + getEquity() + '</b><span class="fame-hint">승급+25 · 서사 엔딩+30 · S결산+5</span></p>' +
      body
    );
    panelBtn('pbBack', showStats);
    panel.querySelectorAll('.node.avail, .node.poor').forEach(n => {
      n.addEventListener('click', () => {
        if (n.dataset.sk) buySkill(n.dataset.sk);
        else if (n.dataset.bo) buyBoost(n.dataset.bo);
        else if (n.dataset.lg) buyLeg(n.dataset.lg);
      });
    });
  }

  function buyBoost(id) {
    const b = BOOSTS().find(x => x.id === id);
    if (!b) return;
    const pending = loadLS('meco_boosts', []);
    if (pending.indexOf(id) >= 0) return;
    if (pending.length >= 3) { toast('계약은 최대 3건까지'); return; }
    if (getFame() < b.cost) { toast('명성이 부족합니다 (' + b.cost + ' 필요)'); play('warn'); return; }
    saveLS('meco_fame', getFame() - b.cost);
    pending.push(id);
    saveLS('meco_boosts', pending);
    toast('계약 체결 · ' + b.t);
    play('click');
    showHub();
  }

  function buyLeg(id) {
    const l = root.MECO.LEGACY.find(x => x.id === id);
    if (!l || hasLeg(id)) return;
    if (getEquity() < l.cost) { toast('지분이 부족합니다 (' + l.cost + ' 필요)'); play('warn'); return; }
    saveLS('meco_equity', getEquity() - l.cost);
    const legs = loadLS('meco_leg', []);
    legs.push(id);
    saveLS('meco_leg', legs);
    toast('유산 해금 · ' + l.t);
    play('ach');
    buzz(40);
    updateMeters();
    checkAchievements();
    showHub();
  }

  function buySkill(id) {
    const sk = SKILLS().find(x => x.id === id);
    if (!sk || hasSk(id)) return;
    if (sk.req && !hasSk(sk.req)) { toast('선행 업그레이드가 필요합니다'); return; }
    if (getFame() < sk.cost) { toast('명성이 부족합니다 (' + sk.cost + ' 필요)'); play('warn'); return; }
    saveLS('meco_fame', getFame() - sk.cost);
    const owned = loadLS('meco_skills', []);
    owned.push(id);
    saveLS('meco_skills', owned);
    toast('해금 · ' + sk.t);
    play('ach');
    buzz(40);
    updateMeters();
    checkAchievements();
    showHub();
  }

  function showLog() {
    const rows = S.log.map(l =>
      '<li><em>Q' + l.q + '</em><span>' + l.t + '</span><b>' + l.s + '</b></li>').join('');
    openPanel(
      '<button class="p-back" id="pbBack">← 돌아가기</button>' +
      '<h2 class="p-title sm">경영 일지</h2>' +
      (rows ? '<ul class="log-list">' + rows + '</ul>' : '<p class="p-body dim">아직 기록이 없습니다.</p>')
    );
    panelBtn('pbBack', showStats);
  }

  function showGallery() {
    const found = loadLS('meco_endings', []);
    const fallKeys = root.MECO.FALL_KEYS;
    const storyKeys = Object.keys(END()).filter(k => END()[k].type !== 'fall');
    const falls = fallKeys.map(k => cell(k, END()[k], found.indexOf(k) >= 0)).join('');
    const stories = storyKeys.map(k => cell(k, END()[k], found.indexOf(k) >= 0)).join('');
    const fc = fallKeys.filter(k => found.indexOf(k) >= 0).length;
    const HINTS = {
      cash_low: '돈이 마르면 문이 닫힌다',
      cash_high: '너무 많은 돈도 화가 된다',
      growth_low: '멈춘 자리에서 시장은 기다리지 않는다',
      growth_high: '빨리 달리면 뭔가 부러진다',
      share_low: '아무도 너를 기억하지 못한다',
      share_high: '모든 것을 쥔 자에게 규제가 온다',
      risk_low: '안전은 천천히 조직을 썩힌다',
      risk_high: '탄두는 언젠가 터진다'
    };
    openPanel(
      '<button class="p-back" id="pbBack">← 돌아가기</button>' +
      '<h2 class="p-title sm">엔딩 도감</h2>' +
      '<p class="p-sub">몰락 · ' + fc + '/' + fallKeys.length + '</p>' +
      '<div class="gal-grid">' + falls + '</div>' +
      '<p class="p-sub">서사와 영광</p>' +
      '<div class="gal-grid">' + stories + '</div>'
    );
    panelBtn('pbBack', showStats);
    function cell(key, e, ok) {
      let desc = ok ? e.d : '아직 발견하지 못한 결말';
      if (!ok && hasSk('sk_hints')) {
        desc = HINTS[key] || (e.type === 'story' ? '특별한 서사를 완수하면 열린다' : '최상의 균형을 이루면 열린다');
      }
      return '<div class="gal-cell ' + (ok ? 'on t-' + e.icon : 'off') + '">' +
        '<b>' + (ok ? e.t : '???') + '</b><span>' + desc + '</span></div>';
    }
  }

  function showAchievements(selId) {
    const got = loadLS('meco_ach', []);
    const A = root.MECO.ACHIEVEMENTS;
    const cx = 180, cy = 180;
    const R = [0, 54, 100, 146, 188];

    function pos(a) {
      if (!a.ring || a.ring < 1) return { x: cx, y: cy };
      const ring = A.filter(x => x.ring === a.ring);
      const i = ring.indexOf(a);
      const n = ring.length;
      const ang = -Math.PI / 2 + (i / n) * Math.PI * 2 + (a.ring % 2 ? Math.PI / (n * 2) : 0);
      return { x: cx + Math.cos(ang) * R[a.ring], y: cy + Math.sin(ang) * R[a.ring] };
    }
    const P = {};
    A.forEach(a => { P[a.id] = pos(a); });

    let edges = '';
    A.forEach(a => {
      (a.pre || []).forEach(p => {
        if (!P[p]) return;
        const dA = got.indexOf(a.id) >= 0;
        const dP = got.indexOf(p) >= 0;
        let cls = 'we';
        if (dA && dP) cls = 'we we-done';
        else if (dP) cls = 'we we-half';
        edges += '<line class="' + cls + '" x1="' + P[p].x.toFixed(1) + '" y1="' + P[p].y.toFixed(1) +
          '" x2="' + P[a.id].x.toFixed(1) + '" y2="' + P[a.id].y.toFixed(1) + '"/>';
      });
    });

    let guides = '';
    for (let r2 = 1; r2 <= 4; r2++) guides += '<circle class="wring" cx="180" cy="180" r="' + R[r2] + '"/>';

    let nodes = '<g class="wnode center"><circle cx="180" cy="180" r="17"/><text x="180" y="184">CEO</text></g>';
    A.forEach(a => {
      const p = P[a.id];
      const done = got.indexOf(a.id) >= 0;
      const preOk = (a.pre || []).every(x => got.indexOf(x) >= 0);
      const st = done ? 'done' : preOk ? 'avail' : 'lock';
      nodes += '<g class="wnode ' + st + '" data-ach="' + a.id + '">' +
        '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="13"/>' +
        (done ? '<path class="chk" d="M' + (p.x - 5.5).toFixed(1) + ',' + p.y.toFixed(1) + ' l4,4.5 l7,-8"/>' : '') +
        '</g>';
    });

    let info = '';
    if (selId) {
      const a = A.find(x => x.id === selId);
      if (a) {
        const done = got.indexOf(a.id) >= 0;
        const preOk = (a.pre || []).every(x => got.indexOf(x) >= 0);
        const stTxt = done ? '달성 완료' : preOk ? '조건 충족 — 달성 가능' : '선행 업적 필요';
        const preNames = (a.pre || []).map(pid => {
          const pa = A.find(x => x.id === pid);
          return pa ? pa.t : pid;
        }).join(', ');
        info = '<div class="nfo ' + (done ? 'on' : '') + '"><b>' + a.t + '</b>' +
          '<span>' + a.d + '</span>' +
          '<em>상태 · ' + stTxt + (preNames ? ' / 선행 · ' + preNames : '') + '</em>' +
          '<i>보상 · 명성 +10 · 지분 +2</i></div>';
      }
    }

    openPanel(
      '<button class="p-back" id="pbBack">← 돌아가기</button>' +
      '<h2 class="p-title sm">업적 웹</h2>' +
      '<p class="p-sub">' + got.length + ' / ' + A.length + ' 달성 · 금색 연결은 완성된 계보</p>' +
      '<svg class="web-svg" viewBox="-30 -30 420 420">' + guides + edges + nodes + '</svg>' +
      (info || '<div class="nfo dim"><b>노드를 눌러 상세 보기</b><span>테두리가 빛나는 노드는 지금 달성할 수 있습니다</span></div>')
    );
    panel.querySelectorAll('.wnode[data-ach]').forEach(n => {
      n.addEventListener('click', () => { play('click'); showAchievements(n.dataset.ach); });
    });
    panelBtn('pbBack', showStats);
  }

  function showCodex() {
    const seen = loadLS('meco_seen', []);
    const qt = loadLS('meco_qtotal', 0);
    const groups = { macro: '거시', industry: '산업', company: '기업', person: '개인', crisis: '위기', chain: '서사' };
    let body = '';
    let found = 0;
    for (const d in groups) {
      const list = root.MECO.cards.filter(c => c.domain === d && c.kind !== 'chain' && !c.follow);
      if (!list.length) continue;
      body += '<p class="p-sub">' + groups[d] + ' · ' + list.length + '</p><div class="skl-branch">';
      list.forEach(c => {
        const locked = c.u && c.u.q > qt;
        const isSeen = seen.indexOf(c.id) >= 0;
        if (isSeen) found++;
        const stCls = locked ? 'lock' : isSeen ? 'owned' : 'avail';
        body += '<div class="node ' + stCls + '"><div class="n-head"><b>' +
          (locked ? '잠긴 사건' : c.title) + '</b>' +
          '<i class="' + (locked ? 'cost' : 'owned-tag') + '">' +
          (locked ? 'q' + c.u.q + ' 해금' : isSeen ? '조우함' : '대기 중') + '</i></div>' +
          '<span class="n-desc">' + (locked ? '누적 ' + c.u.q + '분기부터 등장합니다' :
            (isSeen ? c.text : c.actor + ' · 아직 만나지 않은 안건')) + '</span></div>';
      });
      body += '</div>';
    }
    openPanel(
      '<button class="p-back" id="pbBack">← 돌아가기</button>' +
      '<h2 class="p-title sm">사건 도감</h2>' +
      '<p class="p-sub">' + found + ' / ' + root.MECO.cards.filter(x => x.kind !== 'chain' && !x.follow).length + ' 조우 · 경영을 이어갈수록 잠긴 사건이 풀립니다</p>' +
      body
    );
    panelBtn('pbBack', showStats);
  }

  function fallbackCopy(t) {
    const ta = document.createElement('textarea');
    ta.value = t;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast('백업 복사 완료'); } catch (e) {}
    ta.remove();
  }
  function exportSave() {
    const dump = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.indexOf('meco_') === 0) dump[k] = localStorage.getItem(k);
    }
    const txt = JSON.stringify({ meconomic_backup: 1, data: dump });
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => toast('백업이 클립보드에 복사되었습니다'), () => fallbackCopy(txt));
    } else fallbackCopy(txt);
  }
  function importSave() {
    const raw = window.prompt('백업 JSON을 붙여넣으세요');
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      const obj = (parsed && typeof parsed === 'object' && parsed.meconomic_backup === 1 &&
        parsed.data && typeof parsed.data === 'object') ? parsed.data : null;
      if (!obj) throw new Error('bad backup');
      Object.keys(obj).forEach(k => {
        if (k.indexOf('meco_') !== 0 || typeof obj[k] !== 'string' || obj[k].length > 200000) return;
        localStorage.setItem(k, obj[k]);
      });
      toast('복원 완료');
      clearRunSave();
      runActive = false;
      RNGF = Math.random;
      stopBgm();
      S = newState();
      busy = false;
      closePanel();
      dealAll();
      updateMeters();
      updateClock();
      updateTierChip();
      syncSndIcon();
      showIntro();
    } catch (e) { toast('잘못된 백업 데이터입니다'); }
  }

  function showStats() {
    const best = loadLS('meco_best', 0);
    const ceos = loadLS('meco_ceos', 0);
    const endings = loadLS('meco_endings', []);
    openPanel(
      '<h2 class="p-title sm">경영실록</h2>' +
      '<div class="p-grid">' +
      '<div class="cell"><em>' + best + '</em><span>최고 생존 분기</span></div>' +
      '<div class="cell"><em>' + ceos + '</em><span>누적 CEO 수</span></div>' +
      '<div class="cell"><em>' + endings.length + '/' + Object.keys(END()).length + '</em><span>발견한 엔딩</span></div>' +
      '<div class="cell"><em>' + loadLS('meco_ach', []).length + '/' + root.MECO.ACHIEVEMENTS.length + '</em><span>업적</span></div>' +
      '</div>' +
      '<div class="p-links">' +
      '<button class="p-mini" id="pbSkl">업그레이드</button>' +
      '<button class="p-mini" id="pbCodex">사건 도감</button>' +
      '<button class="p-mini" id="pbExp">백업</button>' +
      '<button class="p-mini" id="pbImp">복원</button>' +
      '<button class="p-mini" id="pbLog">경영 일지</button>' +
      '<button class="p-mini" id="pbGal">엔딩 도감</button>' +
      '<button class="p-mini" id="pbAch">업적</button>' +
      '</div>' +
      '<p class="fame-hint" style="text-align:center;margin-top:8px">데일리 연속 ' + loadLS('meco_dstreak', 0) + '일 · 회생 ' + (canReorg() ? '사용 가능' : Math.max(0, reorgCd() - (S.quarter - S.lastReorgQ)) + '분기 후') + '</p>' +
      '<label class="toggle"><input type="checkbox" id="tgSound"' + (SND.on ? ' checked' : '') + '><i></i><span>사운드</span></label>' +
      '<label class="toggle"><input type="checkbox" id="tgBgm"' + (BGM.on ? ' checked' : '') + '><i></i><span>배경음악</span></label>' +
      '<label class="toggle"><input type="checkbox" id="tgHap"' + (hapOn ? ' checked' : '') + '><i></i><span>진동</span></label>' +
      '<button class="p-btn primary" id="pbClose">돌아가기</button>' +
      '<button class="p-btn ghost" id="pbRestart">새 회사 세우기</button>'
    );
    panelBtn('pbClose', closePanel);
    panelBtn('pbRestart', () => { closePanel(); startRun(); });
    panelBtn('pbLog', showLog);
    panelBtn('pbGal', showGallery);
    panelBtn('pbAch', showAchievements);
    panelBtn('pbSkl', showHub);
    panelBtn('pbCodex', showCodex);
    panelBtn('pbExp', exportSave);
    panelBtn('pbImp', importSave);
    const tb = panel.querySelector('#tgBgm');
    if (tb) tb.addEventListener('change', () => {
      BGM.on = tb.checked;
      saveLS('meco_bgm', BGM.on);
      if (BGM.on) startBgm(); else stopBgm();
    });
    const ts = panel.querySelector('#tgSound');
    if (ts) ts.addEventListener('change', () => { SND.on = ts.checked; saveLS('meco_sound', SND.on); syncSndIcon(); if (!SND.on) stopBgm(); else startBgm(); play('click'); });
    const th = panel.querySelector('#tgHap');
    if (th) th.addEventListener('change', () => { hapOn = th.checked; saveLS('meco_hap', hapOn); });
  }

  /* ================= 튜토리얼 ================= */
  const TUT_STEPS = [
    { sel: '.meter-bar', t: '네 개의 저울', b: '현금·성장률·점유율·리스크. 어느 하나라도 끝에 닿으면 몰락합니다. 위치는 감으로 읽으세요.' },
    { sel: '#stack', t: '카드로 결정한다', b: '모든 사건은 카드로 옵니다. 좌우로 밀어내거나 끌어당겨 결정하세요.' },
    { sel: '.choice-btns', t: '또는 버튼과 키', b: '하단 버튼과 ← → 키로도 선택할 수 있습니다. 이제 시작하세요.' }
  ];
  let tutStep = -1;

  function runTutorial() {
    tutStep = 0;
    showTutStep();
  }
  function showTutStep() {
    if (tutStep >= TUT_STEPS.length) { finishTutorial(); return; }
    document.querySelectorAll('.spotlight').forEach(x => x.classList.remove('spotlight'));
    const step = TUT_STEPS[tutStep];
    const target = document.querySelector(step.sel);
    if (target) target.classList.add('spotlight');
    coach.innerHTML =
      '<div class="coach-card"><b>' + step.t + '</b><p>' + step.b + '</p>' +
      '<div class="coach-foot"><span class="dots">' +
      TUT_STEPS.map((_, i) => '<i class="' + (i === tutStep ? 'on' : '') + '"></i>').join('') +
      '</span><button id="cbNext">' + (tutStep === TUT_STEPS.length - 1 ? '완료' : '다음') + '</button></div></div>';
    coach.classList.add('show');
    const nextBtn = coach.querySelector('#cbNext');
    if (nextBtn) nextBtn.addEventListener('click', () => {
      play('click');
      tutStep++;
      showTutStep();
    });
  }
  function finishTutorial() {
    document.querySelectorAll('.spotlight').forEach(x => x.classList.remove('spotlight'));
    coach.classList.remove('show');
    saveLS('meco_tut', 1);
    tutStep = -1;
  }

  /* ================= 저장 ================= */
  function saveBestLive() {
    if (!S || S.daily) return;
    const total = S.quarter - 1;
    if (total > loadLS('meco_best', 0)) saveLS('meco_best', total);
  }
  function bumpStat(key, add) {
    saveLS('meco_' + key, loadLS('meco_' + key, 0) + add);
  }

  function syncSndIcon() {
    sndBtn.classList.toggle('off', !SND.on);
  }

  /* ================= 초기화 ================= */
  function init() {
    meterBar = document.getElementById('meterBar');
    clock = document.getElementById('clock');
    chips = document.getElementById('chips');
    overlay = document.getElementById('overlay');
    panel = document.getElementById('panel');
    toastEl = document.getElementById('toast');
    stack = document.getElementById('stack');
    tierChip = document.getElementById('tierChip');
    bannerEl = document.getElementById('banner');
    coach = document.getElementById('coach');
    sndBtn = document.getElementById('btnSound');
    dragPreview = document.getElementById('dragPreview');
    document.getElementById('btnHub').addEventListener('click', showHub);
    document.getElementById('btnHome').addEventListener('click', () => { if (!busy) goHome(); });
    lblLeft = document.getElementById('lblLeft');
    lblRight = document.getElementById('lblRight');

    buildMeterBar();
    bindDrag();

    document.getElementById('btnLeft').addEventListener('click', () => commit('left'));
    document.getElementById('btnRight').addEventListener('click', () => commit('right'));
    document.getElementById('btnStats').addEventListener('click', showStats);
    sndBtn.addEventListener('click', () => {
      SND.on = !SND.on;
      saveLS('meco_sound', SND.on);
      syncSndIcon();
      if (SND.on) { play('click'); startBgm(); } else stopBgm();
    });
    window.addEventListener('keydown', e => {
      if (overlayOpen) return;
      if (e.key === 'ArrowLeft') commit('left');
      if (e.key === 'ArrowRight') commit('right');
    });

    S = newState();
    dealAll();
    updateClock();
    updateMeters();
    updateTierChip();
    syncSndIcon();
    stopBgm();
    if (root.MECO.sky && root.MECO.sky.init) root.MECO.sky.init();
    showIntro();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
