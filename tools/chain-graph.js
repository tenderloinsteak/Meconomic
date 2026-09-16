'use strict';
/* 체인(서사) 그래프 정적 검사
 * - next 대상 존재 여부
 * - follow 카드의 진입 next 존재 여부 (고립 카드 탐지)
 * - next 사이클 탐지 (무한 체인 방지)
 * - 엔트리 카드 티어 윈도 보고
 */
const fs = require('fs');
const path = require('path');

new Function(fs.readFileSync(path.join(__dirname, '..', 'js', 'data.js'), 'utf8'))();
const MECO = globalThis.MECO;
const cards = MECO.cards;
const byId = {};
cards.forEach(c => { byId[c.id] = c; });

let fails = 0;
let warns = 0;
const fail = m => { console.error('  FAIL:', m); fails++; };
const warn = m => { console.warn('  WARN:', m); warns++; };

console.log('[1] next 간선 무결성');
const incoming = {};
cards.forEach(c => {
  for (const side of ['left', 'right']) {
    const n = c[side].next;
    if (typeof n !== 'string') continue;
    if (!byId[n]) { fail(`${c.id}.${side} → 없는 카드: ${n}`); continue; }
    incoming[n] = (incoming[n] || 0) + 1;
    if (byId[n].once) warn(`${c.id}.${side} → once 카드 ${n}는 체인으로 못 들어감(once 는 직접 드로우 전용)`);
    if (!byId[n].follow && byId[n].kind === 'chain') warn(`${c.id}.${side} → ${n}이 follow 아님 — 일반 드로우와 체인이 중복 진입`);
  }
});

console.log('[2] follow 카드 진입점');
cards.filter(c => c.follow).forEach(c => {
  if (!incoming[c.id]) fail(`${c.id} — follow인데 들어오는 next 없음 (영구 미도달)`);
});
const orphan = cards.filter(c => c.kind === 'chain' && !c.follow && !incoming[c.id]);
console.log('  엔트리 체인:', orphan.length, '종 —', orphan.map(c => c.id).join(', '));

console.log('[3] next 사이클 탐지');
const WHITE = 0, GRAY = 1, BLACK = 2;
const color = {};
function dfs(id, stack) {
  color[id] = GRAY;
  stack.push(id);
  const c = byId[id];
  for (const side of ['left', 'right']) {
    const n = c[side].next;
    if (typeof n !== 'string' || !byId[n]) continue;
    if (color[n] === GRAY) { fail(`사이클: ${stack.concat(n).join(' → ')}`); continue; }
    if (color[n] === WHITE || color[n] === undefined) dfs(n, stack);
  }
  stack.pop();
  color[id] = BLACK;
}
cards.forEach(c => { if (!color[c.id]) dfs(c.id, []); });
console.log('  사이클 없음 확인 완료');

console.log('[4] 엔트리 체인 도달 조건 보고');
const tierWindow = { 1: 9, 2: 16, 3: 22, 4: Infinity }; // TIERS at: 1/10/26/48
orphan.forEach(c => {
  const tw = c.tiers ? c.tiers.map(t => tierWindow[t]) : [Infinity];
  const minWin = Math.min(...tw);
  if (minWin <= 9) warn(`${c.id} — 좁은 티어 윈도(tiers ${JSON.stringify(c.tiers)})·관측 확률 낮음`);
  console.log(`  ${c.id}: tiers=${JSON.stringify(c.tiers || 'all')} cond=${c.cond ? 'yes' : 'no'} once=${!!c.once}`);
});

console.log(fails ? `\n실패 ${fails}건 · 경고 ${warns}건` : `\n통과 (경고 ${warns}건)`);
process.exit(fails ? 1 : 0);
