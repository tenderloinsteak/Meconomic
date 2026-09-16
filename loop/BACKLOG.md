# 작업 큐 (위에서부터 우선)

- [x] t1-cards-1: 티어1 카드 +8 (s017~s024, macro2/industry2/company1/person2/crisis1) — t1 커버리지 18→26
- [x] t2-cards-1: 티어2 카드 +6 (e017~e022, macro2/person2/industry1/company1) — t2 27→33
- [x] chain-coverage-1: 4000회 장시간 시뮬로 29/29 전부 관측 확인 — 결함 아님, 저확률 티어 윈도(t1 uni / t4 suc) 표본 분산
- [x] tool-chain-graph: tools/chain-graph.js 작성 — next 무결성·follow 고립·사이클·엔트리 윈도 검사, 게이트 4번에 등록
- [x] achieve-1: 업적 +4 (ach_firstfall/ach_qc1/ach_tier3/ach_fame200, data+engine 동기화)
- [x] ending-1: 노사 대타협 체인(chain_lab_1~3, tiers[3,4]) + 엔딩 2종(end_labor_pact/end_esop) — 엔딩 22→24
- [x] engine-map-1: engine.js 헤더에 13구역 색인 추가 (기존 섹션 주석 활용, 동작 변경 없음)
- [x] feat-codex: 기구현 확인 — meco_seen 추적 + 사건 도감 패널(engine.js ~1486) 존재. 추가 작업 불필요
- [x] smoke-miss-report: 미관측 체인 id 출력 추가 — 이번 런 32/32 전수 관측
- [x] tool-dup-text: tools/dup-text.js 작성(제목 trigram·전문 bigram) — s022↔i008 실제 유사 카드 적발 후 s022 재작성, 게이트 5번 등록
- [x] common-cards-1: 공통 카드 +8 (m025~m026/i024~i025/co026~co027/p021~p022). p022는 p003과 제목 중복→'회고 글 확산'으로 교체
- [x] chain-new-1: 상장폐지 방어 체인 chain_del_1~3 (tiers[3,4], cond: listed + cash≤35|risk≥55) + 엔딩 end_survivor/end_rebuild — loop(014) 커밋에 미기록 포함돼 있었음, 017에서 확인·정정
- [x] tool-death-causes: tools/death-causes.js — 사망 원인 미터×방향 집계. 발견: 무작위 전략 사망의 93.5%가 현금↓
- [x] cash-rebalance-1: 현금 유입 카드 10장 추가(x009/x010 구원 + s/e/d/b 각 2장). 사망 편중 93.5→92.6% 미세 개선 — 구조적 부족, 후속 필요
- [ ] cash-rebalance-2 (blocked: 사람 승인 대기) — 설계안 loop/CASH-REBALANCE-PROPOSAL.md. 티어별 결산 매출 +2~5. 대역 조정 필요
- [ ] common-cards-2: m/i/co/p 신규 카드 시 현금 유입 선택지 비율 상향 (cash+ 제공 카드 88→110 목표)
- [x] tool-coverage: tools/coverage.js — 도메인×티어 매트릭스 + 해금 분포 + 빈 칸 TOP8 자동 지목 (자가 시드, 축D)
- [x] crisis-cards-1: 위기 카드 +4 (x011~x014) — cash_high/growth_low/share_low/risk_high 극단 2번째 구원 카드 (자가 시드, coverage 결과 기반)
