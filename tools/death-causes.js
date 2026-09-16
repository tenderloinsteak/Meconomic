'use strict';
/* 밸런스 리포트 — 시뮬레이션 사망 원인을 미터×방향으로 집계
 * 어느 미터가 어느 극단으로 죽이는지 편중이 보이면 콘텐츠/수치 불균형 신호.
 * 사용: node tools/death-causes.js [runs]  (기본 2000)
 */
const fs = require('fs');
const path = require('path');

new Function(fs.readFileSync(path.join(__dirname, '..', 'js', 'data.js'), 'utf8'))();
const MECO = globalThis.MECO;
const cards = MECO.cards;
const byId = id => cards.find(x => x.id === id);

const START = { cash: 52, growth: 48, share: 44, risk: 32 };
const COOLDOWN = 12, BIAS_START = 4;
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
  if (card.kind === 'chain') w *= 1 + Math.min((S.sinceChain || 0) * 0.35, 2.8);
  return w;
}

let qtotal = 0;
function run(strategy, rec) {
  const S = {
    meters: Object.assign({}, START), quarter: 1, flags: {}, onceUsed: {},
    recent: [], domains: [], chainNext: null, sinceReport: 0, tier: 1,
    sinceChain: 0, qtotalBase: qtotal
  };
  let biasSide = null, biasCount = 0;
  for (let step = 0; step < 700; step++) {
    let card;
    if (S.chainNext) { card = byId(S.chainNext); S.chainNext = null; }
    else if (S.sinceReport >= 4) {
      S.sinceReport = 0;
      card = { id: 'earn', domain: 'system', kind: 'system',
        left: { label: '', fx: { share: 2 } }, right: { label: '', fx: {} } };
    } else {
      let pool = cards.filter(x => eligible(S, x));
      if (!pool.length) { S.recent = []; pool = cards.filter(x => eligible(S, x)); }
      if (!pool.length) pool = cards.filter(x => !(x.once && S.onceUsed[x.id]));
      if (!pool.length) pool = cards.slice();
      const ws = pool.map(x => weightOf(S, x));
      const total = ws.reduce((a, b) => a + b, 0);
      let r = Math.random() * total, picked = pool[pool.length - 1];
      for (let i = 0; i < pool.length; i++) { r -= ws[i]; if (r <= 0) { picked = pool[i]; break; } }
      card = picked;
    }
    if (card.kind === 'chain') S.sinceChain = 0; else S.sinceChain = (S.sinceChain || 0) + 1;

    const side = (() => {
      if (strategy === 'L') return 'left';
      if (strategy === 'smart') {
        const ev = sd => {
          const m = Object.assign({}, S.meters);
          for (const k in card[sd].fx) {
            const v = card[sd].fx[k];
            m[k] = clamp(m[k] + (Array.isArray(v) ? ri(v[0], v[1]) : v));
          }
          let worst = 0;
          for (const k of ['cash', 'growth', 'share', 'risk']) worst = Math.max(worst, Math.abs(m[k] - 50));
          return worst;
        };
        return ev('left') <= ev('right') ? 'left' : 'right';
      }
      return Math.random() < .5 ? 'left' : 'right';
    })();

    if (side === biasSide) biasCount++; else { biasSide = side; biasCount = 1; }
    if (biasCount >= BIAS_START) {
      const p = biasCount - (BIAS_START - 1);
      let tk = 'cash', bd = 101;
      for (const m of ['cash', 'growth', 'share', 'risk']) {
        const v = S.meters[m], d = Math.min(v, 100 - v);
        if (d < bd) { bd = d; tk = m; }
      }
      S.meters[tk] = clamp(S.meters[tk] + (S.meters[tk] < 50 ? -p : p));
    }

    const opt = card[side];
    for (const k in opt.fx) {
      const v = opt.fx[k];
      S.meters[k] = clamp(S.meters[k] + (Array.isArray(v) ? ri(v[0], v[1]) : v));
    }
    (opt.flags || []).forEach(f => { S.flags[f] = true; });
    if (opt.next) S.chainNext = opt.next;
    if (card.once) S.onceUsed[card.id] = true;
    S.recent.push(card.id);
    if (S.recent.length > COOLDOWN) S.recent.shift();
    S.domains.push(card.domain);
    if (S.domains.length > 2) S.domains.shift();
    S.quarter++; S.sinceReport++;
    let nt = 1;
    for (let i = 0; i < MECO.TIERS.length; i++) if (S.quarter >= MECO.TIERS[i].at) nt = i + 1;
    if (nt > S.tier) S.tier = nt;

    for (const m of ['cash', 'growth', 'share', 'risk']) {
      if (S.meters[m] <= 0) { rec[m + '_low'].push(S.quarter - 1); qtotal += S.quarter - 1; return; }
      if (S.meters[m] >= 100) { rec[m + '_high'].push(S.quarter - 1); qtotal += S.quarter - 1; return; }
    }
  }
  rec._survived.push(S.quarter - 1);
  qtotal += S.quarter - 1;
}

const N = parseInt(process.argv[2] || '2000', 10);
const rec = {};
['cash_low', 'cash_high', 'growth_low', 'growth_high', 'share_low', 'share_high', 'risk_low', 'risk_high', '_survived']
  .forEach(k => { rec[k] = []; });
for (let i = 0; i < N; i++) run('random', rec);

const NAME = { cash: '현금', growth: '성장률', share: '점유율', risk: '리스크' };
const med = a => a.length ? (a.sort((x, y) => x - y), a[Math.floor(a.length / 2)]) : 0;
const total = N - rec._survived.length;

console.log('=== 사망 원인 집계 (무작위 전략 ' + N + '런) ===\n');
console.log('  생존 탈출(700봉):', rec._survived.length, '런\n');
const rows = Object.keys(rec).filter(k => k !== '_survived')
  .map(k => ({ k, n: rec[k].length, med: med(rec[k].slice()) }))
  .sort((a, b) => b.n - a.n);
rows.forEach(r => {
  const [m, dir] = r.k.split('_');
  const pct = total ? (100 * r.n / total).toFixed(1) : '0.0';
  const bar = '█'.repeat(Math.round(r.n / Math.max(1, rows[0].n) * 24));
  console.log('  ' + (NAME[m] + (dir === 'low' ? '↓' : '↑')).padEnd(6) +
    ' ' + String(r.n).padStart(4) + ' (' + pct + '%)  중앙 ' + String(r.med).padStart(3) + 'Q  ' + bar);
});

const maxR = rows[0], minR = rows[rows.length - 1];
if (total && maxR.n / total > 0.30)
  console.log('\n  편중 경고: ' + NAME[maxR.k.split('_')[0]] + (maxR.k.endsWith('low') ? '↓' : '↑') +
    ' 사망이 ' + (100 * maxR.n / total).toFixed(0) + '% — 해당 극단 구원/위기 카드 보강 후보');
console.log('\n집계 완료');
