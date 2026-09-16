'use strict';
/* MECONOMIC — 이벤트 데이터베이스 v2
 * 도메인: macro industry company person crisis chain system
 * tiers: [1스타트업 2중소 3중견 4대기업] — 없으면 전 규모 공통
 */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  root.MECO = root.MECO || {};

  function c(id, domain, kind, actor, title, text, left, right, o) {
    const card = {
      id, domain, kind, actor, title, text,
      left: { label: left[0], fx: left[1] || {} },
      right: { label: right[0], fx: right[1] || {} }
    };
    if (o) {
      if (o.cond) card.cond = o.cond;
      if (o.once) card.once = true;
      if (o.weight != null) card.weight = o.weight;
      if (o.tiers) card.tiers = o.tiers;
      if (o.nextL) card.left.next = o.nextL;
      if (o.nextR) card.right.next = o.nextR;
      if (o.flL) card.left.flags = o.flL;
      if (o.flR) card.right.flags = o.flR;
      if (o.endL) card.left.end = o.endL;
      if (o.endIfL) card.left.endIf = o.endIfL;
      if (o.endR) card.right.end = o.endR;
      if (o.endIfR) card.right.endIf = o.endIfR;
      if (o.follow) card.follow = true;
    }
    return card;
  }

  root.MECO.TIERS = [
    { name: '스타트업', at: 1 },
    { name: '중소기업', at: 10 },
    { name: '중견기업', at: 26 },
    { name: '대기업', at: 48 }
  ];

  root.MECO.DOMAINS = {
    macro:    { name: '거시', kindLabel: '대응 필요' },
    industry: { name: '산업', kindLabel: '대응 필요' },
    company:  { name: '기업', kindLabel: '결정 필요' },
    person:   { name: '개인', kindLabel: '결정 필요' },
    crisis:   { name: '위기', kindLabel: '긴급' },
    chain:    { name: '서사', kindLabel: '연속 사건' },
    system:   { name: '결산', kindLabel: '정기 보고' }
  };

  root.MECO.ENDINGS = {
    cash_low:    { t: '부도', type: 'fall', icon: 'death', d: '현금이 바닥났다. 거래처 대금은 밀리고 은행은 지급을 거부했다. 회사는 파산 보호를 신청했고 당신의 이름은 시장에서 지워진다.' },
    cash_high:   { t: '주주들의 반란', type: 'fall', icon: 'death', d: '금고는 넘치지만 투자는 없었다. 활동주 펀드가 비효율 경영을 공격했고 이사회는 만장일치로 당신을 해임했다.' },
    growth_low:  { t: '정체의 늪', type: 'fall', icon: 'death', d: '멈춘 성장 그래프 앞에서 주주들이 등을 돌렸다. 주가 폭락, 긴급 이사회, 경질 발표까지 사흘이 걸리지 않았다.' },
    growth_high: { t: '과열의 대가', type: 'fall', icon: 'death', d: '무리한 확장 끝에 대형 품질 사고가 터졌다. 불타는 창고와 함께 쌓아온 신뢰도 재로 날아갔다.' },
    share_low:   { t: '시장의 변두리', type: 'fall', icon: 'death', d: '점유율을 잃은 기업은 협상 테이블에 초대받지 못했다. 훗날 뉴스 속 한 줄, 흡수 합병으로 이름이 사라졌다.' },
    share_high:  { t: '독점규제의 칼날', type: 'fall', icon: 'death', d: '시장 전체를 움켜쥔 기업에게 규제의 칼이 내려왔다. 사업 분할 명령과 함께 경영진 교체가 단행됐다.' },
    risk_low:    { t: '석화된 조직', type: 'fall', icon: 'death', d: '너무 안전한 경영은 조직을 천천히 썩혔다. 기회를 놓친 이사회는 더 이상 당신에게 미래를 묻지 않았다.' },
    risk_high:   { t: '폭발', type: 'fall', icon: 'death', d: '쌓아올린 리스크가 터졌다. 대형 사고, 횡령, 연쇄 부도. 검찰 수사 착수 소식과 함께 이사회는 침묵했다.' },

    end_scan_jail:   { t: '구속 영장', type: 'fall', icon: 'death', d: '은폐는 실패했다. 검찰이 경영진을 소환했고 조사관들은 회사 서랍을 통째로 가져갔다. 법원은 구속 영장을 발부했다.' },
    end_ipo_probe:   { t: '시세 조종 조사', type: 'fall', icon: 'death', d: '안정화 매매라던 것은 증권감독원의 서류가 되었다. 상장 첫 해, 당신의 이름은 공시 대상 명단에 오르고 이사회는 물러난다.' },

    end_heir:        { t: '승계의 완성', type: 'story', icon: 'win', d: '지휘봉을 넘기는 순간, 회사는 창업자보다 오래 살아남는 존재임을 증명했다. 박수 소리가 의사당을 채웠다.' },
    end_ma_integrated:{ t: '하나의 이름', type: 'story', icon: 'win', d: '두 회사가 완전히 하나가 되었다. 통합의 아픔 뒤에 조직도는 처음부터 다시 그려졌고, 시장은 새 이름을 외운다.' },
    end_green:       { t: '녹색 기준', type: 'story', icon: 'win', d: '자발적으로 만든 환경 협약이 업계 표준이 되었다. 규제 당국조차 이 문서를 인용한다.' },

    end_founder_out: { t: '창업 신화의 끝', type: 'story', icon: 'win', d: '명예회장과의 공개 결별은 시장을 떨게 했다. 회사는 더 이상 누군가의 회사가 아니라, 모두의 회사가 되었다.' },
    end_rival_win:   { t: '라이벌 격파', type: 'story', icon: 'win', d: '공개 승부에서 압도했다. 업계 지도가 다시 그려졌고 사람들은 이제 승자의 이름을 부른다.' },
    end_innovator:   { t: '혁신의 초상', type: 'story', icon: 'win', d: '세계 최초의 상용화. 잡지 표지가 당신을 장식했고 연구실에서는 누군가 울음을 터뜨렸다.' },
    end_unicorn:     { t: '유니콘 등극', type: 'story', icon: 'win', d: '10억 달러. 숫자가 회사의 별명이 되었다. 벽에 걸린 데모데이 사진이 어제 일처럼 새록새록 떠오른다.' },
    end_overseas:    { t: '해협을 건너다', type: 'story', icon: 'win', d: '현지 법인이 첫 흑자를 냈다. 다른 언어로 된 만세소리가 사무실 창을 넘어 들려온다.' },
    end_tech_std:    { t: '표준의 왕좌', type: 'story', icon: 'win', d: '차세대 규격 논쟁은 끝났다. 업계 전체가 우리 문법으로 말하게 되었다.' },
    end_labor_pact:  { t: '백년 협약', type: 'story', icon: 'win', d: '무파업 협약에 두 대표가 서명했다. 업계 교과서에 실릴 노사 문서가 탄생했다.' },
    end_esop:        { t: '사원들의 회사', type: 'story', icon: 'win', d: '우리사주조합 발표에 구내식당이 축제장이 됐다. 이 회사는 이제 진짜 모두의 것이다.' },
    end_survivor:    { t: '벼랑 끝 생존', type: 'story', icon: 'win', d: '상장폐지 기로에서 돌아왔다. 거래소 게시판의 종목코드가 다시 정상으로 바뀐다.' },
    end_rebuild:     { t: '재기의 결단', type: 'story', icon: 'win', d: '스스로 간판을 내렸다. 비상장사로 다시 시작한 회사는 오히려 가벼워졌다.' },
    st_decade:       { t: '십년의 경영', type: 'story', icon: 'win', d: '40개 분기. 십 년. 당신의 회사는 이제 지역의 지형 그 자체다.' },
    st_legend:       { t: '산업의 전설', type: 'story', icon: 'win', d: '백 분기 동안 무너지지 않은 저울. 시장은 당신을 전설이라 부르기 시작했다.' },
    win_worldclass:  { t: '월드클래스', type: 'win', icon: 'win', d: '상장사가 된 당신의 회사가 세계 시장에서 이름을 알린다. 네 개의 저울 위에서 완벽한 균형을 잡아낸 경영자, 시장은 당신을 그렇게 부른다.' }
  };

  root.MECO.FALL_KEYS = [
    'cash_low', 'cash_high', 'growth_low', 'growth_high',
    'share_low', 'share_high', 'risk_low', 'risk_high',
    'end_scan_jail', 'end_ipo_probe'
  ];

  root.MECO.ACHIEVEMENTS = [
    /* ring1 */
    { id: 'ach_year', t: '첫해 무사히', d: '한 임기를 8분기 이상 유지했다', ring: 1, pre: [] },
    { id: 'ach_daily', t: '오늘도 출근', d: '데일리 도전에 참여했다', ring: 1, pre: [] },
    { id: 'ach_story3', t: '서사의 장인', d: '서사 엔딩 3개를 발견했다', ring: 1, pre: [] },
    { id: 'ach_listed', t: '첫 상장', d: 'IPO를 완수했다', ring: 1, pre: [] },
    { id: 'ach_firstfall', t: '첫 몰락', d: '처음으로 몰락 엔딩을 맞았다', ring: 1, pre: [] },
    { id: 'ach_qc1', t: '소방수 입문', d: '위기 사건을 처음으로 처리했다', ring: 1, pre: [] },
    /* ring2 */
    { id: 'ach_sme', t: '중소 반열', d: '회사를 중소기업으로 키웠다', ring: 2, pre: ['ach_year'] },
    { id: 'ach_term30', t: '불멸의 임기', d: '한 임기를 30분기 이상 유지했다', ring: 2, pre: ['ach_year'] },
    { id: 'ach_grade_s', t: 'S급 결산', d: '결산에서 S등급을 받았다', ring: 2, pre: ['ach_year'] },
    { id: 'ach_stories6', t: '이야기꾼', d: '여섯 개의 서사·영광 엔딩을 발견했다', ring: 2, pre: ['ach_story3'] },
    { id: 'ach_skiller', t: '선구 경영인', d: '업그레이드 세 개를 해금했다', ring: 2, pre: [] },
    { id: 'ach_pure', t: '균형의 미학', d: '편향 압박 없이 20분기를 버텼다', ring: 2, pre: ['ach_year'] },
    { id: 'ach_tier3', t: '중견 반열', d: '회사를 중견기업으로 키웠다', ring: 2, pre: ['ach_sme'] },
    /* ring3 */
    { id: 'ach_bigcorp', t: '대기업 반열', d: '회사를 대기업으로 키웠다', ring: 3, pre: ['ach_sme'] },
    { id: 'ach_dynasty', t: '왕조의 시대', d: '5대 CEO를 배출했다', ring: 3, pre: ['ach_term30'] },
    { id: 'ach_crisis10', t: '소방 단장', d: '위기 사건을 누적 10건 넘게 처리했다', ring: 3, pre: ['ach_pure'] },
    { id: 'ach_recover', t: '불굴의 재기', d: '회생절차 이후 다시 성장에 성공했다', ring: 3, pre: ['ach_grade_s'] },
    { id: 'ach_reorg', t: '회생의 기술', d: '회생절차를 완수했다', ring: 3, pre: ['ach_sme'] },
    { id: 'ach_stories_all', t: '모든 결말의 목격자', d: '열한 개의 서사·영광 엔딩을 모두 발견했다', ring: 3, pre: ['ach_stories6'] },
    { id: 'ach_decade', t: '십 년 묵은 회사', d: '누적 40분기를 넘겼다', ring: 3, pre: ['ach_term30'] },
    { id: 'ach_fame200', t: '명망가', d: '누적 명성 200을 모았다', ring: 3, pre: ['ach_skiller'] },
    /* ring4 */
    { id: 'ach_worldclass', t: '월드클래스', d: '월드클래스 엔딩에 도달했다', ring: 4, pre: ['ach_bigcorp'] },
    { id: 'ach_century', t: '백 분기 클럽', d: '누적 100분기를 돌파했다', ring: 4, pre: ['ach_decade'] },
    { id: 'ach_all8', t: '몰락 수집가', d: '모든 몰락 엔딩을 발견했다', ring: 4, pre: ['ach_crisis10'] },
    { id: 'ach_rich', t: '자본가', d: '누적 명성 500을 모았다', ring: 4, pre: ['ach_skiller'] },
    { id: 'ach_meta', t: '경영의 달인', d: '열다섯 개의 업적을 달성했다', ring: 4, pre: ['ach_recover'] }
  ];

  root.MECO.LEGACY = [
    { id: 'lg_start', t: '출발 발판', d: '모든 경영 시작 시 전 지표 +5', cost: 25 },
    { id: 'lg_earn', t: '결산 가산점', d: '결산 평가가 한 단계 관대해진다', cost: 35 },
    { id: 'lg_pity', t: '업계 인맥 촉진', d: '숨은 사건 체인이 더 빨리 등장한다', cost: 30 },
    { id: 'lg_ins', t: '회생 여력 확보', d: '회생 재사용 대기 40 → 28분기', cost: 45 },
    { id: 'lg_tax', t: '규모의 법인 체계', d: '규모의 세금 강도 -30%', cost: 60 }
  ];

  root.MECO.SKILLS = [
    { id: 'sk_ledger', br: 'intel', t: '장부 공개', d: '게이지에 미터 근사치가 표시된다 (≈10 단위)', cost: 30 },
    { id: 'sk_exact', br: 'intel', t: '정밀 회계', d: '모든 미터 수치를 정확하게 표시한다', cost: 80, req: 'sk_ledger' },
    { id: 'sk_forecast', br: 'intel', t: '리서치 데크', d: '스와이프 프리뷰에 예상 변동 수치까지 표시한다', cost: 60, req: 'sk_ledger' },
    { id: 'sk_alert', br: 'ops', t: '조기 경보 체계', d: '위험 구역에 진입하면 즉시 알려준다', cost: 40 },
    { id: 'sk_stabil', br: 'ops', t: '거버넌스 강화', d: '편향 압박이 6회부터 시작되도록 완화된다', cost: 90, req: 'sk_alert' },
    { id: 'sk_heir', br: 'ops', t: '후계자 교육', d: '후계 즉위 시 초기 재무가 한 단계 좋다', cost: 70, req: 'sk_alert' },
    { id: 'sk_story', br: 'grow', t: '서사 탐구', d: '숨겨진 사건 체인을 더 자주 만난다', cost: 50 },
    { id: 'sk_hints', br: 'grow', t: '엔딩 학자', d: '미발견 엔딩의 실마리를 보여준다', cost: 100, req: 'sk_story' },
    { id: 'sk_network', br: 'grow', t: '명성 네트워크', d: '명성 획득량이 25% 늘어난다', cost: 120, req: 'sk_story' }
  ];


  root.MECO.BOOSTS = [
    { id: 'b_fund', t: '긴급 자금 조달 계약', d: '다음 경영 시작 시 현금 +14', cost: 40, fx: { cash: 14 } },
    { id: 'b_pr', t: 'PR 캠페인 선행 계약', d: '다음 경영 시작 시 점유율 +8', cost: 40, fx: { share: 8 } },
    { id: 'b_audit', t: '사전 리스크 진단', d: '다음 경영 시작 시 리스크 -12', cost: 40, fx: { risk: -12 } },
    { id: 'b_strat', t: '전략 컨설팅 계약', d: '다음 경영 시작 시 성장률 +8 · 점유율 +4', cost: 60, fx: { growth: 8, share: 4 } }
  ];

  root.MECO.cards = [

    /* ===================== 거시 MACRO (26) ===================== */
    c('m001', 'macro', 'response', '연준 의장', '돌발 매파 피벗',
      '기준금리가 예상 밖으로 50bp 인상됐다. 자금 시장이 얼어붙는다.',
      ['즉시 가격 반영', { cash: +6, growth: -6 }],
      ['고정금리 버티기', { cash: -10, risk: +6 }]),

    c('m002', 'macro', 'response', '중앙은행 총재', '인하 사이클 개시',
      '인플레가 안정권에 들며 금리 인하 국면이 시작됐다. 자본 비용이 내려간다.',
      ['부채 저렴히 교체', { cash: +8, risk: -3 }],
      ['확장 베팅', { growth: +8, cash: -5 }]),

    c('m003', 'macro', 'response', '환 데스크', '원달러 1,400 돌파',
      '수출 대금은 불어나지만 수입 원가가 치솟는다. 헤지 여부를 묻는다.',
      ['전량 헤지', { cash: -6, risk: -8 }],
      ['판매가 전가', { cash: +7, share: -6 }]),

    c('m004', 'macro', 'response', '물류 책임자', '국제 유가 30% 급등',
      '해상 운임이 오르며 원가가 흔들린다.',
      ['운임 할증 부과', { share: -5, cash: +6 }],
      ['원가 흡수', { cash: -9, growth: -3 }]),

    c('m005', 'macro', 'response', '기획재정부', '종합 PMI 47 하회',
      '경기 선행지표가 어둡다. 이사회가 방침을 묻는다.',
      ['긴급 비용 절감', { growth: -7, cash: +9 }],
      ['역주행 투자', { cash: -11, growth: +7 }]),

    c('m006', 'macro', 'response', '통계청 발표', 'CPI 예상치 상회',
      '물가 상승률이 시장 예상을 뚫었다. 가격 전략을 다시 물어본다.',
      ['판매가 인상', { cash: +8, share: -6 }],
      ['가격 동결', { cash: -7, share: +6 }]),

    c('m007', 'macro', 'response', '중앙은행 총재', '디플레 경고등',
      '소비자들이 지갑을 닫기 시작했다. 통화 가치가 무너질지도 모른다.',
      ['할인 프로모션', { growth: +6, cash: -7 }],
      ['목표가 사수', { cash: +2, growth: -5 }]),

    c('m008', 'macro', 'response', '연준 의장', '양적 축소 가속',
      '시중 자금이 빠져나가고 조달 비용이 오른다.',
      ['현금 미리 확보', { cash: +7, growth: -6 }],
      ['무시하고 확장', { growth: +6, risk: +7 }]),

    c('m009', 'macro', 'response', '산업통상자원부', '보조금 예산 공고',
      '정부가 전략산업에 대규모 보조금을 내걸었다. 입찰 경쟁은 치열할 것이다.',
      ['입찰 참여', { cash: -7, growth: +8, risk: +4 }],
      ['지켜보기', { growth: -4, share: -5 }],
      { tiers: [2, 3, 4] }),

    c('m010', 'macro', 'response', '국제통화펀드', '신흥시 환율 위기',
      '우리 법인이 있는 신흥국 통화가 폭락 중이다. 현지 지분을 어떻게 할 것인가.',
      ['현지 법인 철수', { cash: +9, share: -7 }],
      ['배수 진영', { cash: -8, share: +5, risk: +6 }]),

    c('m011', 'macro', 'response', '무역협회', '관세 폭탄 투하',
      '주력 수출품에 25% 관세가 붙었다. 공급망 결단이 필요하다.',
      ['생산기지 이전', { cash: -13, growth: +4, risk: -5 }],
      ['관세 흡수', { cash: -7, growth: -4 }]),

    c('m012', 'macro', 'response', 'CFO', '역사적 달러 강세',
      '환율 덕에 해외 매출 실적이 눈에 띄게 좋다.',
      ['수출 라인 집중', { cash: +10, growth: +5, share: -4 }],
      ['내외 균형 유지', { growth: -4, share: +5 }]),

    c('m013', 'macro', 'response', '언론 속보', '새 총재, 미스터리',
      '중앙은행 새 총재의 성향이 아직 알려지지 않았다. 어느 쪽에 걸까.',
      ['매파 대비', { cash: +6, growth: -5 }],
      ['비둘기 대비', { growth: +5, cash: -5 }]),

    c('m014', 'macro', 'response', '리스크 관리팀', 'PF 부실 확산',
      '부동산 프로젝트 파이낸싱 위험이 커진다. 우리도 노출이 있다.',
      ['노출 즉시 축소', { cash: -8, risk: -9 }],
      ['버티기', { risk: +7 }]),

    c('m015', 'macro', 'response', '국세청', '법인세 인하 단행',
      '세율 인하로 손에 쥔 현금이 늘었다. 주주들이 이미 손을 들고 있다.',
      ['주주 환원', { share: +8, cash: -6 }],
      ['R&D 재투자', { cash: -9, growth: +9, risk: +2 }]),

    c('m016', 'macro', 'response', '국민연금 기금', '스튜어드십 압박',
      '국민연금이 지배구조 개선안을 공식 요구했다.',
      ['개선안 수용', { risk: -8, cash: -4 }],
      ['외면', { share: -6, risk: +4 }]),

    c('m017', 'macro', 'response', '헤지펀드 매니저', '변동성 마천루',
      'VIX가 폭등하며 파생시장이 출렁인다. 기회이자 함정이다.',
      ['풀 헤지', { cash: -5, risk: -8 }],
      ['바닥 매수', { cash: -9, growth: +8, risk: +6 }]),

    c('m018', 'macro', 'response', '반도체 협회', '반도체 슈퍼사이클',
      '글로벌 IT 수요가 폭발한다. 캐패시티 선점 경쟁이 시작됐다.',
      ['설비 선점', { cash: -11, growth: +10 }],
      ['낙수 관망', { cash: +5, growth: -6 }],
      { tiers: [2, 3, 4] }),

    c('m019', 'macro', 'response', '환경부', '탄소배출 규제 고시',
      '신규 환경 규제가 우리 공장들을 겨냥하고 있다.',
      ['저탄소 설비 투자', { cash: -12, risk: -6, growth: +3 }],
      ['배출권 구매', { cash: -6, risk: +4 }]),

    c('m020', 'macro', 'response', '노동부', '최저임금 두 자릿수 인상',
      '인건비 구조가 흔들린다. 생산 현장이 주목하고 있다.',
      ['자동화 가속', { cash: -9, growth: +6, risk: +4 }],
      ['고용 유지', { cash: -6, growth: -5, share: +2 }]),

    c('m021', 'macro', 'response', '국무조정실', '규제 프리존 지정',
      '신사업 실험이 가능한 규제 샌드박스가 열렸다.',
      ['신사업 진입', { cash: -8, growth: +9, risk: +7 }],
      ['본업 방어', { growth: -4, share: +5 }]),

    c('m022', 'macro', 'response', '신용평가사', '국가 신용등급 강등',
      '외환시장이 출렁인다. 유동성 전략을 점검해야 한다.',
      ['외화 확보 강화', { cash: -5, risk: -6 }],
      ['내수 전환', { growth: -5, cash: +4 }]),

    c('m023', 'macro', 'response', '최고정보보호책임자', '전 세계 시스템 다운',
      '클라우드 업데이트 결함으로 전 세계 기업이 멈췄다. 우리 차례가 올지 모른다.',
      ['전면 점검', { cash: -7, risk: -7 }],
      ['역공 마케팅', { share: +6, risk: +6 }]),

    c('m024', 'macro', 'response', '구매 담당 임원', '엘니뇨 특보',
      '원재료 가격이 사흘 만에 20% 뛰었다.',
      ['원료 비축', { cash: -8, risk: -4, growth: +2 }],
      ['대체 원료 전환', { share: -5, cash: +3, risk: +5 }]),

    c('m025', 'macro', 'response', '통계청 보도', '소비 심리 반등',
      '소비자 심리지수가 두 분기 만에 반등했습니다. 수요가 돌아오고 있습니다.',
      ['프로모션 확대', { cash: -8, share: +7 }],
      ['보수적 재고 운영', { cash: +6, growth: -4 }]),

    c('m026', 'macro', 'response', '고용동향 리포트', '인재 시장 둔화',
      '경기 둔화로 우수 인재가 시장에 풀렸습니다.',
      ['핵심 인력 선점', { cash: -8, growth: +6 }],
      ['조직 슬림화', { cash: +7, growth: -6 }]),

    /* ===================== 산업 INDUSTRY (25) ===================== */
    c('i001', 'industry', 'response', '경쟁사 CEO', '가격 인하 포석',
      '1등 경쟁사가 전 제품군 가격 인하를 선언했다. 시장이 술렁인다.',
      ['가격 추격', { cash: -8, share: +6 }],
      ['프리미엄 사수', { share: -7, cash: +4 }]),

    c('i002', 'industry', 'response', 'IR 팀장', '경쟁사 초대형 조달',
      '경쟁사가 시총의 30%를 조달하며 판을 키우고 있다.',
      ['긴급 로드쇼', { cash: +6, risk: +4 }],
      ['실력으로 응수', { growth: +5, share: -4 }],
      { tiers: [3, 4] }),

    c('i003', 'industry', 'response', '업계 저널리스트', '빅테크, 우리 시장 진입',
      '거대 플랫폼이 우리 카테고리에 정식 진입을 발표했다.',
      ['파트너십 제안', { share: +5, risk: +5, growth: -2 }],
      ['정면 승부', { growth: +6, cash: -8 }]),

    c('i004', 'industry', 'response', '품질 보증 팀', '경쟁사 리콜 사태',
      '경쟁사 배터리 리콜로 안전 불감증이 번지고 있다.',
      ['업계 최초 안전 인증', { cash: -7, share: +6, risk: -4 }],
      ['마케팅 역공', { cash: +4, share: +3, risk: +6 }]),

    c('i005', 'industry', 'response', '조달 책임자', '핵심 협력사 파산',
      '부품 납품의 40%를 맡던 협력사가 부도 났다.',
      ['경쟁사 지분 인수', { cash: -12, risk: -6, share: +3 }],
      ['긴급 대체 조달', { cash: -6, growth: -4 }]),

    c('i006', 'industry', 'response', '최고기술책임자', '핵심 기술 오픈소스화',
      '우리가 독점하던 알고리즘이 오픈소스로 공개됐다.',
      ['오픈소스 적극 수용', { growth: +6, share: -5 }],
      ['차별화 계층 구축', { cash: -7, growth: +3, risk: -3 }]),

    c('i007', 'industry', 'response', '표준협회', '업계 표준 변경',
      '통신 프로토콜 표준이 바뀐다. 적응 비용이 만만치 않다.',
      ['조기 전환', { cash: -9, growth: +6 }],
      ['구표준 연명', { cash: +3, share: -6, risk: +4 }]),

    c('i008', 'industry', 'response', '유통 채널장', '유통 수수료 인상 통보',
      '주요 유통 채널이 수수료를 일괄 인상했다.',
      ['직영 채널 확장', { cash: -8, share: +4, risk: +3 }],
      ['인상 수용', { cash: -11, growth: -4 }]),

    c('i009', 'industry', 'response', '투자은행', '업계 M&A 물결',
      '경쟁사들이 합병으로 규모의 경제를 만들고 있다.',
      ['인수 공세', { cash: -12, share: +7, risk: +6 }],
      ['유기적 성장', { growth: +3, share: -5 }],
      { tiers: [3, 4] }),

    c('i010', 'industry', 'response', '노조 협상단', '업계 연합 파업',
      '업계 노조가 연합 파업에 돌입했다. 우리 조합도 움직인다.',
      ['조기 합의', { cash: -9, risk: -4 }],
      ['교대 근무 버티기', { growth: -7, risk: +6 }]),

    c('i011', 'industry', 'response', '공정거래위원회', '업계 전수 조사 착수',
      '공정위가 업계 전체 담합 정황을 조사한다고 밝혔다.',
      ['전면 자료 협조', { cash: -5, risk: -6 }],
      ['법적 대응', { cash: -8, risk: +7 }]),

    c('i012', 'industry', 'response', '제품 책임자', '경쟁사 플래그십 D-30',
      '경쟁사 신작이 30일 뒤 나온다. 우리 일정을 당길까.',
      ['출시 앞당기기', { growth: +7, risk: +8 }],
      ['완성도 우선', { cash: +2, share: -4, risk: -6 }]),

    c('i013', 'industry', 'response', '법무 책임자', '특허 소송 접수',
      '경쟁사가 우리 주력 기술에 특허 침해 소송을 걸었다.',
      ['조기 화해', { cash: -10, risk: -5 }],
      ['전면 법전', { cash: -4, risk: +9 }]),

    c('i014', 'industry', 'response', '인사 책임자', '업계 인재 전쟁',
      '경쟁사들이 핵심 인력을 몰배로 스카우트하고 있다.',
      ['급여 체계 개편', { cash: -9, growth: +4 }],
      ['사내 성장 프로그램', { cash: -4, growth: +8, risk: -2 }]),

    c('i015', 'industry', 'response', '원자재 협회', '원가율 일괄 인상',
      '협회가 단체로 원가율 인상을 통보했다.',
      ['장기 계약 체결', { cash: -7, risk: -6 }],
      ['공급선 다변화', { cash: -4, growth: +3, risk: +5 }]),

    c('i016', 'industry', 'response', '플랫폼 사업팀', '플랫폼 수수료 인상',
      '우리 매출의 60%가 오가는 플랫폼이 수수료를 올렸다.',
      ['자사몰 강화', { cash: -8, share: +3, risk: +3 }],
      ['플랫폼 이동', { cash: -5, growth: -5, risk: +7 }]),

    c('i017', 'industry', 'response', '보안 업계 소식통', '업계 대형 해킹 사건',
      '동종 기업이 랜섬웨어에 감염돼 서비스가 마비됐다.',
      ['전사 보안 감사', { cash: -6, risk: -8 }],
      ['침묵', { risk: +8 }]),

    c('i018', 'industry', 'response', '최고기술책임자', '생성 AI 변곡점',
      '생성형 AI가 우리 업무의 절반을 대체할 수 있게 됐다.',
      ['전사 AI 전환', { cash: -10, growth: +9, risk: +6 }],
      ['검증된 방식 유지', { growth: -5, risk: -3 }]),

    c('i019', 'industry', 'response', '해외 법인장', '해외 업체 덤핑 공세',
      '해외 업체가 원가 이하 가격으로 시장을 잠식 중이다.',
      ['반덤핑 소송', { cash: -7, share: +5, risk: -3 }],
      ['현지 생산 대응', { cash: -11, growth: +4 }],
      { tiers: [2, 3, 4] }),

    c('i020', 'industry', 'response', '증권 애널리스트', '업계 전망 하향',
      '애널리스트들이 업계 실적 전망을 일제히 하향했다.',
      ['자사주 매입 발표', { cash: -8, share: +5 }],
      ['가이던스 재공지', { growth: -4, risk: +5 }]),

    c('i021', 'industry', 'response', '라이벌 기업 전략팀', '라이벌과의 동맹 제안',
      '숙적이 공동 구매 및 기술 교류 동맹을 제안해 왔다.',
      ['동맹 수용', { cash: +5, share: +3, risk: +5 }],
      ['정중히 거절', { growth: -5, risk: -3 }]),

    c('i022', 'industry', 'response', '품질 인증원', '인증 요강 대폭 강화',
      '수출 상대국이 품질 인증 요강을 강화했다.',
      ['조기 인증 취득', { cash: -7, growth: +4, risk: -3 }],
      ['면제 로비', { cash: -3, risk: +7 }]),

    c('i023', 'industry', 'response', '미래 전략팀', '대체 산업 부상',
      '우리 제품을 대체하는 신산업이 틈새에서 자라고 있다.',
      ['전환 투자', { cash: -10, growth: +7, risk: +6 }],
      ['본업 방어', { growth: -5, share: +5 }]),

    c('i024', 'industry', 'response', '경쟁사 연합', '특허 풀 공동 운영 제안',
      '경쟁사들이 표준 특허 풀을 만들자고 제안했습니다.',
      ['풀 참여', { cash: +5, risk: -6, share: -3 }],
      ['독자 방어', { share: +5, cash: -6 }]),

    c('i025', 'industry', 'response', '전시 협회', '업계 최대 전시 기조연설',
      '기조연설 슬롯이 갑자기 비었습니다. 무료 제안입니다.',
      ['기조연설 수락', { share: +7, risk: +4 }],
      ['부스만 운영', { cash: -5, share: +3 }]),

    /* ===================== 기업 COMPANY (27) ===================== */
    c('co001', 'company', 'choice', 'CFO', '유휴 자금 운용안',
      '금고에 놀고 있는 자금이 있다. 굴릴 방법을 제안합니다.',
      ['전략 자산 매입', { cash: -12, growth: +8 }],
      ['예치 유지', { cash: +4, growth: -5 }]),

    c('co002', 'company', 'choice', 'CTO', 'AI 개발 병행 제안',
      '개발 속도를 2배로 만드는 AI 파이프라인 도입을 제안합니다.',
      ['도입 승인', { cash: -8, growth: +7, risk: +4 }],
      ['차기 분기 검토', { cash: +2, growth: -5 }]),

    c('co003', 'company', 'choice', 'CMO', '글로벌 스포츠 광고 슬롯',
      '월드컵 중계 광고 슬롯을 따냈습니다. 가격은 아찔합니다.',
      ['광고 집행', { cash: -13, share: +8 }],
      ['양보', { share: -5 }]),

    c('co004', 'company', 'choice', '영업 이사', '딜 성사를 위한 딥디스카운트',
      '연간 매출의 15%짜리 계약입니다. 단, 간판 걸고 할인해야 합니다.',
      ['할인 승인', { cash: +9, share: +3, growth: +3 }],
      ['원가 방어', { cash: +3, growth: -6 }]),

    c('co005', 'company', 'choice', '인사 책임자', '핵심 엔지니어 잔류 조건',
      '라이벌이 우리 핵심 엔지니어를 두 배 연봉으로 부르고 있습니다.',
      ['대응 조건 제시', { cash: -8, growth: +5, risk: -3 }],
      ['배웅', { growth: -6, risk: +4 }]),

    c('co006', 'company', 'choice', '제품 책임자', '차세대 제품 킥오프',
      '3년 뒤를 바꿀 제품의 개발을 지금 시작해야 합니다.',
      ['킥오프 승인', { cash: -10, growth: +9, risk: +3 }],
      ['보류', { growth: -6 }]),

    c('co007', 'company', 'choice', '신사업 전략팀', '베트남 신규 공장',
      '인건비 3분의 1, 단 문화 충돌 각오. 진행할까요.',
      ['착수', { cash: -14, growth: +8, risk: +6 }],
      ['보류', { growth: -3, share: -5 }],
      { tiers: [3, 4] }),

    c('co008', 'company', 'choice', '투자은행', '유망 스타트업 인수 제안',
      '우리를 괴롭히던 기술 스타트업을 살 수 있는 기회입니다.',
      ['인수', { cash: -11, share: +6, risk: +5 }],
      ['패스', { growth: -5, risk: -2 }],
      { tiers: [3, 4] }),

    c('co009', 'company', 'choice', '전략 기획팀', '사내 벤처 스핀오프',
      '내부 아이디어를 독립 회사로 분사시키는 안입니다.',
      ['분사 승인', { cash: -6, growth: +6, risk: +5 }],
      ['사내 유지', { growth: -5, risk: -2 }],
      { tiers: [3, 4] }),

    c('co010', 'company', 'choice', 'CFO', '자사주 매입 프로그램',
      '주가가 바닥권입니다. 자사주 매입 어때요.',
      ['매입 실행', { cash: -9, share: +6 }],
      ['보류', { growth: -3, share: -6 }]),

    c('co011', 'company', 'choice', 'IR 책임자', '배당 증액 요구',
      '장기 주주들이 배당 증액을 공식 요청했습니다.',
      ['증액 수용', { cash: -7, share: +6 }],
      ['현상 유지', { cash: +2, share: -5 }],
      { tiers: [3, 4] }),

    c('co012', 'company', 'choice', 'CFO', '대규모 설비 대출 안',
      '금리가 낮을 때 큰돈을 빌려 설비를 갈아타자는 안입니다.',
      ['차입 실행', { cash: +12, growth: +5, risk: +9 }],
      ['차입 보류', { cash: +3, growth: -5 }],
      { tiers: [2, 3, 4] }),

    c('co013', 'company', 'choice', '생산 책임자', '공장 자동화 로봇 도입',
      '야간 무인 생산이 가능해집니다. 초기 비용이 큽니다.',
      ['도입', { cash: -11, growth: +7, risk: +3 }],
      ['인력 유지', { cash: -4, growth: -5, share: +3 }],
      { tiers: [2, 3, 4] }),

    c('co014', 'company', 'choice', '데이터 팀장', '고객 데이터 사업화',
      '모아둔 데이터를 익명화해 파는 사업을 제안합니다.',
      ['사업화', { cash: +10, risk: +8, share: +2 }],
      ['철수', { share: -5, risk: -4 }]),

    c('co015', 'company', 'choice', '제품 책임자', '구독 모델 전환',
      '일회성 판매를 구독으로 바꾸자는 제안입니다.',
      ['전환 착수', { cash: -7, growth: +8 }],
      ['기존 모델 유지', { cash: +3, growth: -5 }]),

    c('co016', 'company', 'choice', '가격 전략팀', '가격 체계 개편안',
      '복잡한 가격표를 단순화하되 평균가는 올리는 안입니다.',
      ['개편 실행', { cash: +7, share: -5, risk: +3 }],
      ['철회', { growth: -5 }]),

    c('co017', 'company', 'choice', '경영지원 본부장', '조직 재편안',
      '겹치는 부서를 통폐합하는 안입니다. 반발이 클 겁니다.',
      ['재편 강행', { cash: +8, growth: +3, risk: +7 }],
      ['철회', { growth: -5, risk: -3 }]),

    c('co018', 'company', 'choice', '문화팀', '주4일 근무 파일럿',
      '일부 부서에 주4일 근무를 시험하자는 제안입니다.',
      ['시행', { cash: -5, growth: +4, risk: -3 }],
      ['거절', { growth: -5, share: -3 }]),

    c('co019', 'company', 'choice', '총무팀', '판교 신사옥 이전',
      '교통이 편하고 임대료는 비쌉니다. 직원들은 찬성합니다.',
      ['이전', { cash: -10, growth: +5 }],
      ['잔류', { cash: +3, growth: -5 }],
      { tiers: [3, 4] }),

    c('co020', 'company', 'choice', '오픈소스 책임자', '코어 기술 오픈소스 공개',
      '우리 기술을 공개해 생태계 장악을 노리자는 안입니다.',
      ['공개', { share: +7, cash: -5, risk: +4 }],
      ['비공개 유지', { growth: -4, risk: -5 }]),

    c('co021', 'company', 'choice', 'ESG 담당', 'ESG 보고서 대폭 투자',
      '그럴듯한 보고서는 비쌉니다. 그러나 외국인 지분이 주시합니다.',
      ['정성 투자', { cash: -6, share: +5, risk: -4 }],
      ['형식적 작성', { cash: -3, risk: +6 }]),

    c('co022', 'company', 'choice', '보안 책임자', '보안 시스템 전면 교체',
      '10년 된 방화벽을 갈아타야 합니다. 예산이 큽니다.',
      ['전면 교체', { cash: -9, risk: -10 }],
      ['최소 패치', { cash: -3, risk: +6 }],
      { tiers: [3, 4] }),

    c('co023', 'company', 'choice', '브랜드 팀', '신규 브랜드 론칭',
      '젊은 층을 위한 별도 브랜드를 만들자는 제안입니다.',
      ['론칭', { cash: -8, growth: +6, risk: +4 }],
      ['기존 강화', { cash: -4, share: +5 }]),

    c('co024', 'company', 'choice', '법무 책임자', '특허 라이선스 아웃',
      '경쟁사에 특허를 빌려주고 로열티를 받자는 안입니다.',
      ['라이선스 허용', { cash: +11, share: -4, risk: +3 }],
      ['독점 유지', { cash: -3, share: +5 }],
      { tiers: [3, 4] }),

    c('co025', 'company', 'choice', '서비스 책임자', '프리미엄 멤버십 런칭',
      'VIP 고객을 위한 유료 멤버십을 만들자는 제안입니다.',
      ['런칭', { cash: +8, share: +3, risk: +4 }],
      ['보류', { growth: -5 }]),

    c('co026', 'company', 'choice', '세무 자문', 'R&D 세액공제 환급 확정',
      '지난 분기 연구개발 세액공제 환급금이 확정됐습니다.',
      ['환급 수령', { cash: +8 }],
      ['재투자로 상계', { growth: +7 }]),

    c('co027', 'company', 'choice', '보험 갱신 시즌', '다년 계약 할인 제안',
      '주요 보험·SaaS 계약을 3년 묶으면 단가를 낮춰주겠다고 합니다.',
      ['3년 약정 체결', { cash: +6, risk: -5 }],
      ['매년 갱신', { risk: +5 }]),

    /* ===================== 개인 PERSON (22) ===================== */
    c('p001', 'person', 'choice', '이사회 의장', '골프 코스 초대',
      '주말에 한 판 어때요. 이야기도 좀 하고.',
      ['동행', { share: +5, risk: +3 }],
      ['사양', { share: -5 }]),

    c('p002', 'person', 'choice', '익명 메일', '내부 고발 메일',
      '구매 부서의 리베이트 정황을 알리는 익명 메일이 왔다.',
      ['외부 감사 의뢰', { cash: -6, risk: -8 }],
      ['무시', { risk: +7 }]),

    c('p003', 'person', 'choice', '경제지 기자', '단독 인터뷰 요청',
      '경영 철학을 다룰 단독 인터뷰를 하자는 제안이다.',
      ['응한다', { share: +4, risk: +5 }],
      ['거절', { share: -5, risk: +2 }]),

    c('p004', 'person', 'choice', '대학 동기', '펀드 유치 제안',
      '동기가 운용하는 펀드에 출자해 달라는 부탁이다.',
      ['투자', { cash: -8, growth: +5, risk: +6 }],
      ['거절', { growth: -5 }]),

    c('p005', 'person', 'choice', '수석 비서', '휴가 사용 요청',
      '비서가 2년 만에 남은 휴가를 쓰고 싶어 한다.',
      ['승인', { growth: +4, risk: -5 }],
      ['만류', { growth: -2, risk: +5 }]),

    c('p006', 'person', 'choice', '임원', '자녀 채용 건의',
      '오랜 임원이 자녀 입사를 조용히 타진해 온다.',
      ['수용', { risk: +7, share: -2 }],
      ['거절', { growth: -5, risk: +4 }]),

    c('p007', 'person', 'choice', '해드헌터', '해외 기업 CEO 제안',
      '해외 대기업이 CEO 자리로 불러낸다. 몸값은 두 배.',
      ['이직 검토', { cash: +6, growth: -8, risk: +6 }],
      ['잔류', { growth: +5, risk: -2 }]),

    c('p008', 'person', 'choice', '배우자', '동반 출장 제안',
      '다음 해외 출장에 같이 가면 안 될까 하는 물음이다.',
      ['동반', { growth: -5, risk: -5 }],
      ['근무 우선', { risk: +5 }]),

    c('p009', 'person', 'choice', '자녀', '진로 상담 요청',
      '자녀가 이번 주말 진로 상담을 부탁한다. 겹치는 일정이 하나 있다.',
      ['가족 우선', { growth: -5, risk: -5 }],
      ['일정 조율 실패', { risk: +5 }]),

    c('p010', 'person', 'choice', '최대주주', '조용한 만찬 초대',
      '최대주주가 저녁 식사 자리를 마련했다.',
      ['참석', { share: +5, risk: +4 }],
      ['불참', { share: -6 }],
      { tiers: [3, 4] }),

    c('p011', 'person', 'choice', '명예회장', '옛말 한 마디',
      '명예회장이 조용히 말한다. 회사는 사람이라고.',
      ['가치관 투자', { cash: -5, risk: -5, growth: +2 }],
      ['숫자 먼저', { cash: +5, risk: +4 }]),

    c('p012', 'person', 'choice', '노조 위원장', '야유회 동석 요청',
      '노조 야유회에 CEO가 와주면 좋겠다는 요청이다.',
      ['참석', { growth: +4, risk: -5 }],
      ['대리 참석', { risk: +5 }]),

    c('p013', 'person', 'choice', '대학 총장', '기부 네이밍 제안',
      '연구동에 회사 이름을 새겨주겠다는 제안과 함께 기부를 요청했다.',
      ['기부', { cash: -8, share: +5 }],
      ['사양', { cash: +2, share: -5 }],
      { tiers: [3, 4] }),

    c('p014', 'person', 'choice', '친구', '친구 스타트업 엔젤 제안',
      '친구의 스타트업에 엔젤 투자를 해달라는 부탁이다.',
      ['투자', { cash: -6, risk: +5, growth: +3 }],
      ['사양', { growth: -5, risk: +2 }]),

    c('p015', 'person', 'choice', '마케팅 팀', '탑모델 광고 모델 기용',
      '탑모델을 광고 모델로 기용하자는 기획이 올라왔다.',
      ['기용', { cash: -7, share: +5, risk: +3 }],
      ['기각', { share: -5 }]),

    c('p016', 'person', 'choice', '주치의', '건강검진 붉은 불빛',
      '수치가 심각하다. 휴식이 필요하다는 소견이다.',
      ['요양 병행', { growth: -5, risk: -6 }],
      ['계속 직행', { risk: +6, growth: +2 }]),

    c('p017', 'person', 'choice', '멘토', '한 권의 책',
      '멘토가 경영철학 고전을 건네며 읽어보라고 했다.',
      ['정독', { growth: +4, risk: -5 }],
      ['서랍 속으로', { risk: +5 }]),

    c('p018', 'person', 'choice', '사내 문화팀', '창립 행사 예산',
      '창립 기념 행사를 크게 하자는 안과 아끼자는 안이 부딪힌다.',
      ['성대하게', { cash: -6, share: +3, risk: -2 }],
      ['소박하게', { cash: +4, growth: -5 }]),

    c('p019', 'person', 'choice', '옛 동료', '복직 요청',
      '떠났던 동료가 돌아오고 싶다고 연락했다. 팀은 반반이다.',
      ['복직 수용', { growth: +5, risk: +3 }],
      ['타 회사 추천', { growth: -5, risk: -2 }]),

    c('p020', 'person', 'choice', '홍보 실장', '이미지 컨설턴트 제안',
      '언론 앞 모습을 관리해줄 전문가를 붙이자는 제안이다.',
      ['고용', { cash: -5, share: +5, risk: -3 }],
      ['있는 그대로', { risk: +5 }]),

    c('p021', 'person', 'choice', '프리미엄 고객', '연간 선불 계약 요청',
      '대형 고객이 1년치 이용료를 선불로 내겠다고 합니다.',
      ['선불 수락', { cash: +10, risk: +4 }],
      ['정가 월결제 유지', { share: +5 }]),

    c('p022', 'person', 'choice', '전 직원', '회고 글 확산',
      '퇴사한 직원이 쓴 회사 생활 회고 글이 커뮤니티에서 화제입니다.',
      ['댓글로 답하기', { share: +4, risk: -5 }],
      ['무대응', { risk: +5, share: -4 }]),

    /* ===================== 위기 CRISIS (14) ===================== */
    c('x001', 'crisis', 'crisis', '은행 관리자', '긴급 운영 자금',
      '계좌가 바닥났습니다. 지급이 어렵습니다. 지금 결정하세요.',
      ['핵심 특허 매각', { cash: +22, share: -8 }],
      ['희석성 브리지 대출', { cash: +16, risk: +10 }],
      { cond: s => s.meters.cash <= 15, weight: 18 }),

    c('x002', 'crisis', 'crisis', '활동주 펀드', '지분 5% 공시',
      '돈이 너무 많아 비효율적이라는 공격과 함께 지분을 샀습니다.',
      ['자사주 방어', { cash: -18, share: +5 }],
      ['경영 참여 수용', { cash: -13, growth: +8, risk: -5 }],
      { cond: s => s.meters.cash >= 85, weight: 18 }),

    c('x003', 'crisis', 'crisis', '이사회', '성장 동력 붕괴',
      '성장이 멈췄습니다. 이사회는 대안을 요구합니다.',
      ['신사업 TF 창설', { cash: -12, growth: +14, risk: +7 }],
      ['가격 전쟁 돌입', { cash: -9, growth: +10, share: -8 }],
      { cond: s => s.meters.growth <= 15, weight: 18 }),

    c('x004', 'crisis', 'crisis', '생산 본부장', '수주 폭발, 한계 도달',
      '공장이 풀가동입니다. 품질 사고가 터지기 직전입니다.',
      ['외주 분산', { cash: -8, growth: -7, risk: -11 }],
      ['설비 증설', { cash: -16, growth: +8, risk: +7 }],
      { cond: s => s.meters.growth >= 85, weight: 18 }),

    c('x005', 'crisis', 'crisis', '투자은행', '화이트 나이트 등장',
      '시장에서 밀려나기 직전입니다. 구원 합병 제안이 왔습니다.',
      ['구원 수용', { cash: +16, share: +9, risk: +5 }],
      ['자력으로 버티기', { growth: -10, share: +4, risk: +11 }],
      { cond: s => s.meters.share <= 15, weight: 18 }),

    c('x006', 'crisis', 'crisis', '공정거래위원회', '독점규제법 소환',
      '시장 지배력 남용 조사가 시작됐습니다. 사업 분할이 거론됩니다.',
      ['사업부 양도', { share: -18, cash: +10 }],
      ['법정 대항', { cash: -12, risk: +14 }],
      { cond: s => s.meters.share >= 85, weight: 18 }),

    c('x007', 'crisis', 'crisis', '외부 진단 컨설팅', '조직 석화 진단',
      '회사가 너무 안전해서 죽어가고 있습니다. 변화가 없습니다.',
      ['혁신 TF 창설', { cash: -9, growth: +10, risk: +9 }],
      ['외부 혈수입', { growth: +5, share: -6, risk: +12 }],
      { cond: s => s.meters.risk <= 12, weight: 18 }),

    c('x008', 'crisis', 'crisis', '감사팀', '익명 제보, 대형 부정',
      '회사 어딘가가 터지려 합니다. 감사팀이 즉각 대응을 요구합니다.',
      ['전면 자체 감사', { cash: -8, risk: -16 }],
      ['덮기', { share: -5, risk: +10 }],
      { cond: s => s.meters.risk >= 88, weight: 18 }),

    c('x009', 'crisis', 'crisis', '커뮤니티 운영자', '주력 상품 역주행',
      '출시 1년 된 상품이 커뮤니티에서 갑자기 재조명되고 있습니다. 주문이 몰립니다.',
      ['물량 총동원', { cash: +16, risk: +7 }],
      ['주문 속도 조절', { cash: +11, risk: -3 }],
      { cond: s => s.meters.cash <= 15, weight: 18 }),

    c('x010', 'crisis', 'crisis', '주거래 은행 지점장', '상환 유예 제안',
      '은행이 상환 기일 연장을 검토하겠다고 연락해왔습니다.',
      ['유예 신청', { cash: +13, risk: +5 }],
      ['담보 추가 제공', { cash: +10, share: -4 }],
      { cond: s => s.meters.cash <= 15, weight: 18 }),

    c('x011', 'crisis', 'crisis', '자산운용사 대표', '유보금 성과 공세',
      '쌓인 현금을 두고 기관 주주들이 압박을 시작했습니다.',
      ['특별배당 실시', { cash: -16, share: +6 }],
      ['투자 재촉진 공표', { cash: -13, growth: +6 }],
      { cond: s => s.meters.cash >= 85, weight: 18 }),

    c('x012', 'crisis', 'crisis', '혁신 자문위', '성장 엔진 재점화',
      '정체가 구조적이라는 진단입니다. 판을 새로 짜야 합니다.',
      ['신사업 승인', { growth: +14, cash: -9 }],
      ['구조조정 강행', { growth: +10, cash: +5, risk: +6 }],
      { cond: s => s.meters.growth <= 15, weight: 18 }),

    c('x013', 'crisis', 'crisis', '채널 총판', '마지막 거래처 유지',
      '마지막 대형 거래처가 이탈을 검토 중입니다.',
      ['전속 조건 파격 제시', { share: +14, cash: -10 }],
      ['틈새 집중 재편', { share: +10, growth: -5, risk: -4 }],
      { cond: s => s.meters.share <= 15, weight: 18 }),

    c('x014', 'crisis', 'crisis', '보안팀장', '제로데이 취약점 발견',
      '내부 시스템에서 치명적 취약점이 발견됐습니다.',
      ['전면 패치 셧다운', { risk: -18, growth: -6 }],
      ['무관망 운영 지속', { risk: +13, growth: +4 }],
      { cond: s => s.meters.risk >= 88, weight: 18 }),

    /* ===================== 서사 CHAIN (22) ===================== */
    c('chain_ipo_1', 'chain', 'chain', 'CFO', 'IPO 준비 제안',
      '실적과 현금이 좋습니다. 상장을 준비할 시점이라 봅니다. 어떻습니까.',
      ['로드쇼 돌입', { risk: +5 }],
      ['보류', { growth: -6 }],
      {
        cond: s => s.quarter >= 8 && s.meters.cash >= 45 && s.meters.growth >= 45 && !s.flags.listed,
        once: true,
        tiers: [2, 3, 4],
        nextL: 'chain_ipo_2'
      }),
    c('chain_ipo_2', 'chain', 'chain', '기관 투자자', '로드쇼 질의응답',
      '기관들의 눈빛이 날카롭습니다. 내년 가이던스를 어떻게 제시할까요.',
      ['공격적 가이던스', { growth: +10, risk: +12 }],
      ['보수적 가이던스', { growth: +5, risk: -3 }],
      { nextL: 'chain_ipo_3', nextR: 'chain_ipo_3', follow: true }),
    c('chain_ipo_3', 'chain', 'chain', '상장 주간사', '상장일 첫 종가',
      '오늘 드디어 상장합니다. 첫날 시세를 어떻게 관리할까요.',
      ['안정화 프로그램', { cash: -10, share: +6, risk: -4 }],
      ['시장에 맡기기', { growth: +4, risk: +6 }],
      {
        flL: ['listed'],
        flR: ['listed'],
        follow: true
      }),

    c('chain_scan_1', 'chain', 'chain', '주간지 기자', '경비 처리 폭로',
      '경영진 경비 처리 의혹을 다룬 기사가 나갑니다. 입장을 묻습니다.',
      ['법적 대응', { cash: -6, risk: +6 }],
      ['정면 사과', { share: +4, risk: -6 }],
      { cond: s => s.meters.risk >= 60, once: true, nextL: 'chain_scan_2', nextR: 'chain_scan_2' }),
    c('chain_scan_2', 'chain', 'chain', '국회 소위', '국정감사 증언 요구',
      '국회가 경영진 증언을 요구했습니다. 카메라가 대기 중입니다.',
      ['출석 거부', { share: -9, risk: +7 }],
      ['자료 제출', { cash: -6, risk: -4 }],
      { nextL: 'chain_scan_3', follow: true }),
    c('chain_scan_3', 'chain', 'chain', '검찰 특별수사단', '검찰 수사 개시',
      '국감에서 불거진 의혹으로 검찰이 압수수색을 예고했습니다. 서류를 어떻게 합니까.',
      ['전면 협조', { cash: -12, risk: -11 }],
      ['문서 정리 먼저', { risk: +8 }],
      { endR: 'end_scan_jail', follow: true }),

    c('chain_ma_1', 'chain', 'chain', '투자은행 MD', '인수 타깃 제안',
      '시장 3위 업체를 인수할 수 있는 기회가 생겼습니다. 검토하시죠.',
      ['LOI 서명', { cash: -12, share: +6 }],
      ['정중히 거절', { growth: -2, share: -5 }],
      { cond: s => s.meters.cash >= 55, once: true, tiers: [3, 4], nextL: 'chain_ma_2' }),
    c('chain_ma_2', 'chain', 'chain', '회계 법인', '실사 결과, 숨은 부채',
      '실사에서 숨은 부채가 발견됐습니다. 계약을 다시 봐야 합니다.',
      ['거래 파기', { share: -4, risk: -5 }],
      ['조건 변경 후 강행', { cash: -10, share: +14, risk: +14 }],
      { nextR: 'chain_ma_3', follow: true }),
    c('chain_ma_3', 'chain', 'chain', 'PMI 통합팀', '통합 첫 달',
      '두 회사가 한 지붕 아래 들어왔습니다. 사람부터 붙잡아야 합니다.',
      ['핵심 인력 잔류 설득', { cash: -8, growth: +8 }],
      ['즉시 구조조정', { cash: +6, growth: -6, risk: +5 }],
      { endL: 'end_ma_integrated', follow: true }),

    /* IPO 후속 — 상장 이후의 시련 */
    c('chain_ipo_4', 'chain', 'chain', '증권 애널리스트', '상장 첫 실적 쇼크',
      '상장 직후 첫 실적이 기대치를 밑돌았습니다. 리테일 주주들이 흔들립니다.',
      ['IR 대책위 구성', { cash: -8, share: +2, risk: -4 }],
      ['안정화 매매 의뢰', { cash: -14, share: +5, risk: +7 }],
      {
        cond: s => s.flags.listed && s.quarter - (s.flags.listedQ || 0) >= 2,
        once: true,
        endR: 'end_ipo_probe'
      }),

    /* 창업자 서사 — 명예회장과의 전쟁 [3,4] */
    c('chain_fnd_1', 'person', 'chain', '명예회장', '회의실의 그림자',
      '명예회장이 다시 임원회의에 참석하겠다고 하셨다. 예전처럼.',
      ['정중히 선 긋기', { risk: +5 }],
      ['그룹 고문으로 모시기', { cash: -6, risk: -2 }],
      { tiers: [3, 4], once: true, nextL: 'chain_fnd_2', nextR: 'chain_fnd_2' }),
    c('chain_fnd_2', 'person', 'choice', '임원 A', '그 분의 사람들',
      '옛 식구들이 하나둘 요직에 앉습니다. 복무 규정은 어디 갔습니까.',
      ['선제 견제', { share: -2, risk: +6 }],
      ['묵인', { growth: -6 }],
      { nextL: 'chain_fnd_3', nextR: 'chain_fnd_3', follow: true }),
    c('chain_fnd_3', 'chain', 'chain', '종합지 편집국', '창업주와의 전쟁',
      '내분설이 조간에 실렸다. 명예회장 측은 "경영 정상화"라는 말을 흘렸다.',
      ['가족회의식 화해', { cash: -9, risk: -6 }],
      ['공개 결별 선언', { growth: -5, share: +4 }],
      { endR: 'end_founder_out', follow: true }),

    /* 라이벌 전쟁 — 업계의 숙적 [2,3,4] */
    c('chain_riv_1', 'industry', 'chain', '라이벌 CEO', '공개 도발',
      '업계 컨퍼런스에서 라이벌 CEO가 "우리가 진짜 1등"이라 말했습니다.',
      ['정면 반박', { share: +4, risk: +5 }],
      ['침묵으로 답하기', { share: -6, risk: -2 }],
      { tiers: [2, 3, 4], once: true, nextL: 'chain_riv_2', nextR: 'chain_riv_2' }),
    c('chain_riv_2', 'chain', 'chain', '법무 총괄', '특허 전면전',
      '양사가 서로의 핵심 특허를 겨냥하기 시작했습니다. 어떻게 합니까.',
      ['소송전 돌입', { cash: -12, risk: +8 }],
      ['크로스 라이선스 제안', { cash: -6, risk: -4 }],
      { nextL: 'chain_riv_3', nextR: 'chain_riv_3', follow: true }),
    c('chain_riv_3', 'chain', 'chain', '전략 본부장', '최후의 벤치마크',
      '글로벌 미디어가 양사 공개 비교를 준비합니다. 승부수를 던질 시간입니다.',
      ['차세대 돌파구 공개', { growth: +9, cash: -10, risk: +5 }],
      ['신뢰 마케팅 총력전', { share: +5, cash: -6 }],
      {
        endL: 'end_rival_win', endIfL: s => s.meters.growth >= 55 && s.meters.risk <= 70,
        endR: 'end_rival_win', endIfR: s => s.meters.share >= 50,
        follow: true
      }),

    /* 기술 서사 — 미래에 대한 베팅 [2,3,4] */
    c('chain_tec_1', 'company', 'chain', 'CTO', '차세대 원천기술 로드맵',
      '5년 뒤 업계를 지배할 기술에 지금 베팅하자는 안건입니다.',
      ['베팅한다', { cash: -11, growth: +6, risk: +8 }],
      ['현 단계 관망', { cash: +2, growth: -5 }],
      { tiers: [2, 3, 4], once: true, nextL: 'chain_tec_2' }),
    c('chain_tec_2', 'chain', 'chain', '연구소장', '개발 난항 통보',
      '핵심 알고리즘이 세 번째 실패했습니다. 방향을 점검할 때입니다.',
      ['해외 천재 영입', { cash: -10, growth: +6 }],
      ['일정 재조정 인정', { cash: -4, growth: -3, risk: +6 }],
      { nextL: 'chain_tec_3', follow: true }),
    c('chain_tec_3', 'chain', 'chain', '국제 학회', '세계 최초 상용화 직전',
      '논문 심사를 통과했습니다. 세계 최초를 선언할 수 있는 순간입니다.',
      ['독주 선언', { growth: +12, cash: -8 }],
      ['충분한 검증 후 출시', { cash: -5, growth: +6 }],
      { endL: 'end_innovator', endR: 'end_tech_std', follow: true }),

    /* 승계 서사 — 대기업 전용 */
    c('chain_suc_1', 'chain', 'chain', '그룹 인사위원회', '차기 경영자 논쟁',
      '승계 구도가 본격화했습니다. 밖에서 데려올까요, 안에서 길러낼까요.',
      ['외부 거물 영입', { cash: -9, growth: +5, risk: +3 }],
      ['창업파 승격', { risk: +6, growth: -4 }],
      { tiers: [4], once: true, nextL: 'chain_suc_2', nextR: 'chain_suc_2' }),
    c('chain_suc_2', 'chain', 'chain', '승계 후보', '시험 프로젝트 보고',
      '후보가 주도한 신규 라인이 기대 이하입니다. 어떻게 합니까.',
      ['실패를 허용', { cash: -10, risk: -6, share: +3 }],
      ['즉시 성과 요구', { growth: +7, risk: +7 }],
      { follow: true, nextL: 'chain_suc_3', nextR: 'chain_suc_3' }),
    c('chain_suc_3', 'chain', 'chain', '홍보 실장', '승계 선언식',
      '드디어 공식 선언의 자리입니다. 어떤 체제를 알릴까요.',
      ['단독 체제 선언', { share: +5, growth: +5 }],
      ['공동 경영 선언', { cash: -6, risk: -5 }],
      {
        endL: 'end_heir',
        endR: 'end_heir',
        follow: true
      }),

    /* ===================== 스타트업 TIER 1 (26) ===================== */
    c('s001', 'company', 'choice', '엔젤 투자자', '시드 라운드 제안',
      '아이디어는 좋습니다. 돈이 문제죠. 우리가 들어가겠습니다.',
      ['지분 희석 감수', { cash: +14, risk: +5 }],
      ['자력 부트스트랩', { cash: +4, growth: -5 }],
      { tiers: [1] }),

    c('s002', 'company', 'choice', '액셀러레이터', '입주 합격 통보',
      '3개월 입주와 멘토링, 시드 투자 기회를 드립니다. 오시겠습니까.',
      ['입주 확정', { cash: +6, growth: +6, risk: +3 }],
      ['정중히 거절', { growth: -5 }],
      { tiers: [1] }),

    c('s003', 'person', 'choice', '공동창업자', '회사의 미래를 두고 이견',
      '너는 B2B를 고집하고 나는 B2C를 본다. 둘 중 하나여야 한다.',
      ['경영권 사수', { cash: -5, risk: -6, growth: +3 }],
      ['우호적 분리', { risk: +7, growth: -4 }],
      { tiers: [1] }),

    c('s004', 'company', 'choice', '개발 리드', 'MVP 피벗 요구',
      '데이터를 보세요. 지금 것은 안 맞습니다. 방향을 틀어야 합니다.',
      ['과감한 피벗', { cash: -5, growth: +8, risk: +7 }],
      ['원점 고수', { growth: -5, risk: -2 }],
      { tiers: [1] }),

    c('s005', 'company', 'choice', '영업 리드', '유일한 대형 고객 이탈 위기',
      '매출의 70%가 하나의 고객입니다. 그 고객이 흔들리고 있습니다.',
      ['전사 투입 만회', { cash: -8, growth: +6, risk: +4 }],
      ['신규 시장 개척', { cash: -5, growth: +9, risk: +7 }],
      { tiers: [1] }),

    c('s006', 'company', 'choice', 'CTO', '클라우드 비용 폭증',
      '트래픽이 늘었지만 청구서가 더 빨리 늘었습니다. 결정이 필요합니다.',
      ['아키텍처 최적화 스프린트', { cash: -5, growth: -3, risk: -5 }],
      ['무중단 스케일 업', { cash: -10, growth: +4 }],
      { tiers: [1] }),

    c('s007', 'industry', 'response', '마케터', '커뮤니티 런칭 화제',
      '우리 제품이 커뮤니티에서 난리 났습니다. 이 흐름을 탈까요.',
      ['화려한 론칭', { cash: -4, share: +6, risk: +6 }],
      ['조용히 성장', { growth: +5, risk: -4 }],
      { tiers: [1] }),

    c('s008', 'person', 'choice', '첫 직원', '스톡옵션 협상',
      '월급은 낮아도 괜찮습니다. 대신 회사의 일부를 주시죠.',
      ['옵션으로 보상', { cash: -4, share: +5, risk: +4 }],
      ['현금으로 정리', { cash: -8, growth: +2 }],
      { tiers: [1] }),

    c('s009', 'company', 'choice', '데모데이 심사단', '데모데이 수상',
      '축하합니다. 무대 뒤에 투자자들이 줄 서 있습니다.',
      ['미팅 돌진', { cash: +10, risk: +6 }],
      ['축하만 받기', { growth: -5, share: -2 }],
      { tiers: [1] }),

    c('s010', 'industry', 'response', '경쟁 스타트업 CEO', '카피 제품 출시',
      '우리 기능을 베낀 제품이 더 저렴하게 나왔습니다.',
      ['특허 출원 가속', { cash: -6, risk: -4 }],
      ['속도로 응수', { growth: +7, risk: +6 }],
      { tiers: [1] }),

    c('s011', 'person', 'choice', '핵심 개발자', '번아웃 신호',
      '3주 연속 새벽 근무입니다. 눈이 빛을 못 받습니다.',
      ['강제 휴가 부여', { growth: -4, risk: -5 }],
      ['계속 달리기', { growth: +4, risk: +8 }],
      { tiers: [1] }),

    c('s012', 'company', 'choice', '엔젤 투자자', '밸류에이션 다툼',
      '밸류가 너무 높습니다. 조건을 깎아주시죠. 아니면 없습니다.',
      ['높게 고집', { cash: -4, risk: +5 }],
      ['밸류에이션 양보', { cash: +12, share: -4 }],
      { tiers: [1] }),

    c('s013', 'company', 'choice', '총무', '공유오피스 만원',
      '데스크가 다 차서 신입은 카페에서 일합니다.',
      ['조금 넓은 곳으로 이사', { cash: -6, growth: +4 }],
      ['구석 자리 버티기', { growth: -3, risk: +5 }],
      { tiers: [1] }),

    c('s014', 'company', 'choice', '고객지원 책임자', '온보딩 CS 지옥',
      '문의가 폭증합니다. 사람이 없어 전화기가 울고만 있습니다.',
      ['일일 전화 서비스', { growth: +5, cash: -4 }],
      ['셀프 매뉴얼화', { share: -4, risk: -5 }],
      { tiers: [1] }),

    c('s015', 'company', 'choice', '후원 플랫폼 담당자', '크라우드펀딩 도전',
      '시장 검증과 초기 자금을 동시에 잡을 기회입니다.',
      ['펀딩 오픈', { cash: +10, share: +4, risk: +5 }],
      ['관두기', { cash: +3, growth: -5 }],
      { tiers: [1] }),

    c('s016', 'person', 'choice', '지인 디자이너', '함께하지 않겠느냐',
      '너희 UI는 2003년이다. 나를 불러줘.',
      ['함께 하기', { cash: -5, growth: +4, share: +2 }],
      ['AI로 대체', { risk: +5, growth: -2 }],
      { tiers: [1] }),

    c('s017', 'macro', 'response', '정책 브리핑', '스타트업 세제 혜택안 발표',
      '신생 기업 대상 세액공제 확대안이 나왔습니다. 신청 기업이 몰릴 전망입니다.',
      ['즉시 신청 준비', { cash: +7, risk: +3 }],
      ['사업 집중 유지', { growth: +5, cash: -4 }],
      { tiers: [1] }),

    c('s018', 'macro', 'response', '벤처캐피탈 심사역', '투자 심리 급랭 경고',
      '시드 투자 심사가 전반적으로 보수화됐습니다. 다음 라운드가 멀어 보입니다.',
      ['런웨이 확보 우선', { cash: +6, growth: -6 }],
      ['공격적 펀딩 시도', { cash: +9, risk: +6, share: -3 }],
      { tiers: [1] }),

    c('s019', 'industry', 'response', '시장 조사팀', '대기업 무료 버전 공개',
      '대기업이 우리 유사 기능을 자사 번들에 무료로 넣었습니다.',
      ['프리미엄 사양 강화', { cash: -6, growth: +7 }],
      ['가격 추격', { share: +6, cash: -9 }],
      { tiers: [1] }),

    c('s020', 'company', 'choice', 'CTO', '첫 시니어 채용 제안',
      '업계 10년 차 개발자가 합류를 제안했습니다. 연봉은 현재 인원의 세 배입니다.',
      ['파격 조건 영입', { cash: -8, growth: +7, risk: -4 }],
      ['주니어 팀 유지', { growth: -5, cash: +3 }],
      { tiers: [1] }),

    c('s021', 'person', 'choice', '공동창업자', '지분 구조 재논의',
      '초기에 반씩 나눈 지분이 이제 발목입니다. 기여도만큼 조정하자고 합니다.',
      ['베스팅 재설정', { risk: -6, growth: +4 }],
      ['원안 고수', { risk: +7, growth: -4 }],
      { tiers: [1] }),

    c('s022', 'industry', 'response', '사업 개발 리드', '앱 마켓 심사 지연 사태',
      '업데이트 심사가 석 달째 지연되고 있습니다. 출시 일정이 무너집니다.',
      ['자체 웹 배포 전환', { cash: -6, growth: +5, risk: +5 }],
      ['심사 순번 대기', { cash: -9 }],
      { tiers: [1] }),

    c('s023', 'person', 'choice', '대학 후배', '지인 입사 청탁',
      '실력은 검증됐지만 친분 때문에 불공정 논란이 걱정됩니다.',
      ['공개 채용 절차로', { risk: -5, growth: +4 }],
      ['바로 채용', { growth: +8, risk: +5 }],
      { tiers: [1] }),

    c('s024', 'crisis', 'crisis', '공동창업자', '런웨이 한 달',
      '통장 잔고가 한 달치도 남지 않았습니다. 결단이 필요합니다.',
      ['브리지 라운드', { cash: +14, share: -6, risk: +5 }],
      ['전원 급여 삭감', { cash: +11, growth: -8, risk: -4 }],
      { tiers: [1], cond: s => s.meters.cash <= 15, weight: 18 }),

    c('s025', 'company', 'choice', '재무 아르바이트생', '선결제 조건 협상',
      '거래처가 선결제 시 3% 할인을 제안했습니다. 물량은 이미 확정입니다.',
      ['선결제 할인 수용', { cash: +8, share: -3 }],
      ['정상 결제 유지', { risk: -5, cash: -3 }],
      { tiers: [1] }),

    c('s026', 'person', 'choice', '세무사 선배', '세무 무료 자문 제안',
      '선배가 초기 회사 환급 포인트를 봐주겠다고 합니다.',
      ['자문 수락', { cash: +6, risk: -4 }],
      ['정중히 사양', { growth: -5, risk: +3 }],
      { tiers: [1] }),

    /* ===================== 중소기업 TIER 2 (24) ===================== */
    c('e001', 'industry', 'response', '대기업 구매담당', '협력사 납품 제안',
      '저희 2차 협력사로 들어오시겠습니까. 물론 단가는 깎아 드립니다.',
      ['납품 시작', { growth: +8, cash: -5, risk: +6 }],
      ['독립 길 유지', { growth: -5, risk: -3 }],
      { tiers: [2, 3] }),

    c('e002', 'crisis', 'crisis', '세무서', '세무조사 통보',
      '경영 기록에 대한 세무조사가 예정되어 있습니다.',
      ['세무사 풀코스 고용', { cash: -8, risk: -11 }],
      ['자력 대응', { cash: -4, risk: +10 }],
      { tiers: [2] }),

    c('e003', 'company', 'choice', '기술신용보증기금', '보증 대출 안내',
      '기술 등급에 따른 보증 대출 한도가 나왔습니다.',
      ['대출 신청', { cash: +11, risk: +3 }],
      ['관두기', { cash: -3, growth: -5 }],
      { tiers: [2] }),

    c('e004', 'person', 'choice', '소규모 노조', '임금 인상 협상',
      '물가는 올랐는데 월급은 그대로입니다. 이야기 좀 합시다.',
      ['인상 수용', { cash: -9, share: +4 }],
      ['선 방어', { risk: +7 }],
      { tiers: [2, 3] }),

    c('e005', 'industry', 'response', '상권 라이벌', '상표권 소송 경고',
      '동네 선배 회사가 우리 상호가 자기들이랑 비슷하다고 따집니다.',
      ['조기 종결', { cash: -6, risk: -3 }],
      ['끝까지 싸움', { cash: -3, risk: +7 }],
      { tiers: [2] }),

    c('e006', 'company', 'choice', '군청', '공장 유치 제안',
      '부지를 거의 공짜로 드립니다. 고용만 약속해 주십시오.',
      ['부지 검토 착수', { cash: -11, growth: +7, share: -2 }],
      ['거절', { growth: -6 }],
      { tiers: [2] }),

    c('e007', 'person', 'choice', '동업자', '경영 간섭 확대',
      '내 돈인데 왜 내 말은 안 듣나. 경영에 참여하겠네.',
      ['지분 사들이기', { cash: -13, risk: -5 }],
      ['갈등 감수', { risk: +8, growth: -4 }],
      { tiers: [2] }),

    c('e008', 'industry', 'response', '대기업 전략팀', '모방품 출시',
      '대기업이 우리 제품을 거의 똑같이 만들어 내놨습니다.',
      ['특허 등록 가속', { cash: -6, risk: -4 }],
      ['가격 방어전', { share: -5, cash: +4 }],
      { tiers: [2, 3] }),

    c('e009', 'company', 'choice', '중소진흥공단', '수출 바우처 사업 공고',
      '해외 전시회 비용을 국가가 도와드립니다. 신청하시겠습니까.',
      ['바우처 참여', { cash: -5, growth: +7, risk: +4 }],
      ['내수 집중', { growth: -5, share: -2 }],
      { tiers: [2] }),

    c('e010', 'company', 'choice', '생산 현장장', '노후 설비 고장 빈발',
      '라인이 한 달에 세 번씩 멈춥니다. 수명이 다됐습니다.',
      ['통째로 교체', { cash: -14, growth: +5, risk: -6 }],
      ['수리로 버팀', { cash: -4, risk: +6 }],
      { tiers: [2, 3] }),

    c('e011', 'company', 'choice', '인사담당', '팀장급 공백',
      '실장님이 그만두셨습니다. 그 자리를 누가 채울까요.',
      ['외부 영입', { cash: -6, growth: +4, risk: +3 }],
      ['내부 육성', { growth: -5, risk: -2 }],
      { tiers: [2] }),

    c('e012', 'industry', 'response', '물류협회', '물류비 인상 통보',
      '유가와 임금 때문에 터미널 취급료가 오릅니다.',
      ['자체 물류 이중화', { cash: -9, risk: +3 }],
      ['인상 수용', { cash: -12, growth: -2, share: -3 }],
      { tiers: [2, 3] }),

    c('e013', 'company', 'choice', '대형마트 MD', '입점 제안',
      '전국 매장 입점 기회입니다. 대신 수수료와 반품 리스크는 각오하시죠.',
      ['입점 계약', { cash: -5, share: +6, risk: +5 }],
      ['거절', { growth: -2, share: -5 }],
      { tiers: [2] }),

    c('e014', 'company', 'choice', '인사담당', '핵심 직원 연쇄 이직',
      '같은 팀에서 세 명이 연달아 사표를 냈습니다.',
      ['잔류 보상 패키지', { cash: -7, growth: +3, risk: -3 }],
      ['방치', { growth: -6, risk: +5 }],
      { tiers: [2, 3] }),

    c('e015', 'crisis', 'crisis', '재난안전본부', '홍수 피해 접수',
      '집중호우로 물류센터가 잠겼습니다.',
      ['복구 자금 투입', { cash: -12, growth: +5, risk: -4 }],
      ['보험 청구만', { growth: -10, share: -6 }],
      { tiers: [2] }),

    c('e016', 'company', 'choice', '조달청', '우선구매 대상 등록 안내',
      '공공 조달 우선구매 대상으로 등록할 수 있습니다.',
      ['등록 추진', { cash: -3, growth: +5 }],
      ['소극적으로', { share: -5 }],
      { tiers: [2, 3] }),

    c('e017', 'macro', 'response', '정책금융 담당', '정책자금 상환 개시',
      '3년 거치 정책자금의 상환 기일이 다음 달부터 시작됩니다.',
      ['분할 상환 개시', { cash: -9, risk: -6 }],
      ['리파이낸싱 신청', { cash: +8, risk: +5 }],
      { tiers: [2, 3] }),

    c('e018', 'macro', 'response', '전력거래 공지', '산업용 전기요금 인상',
      '산업용 전기요금이 두 차례에 걸쳐 오릅니다. 생산 원가에 직격입니다.',
      ['피크 분산 가동', { growth: -4, cash: +5, risk: -3 }],
      ['인상분 흡수', { cash: -8 }],
      { tiers: [2, 3] }),

    c('e019', 'person', 'choice', '친척 어르신', '조카 상무 자리 청탁',
      '가족 회사 아닙니까. 우리 애 하나쯤 임원으로 써주시죠.',
      ['공개 절차로 보내기', { risk: -5, growth: +5 }],
      ['정중히 거절', { risk: +6, growth: -3 }],
      { tiers: [2] }),

    c('e020', 'industry', 'response', '부품 공급처', '국산화 전환 요구',
      '대기업 발주처가 납품 부품의 국산화율 상향을 요구했습니다.',
      ['국산 라인 전환', { cash: -10, growth: +5, share: +4 }],
      ['기존 조달 유지', { share: -7, risk: +5 }],
      { tiers: [2, 3] }),

    c('e021', 'company', 'choice', '영업 총괄', '두 번째 지점 후보지',
      '인구 유입이 빠른 신도시에 좋은 상가가 나왔습니다. 지금 들어가면 선점입니다.',
      ['지점 계약', { cash: -12, growth: +8, share: +5 }],
      ['내실 다지기', { growth: -5, risk: -4 }],
      { tiers: [2] }),

    c('e022', 'person', 'choice', '핵심 설계자', '수도권 이직 제안 받음',
      '연봉 1.5배 제안이 왔습니다. 솔직히 흔들립니다.',
      ['카운터 오퍼', { cash: -8, risk: -5 }],
      ['떠나보내기', { growth: -6, risk: +4 }],
      { tiers: [2, 3] }),

    c('e023', 'company', 'choice', '보증보험사', '보증료 환급 심사 통과',
      '무난한 실적이 인정돼 보증료 일부를 돌려받을 수 있습니다.',
      ['환급 신청', { cash: +9 }],
      ['예치 유지', { risk: -5 }],
      { tiers: [2] }),

    c('e024', 'industry', 'response', '거래 단체', '공동 구매 제안',
      '같은 업계 중소기업들이 원자재 공동구매를 제안했습니다.',
      ['공동구매 참여', { cash: +7, risk: +3 }],
      ['독자 조달 유지', { share: +4, cash: -5 }],
      { tiers: [2] }),

    /* ===================== 중견기업 TIER 3 (18) ===================== */
    c('d001', 'company', 'choice', '전략기획실', '해외 법인 설립 검토',
      '동남아 현지 법인을 세워 판을 넓히자는 안건입니다.',
      ['설립 추진', { cash: -12, growth: +7, risk: +5 }],
      ['국내 집중', { growth: -5, share: -2 }],
      { tiers: [3, 4] }),

    c('d002', 'company', 'choice', '이사회', '외부 CFO 영입 건의',
      '숫자를 읽는 사람이 필요합니다. 밖에서 데려올까요.',
      ['영입 단행', { cash: -8, growth: +5, risk: +3 }],
      ['내부 승진', { growth: -4, risk: +6 }],
      { tiers: [3, 4] }),

    c('d003', 'crisis', 'crisis', '노사협의회', '단체 교섭 개시 통보',
      '노조가 정식 교섭 일정을 요구했습니다.',
      ['조기 합의', { cash: -10, risk: -6 }],
      ['강경 대응', { growth: -8, risk: +11 }],
      { tiers: [3, 4] }),

    c('d004', 'company', 'choice', 'ESG 평가기관', '평가 참여 요청',
      '글로벌 공급망 진입에 ESG 등급이 필수가 되고 있습니다.',
      ['평가 참여', { cash: -6, share: +5, risk: -3 }],
      ['무시', { share: -6, risk: +5 }],
      { tiers: [3, 4] }),

    c('d005', 'company', 'choice', '신사업 TF', '두 번째 축 추가 제안',
      '본업 외에 성장의 두 번째 축을 만들 때가 됐습니다.',
      ['투자 승인', { cash: -13, growth: +8, risk: +8 }],
      ['본업 집중', { cash: +2, growth: -5, risk: -3 }],
      { tiers: [3, 4] }),

    c('d006', 'crisis', 'crisis', '법무국', '집단 소송 위협 접수',
      '소비자 집단이 결함 보상 소송을 준비하고 있습니다.',
      ['조기 합의', { cash: -11, risk: -6 }],
      ['법정 공방', { cash: -4, risk: +10 }],
      { tiers: [3, 4] }),

    c('d007', 'company', 'choice', 'PE 펀드 파트너', '지분 일부 매각 제안',
      '우리가 지분을 사면 성장 자본이 생깁니다. 물론 간섭도 오겠죠.',
      ['매각 검토', { cash: +15, share: -5, risk: +5 }],
      ['거절', { growth: -5 }],
      { tiers: [3, 4] }),

    c('d008', 'company', 'choice', '생산본부장', '스마트 팩토리 전환 제안',
      '라인 전체를 데이터로 제어하는 전환안입니다.',
      ['전환 착수', { cash: -14, growth: +8, risk: -5 }],
      ['기존 라인 유지', { cash: +2, growth: -6, risk: +2 }],
      { tiers: [3] }),

    c('d009', 'person', 'choice', '업계 협회', '회장직 요청',
      '차기 회장으로 추천받았습니다. 업계의 얼굴이 되시겠습니까.',
      ['수락', { share: +5, risk: +4 }],
      ['사양', { share: -5 }],
      { tiers: [3, 4] }),

    c('d010', 'company', 'choice', '변리사', '핵심 특허 만료 임박',
      '먹여 살리던 특허가 18개월 후 만료됩니다.',
      ['차세대 개발 가속', { cash: -9, growth: +6 }],
      ['로열티 수납 전환', { cash: +7, share: -4 }],
      { tiers: [3, 4] }),

    c('d011', 'company', 'choice', '대기업 전략팀', '인수 제안',
      '귀사를 우리 계열로 편입시키고 싶습니다. 좋은 가격을 드리죠.',
      ['수용 검토', { cash: +12, share: -6, risk: +4 }],
      ['독립 사수', { growth: -6, share: +2, risk: +7 }],
      { tiers: [3] }),

    c('d012', 'company', 'choice', '해외 인증기관', '글로벌 인증 도전',
      'CE와 FDA 인증이 있으면 세계 시장이 열립니다. 비용이 큽니다.',
      ['인증 추진', { cash: -11, growth: +7, risk: -4 }],
      ['수출 포기', { growth: -5, share: -2 }],
      { tiers: [3, 4] }),

    c('d013', 'company', 'choice', '부동산 파트너', '사옥 매각 후 임차 제안',
      '사옥을 팔면 큰돈이 생깁니다. 물론 월세를 내겠죠.',
      ['매각 진행', { cash: +13, share: -4 }],
      ['유지', { cash: -6, growth: -2, risk: +3 }],
      { tiers: [3, 4] }),

    c('d014', 'company', 'choice', '경영컨설팅 펌', '혁신 프로그램 제안',
      '6개월 과정으로 조직을 바꿔드립니다. 값은 비쌉니다.',
      ['프로그램 도입', { cash: -8, growth: +5, risk: +3 }],
      ['자체 추진', { growth: -5, risk: -3 }],
      { tiers: [3, 4] }),

    c('d015', 'crisis', 'crisis', '거래은행', '대출 조건 변경 통보',
      '금리 환경이 바뀌며 대출 조건을 재협상해야 합니다.',
      ['금리 스왑 계약', { cash: -6, risk: -10 }],
      ['변동금리 유지', { growth: -3, risk: +10 }],
      { tiers: [3, 4] }),

    c('d016', 'company', 'choice', '인사본부장', '차세대 경영인 육성안',
      '차기 리더들을 키울 프로그램을 만들까요.',
      ['해외 MBA 파견', { cash: -6, growth: +3, risk: -3 }],
      ['즉전 배치', { share: +4, risk: +5 }],
      { tiers: [3, 4] }),

    c('d017', 'company', 'choice', 'IP 라이선스 팀', '특허 크로스라이선스 성사',
      '상대 특허와 맞교환하면 현금 로열티가 정기 유입됩니다.',
      ['계약 체결', { cash: +10, risk: -3 }],
      ['독점 유지', { share: +5, growth: -4 }],
      { tiers: [3, 4] }),

    c('d018', 'industry', 'response', '조달 리더', '공급망 리드타임 정상화',
      '병목이 풀려 원자재 가격이 제자리로 돌아왔습니다.',
      ['선구매 확대', { cash: -7, risk: -5 }],
      ['재고 정상화', { cash: +8, share: +3 }],
      { tiers: [3, 4] }),

    /* ===================== 대기업 TIER 4 (18) ===================== */
    c('b001', 'crisis', 'crisis', '국회 감사원', '국정감사 소환',
      '국감 증인으로 소환장이 도착했습니다. 전 국민이 지켜봅니다.',
      ['성실히 답변', { cash: -7, risk: -10 }],
      ['서면 답변', { share: -6, risk: +10 }],
      { tiers: [4] }),

    c('b002', 'company', 'choice', '과학기술정보통신부', '국가 R&D 과제 주관 공고',
      '국가 전략기술 과제의 주관기관으로 선정될 수 있습니다.',
      ['주관 참여', { cash: -7, growth: +7, risk: +4 }],
      ['민간 시장 집중', { cash: +2, growth: -6 }],
      { tiers: [4] }),

    c('b003', 'industry', 'response', '종합지 기자', '조간 스캔들 예고 통화',
      '계열사 자금 흐름에 대한 이야기를 조간에 쓰려 합니다.',
      ['선제적 공개', { risk: -6, share: +3 }],
      ['침묵', { risk: +8 }],
      { tiers: [4] }),

    c('b004', 'company', 'choice', '글로벌 IB', '해외 타깃 인수 기회',
      '유럽 경쟁사를 인수해 글로벌 3위에 오를 수 있는 기회입니다.',
      ['인수 단행', { cash: -20, share: +8, risk: +8 }],
      ['관망', { cash: +2, growth: -5 }],
      { tiers: [4] }),

    c('b005', 'company', 'choice', '로비 펌', '규제 완화 로비 필요성 제기',
      '다음 국회 일정에 우리 업종 규제안이 걸려 있습니다.',
      ['로비 강화', { cash: -9, risk: +4 }],
      ['규제 수용', { share: -6 }],
      { tiers: [4] }),

    c('b006', 'company', 'choice', '주주연합', '친환경 전환 요구',
      '글로벌 운용사들이 탄소 중립 로드맵을 요구하고 있습니다.',
      ['전환 선포', { cash: -14, share: +6, risk: -3 }],
      ['점진 개선', { share: -5, risk: +3 }],
      { tiers: [4] }),

    c('b007', 'company', 'choice', '그룹 전략실', '비핵심 계열사 처분 검토',
      '수익 내지 못하는 자회사가 여럿입니다. 정리할까요.',
      ['계열사 매각', { cash: +14, share: -4, risk: -3 }],
      ['유지', { cash: -5, growth: -2, risk: +7 }],
      { tiers: [4] }),

    c('b008', 'industry', 'response', '해외 정부', '현지 시장 압박',
      '현지 정부가 데이터 국제화를 요구하며 압박합니다.',
      ['현지 법인 증설', { cash: -12, growth: +6, risk: +4 }],
      ['시장 포기', { share: -7 }],
      { tiers: [4] }),

    c('b009', 'crisis', 'crisis', '대형 노조', '파업 예고',
      '전 사업장 파업이 예고됐습니다. 생산라인이 멈춥니다.',
      ['교섭단 재출격', { cash: -12, risk: -5 }],
      ['업무 정상화 명령', { growth: -6, risk: +11 }],
      { tiers: [4] }),

    c('b010', 'industry', 'response', '글로벌 IT 매체', '확장 독주 비판 기획',
      '표범 같은 확장이라는 비판 기획이 준비 중입니다.',
      ['인터뷰 응수', { cash: -3, share: +5, risk: +3 }],
      ['불응', { growth: -2, share: -6, risk: +6 }],
      { tiers: [4] }),

    c('b011', 'company', 'choice', '싱가포르 투자청', '아시아 본사 유치 제안',
      '세금 혜택과 함께 아시아 헤드쿼터를 부르고 있습니다.',
      ['본사 이전', { cash: -16, growth: +9, risk: +5 }],
      ['서울 잔류', { cash: +4, growth: -5 }],
      { tiers: [4] }),

    c('b012', 'company', 'choice', '연구소장', '기본연구소 설립 제안',
      '당장 팔리지 않는 연구에 돈을 쓰자는 안건입니다.',
      ['연구소 설립', { cash: -10, growth: +7, risk: -4 }],
      ['실용 중심', { growth: -5, risk: +3 }],
      { tiers: [4] }),

    c('b013', 'crisis', 'crisis', '금융감독원', '회계 처리 지적',
      '몇몇 회계 처리가 부실하게 보인다는 지적이 나왔습니다.',
      ['재작성 및 재공시', { cash: -9, risk: -10 }],
      ['소명으로 버티기', { growth: -2, risk: +11 }],
      { tiers: [4] }),

    c('b014', 'company', 'choice', '사회공헌 위원회', '사회공헌 재단 출범 제안',
      '큰 회사에는 큰 책임이 따른다는 목소리가 있습니다.',
      ['재단 출범', { cash: -12, share: +7, risk: -2 }],
      ['기부로 대체', { cash: -6, share: +4 }],
      { tiers: [4] }),

    c('b015', 'person', 'choice', '그룹 HR', '전문경영인 체제 논의',
      '창업자 문화에서 전문경영인 체제로 넘어갈 때라고 봅니다.',
      ['경영 전면 위임', { growth: +6, risk: +4 }],
      ['창업자 주도 유지', { growth: -6, risk: -4 }],
      { tiers: [4] }),

    c('b016', 'person', 'choice', '세계경제포럼', '다보스 초청장 도착',
      '세계 지도급 인사들의 초청장이 도착했습니다.',
      ['참석', { cash: -5, share: +6, risk: +3 }],
      ['불참', { growth: -2, share: -5 }],
      { tiers: [4] }),

    c('b017', 'company', 'choice', '그룹 재무회의', '유휴 상표권 라이선스 아웃',
      '쓰지 않는 상표·도메인 자산을 외부에 빌려주자는 안건입니다.',
      ['라이선스 아웃', { cash: +11, share: -3 }],
      ['보유 유지', { risk: -5, cash: -3 }],
      { tiers: [4] }),

    c('b018', 'person', 'choice', '기관 투자자', '배당 정책 공개 요구',
      '장기 보유 기관이 정기 배당 도입을 요구합니다.',
      ['배당 도입', { cash: -9, share: +6 }],
      ['정책 보류', { growth: -5, risk: +3 }],
      { tiers: [4] }),

    /* ===================== 확장 팩 v1.0 ===================== */

    /* 유니콘 런 — 스타트업 전용 서사 */
    c('chain_uni_1', 'chain', 'chain', '벤처캐피탈 파트너', '시리즈 A 제안',
      '우리가 리드하겠습니다. 단, 속도를 원합니다. 받으시겠습니까.',
      ['수용', { cash: +16, risk: +5 }],
      ['독립적 성장 고수', { cash: +3, growth: -5 }],
      { tiers: [1], once: true, nextL: 'chain_uni_2' }),
    c('chain_uni_2', 'chain', 'chain', '신규 이사회', '스케일업 결단',
      '이제 흑자냐 성장이냐를 묻는 시기는 끝났습니다. 어떻게 달립니까.',
      ['무한 확장', { cash: -12, growth: +11, risk: +7 }],
      ['흑자 전환 로드맵', { cash: +9, growth: -5 }],
      { nextL: 'chain_uni_3', follow: true }),
    c('chain_uni_3', 'chain', 'chain', '테크 미디어', '유니콘 선언 직전',
      '밸류에이션이 십억 달러를 넘깁니다. 발표 방식을 고르세요.',
      ['기자회견 돌직구', { share: +8, risk: +5 }],
      ['조용히 통과', { cash: +2, growth: +5 }],
      { endL: 'end_unicorn', follow: true }),

    /* 해외 원정 — 중견 이상 서사 */
    c('chain_ovs_1', 'chain', 'chain', '전략기획 본부장', '동남아 상륙 작전',
      '현지 법인 설립으로 아세안 시장 문을 여는 안건입니다.',
      ['설립 착수', { cash: -14, growth: +6, risk: +5 }],
      ['국내 방어로 회귀', { growth: -5, share: -2 }],
      { tiers: [3, 4], once: true, nextL: 'chain_ovs_2' }),
    c('chain_ovs_2', 'chain', 'chain', '해외 법인장', '현지 정치 리스크',
      '현지 규제가 갑자기 바뀌었습니다. 인맥이 필요한 땅입니다.',
      ['현지 거물 영입', { cash: -10, growth: +3, risk: -8 }],
      ['본사 직할 통치', { risk: +7 }],
      { nextL: 'chain_ovs_3', nextR: 'chain_ovs_3', follow: true }),
    c('chain_ovs_3', 'chain', 'chain', '해외 법인 CFO', '첫 현지 흑자 보고',
      '현지 법인이 처음으로 검은 숫자를 냈습니다. 다음 수는 무엇입니까.',
      ['즉시 확대 투자', { cash: -10, growth: +8 }],
      ['안정 관리 전환', { cash: +6, risk: -3 }],
      { endR: 'end_overseas', follow: true }),

    /* 거시 추가 */
    c('n001', 'macro', 'response', '안보 실무자', '해협 봉쇄 소문',
      '주요 해운로 봉쇄 소문이 부는 동안 물류가 멈출 수 있습니다.',
      ['전략 물자 비축', { cash: -8, risk: -5 }],
      ['정상 영업 강행', { risk: +7 }]),

    c('n002', 'macro', 'response', '글로벌 중앙은행들', '동반 금리 인하',
      '세계 주요 중앙은행이 동시에 금리를 내렸습니다. 자본의 계절이 바뀝니다.',
      ['저금리 투자 확대', { growth: +8, cash: -6 }],
      ['유동성 방어', { cash: +5, risk: -3 }]),

    c('n003', 'macro', 'response', '재무 담당', '원화 급등, 환율 급락',
      '환차손이 눈덩이처럼 불어납니다. 포지션을 정리할까요.',
      ['환차익 실현 매도', { cash: +7, growth: -3 }],
      ['포지션 유지', { growth: +4, risk: +5 }]),

    c('n004', 'macro', 'response', '유틸리티 요금원', '에너지 가격 안정화',
      '유가와 전기료가 함께 안정권에 들어왔습니다.',
      ['물류비 재협상', { cash: +5, share: +2 }],
      ['현상 유지', { growth: -5 }]),

    c('n005', 'macro', 'response', '정무 실장', '정권 교체 국면',
      '새 정부의 경제 캐비닛 명단이 나돌고 있습니다. 접점을 만들까요.',
      ['신정부 채널 구축', { cash: -6, share: +2, risk: -6 }],
      ['중립 관측', { growth: -4, risk: +5 }]),

    c('n006', 'macro', 'response', '물가 애널리스트', '인플레 재점화 우려',
      '유가 반등과 함께 물가 기대치가 다시 오릅니다.',
      ['선제적 가격 인상', { cash: +7, share: -5 }],
      ['원가 흡수', { cash: -5 }]),

    /* 산업 추가 */
    c('n007', 'industry', 'response', '특허 경매 주관사', '핵심 특허 경매 개시',
      '경쟁 기술의 특허가 경매에 나왔습니다. 라이벌들이 움직입니다.',
      ['낙찰 도전', { cash: -13, growth: +7, risk: +4 }],
      ['포기', { growth: -6, risk: +8 }]),

    c('n008', 'industry', 'response', '해드헌팅 펌', '라이벌 CFO 스카우트 가능',
      '경쟁사 재무 총괄이 이직 의사를 밝혔습니다.',
      ['영입 진행', { cash: -9, growth: +4, risk: +5 }],
      ['관두기', { growth: -6, risk: +8 }]),

    c('n009', 'industry', 'response', '업계 컨소시엄', '공동 투자 초청장',
      '업계 다섯 회사가 차세대 설비에 공동 투자합니다. 같이 하시겠습니까.',
      ['컨소시엄 참여', { cash: -7, share: +4, risk: -3 }],
      ['독자 노선', { growth: -5, risk: +4 }]),

    c('n010', 'industry', 'response', '해외 벤치마크팀', '라이벌의 해외 합작',
      '경쟁사가 우리 주력 시장에서 현지 대기업과 손잡았습니다.',
      ['대항 합작 타진', { cash: -10, growth: +6, risk: +5 }],
      ['가격 방어전', { cash: +6, share: -5 }]),

    c('n011', 'industry', 'response', '증권 저널리스트', '신산업 버블 붕괴',
      '열광하던 신산업 주식들이 일제히 무너지고 있습니다.',
      ['피해 최소화 매도', { cash: +6, growth: -3 }],
      ['바닥 매수', { cash: -8, growth: +7, risk: +7 }]),

    c('n012', 'industry', 'response', '글로벌 고객 감사단', '공급망 감사 요구',
      '최대 고객이 노동·환경 실사를 조건으로 걸었습니다.',
      ['전면 협조', { cash: -6, risk: -5 }],
      ['최소한의 응답', { share: -6, risk: +5 }]),

    c('n013', 'industry', 'response', '경쟁사 CMO', '경쟁사 핵심 기능 무료화',
      '경쟁사가 유료 핵심 기능을 무료로 풀겠다고 발표했습니다.',
      ['프리미엄 방어 캠페인', { cash: -8, share: +3 }],
      ['부분 무료화 대응', { cash: -11, share: +7, risk: +5 }]),

    /* 기업 추가 */
    c('n014', 'crisis', 'crisis', '주주 연대', '이사 해임 의안 예고',
      '소수 주주들이 CEO 해임 의안을 주총에 상정하겠다고 밝혔습니다.',
      ['주주 설득 로드쇼', { cash: -10, share: +7, risk: -6 }],
      ['안건 철회 협의', { cash: +5, growth: -2, risk: +10 }],
      { cond: s => s.meters.growth <= 25 || s.meters.cash <= 25, weight: 24 }),

    c('n015', 'company', 'choice', '총무 리스크팀', '핵심 설비 보험 만료',
      '본사 화재 보험이 이번 주말로 만료됩니다.',
      ['즉시 갱신', { cash: -6, risk: -6 }],
      ['일단 방치', { risk: +8, cash: +3 }]),

    c('n016', 'company', 'choice', 'CTO', '데이터 센터 이중화 제안',
      '재해가 오면 서비스가 통째로 멈춥니다. 이중화하겠습니까.',
      ['이중화 구축', { cash: -10, risk: -7 }],
      ['단일 체계 유지', { risk: +5, cash: +2 }]),

    c('n017', 'company', 'choice', 'HR 총괄', '복지 제도 대개편안',
      '육아 휴직 확대와 식비 지원 등 복지 개편안입니다.',
      ['개편 시행', { cash: -9, share: +5, risk: -3 }],
      ['보류', { growth: -2, share: -5 }]),

    c('n018', 'company', 'choice', '법무 총괄', '해외 특허 방어 자금',
      '해외에서 우리 기술을 겨냥한 소송이 준비 중이라는 정보입니다.',
      ['방어 자금 선확보', { cash: -8, risk: -5 }],
      ['소송 떠안기', { risk: +8 }]),

    c('n019', 'company', 'choice', '브랜드 실장', '브랜드 리뉴얼 기획',
      '로고와 슬로건을 완전히 새로 바꾸자는 기획입니다.',
      ['과감한 리뉴얼', { cash: -7, share: +4, risk: +5 }],
      ['현행 유지', { cash: +4, risk: +9 }]),

    c('n020', 'company', 'choice', '교육 담당', '사내대학 설립 제안',
      '자체 교육원을 만들어 인재를 길러내자는 안건입니다.',
      ['사내대학 설립', { cash: -8, growth: +5, risk: -3 }],
      ['외부 위탁 교육', { cash: -4, growth: +8, risk: +2 }]),

    c('n021', 'company', 'choice', '조직문화 TF', '재택 근무 영구화 논의',
      '코앞의 실험 결과가 좋습니다. 이제 어떻게 합니까.',
      ['영구화 선언', { cash: -5, share: +3, risk: +3 }],
      ['사무실 복귀 명령', { growth: -3, share: -5 }]),

    c('n022', 'company', 'choice', '리스크 관리 책임자', '리스크 위원회 상설화',
      '경영진 직속 리스크 위원회를 만들자는 제안입니다.',
      ['상설화 추진', { cash: -4, risk: -6 }],
      ['현 체계 유지', { cash: +2, risk: +5 }]),

    /* 개인 추가 */
    c('n023', 'person', 'choice', '대학 은사', '축사 초청 부탁',
      '은사가 학교 행사 축사를 부탁했습니다. 일정이 겹칩니다.',
      ['초빙 수락', { cash: -5, share: +5, risk: -3 }],
      ['정중히 사양', { share: -5, risk: +2 }]),

    c('n024', 'person', 'choice', '자선 단체', '자선 경매 초청',
      '교육 취약지 지원 자선 경매에 참여해달라는 요청입니다.',
      ['경매 참여', { cash: -7, share: +4 }],
      ['불참', { share: -5 }]),

    c('n025', 'person', 'choice', '콘텐츠 팀', 'CEO 유튜브 채널 개설 제안',
      '경영 에세이를 영상으로 쓰자는 제안이 올라왔습니다.',
      ['채널 오픈', { cash: -5, share: +5, risk: +4 }],
      ['거절', { share: -5 }]),

    c('n026', 'person', 'choice', '재단 이사장', '고교 장학 재단 제안',
      '모교에 장학 재단을 세워달라는 제안이 왔습니다.',
      ['재단 설립', { cash: -8, share: +4, risk: -2 }],
      ['사양', { cash: +2, share: -5 }]),

    c('n027', 'person', 'choice', '스포츠 클럽 회장', '아마추어 대회 결승 진출',
      '아마추어 골프 대회 결승이 이번 주말입니다. 주간 일정과 겹칩니다.',
      ['결승 출전', { share: +5, risk: +3 }],
      ['연습 중단 선언', { growth: +5, risk: -3 }]),

    c('n028', 'person', 'choice', '가족 법률고문', '지분 증여 이슈',
      '가족에게 지분을 넘길 때 공시 요건이 문제 될 수 있다는 지적입니다.',
      ['사전 공시 후 진행', { share: -5, risk: +5 }],
      ['증여 계획 철회', { growth: -5, risk: -4 }]),

    /* 티어 전용 추가 */
    c('n029', 'industry', 'response', '해커톤 주최 측', '48시간 해커톤 우승',
      '개발팀이 해커톤에서 우승했습니다. 언론이 집에 있답니다.',
      ['팀 포상과 홍보', { cash: -6, share: +6 }],
      ['조용히 축하', { growth: +5, risk: -2 }],
      { tiers: [1] }),

    c('n030', 'company', 'choice', '지역 대학 총장', '산학협력 MOU 제안',
      '인턴십과 공동 연구를 맞바꾸는 산학 협력을 제안받았습니다.',
      ['MOU 체결', { cash: -5, growth: +6, risk: +2 }],
      ['거절', { growth: -5 }],
      { tiers: [2, 3] }),

    c('n031', 'company', 'choice', '상인회 회장', '전통시장 연계 프로모션',
      '지역 전통시장과 함께하는 공동 프로모션 초청입니다.',
      ['프로모션 진행', { cash: -6, share: +6, risk: -3 }],
      ['불참', { share: -5 }],
      { tiers: [2] }),

    c('n032', 'company', 'choice', '고용노동부', '고용유지 협약 제안',
      '경기 방어를 위한 고용유지 협약 서명을 요청받았습니다.',
      ['협약 서명', { cash: -7, share: +4, risk: -3 }],
      ['거부', { share: -5, risk: +4 }],
      { tiers: [3, 4] }),

    c('n033', 'person', 'choice', '글로벌 컨퍼런스 조직위', '키노트 초청',
      '세계 최대 기술 컨퍼런스의 키노트 자리를 제안받았습니다.',
      ['직접 키노트 연설', { cash: -6, share: +7, risk: +4 }],
      ['대리 발표', { growth: -5, share: -6 }],
      { tiers: [4] }),

    /* ===================== 확장팩 v1.1 — 성숙기 사건 ===================== */
    c('g001', 'macro', 'response', '에너지 거래소', '에너지 대란 예보',
      '이번 겨울 전력 수요가 공급을 초과할 것이라는 전망이 나왔다.',
      ['비축 확대', { cash: -9, risk: -7 }],
      ['정상 운영 강행', { risk: +8, growth: -4 }]),

    c('g002', 'industry', 'response', '슈퍼앱 사업팀', '플랫폼 통합 요구',
      '거대 슈퍼앱이 우리 서비스를 자사 플랫폼 안으로 편입시키자 한다.',
      ['플랫폼 가입', { cash: -6, growth: +5, risk: +5 }],
      ['독립 앱 방어', { share: -5, cash: +3 }]),

    c('g003', 'company', 'choice', '채용 리더', '채용 브랜딩 팀 신설',
      '인재 시장에서 우리 회사의 목소리가 작습니다. 전담팀을 세우죠.',
      ['전담팀 출범', { cash: -7, growth: +6, share: +2 }],
      ['기존 인사 겸직', { growth: -5, risk: -2 }]),

    c('g004', 'person', 'choice', '은사', '옛 스승의 사내 강연 제안',
      '제가 한 번 가서 직원들에게 이야기를 해주겠네. 어떻게 진행할까.',
      ['공식 초빙 행사', { cash: -5, share: +5, risk: -3 }],
      ['비공개 식사', { risk: -6, cash: +3 }]),

    c('g005', 'crisis', 'crisis', '재무 담당', '파생상품 포지션 손실',
      '환 헤지 파생 포지션에서 손실이 불어나고 있습니다.',
      ['즉시 청산', { cash: -10, risk: -10 }],
      ['롤오버 베팅', { cash: -4, risk: +10 }],
      { tiers: [2, 3, 4] }),

    c('g006', 'industry', 'response', '특허 변호사', '경쟁 특허 무효 판례',
      '유사 특허가 법원에서 무효 판정을 받았습니다. 우리 특허도 위험합니다.',
      ['우리 특허 재점검', { cash: -6, risk: -7, growth: +2 }],
      ['공격적 소송 검토', { cash: -10, share: +4, risk: +6 }]),

    c('g007', 'company', 'choice', '물류 본부장', '자체 물류 허브 신설',
      '배송을 직접 쥐면 마진도 데이터도 남습니다. 초기 비용이 큽니다.',
      ['부지 착공', { cash: -14, growth: +8, risk: +4 }],
      ['3PL 계약 확대', { cash: -8, growth: +5, share: +2 }]),

    c('g008', 'person', 'choice', '정무실 실장', '정치권 후원 미팅 요청',
      '여당 의원실에서 후원과 함께 귀를 기울여달라는 제안입니다.',
      ['후원 진행', { cash: -9, risk: +6 }],
      ['정중히 사양', { growth: -5, risk: +2 }]),

    c('chain_gre_1', 'chain', 'chain', '소비자 단체', '친환경 광고 검증 요구',
      '그린워싱 의혹으로 광고 문구의 근거를 공개하라는 요구가 왔습니다.',
      ['근거 자료 공개', { cash: -7, share: +4, risk: -5 }],
      ['광고 전면 수정', { share: -5, risk: -2 }],
      { tiers: [3, 4], once: true, nextL: 'chain_gre_2' }),
    c('chain_gre_2', 'chain', 'chain', '환경 운동 연합', '집단 항의 서한 도착',
      '단체들이 구체적 개선 약속 없이는 소송에 나서겠다고 밝혔습니다.',
      ['업계 협약 주도', { cash: -11, share: +6, risk: -7 }],
      ['법적 대응 선택', { cash: -5, risk: +10 }],
      { endL: 'end_green', follow: true }),

    /* 노사 서사 — 대타협 [3,4] */
    c('chain_lab_1', 'company', 'chain', '노조위원장', '창사 첫 단체협약 개정안',
      '조합이 상시 소통 체계와 성과 공유를 동시에 요구했습니다.',
      ['대타협 추진', { cash: -8, risk: -6, growth: +4 }],
      ['원칙대로 협상', { risk: +7, share: +3 }],
      { tiers: [3, 4], once: true, nextL: 'chain_lab_2', nextR: 'chain_lab_2' }),
    c('chain_lab_2', 'chain', 'chain', '인사노무팀장', '협약안 초안 검토',
      '근로시간·성과급 기준·인사 절차 문구가 쟁점으로 남았습니다.',
      ['과감한 수용', { cash: -10, risk: -8 }],
      ['단계적 적용', { cash: -5, risk: +4 }],
      { follow: true, nextL: 'chain_lab_3', nextR: 'chain_lab_3' }),
    c('chain_lab_3', 'chain', 'chain', '노조위원장', '조인식 하루 전',
      '조합원 총회를 앞두고 마지막 선택입니다. 어떤 제안을 올릴까요.',
      ['무파업 선언 교환', { share: +4, risk: -5 }],
      ['우리사주 제안', { cash: -7, growth: +4 }],
      { endL: 'end_labor_pact', endR: 'end_esop', follow: true }),

    /* 상장폐지 서사 — 상장사 한정, 재무 악화 시 진입 [3,4] */
    c('chain_del_1', 'company', 'chain', '거래소 규제부', '상장적격성 실질심사 통보',
      '관리종목 지정 위기입니다. 개선 기간 안에 결과를 내야 합니다.',
      ['개선 계획 제출', { cash: -8, risk: -5 }],
      ['소명 자료 준비', { risk: +5, cash: -4 }],
      { tiers: [3, 4], once: true, nextL: 'chain_del_2', nextR: 'chain_del_2',
        cond: s => s.flags.listed && (s.meters.cash <= 35 || s.meters.risk >= 55) }),
    c('chain_del_2', 'chain', 'chain', 'CFO', '개선 기간 종반',
      '심사위원들이 마지막 증빙을 요구합니다. 수위를 정해야 합니다.',
      ['자산 매각 포함 쇄신', { cash: +12, share: -7, growth: -4 }],
      ['주주 설득 집중', { risk: -5, share: +5 }],
      { follow: true, nextL: 'chain_del_3', nextR: 'chain_del_3' }),
    c('chain_del_3', 'chain', 'chain', '거래소 심사위원', '최종 심의 당일',
      '이사회실 밖에서 결과를 기다립니다. 두 길이 남았습니다.',
      ['상장 유지 호소', { risk: -5 }],
      ['자진 상폐 후 재기', { cash: -6, growth: -5 }],
      { endL: 'end_survivor', endR: 'end_rebuild', follow: true }),

    c('g011', 'industry', 'response', 'AI 윤리 컨소시엄', '생성 AI 저작권 분쟁',
      '학습 데이터 저작권 소송이 업계 곳곳에서 터지고 있습니다.',
      ['라이선스 선제 확보', { cash: -9, risk: -7 }],
      ['업계 관행 따르기', { risk: +8, cash: +2 }]),

    c('g012', 'company', 'choice', '보상위원회', '연봉 체계 전면 개편',
      '고정급 중심에서 성과 연동형으로 갈아타자는 안건입니다.',
      ['개편 단행', { cash: -6, growth: +6, risk: +5 }],
      ['단계적 조정', { growth: -5, risk: -3 }]),

    c('g013', 'person', 'choice', '기관 투자자', '이사회 다양성 지표 요구',
      '이사회 다양성 점수가 낮다는 지적과 함께 개선을 요구받았습니다.',
      ['외부 인사 영입', { cash: -7, growth: +5, share: +3 }],
      ['현 구성 유지', { share: -6, risk: +3 }]),

    c('g014', 'macro', 'response', '지역 화폐 조합', '지역 화폐 파트너십 제안',
      '지역 경제 활성화 화폐의 결제 파트너로 들어오자는 제안입니다.',
      ['발행 참여', { cash: -6, share: +5, risk: +2 }],
      ['참여 거절', { share: -5, growth: -3 }]),

    c('g015', 'industry', 'response', '최대 고객 구매팀', '대형 고객 직접 조달 전환',
      '최대 고객이 중간 유통을 걷어내고 우리와 직접 계약하려 합니다.',
      ['B2B 직접 계약', { cash: +9, share: -4, risk: +3 }],
      ['유통 채널 유지', { cash: -4, growth: -5 }]),

    c('g016', 'company', 'choice', 'CTO', '본사 디지털 트윈 구축',
      '공장과 물류를 가상으로 복제해 최적화하는 프로젝트입니다.',
      ['구축 착수', { cash: -11, growth: +6, risk: -5 }],
      ['내년으로 연기', { cash: +3, risk: +5 }]),

    c('g017', 'person', 'choice', '복지 담당 임원', '임원 헬스케어 패키지 논란',
      '임원 전용 건강 패키지가 내부 게시판에서 화제입니다.',
      ['전 직원 확대', { cash: -8, share: +6, risk: -3 }],
      ['임원만 유지', { share: -6, risk: +4 }]),

    c('g018', 'macro', 'response', '중앙은행 디지털화폐국', '디지털 화폐 베타 참여',
      '중앙은행 디지털 화폐 파일럿에 참여할 기업을 모집합니다.',
      ['조기 참여', { cash: -7, growth: +6, risk: +5 }],
      ['기존 인프라 유지', { cash: +4, growth: -5, risk: +2 }]),

    c('g019', 'industry', 'response', '인텔리전스 팀', '경쟁사 CVC, 우리 인재 노림',
      '경쟁사가 신설 벤처펀드로 우리 핵심 인력을 집중 공략 중입니다.',
      ['대항 CVC 설립', { cash: -13, growth: +7, risk: +6 }],
      ['인재 안정화 프로그램', { cash: -5, risk: -6, growth: -3 }]),

    c('g020', 'company', 'choice', 'M&A 자문단', '자회사 스피노프 IPO',
      '자회사 지분 일부를 상장해 가치를 끌어올리자는 안입니다.',
      ['스피노프 추진', { cash: +12, share: -4, risk: +5 }],
      ['완전 소유 유지', { growth: -5, risk: -2 }]),

    c('g021', 'person', 'choice', '미스터리 중개인', '비공개 투자 미팅 제안',
      '신원을 밝히지 않는 대규모 자금의 만남 자리가 제안됐습니다.',
      ['미팅 진행', { cash: +6, risk: +7 }],
      ['정중히 거절', { growth: -5, risk: -3 }]),

    c('g022', 'macro', 'response', '선물 시장 트레이더', '초저금리 시대 종언 경고',
      '긴 금리 인상 국면이 준비되고 있다는 소문이 퍼지고 있습니다.',
      ['선제 부채 축소', { cash: -8, risk: -7 }],
      ['저금리 확장 활용', { growth: +7, cash: -5, risk: +5 }])
  ];

  /* ---- 카드 해금 규칙: 누적 분기(q)에 따라 덱이 단계적으로 확장된다 ---- */
  (function () {
    const U = {};
    const num = id => parseInt(id.replace(/^[a-z]+/, ''), 10);
    const put = (re, fn) => {
      root.MECO.cards.forEach(c => {
        if (!re.test(c.id)) return;
        const q = fn(num(c.id));
        if (q > 0) U[c.id] = { q };
      });
    };
    const step = (n, from, base, per) => (n >= from ? base + Math.floor((n - from) / 2) * per : 0);
    put(/^m\d+$/, n => step(n, 13, 14, 2));
    put(/^i\d+$/, n => step(n, 13, 14, 2));
    put(/^co\d+$/, n => step(n, 13, 14, 2));
    put(/^p\d+$/, n => (n >= 11 ? 16 + (n - 11) * 3 : 0));
    put(/^n\d+$/, n => (n <= 12 ? 16 : n <= 24 ? 30 : 48));
    put(/^g\d+$/, n => (n <= 12 ? 28 : 44));
    Object.keys(U).forEach(k => {
      const c = root.MECO.cards.find(x => x.id === k);
      if (c && c.kind === 'chain') delete U[k];
    });
    root.MECO.UNLOCKS = U;
    root.MECO.cards.forEach(c => { if (U[c.id]) c.u = U[c.id]; });
  })();
})();
