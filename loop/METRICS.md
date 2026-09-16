# 메트릭 (최신: 이터레이션 006)

| 항목 | 값 |
|---|---|
| 카드 수 | 264 (macro 38 · industry 49 · company 82 · person 47 · crisis 19 · chain 29 · 기타 3) |
| 티어 커버리지 | common 152 · t1 26 · t2 33 · t3 53 · t4 57 |
| 엔딩 / 업적 | 24 / 26 |
| 생존 중앙값 | L=11 · R=12 · random=32 · smart=218 |
| 체인 관측 | 31/32 (저확률 티어 윈도 — 결함 아님, 003 참조) |
| audit 이슈 | 0 |

## 허용 대역 (벗어나면 사람 승인 필요)

- L med ≤ 22 · R med ≤ 24 · random med 14~36
- audit 이슈 수 ≤ `loop/baseline.json`
- 카드 수 하한 200 → 추가만 허용, 삭제는 사람 승인
