/**
 * UX 평가용 사전·사후 시험 문항 (평행형 A·B, 각 10문제). 작성: 강민국, 검수: 이동성.
 *
 * - 마케팅 **이론(왜 그런가)**과 **실무 기술(어떻게 하나)**을 상황 판단형으로 함께 묻는다.
 * - A의 i번과 B의 i번은 같은 개념·같은 난이도이고 상황·숫자만 다르다 (docs/08 3장).
 * - 평가 도구 전용이라 정답을 화면 코드에 둔다. 앱의 트레이닝·쪽지시험 문제와 겹치지 않는다.
 * - 사진 문제는 PhotoMock 그림 스펙("photo:s=cake;size=big")을 쓴다.
 */
import type { Item } from '../types/common';

export type Gate = '찾게' | '믿게' | '알리게';

export type UxItem = Item & {
  /** 정답 보기 키 (A~D) */
  answer: string;
  /** 정답 이유 (결과 화면·보고서용, 시험 중에는 보여 주지 않는다) */
  explanation: string;
  /** 근거 이론·자료 한 줄 */
  evidence: string;
  /** 문항 개념 (A·B 짝 이름) */
  concept: string;
  gate: Gate;
  kind: '이론' | '실무' | '이론+실무';
};

type Draft = Omit<UxItem, 'id' | 'code' | 'type' | 'context' | 'media' | 'choices' | 'hotspots' | 'rubricCode' | 'conceptCardId'> & {
  choices: string[];
  type?: 'JUDGE' | 'CHOICE2';
};

const KEYS = ['A', 'B', 'C', 'D'];

function build(form: 'A' | 'B', drafts: Draft[]): UxItem[] {
  return drafts.map((d, i) => ({
    id: (form === 'A' ? 9100 : 9200) + i + 1,
    code: `UX-${form}-${String(i + 1).padStart(2, '0')}`,
    skillCode: d.skillCode,
    type: d.type ?? 'JUDGE',
    prompt: d.prompt,
    context: null,
    media: null,
    choices: d.choices.map((c, k) => ({
      key: KEYS[k],
      text: c.startsWith('photo:') ? null : c,
      image: c.startsWith('photo:') ? c : null,
    })),
    hotspots: [],
    rubricCode: null,
    conceptCardId: null,
    initDifficulty: d.initDifficulty,
    answer: d.answer,
    explanation: d.explanation,
    evidence: d.evidence,
    concept: d.concept,
    gate: d.gate,
    kind: d.kind,
  }));
}

const EV = {
  local: 'Google 비즈니스 프로필 고객센터 "현지 검색 순위 개선"(관련성·거리·인지도), 네이버 스마트플레이스 노출 안내',
  intent: '검색 의도 분류: 정보형·탐색형·거래형 (Broder, 2002)',
  info: '소비자 의사결정 과정(정보 탐색 → 대안 평가)과 지각된 위험·불확실성 회피',
  fluency: '처리 유창성: 쉽게 이해되는 자극이 더 호감을 얻는다 (Reber, Schwarz & Winkielman, 2004)',
  visual: '시각 주목·전경-배경 분리(게슈탈트), 음식 사진의 밝기·선명도와 선택 의도',
  social: '사회적 증거 원리 (Cialdini, 『설득의 심리학』), 지역 소비자 리뷰 조사의 최근 리뷰 중시 경향',
  recovery: '서비스 회복 역설 (McCollough & Bharadwaj, 1992), 사장님 답글과 평점 변화 (Proserpio & Zervas, 2017)',
  law: '공정거래위원회 「추천·보증 등에 관한 표시·광고 심사지침」: 대가를 받은 후기는 그 사실을 표시',
  aida: 'AIDA 모델(주목·흥미·욕구·행동), 명확한 행동 유도(CTA)와 기한 제시',
  funnel: '마케팅 퍼널(노출 → 클릭 → 전환), CTR = 클릭/노출, 전환율 = 전환/클릭, ROAS = 매출/광고비',
} as const;

/** A형 (홀수 참가자 사전 시험) */
export const FORM_A: UxItem[] = build('A', [
  {
    concept: '로컬 검색 노출 요인', gate: '찾게', kind: '이론+실무', skillCode: 'INFO', initDifficulty: 3,
    prompt: '부평역 근처 카페 사장님이 "부평 카페"로 검색해도 가게가 잘 안 보인다고 합니다.\n지도 앱 검색 순위를 정하는 요인과 가장 거리가 먼 것은?',
    choices: ['검색어와 가게 정보(업종·메뉴·키워드)의 관련성', '검색한 사람과 가게 사이의 거리', '리뷰·저장·방문 같은 가게의 인지도', '가게 인테리어 공사 비용'],
    answer: 'D',
    explanation: '지역 검색 순위는 관련성·거리·인지도로 정해져요. 공사비는 검색 서비스가 알 수 없는 정보예요.',
    evidence: EV.local,
  },
  {
    concept: '검색 의도와 키워드', gate: '찾게', kind: '이론+실무', skillCode: 'INFO', initDifficulty: 3,
    prompt: '평일 저녁 데이트 손님을 늘리고 싶은 부평 파스타집이 대표 키워드를 하나 고르려 합니다.\n손님의 "방문 의도"가 가장 잘 드러난 키워드는?',
    choices: ['파스타', '부평 데이트 파스타', '이탈리아 요리의 역사', '맛있는 음식'],
    answer: 'B',
    explanation: '"지역 + 상황 + 메뉴"는 지금 갈 곳을 찾는 거래형(방문) 검색이에요. "역사"는 정보형 검색이라 방문으로 이어지기 어려워요.',
    evidence: EV.intent,
  },
  {
    concept: '정보 누락과 이탈', gate: '찾게', kind: '이론+실무', skillCode: 'INFO', initDifficulty: 2,
    prompt: '플레이스 조회수는 많은데 "길찾기"와 "전화" 클릭이 적습니다.\n가장 먼저 점검할 것은?',
    choices: ['영업시간·휴무일·가격·주차처럼 방문 전에 확인하는 정보가 비어 있는지', '로고 색을 바꾸기', '가게 이름을 더 길게 바꾸기', '블로그 체험단을 바로 모집하기'],
    answer: 'A',
    explanation: '보고도 행동하지 않는 것은 결정에 필요한 정보가 없어서예요. 손님은 확실하지 않으면 다른 가게를 고릅니다.',
    evidence: EV.info,
  },
  {
    concept: '대표 사진 첫인상', gate: '찾게', kind: '이론+실무', skillCode: 'PHOTO', initDifficulty: 2,
    prompt: '카페 플레이스의 대표 사진 첫 장으로 가장 알맞은 것은?',
    choices: ['가장 많이 팔리는 시그니처 메뉴를 밝고 크게 찍은 사진', '가게 간판을 정면에서 찍은 사진', '메뉴판 전체를 멀리서 찍은 사진', '사장님 프로필 사진'],
    answer: 'A',
    explanation: '손님은 작은 썸네일을 1~2초 보고 판단해요. 무엇을 파는지 바로 이해되는 사진이 클릭을 받아요.',
    evidence: EV.fluency,
  },
  {
    concept: '사진 촬영 기술', gate: '찾게', kind: '실무', skillCode: 'PHOTO', initDifficulty: 2, type: 'CHOICE2',
    prompt: '신메뉴 케이크 사진을 플레이스에 올리려 합니다.\n손님의 클릭을 더 받을 사진은?',
    choices: ['photo:s=cake;size=small;clutter=true', 'photo:s=cake;size=big'],
    answer: 'B',
    explanation: '주인공이 화면 절반 이상을 차지하고 배경이 정리돼야 시선이 메뉴 하나에 모여요.',
    evidence: EV.visual,
  },
  {
    concept: '리뷰와 사회적 증거', gate: '믿게', kind: '이론', skillCode: 'REVIEW', initDifficulty: 3,
    prompt: '두 카페를 비교합니다. 가는 리뷰 320개(최근 리뷰 8개월 전), 나는 리뷰 45개(최근 1주에 6개).\n처음 가는 손님이 나를 더 믿을 가능성이 큰 이유로 가장 알맞은 것은?',
    choices: ['리뷰가 적을수록 진짜처럼 보여서', '최근 리뷰가 "지금도 잘 운영되고 있다"는 증거라서', '리뷰가 많으면 광고로 의심해서', '손님은 리뷰를 보지 않아서'],
    answer: 'B',
    explanation: '사회적 증거는 양뿐 아니라 최신성이 중요해요. 최근 리뷰가 없으면 지금도 같은 품질인지 알 수 없어요.',
    evidence: EV.social,
  },
  {
    concept: '불만 리뷰 답글', gate: '믿게', kind: '이론+실무', skillCode: 'REVIEW', initDifficulty: 3,
    prompt: '"주문하고 25분 기다렸어요 ★2" 리뷰에 단 답글로 가장 좋은 것은?',
    choices: [
      '주말이라 어쩔 수 없었습니다. 양해 부탁드려요.',
      '오래 기다리시게 해서 정말 죄송합니다. 주문이 몰릴 때 예상 시간을 먼저 안내하도록 바꾸겠습니다. 다음 방문 때는 빠르게 준비해 드릴게요.',
      '소중한 리뷰 감사합니다!',
      '답글을 달지 않고 넘어간다.',
    ],
    answer: 'B',
    explanation: '공감·사과 → 구체적인 개선 → 재방문 제안 순서예요. 잘 회복하면 불만 손님의 만족이 오히려 높아질 수 있고, 다른 손님도 그 답글을 봐요.',
    evidence: EV.recovery,
  },
  {
    concept: '리뷰 요청의 법·윤리', gate: '믿게', kind: '실무', skillCode: 'REVIEW', initDifficulty: 4,
    prompt: '리뷰를 늘리는 방법 중 공정위 "추천·보증 심사지침"에 비추어 문제가 될 수 있는 것은?',
    choices: ['계산할 때 "괜찮으셨다면 솔직한 리뷰 부탁드려요"라고 말하기', '테이블에 리뷰 남기기 QR 카드 두기', '"별점 5점 리뷰를 쓰면 음료 무료"라고 하고 대가 사실은 밝히지 않기', '모든 리뷰에 정성껏 답글 달기'],
    answer: 'C',
    explanation: '대가를 받은 후기는 그 사실을 표시해야 해요. 별점을 조건으로 혜택을 주면 다른 손님을 속이는 후기가 돼요.',
    evidence: EV.law,
  },
  {
    concept: '행동 유도(CTA)·AIDA', gate: '알리게', kind: '이론+실무', skillCode: 'PROMO', initDifficulty: 3,
    prompt: '신메뉴 출시 소식 글입니다. 손님의 방문·예약으로 가장 잘 이어질 글은?',
    choices: [
      '안녕하세요! 요즘 날씨가 쌀쌀하죠? 늘 감사드립니다.',
      '오늘부터 무화과 타르트 출시! 12/7까지 음료와 함께 주문하면 1,000원 할인 — 플레이스에서 예약하세요.',
      '많은 관심과 사랑 부탁드립니다.',
      '곧 마감! 서두르세요!',
    ],
    answer: 'B',
    explanation: '첫 줄에 핵심 소식(주목), 혜택(욕구), 기한과 예약 방법(행동)이 모두 있어요. 행동할 방법과 날짜가 없으면 손님은 미뤄요.',
    evidence: EV.aida,
  },
  {
    concept: '광고 지표 해석', gate: '알리게', kind: '이론+실무', skillCode: 'ADS', initDifficulty: 4,
    prompt: '검색 광고 결과입니다.\n노출 10,000회 · 클릭 200회 · 예약 10건 · 광고비 50,000원 · 예약 매출 300,000원\n바르게 해석한 것은?',
    choices: ['클릭률 2% · 전환율 5% · ROAS 600%', '클릭률 20% · 전환율 50% · ROAS 60%', '클릭률 2% · 전환율 0.1% · ROAS 600%', '클릭률 0.2% · 전환율 5% · ROAS 6%'],
    answer: 'A',
    explanation: '클릭률 = 200 ÷ 10,000 = 2%, 전환율 = 10 ÷ 200 = 5%, ROAS = 300,000 ÷ 50,000 = 600%예요.',
    evidence: EV.funnel,
  },
]);

/** B형 (짝수 참가자 사전 시험) — A형과 같은 개념·같은 난이도 */
export const FORM_B: UxItem[] = build('B', [
  {
    concept: '로컬 검색 노출 요인', gate: '찾게', kind: '이론+실무', skillCode: 'INFO', initDifficulty: 3,
    prompt: '새로 연 베이커리가 지도 앱에서 "근처 빵집"으로 검색될 때 순위를 높이려 합니다.\n사장님이 직접 할 수 있는 일로 가장 효과가 큰 것은?',
    choices: ['업종·메뉴·영업시간 등 정보를 빠짐없이 등록하고, 리뷰·저장을 꾸준히 모은다', '가게 이름에 "맛집 1위"를 붙인다', '지도 앱 고객센터에 순위를 올려 달라고 요청한다', '검색이 많은 동네로 가게를 옮긴다'],
    answer: 'A',
    explanation: '거리는 바꾸기 어렵지만 관련성(정보 완결성)과 인지도(리뷰·저장)는 사장님이 높일 수 있어요. 이름에 키워드를 억지로 넣으면 가이드라인 위반이에요.',
    evidence: EV.local,
  },
  {
    concept: '검색 의도와 키워드', gate: '찾게', kind: '이론+실무', skillCode: 'INFO', initDifficulty: 3,
    prompt: '부평 무화과 카페가 주말 가족 손님을 노리고 키워드를 하나 추가하려 합니다.\n방문 의도가 가장 강한 키워드는?',
    choices: ['무화과 효능', '카페', '부평 아이랑 가기 좋은 카페', '디저트 종류'],
    answer: 'C',
    explanation: '"지역 + 상황(아이와) + 업종"은 갈 곳을 찾는 검색이에요. "효능"·"종류"는 정보를 찾는 검색이라 방문으로 이어지기 어려워요.',
    evidence: EV.intent,
  },
  {
    concept: '정보 누락과 이탈', gate: '찾게', kind: '이론+실무', skillCode: 'INFO', initDifficulty: 2,
    prompt: '손님이 "월요일에도 하나요?", "주차 되나요?" 같은 문의 전화를 자주 합니다.\n마케팅 관점에서 가장 좋은 대응은?',
    choices: ['전화가 오면 친절하게 답한다', '휴무일·주차 정보를 플레이스에 적고, 대표 사진·소식에서도 보이게 한다', '전화번호를 지운다', '문의가 많은 건 관심이 많다는 뜻이니 그대로 둔다'],
    answer: 'B',
    explanation: '전화로 물어봐야 하는 정보는 묻지 않고 떠나는 더 많은 손님을 놓치게 해요. 확인이 쉬울수록 방문 결정이 빨라져요.',
    evidence: EV.info,
  },
  {
    concept: '대표 사진 첫인상', gate: '찾게', kind: '이론+실무', skillCode: 'PHOTO', initDifficulty: 2,
    prompt: '식당 플레이스에 대표 사진 3장을 배치하려 합니다.\n손님 관점에서 가장 좋은 순서는?',
    choices: ['외관 → 메뉴판 → 대표 메뉴', '대표 메뉴 → 매장 분위기 → 외관·찾아오는 길', '직원 단체 사진 → 대표 메뉴 → 영수증', '메뉴판 → 외관 → 주차장'],
    answer: 'B',
    explanation: '손님은 "무엇을 먹을 수 있나 → 분위기는 어떤가 → 어떻게 찾아가나" 순서로 확인해요. 첫 장에서 메뉴가 바로 보여야 해요.',
    evidence: EV.fluency,
  },
  {
    concept: '사진 촬영 기술', gate: '찾게', kind: '실무', skillCode: 'PHOTO', initDifficulty: 2, type: 'CHOICE2',
    prompt: '시그니처 라테 사진을 메뉴 사진으로 쓰려 합니다.\n손님의 클릭을 더 받을 사진은?',
    choices: ['photo:s=latte;size=big', 'photo:s=latte;clutter=true;size=small'],
    answer: 'A',
    explanation: '주인공을 크게, 배경의 컵·휴지·전선은 치워야 메뉴가 눈에 들어와요.',
    evidence: EV.visual,
  },
  {
    concept: '리뷰와 사회적 증거', gate: '믿게', kind: '이론', skillCode: 'REVIEW', initDifficulty: 3,
    prompt: '처음 온 손님이 "이 동네 사람들이 많이 가는 곳이구나"라고 느끼게 하려면\n플레이스에서 무엇을 가장 잘 보이게 해야 할까요?',
    choices: ['최근 방문자 리뷰와 저장 수 같은 다른 손님들의 행동', '사장님의 경력 소개', '인테리어 비용', '가게 이름의 유래'],
    answer: 'A',
    explanation: '사람은 확신이 없을 때 다른 사람의 행동을 따라요. 최근 리뷰와 저장 수가 "검증된 가게"라는 신호가 돼요.',
    evidence: EV.social,
  },
  {
    concept: '불만 리뷰 답글', gate: '믿게', kind: '이론+실무', skillCode: 'REVIEW', initDifficulty: 3,
    prompt: '"케이크가 말라 있었어요 ★1" 리뷰에 답글을 씁니다.\n순서로 가장 알맞은 것은?',
    choices: ['원인 설명 → 사과 → 쿠폰 홍보', '공감·사과 → 원인 확인과 개선 약속 → 재방문 제안', '감사 → 반박 → 사과', '사과 없이 개선 내용만 적기'],
    answer: 'B',
    explanation: '마음을 먼저 받아 주고(공감·사과), 무엇이 바뀌는지 말하고(개선), 다시 올 이유를 드려요(재방문). 변명이 먼저 오면 다른 손님도 등을 돌려요.',
    evidence: EV.recovery,
  },
  {
    concept: '리뷰 요청의 법·윤리', gate: '믿게', kind: '실무', skillCode: 'REVIEW', initDifficulty: 4,
    prompt: '리뷰 이벤트를 하려 합니다. 공정위 "추천·보증 심사지침"에 맞는 가장 적절한 방법은?',
    choices: ['대가 없이 정중히 요청하고, 혜택을 준다면 별점과 상관없이 주고 "혜택 제공" 사실을 리뷰에 밝히도록 안내한다', '별점 5점 리뷰에만 쿠폰을 준다', '지인들 계정으로 리뷰를 써 달라고 부탁한다', '나쁜 리뷰를 쓴 손님에게 환불을 조건으로 삭제를 요청한다'],
    answer: 'A',
    explanation: '대가가 있으면 그 사실을 표시하고, 별점을 조건으로 걸지 않아야 해요. 그래야 다른 손님이 믿을 수 있는 리뷰가 돼요.',
    evidence: EV.law,
  },
  {
    concept: '행동 유도(CTA)·AIDA', gate: '알리게', kind: '이론+실무', skillCode: 'PROMO', initDifficulty: 3,
    prompt: '이벤트 게시물에 "좋아요"는 많은데 방문·예약이 거의 없습니다.\n글에서 가장 먼저 보강할 것은?',
    choices: ['해시태그를 30개로 늘린다', '무엇을, 언제까지, 어떻게 하면 되는지(행동 문구·기한·예약 링크)를 넣는다', '사진에 필터를 더 강하게 넣는다', '글을 더 길게 쓴다'],
    answer: 'B',
    explanation: '관심(좋아요)은 있는데 행동이 없다면 마지막 단계인 "행동"을 안내하지 않은 거예요. 구체적인 행동과 기한을 줘야 해요.',
    evidence: EV.aida,
  },
  {
    concept: '광고 지표 해석', gate: '알리게', kind: '이론+실무', skillCode: 'ADS', initDifficulty: 4,
    prompt: '노출 수와 광고비가 같은 두 광고입니다.\n광고 가: 클릭률 4% · 전환율 1%\n광고 나: 클릭률 1.5% · 전환율 6%\n예약이 더 많은 광고와 이유는?',
    choices: ['가 — 클릭률이 더 높아서', '나 — 노출 1만 회당 예약이 가는 4건, 나는 9건이라서', '둘이 같다', '이것만으로는 알 수 없다'],
    answer: 'B',
    explanation: '노출 1만 회 기준 가는 클릭 400 × 1% = 4건, 나는 클릭 150 × 6% = 9건이에요. 클릭률보다 최종 전환까지 봐야 해요.',
    evidence: EV.funnel,
  },
]);

export const FORMS = { A: FORM_A, B: FORM_B } as const;

/** 화면용: 정답·이유를 뺀 문항 (QuestionCard에 넘긴다) */
export function toItem(u: UxItem): Item {
  return {
    id: u.id, code: u.code, skillCode: u.skillCode, type: u.type, prompt: u.prompt, context: u.context, media: u.media,
    choices: u.choices, hotspots: u.hotspots, rubricCode: u.rubricCode, conceptCardId: u.conceptCardId, initDifficulty: u.initDifficulty,
  };
}
