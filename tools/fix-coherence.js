'use strict';
/* 개연성 감사 결과에 따른 fx 일괄 정합화 코드모드 */
const fs = require('fs');
const path = require('path');

const OV = {
  /* 거시 */
  m001: { left: { label: '즉시 가격 반영', fx: { cash: 6, growth: -6 } } },
  m003: { right: { fx: { cash: 7, share: -6 } } },
  m006: { right: { fx: { cash: -7, share: 6 } } },
  m009: { right: { fx: { share: -5, growth: -4 } } },
  m012: { right: { fx: { share: 5, growth: -4 } } },
  m015: { right: { fx: { growth: 9, cash: -9, risk: 2 } } },
  m018: { right: { fx: { growth: -6, cash: 5 } } },
  m020: { right: { fx: { cash: -7, growth: -5, share: 2 } } },
  m021: { right: { fx: { share: 5, growth: -4 } } },
  n003: { right: { fx: { growth: 4, risk: 5 } } },
  n004: { right: { fx: { growth: -5, cash: 3 } } },
  n005: { left: { fx: { cash: -6, risk: -6, share: 2 } }, right: { fx: { risk: 4, growth: -4 } } },
  n007: { right: { fx: { growth: -5, risk: 3 } } },
  n008: { right: { fx: { growth: -6, risk: 3 } } },
  n010: { right: { fx: { share: -5, cash: 6 } } },
  n012: { right: { fx: { share: -6, risk: 5 } } },
  n013: { right: { fx: { cash: -11, share: 7, risk: 5 } } },
  n017: { right: { fx: { share: -5, growth: -2 } } },
  n019: { right: { fx: { risk: 9, cash: 4 } } },
  n020: { right: { fx: { cash: -5, growth: 4 } } },
  n021: { right: { fx: { share: -5, growth: -3 } } },
  n022: { right: { fx: { risk: 5, cash: 2 } } },
  n023: { left: { fx: { cash: -5, share: 5, risk: -3 } }, right: { fx: { share: -5, risk: 2 } } },
  n024: { right: { fx: { share: -5 } } },
  n025: { left: { fx: { cash: -5, share: 5, risk: 4 } }, right: { fx: { share: -5 } } },
  n026: { right: { fx: { share: -5, cash: 2 } } },
  n027: { left: { fx: { share: 5, risk: 3 } }, right: { fx: { risk: -3, growth: 5 } } },
  n028: { left: { fx: { risk: 5, share: -5 } }, right: { fx: { share: -5, growth: -2 } } },
  n029: { left: { fx: { cash: -6, share: 6 } }, right: { fx: { growth: 5, risk: -2 } } },
  n030: { right: { fx: { growth: -5 } } },
  n031: { left: { fx: { cash: -6, share: 6, risk: -3 } }, right: { fx: { share: -5 } } },
  n032: { right: { fx: { share: -5, risk: 4 } } },
  n033: { right: { fx: { share: -6, growth: -2 } } },

  /* 산업 */
  i004: { right: { fx: { cash: 3, share: 4, risk: 6 } } },
  i008: { right: { fx: { cash: -11, growth: -4 } } },
  i012: { right: { fx: { share: -4, risk: -6, cash: 2 } } },
  i014: { right: { fx: { cash: -4, growth: 6, risk: -2 } } },
  i016: { right: { fx: { growth: -5, cash: -5, risk: 7 } } },
  i020: { right: { fx: { growth: -4, risk: 5 } } },
  i021: { right: { fx: { growth: -5, risk: -3 } } },
  i023: { right: { fx: { share: 5, growth: -5 } } },

  /* 기업 */
  co001: { right: { fx: { cash: 4, growth: -5 } } },
  co002: { right: { fx: { growth: -5, cash: 2 } } },
  co003: { right: { fx: { share: -5 } } },
  co004: { right: { fx: { cash: 3, growth: -6 } } },
  co006: { right: { fx: { growth: -6 } } },
  co007: { right: { fx: { share: -5, growth: -3 } } },
  co008: { right: { fx: { growth: -5, risk: -2 } } },
  co009: { right: { fx: { growth: -5, risk: -2 } } },
  co010: { right: { fx: { share: -6, growth: -3 } } },
  co011: { right: { fx: { share: -5, cash: 2 } } },
  co013: { right: { fx: { cash: -4, growth: -5, share: 3 } } },
  co015: { right: { fx: { cash: 3, growth: -5 } } },
  co016: { right: { fx: { growth: -5 } } },
  co017: { right: { fx: { growth: -4, risk: -3 } } },
  co018: { right: { fx: { growth: -5, share: -3 } } },
  co019: { right: { fx: { growth: -5, cash: 3 } } },
  co020: { right: { fx: { risk: -5, growth: -4 } } },
  co021: { right: { fx: { cash: -3, risk: 6 } } },
  co022: { right: { fx: { cash: -3, risk: 6 } } },
  co023: { right: { fx: { cash: -4, share: 5 } } },
  co024: { right: { fx: { share: 5, cash: -3 } } },
  co025: { right: { fx: { growth: -5 } } },

  /* 개인 */
  p001: { right: { fx: { share: -5 } } },
  p003: { right: { fx: { share: -5, risk: 2 } } },
  p004: { right: { fx: { growth: -5 } } },
  p005: { left: { fx: { growth: 4, risk: -5 } }, right: { fx: { risk: 5, growth: -2 } } },
  p006: { right: { fx: { growth: -4, risk: 4 } } },
  p007: { right: { fx: { growth: 5, risk: -2 } } },
  p008: { left: { fx: { risk: -5, growth: -5 } }, right: { fx: { risk: 5 } } },
  p009: { left: { fx: { risk: -5, growth: -5 } }, right: { fx: { risk: 5 } } },
  p010: { right: { fx: { share: -6, risk: 2 } } },
  p011: { right: { fx: { cash: 5, risk: 4 } } },
  p012: { left: { fx: { risk: -5, growth: 4 } }, right: { fx: { risk: 5 } } },
  p013: { right: { fx: { share: -5, cash: 2 } } },
  p014: { right: { fx: { growth: -5, risk: 2 } } },
  p015: { right: { fx: { share: -5 } } },
  p016: { left: { fx: { risk: -6, growth: -5 } } },
  p017: { left: { fx: { risk: -5, growth: 4 } }, right: { fx: { risk: 5 } } },
  p018: { right: { fx: { cash: 4, growth: -5 } } },
  p019: { left: { fx: { growth: 5, risk: 3 } }, right: { fx: { growth: -5, risk: -2 } } },
  p020: { right: { fx: { risk: 5 } } },

  /* 위기 */
  x002: { right: { fx: { cash: -13, growth: 8, risk: -5 } } },
  x003: { left: { fx: { cash: -12, growth: 14, risk: 7 } }, right: { fx: { cash: -9, growth: 12, share: -8 } } },
  x004: { left: { fx: { growth: -7, risk: -11, cash: -8 } }, right: { fx: { cash: -16, growth: 8, risk: 7 } } },
  x005: { right: { fx: { growth: -10, risk: 11, share: 4 } } },
  x006: { right: { fx: { cash: -12, risk: 14 } } },
  x007: { left: { fx: { cash: -9, growth: 10, risk: 9 } }, right: { fx: { share: -6, growth: 5, risk: 12 } } },
  x008: { right: { fx: { risk: 8, share: -4 } } },
  n014: { left: { fx: { cash: -8, share: 6, risk: -4 } }, right: { fx: { cash: 4, risk: 8 } } },
  e002: { left: { fx: { cash: -8, risk: -9 } }, right: { fx: { cash: -4, risk: 9 } } },
  e015: { left: { fx: { cash: -12, growth: 5, risk: -4 } }, right: { fx: { growth: -7, share: -5 } } },

  /* 서사 체인 */
  chain_ipo_1: { right: { fx: { growth: -6 } } },
  chain_ipo_2: { right: { fx: { growth: 5, risk: -3 } } },
  chain_ma_1: { right: { fx: { share: -5, growth: -2 } } },
  chain_fnd_2: { right: { fx: { growth: -5, risk: 4 } } },
  chain_fnd_3: { right: { fx: { growth: -5, share: 4 } } },
  chain_riv_1: { right: { fx: { share: -6, risk: -2 } } },
  chain_tec_2: { left: { fx: { cash: -10, growth: 6 } }, right: { fx: { cash: -4, risk: 6, growth: -3 } } },
  chain_tec_3: { right: { fx: { growth: -5, cash: -4 } } },
  s002: { right: { fx: { growth: -5 } } },
  s005: { left: { fx: { cash: -8, growth: 6, risk: 4 } }, right: { fx: { growth: 9, cash: -5, risk: 7 } } },
  s006: { left: { fx: { cash: -5, growth: -3, risk: -5 } } },
  s007: { right: { fx: { growth: 5, risk: -3 } } },
  s008: { left: { fx: { cash: -4, share: 5, risk: 4 } } },
  s009: { right: { fx: { growth: -5, share: -2 } } },
  s013: { right: { fx: { risk: 5, growth: -3 } } },
  s014: { right: { fx: { share: -4, risk: -5 } } },
  s015: { right: { fx: { growth: -5, cash: 3 } } },
  e003: { right: { fx: { growth: -5, cash: -3 } } },
  e006: { right: { fx: { growth: -5, share: -2 } } },
  e009: { right: { fx: { growth: -5, share: -2 } } },
  e011: { right: { fx: { growth: -5, risk: -2 } } },
  e012: { right: { fx: { cash: -12, share: -3, growth: -2 } } },
  e013: { right: { fx: { share: -5, growth: -2 } } },
  e016: { right: { fx: { share: -5 } } },
  d001: { right: { fx: { growth: -5, share: -2 } } },
  d009: { right: { fx: { share: -5, risk: 2 } } },
  d011: { right: { fx: { growth: -5, risk: 4 } } },
  d012: { right: { fx: { growth: -5, share: -2 } } },
  d013: { right: { fx: { cash: -6, risk: 3, growth: -2 } } },
  d014: { right: { fx: { growth: -5, risk: -3 } } },
  b006: { right: { fx: { share: -5, risk: 3 } } },
  b012: { right: { fx: { growth: -5, risk: 3 } } },
  b016: { right: { fx: { share: -5, growth: -2 } } },
  chain_ovs_1: { right: { fx: { growth: -5, share: -2 } } },
  chain_uni_1: { right: { fx: { growth: -5, cash: 3 } } },
  chain_uni_3: { right: { fx: { growth: 5, cash: 2 } } }
};

function fmtFx(fx) {
  const order = ['cash', 'growth', 'share', 'risk'];
  const parts = order.filter(k => fx[k] != null).map(k => k + ': ' + (fx[k] >= 0 ? '+' : '') + fx[k]);
  return '{ ' + parts.join(', ') + ' }';
}

const srcPath = path.join(__dirname, '..', 'js', 'data.js');
let src = fs.readFileSync(srcPath, 'utf8');

const starts = [];
const re = /\n    c\('([a-z0-9_]+)'/g;
let m;
while ((m = re.exec(src))) starts.push({ id: m[1], idx: m.index });
starts.push({ id: null, idx: src.length });

let applied = 0;
let out = src.slice(0, starts[0].idx);
for (let i = 0; i < starts.length - 1; i++) {
  const id = starts[i].id;
  let chunk = src.slice(starts[i].idx, starts[i + 1].idx);
  if (OV[id]) {
    const brRe = /(\[\s*'(?:[^'\\]|\\.)*'\s*,\s*)\{([^}]*)\}(\s*\])/g;
    const hits = [...chunk.matchAll(brRe)];
    const plan = [['left', hits[0]], ['right', hits[1]]];
    for (const [side, hit] of plan.reverse()) {
      if (!hit || !OV[id][side]) continue;
      const o = OV[id][side];
      let replacement = "['" + (o.label || (hit[1].match(/\[\s*'((?:[^'\\]|\\.)*)'/) || [, ''])[1]) + "', " + fmtFx(o.fx) + hit[3];
      chunk = chunk.slice(0, hit.index) + replacement + chunk.slice(hit.index + hit[0].length);
      applied++;
    }
    delete OV[id];
  }
  out += chunk;
}

fs.writeFileSync(srcPath, out);

const missed = Object.keys(OV);
console.log('적용 치환:', applied, '건');
if (missed.length) console.log('미적용 카드:', missed.join(', '));
else console.log('모든 오버라이드 적용 완료');
