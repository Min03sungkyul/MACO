/**
 * MACO 코치 앱 시연 데이터 (기획서 docs/13, 최종 기획서 3·6·7·8장). 담당: 이동성 검수, 강민국 통합.
 *
 * - 가게 정보는 이 파일 한곳에만 둔다. 사장님 촬영 동의 전이면 STORE.name 만 가상 이름으로 바꾼다.
 * - 플레이스 공개 화면에서 확인한 사실(위치·리뷰 수·AI 요약·방송 이력)과, 아직 재지 않은 숫자(`example: true`)를 나눈다.
 *   재지 않은 숫자는 화면에 반드시 [예시] 표시를 붙인다. 방문자 사진은 쓰지 않는다.
 * - 숫자 기준(원가율, 승급 기준 등)은 가정값이다.
 */

// ───────── 가게 (플레이스 공개 화면 12/10 기준) ─────────

export const STORE = {
  name: '브레드톡',
  category: '베이커리',
  sign: 'BREAD TALK BAKERY CAFE',
  address: '인천 부평구 육동로 36 1층',
  near: '부평역 1번 출구 55m',
  lastOrder: '21:20',
  reviews: 1061,
  aiSummary: '우유식빵과 함께하는 여유로운 아침',
  tv: '생방송투데이 2362회 (2019)',
  amenities: ['단체 이용', '포장', '예약', '무선 인터넷', '남/녀 화장실'],
} as const;

/** 가게 검색 결과 (카카오 로컬 API 자리. 시연은 이 목록으로 동작) */
export const SEARCH_RESULTS = [
  { id: 'breadtalk', name: STORE.name, address: STORE.address, category: '베이커리 카페' },
  { id: 'other-1', name: `${STORE.name} 예시점`, address: '서울 마포구 예시로 1', category: '카페' },
  { id: 'other-2', name: '부평 예시 베이커리', address: '인천 부평구 예시로 2', category: '베이커리' },
] as const;

// ───────── 시연 날짜 ─────────

/** 시연 첫 주 월요일. 4주 넘기기는 여기에 7일씩 더한다 (가상 날짜) */
export const DEMO_START = '2026-12-07';
/** 시연 "오늘" = 첫 주 화요일 */
export const DEMO_TODAY_OFFSET = 1;

// ───────── ① 처음 만나기 선택지 ─────────

export const WORRIES = ['뭐부터 해야 할지 모르겠어요', '대행이 끝나고 혼자 해야 해요', '근처에 새 가게가 생겼어요', '평일 손님이 줄었어요', '시간이 너무 없어요'] as const;
export const EXPERIENCES = ['마케팅 대행에 맡겨 봤어요', '방송·체험단을 해 봤어요', '스마트플레이스를 직접 고쳐 봤어요', '인스타 가게 계정이 있어요', '처음이에요'] as const;
export const TOOLS = ['네이버 플레이스', '인스타그램', '카카오톡 채널', '당근'] as const;
export const CLOSED_DAYS = ['연중무휴', '월', '화', '수', '목', '금', '토', '일'] as const;

export type ToneId = 'warm' | 'artisan' | 'lively';
export const TONES: { id: ToneId; label: string; sample: string }[] = [
  { id: 'warm', label: '다정한 동네 빵집', sample: '오늘도 따뜻한 우유식빵 구워 두었어요. 천천히 들러 주세요 :)' },
  { id: 'artisan', label: '담백한 장인', sample: '매일 아침 직접 반죽해 굽습니다. 결이 고운 우유식빵.' },
  { id: 'lively', label: '활기찬 역 앞 카페', sample: '부평역 1번 출구 나오자마자! 갓 나온 우유식빵 GO 🍞' },
];

// ───────── ② 점검 ─────────

export const DIAGNOSIS = {
  oneLine: `${STORE.near}, 리뷰 ${STORE.reviews.toLocaleString()}개로 손님이 가게를 찾고 믿는 힘은 강해요. 그런데 손님이 처음 보는 사진 두 장이 방문자 사진이라, 가게가 보여 주고 싶은 첫인상과 다를 수 있어요.`,
  fact: `네이버 AI 요약은 우리 가게를 '${STORE.aiSummary}'으로 소개해요. 사장님이 앞에 세우고 싶은 빵과 같은가요?`,
  keyword: { word: '부평역 빵집', monthly: 3100, example: true },
};

export type Signal = 'good' | 'mid' | 'bad';
export type JourneyStep = { id: string; label: string; signal: Signal; why: string; evidence: string; fix: string; missionId?: string; example: boolean };

/** 손님 여정 5칸 신호등 [예시] */
export const JOURNEY: JourneyStep[] = [
  { id: 'find', label: '발견', signal: 'good', why: '손님이 우리 가게를 찾는 힘이에요.', evidence: `${STORE.near}, 역 앞이라 지나가는 손님이 많아요.`, fix: "'카페'로 찾는 손님도 만나게 대표 키워드를 보강해요.", missionId: 'keyword', example: true },
  { id: 'compare', label: '비교', signal: 'mid', why: '손님이 다른 가게와 견줘 보고 믿는 힘이에요.', evidence: `리뷰 ${STORE.reviews.toLocaleString()}개는 큰 자산이에요. 다만 맨 위 사진 2장이 방문자 사진이에요.`, fix: '외관 → 우유식빵 → 매장 안 순서로 가게가 고른 사진을 앞에 세워요.', missionId: 'photo', example: true },
  { id: 'decide', label: '결정', signal: 'mid', why: '손님이 "지금 가야겠다"고 마음먹는 순간이에요.', evidence: '12월인데 시즌 상품을 미리 예약받는 통로가 없어요.', fix: '크리스마스 사전예약 소식으로 지금 결정할 이유를 줘요.', missionId: 'xmas', example: true },
  { id: 'visit', label: '방문', signal: 'good', why: '찾아와서 사는 순간이에요.', evidence: '포장·예약·단체 이용 등 기본 정보가 잘 채워져 있어요.', fix: '계산대 POP에 손님 QR을 세워 어디서 왔는지 세어 봐요.', example: true },
  { id: 'return', label: '재방문', signal: 'bad', why: '다녀간 손님이 다시 오는 힘이에요.', evidence: '다녀간 손님에게 다시 알릴 통로(카카오 채널·스탬프)가 없어요.', fix: '첫 방문을 단골로 묶는 스탬프 카드부터 시작해요.', missionId: 'stamp', example: true },
];

/** 우리 동네 상권 레이더 [예시] (공공데이터로 반경 300m, 주 1회 확인) */
export const RADAR = {
  radius: 300,
  checkedLabel: '주 1회 확인 · 소상공인 상권정보·인허가 공공데이터',
  example: true,
  events: [
    { id: 'r1', kind: '저가 테이크아웃 커피 개업', distance: 180, read: '아메리카노 가격 경쟁에 말리면 마진이 무너져요.', action: '객단가 지키기: 대표 빵·시즌 케이크 중심 소식, 세트 메뉴 미션' },
    { id: 'r2', kind: '디저트 가게 폐업', distance: 240, read: '갈 곳을 잃은 디저트 손님이 생겨요.', action: '새 손님 먼저 잡기: 지역 키워드 보강, 첫 방문 혜택' },
  ],
};

// ───────── ③ 미션 ─────────

export type Mission = { id: string; title: string; principle: string; example: string; journey: string; course?: string; ready: boolean };

/** 전략 미션 6개 (기획서 7장). 프로토타입은 크리스마스만 끝까지 동작 */
export const MISSIONS: Mission[] = [
  { id: 'xmas', title: '크리스마스 한정 사전예약', principle: '타겟 × 한정 혜택 × 채널별 QR × 이익 확인', example: '케이크 한정 30개 · 12/20 마감', journey: '결정·재방문', course: 'p5', ready: true },
  { id: 'keyword', title: "우리 가게 '1등 키워드'", principle: '가격 경쟁 대신 수요 있는 틈새 잡기', example: '부평역 빵집 · 부평 우유식빵 · 부평 대왕빵', journey: '발견', course: 'p4', ready: false },
  { id: 'photo', title: "떠나지 않게 하는 '3초 첫인상'", principle: '사진 순서로 설득하기', example: '외관 → 우유식빵 → 매장 안', journey: '비교', course: 'p2', ready: false },
  { id: 'time-offer', title: "비는 시간을 채우는 '타임 오퍼'", principle: '한가한 시간에 오기 쉬운 이유 만들기', example: '평일 오후 2~5시 우유식빵 + 미니 러스크', journey: '결정', course: 'p5', ready: false },
  { id: 'review', title: '리뷰를 믿음 자산으로', principle: "답글을 '다음 손님'에게 쓰는 글로", example: `리뷰 ${STORE.reviews.toLocaleString()}개 중 최근 것부터`, journey: '비교·재방문', ready: false },
  { id: 'stamp', title: "단골로 묶는 '재방문 고리'", principle: '도장 2칸을 미리 찍어 주는 시작 효과', example: '빵 봉투에 스탬프 카드', journey: '재방문', ready: false },
];

export const XMAS = {
  id: 'xmas',
  item: '크리스마스 케이크',
  limit: 30,
  deadline: '2026-12-20',
  deadlineLabel: '12/20(일) 마감',
  pickups: ['12/23(수)', '12/24(목)'],
  price: 30000, // [예시] 사장님 확인 전
  products: [
    { id: 'cake', name: '딸기 생크림 케이크', price: 30000 },
    { id: 'stollen', name: '슈톨렌', price: 18000 },
  ],
  now: '역 앞이라 지나가는 손님은 많지만, 12월 시즌 예약을 받을 통로가 없어요.',
  why: [
    { title: '수요를 먼저 잡기', body: "12월엔 '부평 케이크 예약' 같은 검색이 늘어요.", tag: '데이터랩 흐름' },
    { title: '손실 막기', body: '미리 받고 수량을 정하면 재료 낭비와 전화 주문 누락이 줄어요.', tag: '' },
    { title: '채널 확인', body: '매장·네이버·인스타에 서로 다른 QR을 붙여 어디서 예약이 오는지 처음으로 확인해요.', tag: '' },
  ],
  principle: { term: '오퍼', body: '손님이 "지금 예약해야겠다"고 느끼게 하는 혜택과 조건(한정 수량·마감일)' },
  alt: { title: "첫 방문을 단골로 묶는 '재방문 고리'", body: '빵 봉투에 "다음 방문 때 보여 주세요" 스탬프 카드를 넣어요.' },
};

/** 소식 문구 (가게 말투별). 배지 = 왜 이렇게 썼는지 */
export const XMAS_POST: Record<ToneId, string> = {
  warm: `🎄 올해 크리스마스 케이크, 미리 예약받아요\n\n매일 아침 굽는 ${STORE.name}의 딸기 생크림 케이크를 한정 30개만 준비해요.\n· 예약 마감: 12/20(일)\n· 픽업: 12/23(수)~24(목)\n\n아래 링크에서 바로 예약하실 수 있어요. 따뜻한 연말 보내세요 :)`,
  artisan: `크리스마스 케이크 사전예약 안내\n\n매일 아침 직접 굽는 딸기 생크림 케이크. 올해는 한정 30개만 만듭니다.\n· 예약 마감 12/20(일)\n· 픽업 12/23(수)~24(목)\n\n예약은 아래 링크에서 받습니다.`,
  lively: `🎄 부평역 1번 출구 앞, 크리스마스 케이크 예약 오픈!\n\n딸기 생크림 케이크 딱 30개만 만들어요 🍓\n· 12/20(일)까지 예약\n· 12/23~24 픽업\n\n지금 아래 링크로 바로 예약하세요!`,
};
export const POST_BADGES = ['한정 수량', '마감 날짜', '바로 예약 링크'] as const;

export type Channel = 'pop' | 'naver' | 'insta';
export const CHANNELS: Record<Channel, { label: string; where: string }> = {
  pop: { label: '매장 POP', where: '계산대 A4 POP' },
  naver: { label: '네이버', where: '플레이스 소식 링크' },
  insta: { label: '인스타', where: '프로필 링크' },
};

/** 직원에게 보내는 카톡 3줄 카드 */
export const STAFF_MESSAGE = `[${STORE.name}] 크리스마스 케이크 사전예약 시작해요\n1. 계산대 POP의 QR로 손님이 직접 예약해요 (한정 30개, 12/20 마감)\n2. 손님이 예약 화면을 보여 주면 픽업 날짜만 확인해 주세요\n3. 전화로 물으면 "계산대 QR로 예약하시면 돼요"라고 안내해 주세요`;

/** 4주 뒤 [예시] 결과 (파일럿 측정 전) */
export const MONTH_EXAMPLE = {
  qrTarget: { pop: 6, naver: 4, insta: 2 } as Record<Channel, number>,
  placeLift: 34, // 같은 기간 플레이스 길찾기·저장 +34% [예시]
  discount: 0,
};

/** 품목별 기본 원가율 [가정값] (결과 탭에서 사장님이 고칠 수 있다) */
export const DEFAULT_COST_RATES = { drink: 30, bakery: 45, cake: 50 };

// ───────── 매출 주기 [예시] ─────────

export const SALES_WEEKDAY = [
  { d: '월', v: 52 }, { d: '화', v: 41 }, { d: '수', v: 45 }, { d: '목', v: 48 }, { d: '금', v: 63 }, { d: '토', v: 78 }, { d: '일', v: 66 },
]; // 만 원, 같은 요일 평균
export const SALES_SLOT = [
  { d: '오전', sub: '8~11시', v: 22 }, { d: '점심', sub: '11~14시', v: 31 }, { d: '오후', sub: '14~17시', v: 14 }, { d: '저녁', sub: '17~21시', v: 33 },
]; // 하루 매출 중 비율 %

// ───────── 기본기 지도 12칸 ─────────

export type SkillState = 'none' | 'learning' | 'together' | 'solo';
export const SKILLS: { id: string; label: string }[] = [
  { id: 'xmas', label: '시즌 사전예약' },
  { id: 'keyword', label: '1등 키워드' },
  { id: 'photo', label: '3초 첫인상' },
  { id: 'pop', label: '매장 POP·입간판' },
  { id: 'review', label: '리뷰 믿음 자산' },
  { id: 'stamp', label: '재방문 고리' },
  { id: 'info', label: '플레이스 기본 정보' },
  { id: 'time-offer', label: '타임 오퍼' },
  { id: 'set', label: '세트 메뉴' },
  { id: 'booking', label: '네이버 예약' },
  { id: 'kakao', label: '카카오 채널' },
  { id: 'daangn', label: '당근 동네 채널' },
];
/** 1단계 → 2단계 승급 기준: "혼자 함" 4칸 [가정값] */
export const LEVEL_UP_SOLO = 4;

/** 4주 넘기기 뒤 [예시] 기본기 상태 */
export const SKILLS_AFTER_MONTH: Record<string, SkillState> = {
  xmas: 'solo', keyword: 'solo', photo: 'solo', pop: 'solo', review: 'together', info: 'learning',
};

/** 2단계: 핵심 조건 고르기 (타임 오퍼) */
export const LEVEL2_OPTIONS = [
  { id: 'rusk', label: '미니 러스크 증정', coach: '원가가 낮고 "덤"이라 마진을 지켜요. 첫 실험으로 무난해요.' },
  { id: 'tasting', label: '우유식빵 시식', coach: '대표 빵을 맛보게 해 다음 구매로 이어지기 좋아요. 시식 준비 시간이 들어요.' },
  { id: 'discount', label: '2,000원 할인', coach: '반응은 빠르지만 마진이 줄어요. 한정 시간에만 쓰는 게 좋아요.' },
];

/** 받침에 맞는 조사 (가게 이름이 바뀌어도 맞게): josa('브레드톡', '을', '를') → '브레드톡을' */
export function josa(word: string, withBatchim: string, without: string) {
  const c = word.charCodeAt(word.length - 1);
  const has = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 !== 0 : false;
  return word + (has ? withBatchim : without);
}

/** 이번 주 판단 기준: QR 예약 건수 [가정값] (⚪ 아직 모름 < watch ≤ 🟡 반응 있음 < good ≤ 🟢 잘됨) */
export const JUDGE = { watch: 3, good: 10 };

/** 30초 마감 기록 메모 칩 */
export const CLOSE_CHIPS = ['비가 왔어요', '단체 손님', '행사 날', '재료가 일찍 떨어졌어요', '특별한 일 없음'] as const;
