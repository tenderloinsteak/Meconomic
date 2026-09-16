'use strict';
/* 카드 텍스트 유사도 검사 — 제목 char-trigram Jaccard + 전문 bigram
 * 제목이 이벤트의 정체성이라 제목 유사도를 주 신호로 쓴다.
 * 기준: 제목>=0.50 FAIL(중복 의심), 제목>=0.25 또는 전문>=0.18 WARN
 * 같은 체인으로 연결된 카드(같은 사건의 다음 장면)는 서로 비교하지 않는다.
 */
const fs = require('fs');
const path = require('path');

new Function(fs.readFileSync(path.join(__dirname, '..', 'js', 'data.js'), 'utf8'))();
const MECO = globalThis.MECO;
const cards = MECO.cards.filter(c => c.kind !== 'system');

const norm = s => s.toLowerCase().replace(/[^가-힣a-z0-9]/g, '');
function ngrams(s, n) {
  const t = new Set();
  for (let i = 0; i + n <= s.length; i++) t.add(s.slice(i, i + n));
  return t.size ? t : new Set([s]);
}
function jaccard(a, b) {
  let inter = 0;
  a.forEach(x => { if (b.has(x)) inter++; });
  return inter / (a.size + b.size - inter);
}

/* next로 연결된 카드끼리는 같은 체인 그룹 — 비교 제외 */
const groupOf = {};
let gid = 0;
const adj = {};
cards.forEach(c => { adj[c.id] = []; });
cards.forEach(c => ['left', 'right'].forEach(s => {
  const n = c[s].next;
  if (typeof n === 'string' && adj[n]) { adj[c.id].push(n); adj[n].push(c.id); }
}));
cards.forEach(c => {
  if (groupOf[c.id] !== undefined) return;
  const g = gid++;
  const st = [c.id];
  groupOf[c.id] = g;
  while (st.length) {
    const cur = st.pop();
    (adj[cur] || []).forEach(n => {
      if (groupOf[n] === undefined) { groupOf[n] = g; st.push(n); }
    });
  }
});

const sigs = cards.map(c => ({
  id: c.id,
  g: groupOf[c.id],
  title: ngrams(norm(c.title), 3),
  full: ngrams(norm(c.title + c.text + c.left.label + c.right.label), 2)
}));

let fails = 0, warns = 0;
const pairs = [];
for (let i = 0; i < sigs.length; i++) {
  for (let j = i + 1; j < sigs.length; j++) {
    if (sigs[i].g === sigs[j].g) continue;
    const t = jaccard(sigs[i].title, sigs[j].title);
    const f = jaccard(sigs[i].full, sigs[j].full);
    if (t >= 0.25 || f >= 0.18) pairs.push({ a: sigs[i].id, b: sigs[j].id, t, f });
  }
}
pairs.sort((x, y) => (y.t - x.t) || (y.f - x.f));
console.log('=== 카드 유사도 검사 (쌍 ' + pairs.length + '건 보고) ===');
pairs.forEach(p => {
  const lvl = p.t >= 0.50 ? 'FAIL' : 'WARN';
  if (lvl === 'FAIL') fails++; else warns++;
  console.log('  ' + lvl + ' 제목 ' + p.t.toFixed(2) + ' 전문 ' + p.f.toFixed(2) + '  ' + p.a + ' ↔ ' + p.b);
});
console.log(fails ? '\n실패 ' + fails + '건 · 경고 ' + warns + '건' : '\n통과 (경고 ' + warns + '건)');
process.exit(fails ? 1 : 0);
