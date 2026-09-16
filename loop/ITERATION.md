# 루프 이터레이션 절차

매 사이클 이 절차를 정확히 1회 수행한다. 두 작업을 한 사이클에 섞지 않는다.

## 절차

1. **읽기** — `loop/PROGRESS.md` 끝 10줄, `git log --oneline -5`, `loop/BACKLOG.md`를 읽고 직전 상태를 파악한다.
2. **선택** — BACKLOG의 미완료·비blocked 최상위 1건을 고른다. 큐가 비어 있으면 `loop/ROADMAP.md` 축에서 새 작업을 생성해 BACKLOG에 추가한 뒤 그중 1건을 수행한다.
3. **구현** — 최소 diff(목표 ≤ 400줄). 작업 범위 밖 리팩터·손질 금지.
4. **게이트** — `AGENTS.md`의 전체 게이트를 순서대로 실행한다.
   - 실패 시: 고치거나, 못 고치면 `git checkout -- .`로 이번 사이클 변경을 전부 되돌린다. 빨간 상태 커밋 금지.
5. **기록**
   - BACKLOG: 해당 작업 `[x]` 처리 + 작업 중 발견한 후속 작업을 큐 맨 아래 `- [ ]`로 추가
   - PROGRESS: `NNN | task-id | 한 줄 요약 | 게이트 결과` 한 줄 append
   - METRICS: smoke-test 수치·audit 이슈 수를 최신값으로 갱신
   - audit 이슈 수가 줄었으면 `loop/baseline.json`의 auditIssues도 그 값으로 낮춘다(래칫 — 다시 올리지 않는다)
6. **커밋** — `loop(NNN): <task-id> <요약>`. ASSETS 캐시 자산을 건드렸으면 `sw.js` CACHE 버전 +1을 같은 커밋에 포함.

## 중단·우회 규칙

- 같은 task-id로 게이트 2회 연속 실패 → BACKLOG에 `(blocked: 사유)` 표시 후 다음 작업으로 이동. 3회째 시도 금지.
- 허용 대역(`loop/METRICS.md`)이나 게이트 기준 자체를 바꾸는 변경은 사람 승인 없이 금지.
- 사람의 명시적 중단 지시가 있으면 그 즉시 깨끗한 상태로 멈춘다.
