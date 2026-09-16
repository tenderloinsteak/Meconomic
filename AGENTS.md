# MECONOMIC — Agent Rules

Reigns식 스와이프 경영 시뮬레이션. 빌드 없는 바닐라 JS PWA.
상세 설계는 `docs/DESIGN.md`, 루프 상태는 `loop/`가 정본.

## 구조

- `js/data.js` — 카드·엔딩·업적·해금 데이터 (IIFE, `window.MECO` 네임스페이스)
- `js/engine.js` — 게임 엔진 (단일 IIFE)
- `js/portraits.js` — 절차적 SVG 아바타 / `js/sky.js` — 파랄럭스 배경
- `tools/` — Node 검증 스크립트 (런타임과 무관)
- `loop/` — 자율 개선 루프 상태 파일

## 불변식 (변경하려면 사람 승인 필요)

- 빌드 도구·런타임 의존성 추가 금지. ES module 금지 — `file://` 직접 실행 유지.
- 4개 미터 `cash/growth/share/risk`, 0~100, 양극단 도달 시 엔딩.
- 카드 스키마: `c(id, domain, kind, actor, title, text, [좌라벨, 좌fx], [우라벨, 우fx], opts)`
- ID 프리픽스: `s/e/d/b` = 티어1~4 전용 · `m/i/co/p` = 메인 풀(번호별 해금) · `x` = 위기 · `n/g` = 후반 해금 · `chain_*` = 서사
- 캐시 자산(`js/`, `css/`, `index.html`, `sw.js` 등 ASSETS 목록)을 바꾸면 `sw.js`의 `CACHE` 버전 +1
- 카드 문체: 담백한 보고체, `text`는 2인칭 상황 제시 1~2문장. 기존 카드 톤을 따른다.

## 게이트 (순서대로, 전부 통과해야만 커밋)

1. `node --check js/data.js js/engine.js js/portraits.js js/sky.js`
2. `node tools/smoke-test.js` → exit 0
3. `node tools/audit.js` → exit 0 (이슈 수 ≤ `loop/baseline.json`의 auditIssues)
4. `node tools/chain-graph.js` → exit 0 (WARN 허용, FAIL 금지)
5. `node tools/dup-text.js` → exit 0 (제목 유사도 FAIL 금지, WARN 허용)

## 루프

한 사이클 = `loop/ITERATION.md` 절차 정확히 1회. 작업 선택·기록·중단 규칙은 그 파일이 정본.
