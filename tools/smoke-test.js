'use strict';
const fs = require('fs');
const path = require('path');

new Function(fs.readFileSync(path.join(__dirname, '..', 'js', 'data.js'), 'utf8'))();
const MECO = globalThis.MECO;

let fails = 0;
const fail = msg => { console.error('  FAIL:', msg); fails++; };
const ok = cond => { if (!cond) fail('condition false'); };

console.log('[1] 데이터 무결성');
const cards = MECO.cards;
console.log('  카드 수:', cards.length);
ok(cards.length >= 200);

const ids = new Set();
for (const c of cards) {
  if (ids.has(c.id)) fail('중복 id: ' + c.id);
  ids.add(c.id);
  for (const side of ['left', 'right']) {
    const o = c[side];
    if (!o || typeof o.label !== 'string' || !o.label.trim()) fail(c.id + '.' + side + ' label 없음');
    if (!o.fx || typeof o.fx !== 'object') fail(c.id + '.' + side + ' fx 없음');
    if (Object.keys(o.fx).length === 0) fail(c.id + '.' + side + ' fx가 비어 있음');
    for (const k in o.fx) {
      if (!['cash', 'growth', 'share', 'risk'].includes(k)) fail(c.id + ' 알 수 없는 미터: ' + k);
      const v = o.fx[k];
      if (Array.isArray(v)) {
        if (v.length !== 2 || typeof v[0] !== 'number' || typeof v[1] !== 'number' || v[0] > v[1])
          fail(c.id + ' 잘못된 범위 fx');
      } else if (typeof v !== 'number') fail(c.id + ' 숫자 아님 fx');
    }
    if (o.flags && !Array.isArray(o.flags)) fail(c.id + ' flags 배열 아님');
    if (o.endIf && typeof o.endIf !== 'function') fail(c.id + ' endIf 함수 아님');
    if (typeof o.end === 'string' && !MECO.ENDINGS[o.end]) fail(c.id + ' 미등록 엔딩: ' + o.end);
  }
}
for (const c of cards) {
  for (const side of ['left', 'right']) {
    const nxt = c[side].next;
    if (typeof nxt === 'string' && !ids.has(nxt)) fail(c.id + '.' + side + ' next 대상 없음: ' + nxt);
  }
}

const byId = id => cards.find(x => x.id === id);
['chain_ipo_1', 'chain_ipo_2', 'chain_ipo_3', 'chain_ipo_4',
 'chain_scan_1', 'chain_scan_2', 'chain_scan_3',
 'chain_ma_1', 'chain_ma_2', 'chain_ma_3',
 'chain_fnd_1', 'chain_fnd_2', 'chain_fnd_3',
 'chain_riv_1', 'chain_riv_2', 'chain_riv_3',
 'chain_tec_1', 'chain_tec_2', 'chain_tec_3',
 'chain_uni_1', 'chain_uni_2', 'chain_uni_3',
 'chain_ovs_1', 'chain_ovs_2', 'chain_ovs_3'
].forEach(id => ok(byId(id)));

const domains = {};
const tierCount = { common: 0 };
cards.forEach(x => {
  domains[x.domain] = (domains[x.domain] || 0) + 1;
  if (x.tiers) x.tiers.forEach(t => { tierCount['t' + t] = (tierCount['t' + t] || 0) + 1; });
  else tierCount.common++;
});
console.log('  도메인 분포:', JSON.stringify(domains));
console.log('  티어 커버리지:', JSON.stringify(tierCount));
ok((tierCount.t1 || 0) >= 14);

console.log('[2] 엔딩/업적 레지스트리');
const ENDINGS = MECO.ENDINGS;
const fallKeys = MECO.FALL_KEYS;
const fallCount = Object.keys(ENDINGS).filter(k => ENDINGS[k].type === 'fall').length;
ok(fallKeys.length === fallCount);
fallKeys.forEach(k => ok(ENDINGS[k] && ENDINGS[k].type === 'fall'));
const storyIds = Object.keys(ENDINGS).filter(k => ENDINGS[k].type !== 'fall');
console.log('  엔딩 총', Object.keys(ENDINGS).length, '종 (몰락 ' + fallCount + ' + 서사/영광 ' + storyIds.length + ')');
ok(storyIds.length >= 9);
MECO.ACHIEVEMENTS.forEach(a => {
  if (!a.id || !a.t || !a.d) fail('업적 정의 불완전: ' + a.id);
});
console.log('  업적', MECO.ACHIEVEMENTS.length, '개 정의 확인');

console.log('[3] 시뮬레이션 (엔딩 도달 추적 포함, 전략별 600회)');
const START = { cash: 52, growth: 48, share: 44, risk: 32 };
const COOLDOWN = 12;
const BIAS_START = 4;
const clamp = v => Math.min(100, Math.max(0, v));
const ri = (a, b) => Math.round(a + Math.random() * (b - a));

function eligible(S, card) {
  if (card.once && S.onceUsed[card.id]) return false;
  if (card.follow) return false;
  if (card.tiers && card.tiers.indexOf(S.tier) < 0) return false;
  if (card.u && S.qtotalBase + S.quarter - 1 < card.u.q) return false;
  if (S.recent.indexOf(card.id) >= 0) return false;
  if (card.cond && !card.cond(S)) return false;
  return true;
}
function weightOf(S, card) {
  let w = card.weight != null ? card.weight : (card.kind === 'chain' ? 30 : 10);
  const last = S.domains[S.domains.length - 1];
  const prev = S.domains[S.domains.length - 2];
  if (last === card.domain && prev === card.domain) w *= 0.35;
  else if (last === card.domain) w *= 0.75;
  if (card.kind === 'chain') {
    w *= 1 + Math.min((S.sinceChain || 0) * 0.35, 2.8);
  }
  return w;
}

function notePicked(S, card) {
  if (card.kind === 'chain') S.sinceChain = 0;
  else S.sinceChain = (S.sinceChain || 0) + 1;
  return card;
}

let qtotal = 0;  // 엔진의 meco_qtotal(런 누적 분기) 대응

function run(strategy, track) {
  const S = {
    meters: Object.assign({}, START),
    quarter: 1, flags: {}, onceUsed: {}, recent: [], domains: [],
    chainNext: null, sinceReport: 0, tier: 1, won: false, sinceChain: 0,
    qtotalBase: qtotal
  };
  let biasSide = null, biasCount = 0;
  let listedQ = 0;
  for (let step = 0; step < 700; step++) {
    let card;
    if (S.chainNext) {
      card = notePicked(S, byId(S.chainNext));
      S.chainNext = null;
    } else if (S.sinceReport >= 4) {
      S.sinceReport = 0;
      const dv = (Math.abs(S.meters.cash - 50) + Math.abs(S.meters.growth - 50) +
        Math.abs(S.meters.share - 50) + Math.abs(S.meters.risk - 50)) / 4;
      const gI = dv < 14 ? 0 : dv < 22 ? 1 : dv < 30 ? 2 : dv < 38 ? 3 : 4;
      const FLW = gI === 0 ? 5 : gI === 1 ? 3 : gI === 2 ? 1 : gI === 4 ? -3 : 0;
      const stab = {};
      if (FLW !== 0 && !(S.meters.cash >= 70 && FLW > 0)) stab.cash = (stab.cash || 0) + FLW;
      let pullAbs = 0;
      for (const mm of ['cash', 'growth', 'share', 'risk']) {
        const dev = S.meters[mm] - 50;
        const d = Math.abs(dev) > 18 ? -Math.sign(dev) * Math.max(1, Math.round(Math.abs(dev) * 0.1)) : 0;
        if (d) { stab[mm] = d; pullAbs += Math.abs(d); }
      }
      if (pullAbs) stab.risk = (stab.risk || 0) + Math.max(1, Math.round(pullAbs * 0.25));
      const taxN = S.quarter >= 40 ? Math.min(3, 1 + Math.floor((S.quarter - 40) / 80)) : 0;
      for (let i = 0; i < taxN; i++) {
        const mag = Math.min(2 + Math.floor(S.quarter / 100), 7);
        const kk = ['cash', 'growth', 'share', 'risk'][Math.floor(Math.random() * 4)];
        stab[kk] = (stab[kk] || 0) + (Math.random() < 0.5 ? -mag : mag);
      }
      const mergeFx = base => {
        const o = Object.assign({}, base);
        for (const k in stab) o[k] = (o[k] || 0) + stab[k];
        for (const k in o) if (!o[k]) delete o[k];
        return o;
      };
      card = notePicked(S, { id: 'earn', domain: 'system', kind: 'system',
        left: { label: '', fx: mergeFx({ share: 2 }) }, right: { label: '', fx: mergeFx({}) } });
    } else {
      let pool = cards.filter(x => eligible(S, x));
      if (!pool.length) { S.recent = []; pool = cards.filter(x => eligible(S, x)); }
      if (!pool.length) pool = cards.filter(x => !(x.once && S.onceUsed[x.id]));
      if (!pool.length) pool = cards.slice();
      const ws = pool.map(x => weightOf(S, x));
      const total = ws.reduce((a, b) => a + b, 0);
      let r = Math.random() * total;
      let picked = pool[pool.length - 1];
      for (let i = 0; i < pool.length; i++) { r -= ws[i]; if (r <= 0) { picked = pool[i]; break; } }
      card = notePicked(S, picked);
    }
    if (track && card.kind === 'chain') track.chains.add(card.id);
    const side = (() => {
      if (strategy === 'L') return 'left';
      if (strategy === 'R') return 'right';
      if (strategy === 'smart') {
        const evalSide = sd => {
          const m = Object.assign({}, S.meters);
          for (const k in card[sd].fx) {
            const v = card[sd].fx[k];
            m[k] = clamp(m[k] + (Array.isArray(v) ? ri(v[0], v[1]) : v));
          }
          let worst = 0;
          for (const k of ['cash', 'growth', 'share', 'risk']) {
            worst = Math.max(worst, Math.abs(m[k] - 50));
          }
          return worst;
        };
        return evalSide('left') <= evalSide('right') ? 'left' : 'right';
      }
      return Math.random() < .5 ? 'left' : 'right';
    })();

    if (side === biasSide) biasCount++;
    else { biasSide = side; biasCount = 1; }
    if (biasCount >= BIAS_START) {
      const p = biasCount - (BIAS_START - 1);
      let tk = 'cash';
      let bd = 101;
      for (const m of ['cash', 'growth', 'share', 'risk']) {
        const v = S.meters[m];
        const d = Math.min(v, 100 - v);
        if (d < bd) { bd = d; tk = m; }
      }
      S.meters[tk] = clamp(S.meters[tk] + (S.meters[tk] < 50 ? -p : p));
    }

    const opt = card[side];
    for (const k in opt.fx) {
      const v = opt.fx[k];
      S.meters[k] = clamp(S.meters[k] + (Array.isArray(v) ? ri(v[0], v[1]) : v));
    }
    (opt.flags || []).forEach(f => {
      if (f === 'listed' && !S.flags.listed) listedQ = S.quarter;
      S.flags[f] = true;
    });
    if (opt.end && (!opt.endIf || opt.endIf(S))) {
      if (track) track.endings.add(opt.end);
    }
    if (opt.next) {
      S.chainNext = opt.next;
      if (track) track.chainEdges++;
    }
    if (card.once) S.onceUsed[card.id] = true;
    S.recent.push(card.id);
    if (S.recent.length > COOLDOWN) S.recent.shift();
    S.domains.push(card.domain);
    if (S.domains.length > 2) S.domains.shift();

    S.quarter++;
    S.sinceReport++;

    let nt = 1;
    for (let i = 0; i < MECO.TIERS.length; i++) if (S.quarter >= MECO.TIERS[i].at) nt = i + 1;
    if (nt > S.tier) S.tier = nt;

    if (track) {
      if (S.quarter >= 40) track.decadeReachable = true;
      if (S.flags.listed && listedQ && S.quarter - listedQ >= 2) track.ipoAftermathEligible = true;
    }

    if (['cash', 'growth', 'share', 'risk'].some(m => S.meters[m] <= 0 || S.meters[m] >= 100)) break;
  }
  qtotal += S.quarter - 1;
  return S.quarter - 1;
}

const med = a => { a.sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };
const results = {};
const track = { chains: new Set(), endings: new Set(), seenTiers: new Set(), chainEdges: 0,
                decadeReachable: false, ipoAftermathEligible: false };

for (const s of ['L', 'R', 'random']) {
  const runs = [];
  for (let i = 0; i < 600; i++) runs.push(run(s, null));
  results[s] = { med: med(runs), avg: runs.reduce((a, b) => a + b, 0) / runs.length };
  const label = s === 'L' ? '왼쪽 고정' : s === 'R' ? '오른쪽 고정' : '무작위';
  console.log('  ' + label.padEnd(6), '| 중앙값', med(runs), '| 평균', results[s].avg.toFixed(1));
}

console.log('  스마트  | 장기 생존 플레이 시뮬레이션...');
const smartRuns = [];
for (let i = 0; i < 300; i++) {
  const n = run('smart', track);
  smartRuns.push(n);
}
console.log('  스마트 생존 | 중앙값', med(smartRuns), '| 평균', (smartRuns.reduce((a, b) => a + b, 0) / smartRuns.length).toFixed(1));

if (results.L.med > 22) fail('왼쪽 고정 생존 과다: ' + results.L.med);
if (results.R.med > 24) fail('오른쪽 고정 생존 과다: ' + results.R.med);
if (results.random.med < 14) fail('무작위 생존 부족: ' + results.random.med);
if (results.random.med > 36) fail('무작위 생존 과다: ' + results.random.med);

console.log('[4] 서사 체계 도달성');
const chainAll = cards.filter(c => c.kind === 'chain');
console.log('  체인 카드 관측:', track.chains.size, '/', chainAll.length);
const missedChains = chainAll.filter(c => !track.chains.has(c.id)).map(c => c.id);
if (missedChains.length) console.log('  미관측 체인:', missedChains.join(', '));
console.log('  체인 간선 통과 횟수:', track.chainEdges);
console.log('  시뮬 중 발견된 분기 엔딩:', Array.from(track.endings).join(', ') || '없음');
ok(track.chains.size >= 15);
if (!track.ipoAftermathEligible) fail('IPO 후속 체인 조건이 절대 충족되지 않음');

console.log(fails ? '\n실패 ' + fails + '건' : '\n모든 검증 통과');
process.exit(fails ? 1 : 0);
