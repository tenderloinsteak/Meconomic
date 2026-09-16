'use strict';
/* 콘텐츠 커버리지 리포트 — 도메인 × 티어 매트릭스
 * 어느 도메인/티어에 카드가 부족한지 한눈에. 루프의 다음 카드 작업 지목용.
 */
const fs = require('fs');
const path = require('path');

new Function(fs.readFileSync(path.join(__dirname, '..', 'js', 'data.js'), 'utf8'))();
const MECO = globalThis.MECO;
const cards = MECO.cards.filter(c => c.kind !== 'system');

const DOMAINS = ['macro', 'industry', 'company', 'person', 'crisis', 'chain'];
const TIERS = [1, 2, 3, 4];

/* 카드가 티어 t에서 출현 가능한지 (tiers 없으면 전 티어) */
const covers = (c, t) => !c.tiers || c.tiers.indexOf(t) >= 0;

console.log('=== 도메인 × 티어 커버리지 ===\n');
console.log('          ' + TIERS.map(t => 'T' + t).join('   ') + '   합계');
const grid = {};
DOMAINS.forEach(d => {
  const row = TIERS.map(t => {
    const n = cards.filter(c => c.domain === d && covers(c, t)).length;
    grid[d + ':' + t] = n;
    return n;
  });
  const total = cards.filter(c => c.domain === d).length;
  console.log('  ' + d.padEnd(8) + row.map(n => String(n).padStart(3)).join('   ') + '   ' + total);
});

console.log('\n=== 해금 시점 분포 (u.q) ===');
const unlockBuckets = { '즉시': 0, 'q14~25': 0, 'q26~39': 0, 'q40+': 0 };
cards.forEach(c => {
  if (!c.u) unlockBuckets['즉시']++;
  else if (c.u.q < 26) unlockBuckets['q14~25']++;
  else if (c.u.q < 40) unlockBuckets['q26~39']++;
  else unlockBuckets['q40+']++;
});
Object.keys(unlockBuckets).forEach(k => console.log('  ' + k.padEnd(8) + unlockBuckets[k]));

console.log('\n=== 가장 빈 칸 TOP 8 (체인 제외) ===');
const cells = [];
DOMAINS.filter(d => d !== 'chain').forEach(d => TIERS.forEach(t => cells.push({ d, t, n: grid[d + ':' + t] })));
cells.sort((a, b) => a.n - b.n).slice(0, 8)
  .forEach(x => console.log('  ' + x.d + ' T' + x.t + ' — ' + x.n + '장'));
