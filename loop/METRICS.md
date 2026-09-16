# 메트릭 (최신: 이터레이션 001)

| 항목 | 값 |
|---|---|
| 카드 수 | 255 (macro 36 · industry 48 · company 81 · person 45 · crisis 19 · chain 26) |
| 티어 커버리지 | common 152 · t1 26 · t2 27 · t3 49 · t4 57 |
| 엔딩 / 업적 | 22 / 22 |
| 생존 중앙값 | L=11 · R=12 · random=32 · smart=231 |
| 체인 관측 | 28/29 (미관측 1장 — tier 윈도 추정, 결함 아님) |
| audit 이슈 | 0 |

## 허용 대역 (벗어나면 사람 승인 필요)

- L med ≤ 22 · R med ≤ 24 · random med 14~36
- audit 이슈 수 ≤ `loop/baseline.json`
- 카드 수 하한 200 → 추가만 허용, 삭제는 사람 승인
