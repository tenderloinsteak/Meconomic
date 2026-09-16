# 루프 진행 로그 (append-only)

000 | baseline | 스캐폴드 작성 + 베이스라인 측정 | smoke PASS · audit 0
001 | t1-cards-1 | 티어1 카드 8장 추가 (s017~s024), t1 18→26 | smoke PASS · audit 0 (1건 자가수정) · sw v19
002 | t2-cards-1 | 티어2 카드 6장 추가 (e017~e022), t2 27→33 | smoke PASS · audit 0 · sw v20
003 | chain-coverage-1 | 4000회 시뮬로 체인 29/29 전수 관측 — 28/29는 표본 분산, 결함 아님 | 게이트 해당없음(분석만)
004 | tool-chain-graph | tools/chain-graph.js 추가, 게이트 등록. 엔트리 11종·사이클0·WARN 1(chain_uni_1 좁은 윈도) | chain-graph PASS
005 | achieve-1 | 업적 4종 추가 (22→26), 기존 트리거 재사용 | smoke PASS · audit 0 · sw v21
006 | ending-1 | 노사 대타협 체인 3장 + 엔딩 2종(백년 협약/사원들의 회사). 엔딩 22→24, 체인 관측 31/32 | smoke PASS · audit 0 · chain-graph PASS · sw v22
007 | engine-map-1 | engine.js 헤더에 13구역 색인 추가 | gates PASS (주석만)
007b | feat-codex | 사건 도감 이미 구현됨 확인(meco_seen+pbCodex) — 큐에서 제거 | -
008 | smoke-miss-report | smoke-test 미관측 체인 id 출력 추가 — 이번 런 32/32 | smoke PASS · audit 0
009 | tool-dup-text | dup-text.js 작성. s022↔i008 유사(0.56) 적발→s022 재작성(앱 심사 지연). WARN 11건 잔존 | 전 게이트 PASS · sw v22
010 | tool-death-causes | death-causes.js 추가. 무작위 사망 93.5%가 현금↓, fx 총량 cash -1414(유입630/유출2044) 비대칭 확인 — 리밸런스 작업 큐잉 | 게이트 해당없음(신규 도구)
011 | cash-rebalance-1 | 현금 유입 카드 10장(x009~x010 구원 포함). 사망 편중 93.5→92.6% — 카드 추가만으론 부족, 메커니즘 레벨 후속 큐잉 | smoke PASS · audit 0 · sw v23
012 | common-cards-1 | 공통 카드 8장(현금 유입 6면). dup-text가 p022↔p003 중복(0.63) 적발→교체 | smoke PASS · audit 0 · dup WARN12 · sw v24
014 | cash-rebalance-2 | 설계안 작성(loop/CASH-REBALANCE-PROPOSAL.md): 결산 매출 +4 시 현금↓사망 79→37%, 중앙값 +20Q로 대역 이탈 → 사람 승인 필요 | 분석만, 코드 변경 없음
015 | tool-coverage | coverage.js 추가 — crisis 도메인 최빈칸(12~18장) 확인, 해금 분포 리포트 | 게이트 해당없음(신규 도구)
016 | crisis-cards-1 | 위기 카드 4장 추가(x011~x014), audit이 x013 주효과 미달 적발→+10 보정 | smoke PASS · audit 0 · sw v26
017 | errata | 기록 정정 — loop(014) 커밋에 chain-new-1 구현(chain_del_1~3+end_survivor/end_rebuild)이 '코드 변경 없음'으로 미기록 포함 확인 → BACKLOG [x]·METRICS 최신화. 015+016은 loop(016) 단일 커밋에 병합, 013 번호 생략 확인. data.js '서사 CHAIN (8)→(22)' 헤더·ITERATION 게이트 수 표기 정정 | smoke PASS · audit 0 · sw v27
