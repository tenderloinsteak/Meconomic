'use strict';
/* 개연성·수치 일관성 감사 도구 */
const fs = require('fs');
const path = require('path');

new Function(fs.readFileSync(path.join(__dirname, '..', 'js', 'data.js'), 'utf8'))();
const MECO = globalThis.MECO;

let issues = 0;
function flag(id, side, msg) {
  console.log('  [' + id + '/' + side + '] ' + msg);
  issues++;
}

/* ---------- 수치 등급 체계 ---------- */
/* 미세 1~3 · 소 4~7 · 중 8~12 · 대 13~18 · 특 19~24 */

/* ---------- 시맨틱 룰 ----------
   strong: 해당 미터가 fx에 반드시 있어야 하고 부호가 맞아야 함
   weak:   fx가 그 미터를 건드린다면 부호가 맞아야 함            */
const STRONG = [
  { re: /차입|브리지|보증 대출|대출 실행/, m: 'cash', s: 1 },
  { re: /매각|양도/, m: 'cash', s: 1 },
  { re: /자사주 매입/, m: 'cash', s: -1 }, { re: /자사주 매입/, m: 'share', s: 1 },
  { re: /배당/, m: 'cash', s: -1 }, { re: /배당/, m: 'share', s: 1 },
  { re: /감사|점검|헤지|전량 헤지|풀 헤지|인증 취득|재공시|재작성/, m: 'risk', s: -1 },
  { re: /덮기|은폐|무시|외면|방치/, m: 'risk', s: 1 },
  { re: /투자 승인|설비 선점|이중화|킥오프 승인|창설|증설|설립 착수|저탄소 설비|R&D 재투자|개발 가속|연구소 설립|사내대학/, m: 'cash', s: -1 },
  { re: /투자 승인|설비 선점|킥오프 승인|증설|R&D 재투자|개발 가속|연구소 설립/, m: 'growth', s: 1 },
  { re: /긴급 비용 절감|비용 절감|긴축/, m: 'cash', s: 1 },
  { re: /광고 집행|마케팅|캠페인|홍보|키노트|기자회견/, m: 'share', s: 1 },
  { re: /영입|스카우트/, m: 'growth', s: 1 }, { re: /영입|스카우트/, m: 'cash', s: -1 },
  { re: /판매가 인상|운임 할증|가격.*인상/, m: 'cash', s: 1 },
  { re: /판매가 인상|운임 할증|가격.*인상/, m: 'share', s: -1 },
  { re: /설립 추진|현지 법인 증설/, m: 'growth', s: 1 },
  { re: /설립 착수|현지 법인 설립/, m: 'cash', s: -1 }
];

const WEAK = [

  { re: /철수$|^포기$|시장 포기|수출 포기/, m: 'share', s: -1 },
  { re: /인수 단행|인수 공세|LOI 서명|합병 수용/, m: 'cash', s: -1 },
  { re: /인수 단행|인수 공세|합병 수용/, m: 'share', s: 1 },
  { re: /조기 합의|전면 협조|자료 제출|협약 서명|가족회의식 화해/, m: 'risk', s: -1 },
  { re: /법적 대응|소송전 돌입|법정 공방|법정 대항|로비 강화|전면 법전/, m: 'risk', s: 1 },
  { re: /프리미엄 사수|목표가 사수|원가 방어|현행 유지/, m: 'share', s: -1 },
  { re: /복지|임금 인상|연봉|스톡옵션|포상/, m: 'cash', s: -1 },
  { re: /독주 선언|돌파구 공개|론칭/, m: 'growth', s: 1 },
  { re: /할인 프로모션|부분 무료화|가격 추격/, m: 'cash', s: -1 },
  { re: /할인 프로모션|부분 무료화|가격 추격|입점 계약/, m: 'share', s: 1 },
  { re: /잔류 보상|복직 수용/, m: 'growth', s: 1 },
  { re: /구조조정|희망퇴직|통폐합|재편 강행/, m: 'cash', s: 1 },
  { re: /안전 점검|보안 감사|품질 우선|완성도 우선/, m: 'risk', s: -1 }
];

const METERS = ['cash', 'growth', 'share', 'risk'];
const MNAMES = { cash: '현금', growth: '성장률', share: '점유율', risk: '리스크' };

console.log('=== 개연성 감사 시작 ===\n');

let hist = [0, 0, 0, 0, 0];
const bandOf = v => {
  const a = Math.abs(v);
  if (a <= 3) return 0;
  if (a <= 7) return 1;
  if (a <= 12) return 2;
  if (a <= 18) return 3;
  return 4;
};

for (const c of MECO.cards) {
  if (c.kind === 'system') continue;

  for (const side of ['left', 'right']) {
    const o = c[side];
    const fx = o.fx || {};
    const label = o.label || '';
    const hayStrong = label;
    const hayWeak = label + ' ' + c.title;
    const vals = [];

    for (const k of METERS) {
      let v = fx[k];
      if (v == null) continue;
      v = Array.isArray(v) ? Math.round((v[0] + v[1]) / 2) : v;
      vals.push({ k, v });
      hist[bandOf(v)]++;
    }

    /* 구조 검사 */
    if (!vals.length) { flag(c.id, side, '효과 없음'); continue; }
    const maxAbs = Math.max(...vals.map(x => Math.abs(x.v)));
    if (c.kind === 'crisis' && maxAbs < 10) flag(c.id, side, '위기 카드 주효과 미달(' + maxAbs + ')');
    if (c.kind !== 'crisis' && maxAbs < 5) flag(c.id, side, '주효과 없음(최대 ' + maxAbs + ')');
    if (vals.length > 3) flag(c.id, side, '미터 4개 이상 동시 타격');
    const ones = vals.filter(x => Math.abs(x.v) === 1).map(x => MNAMES[x.k]);
    if (ones.length) flag(c.id, side, '미세값(±1): ' + ones.join(','));
    const bigs = vals.filter(x => Math.abs(x.v) > 22 && c.kind !== 'crisis').map(x => MNAMES[x.k]);
    if (bigs.length) flag(c.id, side, '과대치(>22): ' + bigs.join(','));

    /* 양면 무의미 선택 검사는 후처리에서 */

    /* 시맨틱 검사 */
    for (const r of STRONG) {
      if (!r.re.test(hayStrong)) continue;
      const hit = vals.find(x => x.k === r.m);
      if (!hit) { flag(c.id, side, '[필수누락] "' + (label.match(r.re) || [''])[0] + '" → ' + MNAMES[r.m] + ' 효과 없음'); }
      else if (Math.sign(hit.v) !== r.s) { flag(c.id, side, '[부호위반] "' + (label.match(r.re) || [''])[0] + '" → ' + MNAMES[r.m] + ' 기대 ' + (r.s > 0 ? '+' : '-') + ' 실제 ' + (hit.v > 0 ? '+' : '') + hit.v); }
    }
    for (const r of WEAK) {
      if (!r.re.test(hayWeak)) continue;
      const hit = vals.find(x => x.k === r.m);
      if (hit && Math.sign(hit.v) !== r.s) { flag(c.id, side, '[부어반] weak "' + (hayWeak.match(r.re) || [''])[0] + '" → ' + MNAMES[r.m] + ' 기대 ' + (r.s > 0 ? '+' : '-') + ' 실제 ' + (hit.v > 0 ? '+' : '') + hit.v); }
    }
  }

  /* 양면 무의미 선택: 같은 미터 같은 부호 ±2 이내 */
  const keys = new Set([...Object.keys(c.left.fx), ...Object.keys(c.right.fx)]);
  for (const k of keys) {
    const L = c.left.fx[k], R = c.right.fx[k];
    if (L == null || R == null) continue;
    const lv = Array.isArray(L) ? (L[0] + L[1]) / 2 : L;
    const rv = Array.isArray(R) ? (R[0] + R[1]) / 2 : R;
    if (Math.sign(lv) === Math.sign(rv) && Math.abs(lv - rv) <= 2) {
      flag(c.id, '-', '양선택지 동일(' + MNAMES[k] + ' ' + lv.toFixed(0) + ' vs ' + rv.toFixed(0) + ') — 선택 무의미');
    }
  }
}

console.log('\n=== 크기 분포 (미세/소/중/대/특) ===');
console.log('  ', hist.join(' / '), ' 합계', hist.reduce((a, b) => a + b, 0));

console.log('\n총 이슈:', issues, '건');

/* 루프 게이트: loop/baseline.json의 auditIssues보다 이슈가 많으면 실패 */
let baseline = Infinity;
try {
  baseline = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'loop', 'baseline.json'), 'utf8')).auditIssues;
} catch (e) { /* 베이스라인 없으면 관찰 전용 */ }
if (issues > baseline) {
  console.error('이슈 ' + issues + '건 > 베이스라인 ' + baseline + '건 — 새 이슈를 줄이거나 카드를 수정하세요');
  process.exit(1);
}
