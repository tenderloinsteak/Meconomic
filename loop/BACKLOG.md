# 작업 큐 (위에서부터 우선)

- [x] t1-cards-1: 티어1 카드 +8 (s017~s024, macro2/industry2/company1/person2/crisis1) — t1 커버리지 18→26
- [x] t2-cards-1: 티어2 카드 +6 (e017~e022, macro2/person2/industry1/company1) — t2 27→33
- [x] chain-coverage-1: 4000회 장시간 시뮬로 29/29 전부 관측 확인 — 결함 아님, 저확률 티어 윈도(t1 uni / t4 suc) 표본 분산
- [x] tool-chain-graph: tools/chain-graph.js 작성 — next 무결성·follow 고립·사이클·엔트리 윈도 검사, 게이트 4번에 등록
- [x] achieve-1: 업적 +4 (ach_firstfall/ach_qc1/ach_tier3/ach_fame200, data+engine 동기화)
- [x] ending-1: 노사 대타협 체인(chain_lab_1~3, tiers[3,4]) + 엔딩 2종(end_labor_pact/end_esop) — 엔딩 22→24
- [ ] engine-map-1: engine.js 내부 구역 주석 지도 정리 (동작 변경 없음)
- [ ] feat-codex: 수집 카드 도감 화면 — 설계안을 PROGRESS에 먼저 남기고 착수
- [ ] smoke-miss-report: smoke-test.js가 미관측 체인 id를 출력하도록 개선 (28/29일 때 어느 카드인지 바로 알 수 있게)
