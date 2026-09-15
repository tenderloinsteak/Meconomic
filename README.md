# MECONOMIC

스와이프로 하는 경영 시뮬레이션 게임 (Reigns 스타일). 카드를 좌/우로 밀어 이진 선택하고,
현금·성장률·점유율·리스크 4개 지표를 극단(0 또는 100)에 닿지 않게 균형 잡는다.

## 실행

```bash
python3 -m http.server 8080   # 이 디렉터리에서
# → http://localhost:8080
```

- `file://`로 직접 열어도 게임은 동작(서비스워커·PWA 설치만 비활성).
- 빌드 없음 · 런타임 의존성 없음 (폰트만 jsdelivr CDN, 실패 시 시스템 폰트 폴백).

## 검증

```bash
node tools/smoke-test.js   # 무결성 체크 + 전략별 600회 생존 시뮬레이션
node tools/audit.js        # 카드 fx 개연성 린트
```

## 구조

- `index.html` / `css/style.css` / `sw.js` / `manifest.webmanifest` — PWA 골격
- `js/data.js` — 카드 247장 · 엔딩 22종 · 업적 22종 · 업그레이드 데이터
- `js/engine.js` — 게임 엔진 (단일 IIFE, `window.MECO` 네임스페이스)
- `js/portraits.js` — 절차적 SVG 아바타 / `js/sky.js` — 파랄럭스 야경 배경
- `tools/` — Node 검증 스크립트 (런타임과 무관)
- `docs/DESIGN.md` — 설계 문서

진행 상태는 `meco_*` localStorage 키에 저장. 백업/복원은 설정 패널에서.
