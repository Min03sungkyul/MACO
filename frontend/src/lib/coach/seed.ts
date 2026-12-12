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

export const WORRIES = ['새 손님이 잘 안 늘어요', '한 번 온 손님이 다시 안 와요', '마케팅을 뭐부터 할지 모르겠어요', '광고 전화·문자가 헷갈려요'] as const;
export const EXPERIENCES = [
  { id: 'none', label: '거의 해 본 적 없어요', sub: '' },
  { id: 'agency', label: '대행에 맡겨 봤어요', sub: '' },
  { id: 'self', label: '조금 직접 해 봤어요', sub: '아는 단계는 짧게 넘어가요' },
] as const;
export const TOOLS = ['네이버 플레이스', '인스타그램', '카카오톡 채널', '당근 비즈프로필'] as const;
export const CLOSED_DAYS = ['없음', '월', '화', '수', '목', '금', '토', '일'] as const;

export type ToneId = 'warm' | 'artisan' | 'lively';
export const TONES: { id: ToneId; label: string; sample: string }[] = [
  { id: 'warm', label: '다정한 동네 빵집', sample: '갓 구운 우유식빵, 따끈할 때 들러 주세요.' },
  { id: 'artisan', label: '담백한 장인', sample: `오늘 우유식빵 나왔습니다. ${STORE.lastOrder}까지 받습니다.` },
  { id: 'lively', label: '활기찬 역 앞 카페', sample: '퇴근길 1번 출구! 우유식빵 아직 있어요!' },
];

// ───────── ② 점검 ─────────

export const DIAGNOSIS = {
  oneLine: `부평역 1번 출구에서 55m, 리뷰 ${STORE.reviews.toLocaleString()}개. 그런데 손님이 처음 보는 사진 두 장이 방문자 사진이라, 가게가 보여 주고 싶은 모습과 다를 수 있어요.`,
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

export type Mission = { id: string; title: string; principle: string; example: string; journey: string; course?: string; courseLabel: string; ready: boolean };

/** 익히는 원리 4가지 (이 순서로) */
export const PRINCIPLE_STEPS = ['자리 잡기', '혜택 설계', '결정하는 순간', '결과 확인'] as const;

/** 전략 미션 6개 (기획서 7장, Figma ③-1). 프로토타입은 크리스마스만 끝까지 동작 */
export const MISSIONS: Mission[] = [
  { id: 'xmas', title: '크리스마스 한정 사전예약', principle: '타겟 × 한정 혜택 × 채널별 QR × 이익 확인', example: '케이크 한정 30개 · 12/21 마감', journey: '결정·재방문', course: 'p5', courseLabel: 'P-5, 인스타 I-3·I-4', ready: true },
  { id: 'keyword', title: '경쟁을 피하는 우리 가게 1등 키워드', principle: '가격 경쟁 대신 수요 있는 틈새 잡기', example: '부평역 빵집 · 부평 우유식빵 · 부평 대왕빵', journey: '발견', course: 'p4', courseLabel: '플레이스 P-4', ready: false },
  { id: 'photo', title: '클릭 후 떠나지 않게 하는 3초 첫인상', principle: '사진 순서로 설득하기 (외관 → 대표 메뉴 → 공간)', example: '외관 → 우유식빵 → 매장 안', journey: '비교', course: 'p2', courseLabel: '플레이스 P-2', ready: false },
  { id: 'time-offer', title: '비는 시간을 채우는 타임 오퍼', principle: '한가한 시간에 오기 쉬운 이유 만들기', example: '평일 오후 2~5시 우유식빵 + 미니 러스크', journey: '결정', course: 'p5', courseLabel: '플레이스 P-5', ready: false },
  { id: 'review', title: '리뷰를 믿음 자산으로', principle: "답글을 '다음 손님'에게 쓰는 글로", example: `리뷰 ${STORE.reviews.toLocaleString()}개 중 최근 것부터`, journey: '비교·재방문', courseLabel: '리뷰 부탁·답하기', ready: false },
  { id: 'stamp', title: '단골로 묶는 재방문 고리', principle: '도장 2칸을 미리 찍어 주는 시작 효과', example: '빵 봉투에 스탬프 카드', journey: '재방문', courseLabel: '카카오톡 채널', ready: false },
];

export const XMAS = {
  id: 'xmas',
  item: '크리스마스 케이크',
  limit: 30,
  deadline: '2026-12-21',
  deadlineLabel: '12/21(월) 마감',
  pickupDay: '2026-12-24',
  pickupLabel: '12월 24일',
  pickups: ['오전 11시', '오후 2시', '오후 4시', '오후 6시', '오후 8시'],
  maxQty: 3,
  price: 32000, // [예시] 사장님 확인 전
  products: [
    { id: 'cake', name: '크리스마스 케이크', price: 32000 },
    { id: 'stollen', name: '슈톨렌', price: 18000 },
  ],
  trend: [12, 13, 13, 14, 15, 17, 19, 22, 24], // 11월 → 12월 데이터랩 상대 지수 [예시]
  now: '역 앞이라 지나가는 손님은 많지만, 12월 시즌 예약을 받을 통로가 없어요.',
  why: [
    { title: '수요 먼저 잡기', body: "12월엔 '부평 케이크 예약' 검색이 늘어요.", tag: '' },
    { title: '손실 막기', body: '미리 받고 수량을 정하면 재료 낭비와 전화 주문 누락이 줄어요.', tag: '' },
    { title: '채널 확인', body: '매장·네이버·인스타에 서로 다른 QR을 붙여 어디서 예약이 오는지 처음으로 알게 돼요.', tag: '' },
  ],
  principle: { term: '오퍼', body: '손님이 "지금 예약해야겠다"고 느끼게 하는 혜택과 조건이에요. 한정 수량과 마감일이 그 역할을 해요.' },
  alt: { title: "첫 방문을 단골로 묶는 '재방문 고리'", body: '빵 봉투에 "다음 방문 때 보여 주세요" 스탬프 카드를 넣어요.' },
};

/** 소식 문구 (가게 말투별). 배지 = 왜 이렇게 썼는지 */
export const XMAS_POST: Record<ToneId, string> = {
  warm: `올해 크리스마스 케이크, 30개만 미리 받아요. 12월 21일까지 예약해 주시면 24일에 갓 구운 케이크로 준비해 둘게요. 부평역 1번 출구 앞 ${STORE.name}, 예약은 아래 링크에서요.`,
  artisan: `크리스마스 케이크 사전예약을 받습니다. 올해는 30개만 굽습니다. 12월 21일까지 예약하시면 24일에 준비해 두겠습니다. 예약은 아래 링크에서 받습니다.`,
  lively: `🎄 부평역 1번 출구 앞 크리스마스 케이크, 딱 30개만 만들어요! 12월 21일까지 예약하면 24일에 바로 픽업! 지금 아래 링크로 예약하세요!`,
};
export const POST_BADGES = ['한정 수량', '마감 날짜', '바로 예약 링크'] as const;

export type Channel = 'pop' | 'naver' | 'insta';
export const CHANNELS: Record<Channel, { label: string; where: string }> = {
  pop: { label: '매장 POP', where: '계산대 A4 POP' },
  naver: { label: '네이버', where: '플레이스 소식 링크' },
  insta: { label: '인스타', where: '프로필 링크' },
};

/** 직원에게 보내는 카톡 3줄 카드 */
export const STAFF_MESSAGE = `[${STORE.name}] 크리스마스 케이크 사전예약 시작해요\n1. 계산대 POP의 QR로 손님이 직접 예약해요 (한정 30개, 12/21 마감)\n2. 손님이 예약 번호(BT-00○○)를 보여 주면 24일 픽업 시간만 확인해 주세요\n3. 전화로 물으면 "계산대 QR로 예약하시면 돼요"라고 안내해 주세요`;

/** 4주 뒤 [예시] 결과 (파일럿 측정 전) */
export const MONTH_EXAMPLE = {
  qrTarget: { pop: 6, naver: 4, insta: 2 } as Record<Channel, number>,
  placeLift: 34, // 같은 기간 플레이스 저장 수 +34% [예시]
  eventCost: 12000, // 행사 비용 (POP 출력 등) [예시]
};

/** 품목별 기본 원가율 [가정값] (결과 탭에서 사장님이 고칠 수 있다) */
export const DEFAULT_COST_RATES = { drink: 30, bakery: 45, cake: 50 };

// ───────── 매출 주기 [예시] ─────────

export const SALES_WEEKDAY = [
  { d: '월', v: 52 }, { d: '화', v: 41 }, { d: '수', v: 45 }, { d: '목', v: 48 }, { d: '금', v: 63 }, { d: '토', v: 78 }, { d: '일', v: 66 },
]; // 만 원, 같은 요일 평균
/** 시간대별 시간당 평균 매출 (가장 많은 때 = 100) [예시] */
export const SALES_SLOT = [
  { d: '아침', sub: '8~11시', v: 72 }, { d: '점심', sub: '11~2시', v: 90 }, { d: '오후', sub: '2~5시', v: 33 }, { d: '저녁', sub: '5~8시', v: 100 }, { d: '밤', sub: '8~9시', v: 47 },
];

/** 실행 캘린더 일별 매출 선 (12/1~12/27, 만 원) [예시] */
export const DAILY_SALES = [48, 46, 52, 44, 50, 70, 64, 50, 54, 57, 59, 74, 69, 47, 49, 58, 62, 64, 80, 72, 55, 60, 63, 78, 82, 70, 66];
/** 실행 캘린더 표시 (상권 레이더·날씨는 자동 표시) [예시] */
export const CALENDAR_MARKS = [
  { day: '2026-12-04', kind: 'rival' as const, label: '새 가게' },
  { day: '2026-12-07', kind: 'check' as const, label: '점검' },
  { day: '2026-12-08', kind: 'run' as const, label: '실행' },
  { day: '2026-12-14', kind: 'rain' as const, label: '비' },
];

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

/** 이번 주 판단 기준 [가정값]: 🟢 잘됐어요 = 목표(한정 수량)의 3분의 1 이상, 🟡 조금 왔어요 = 1건 이상, 🔴 다시 해 봐요 = 0건 */
export const JUDGE = { some: 1, good: Math.ceil(30 / 3) };

/** 1단계 동안 안 해도 되는 마케팅 (이유와 함께) */
export const NOT_NOW_DETAIL = [
  { t: '유료 체험단', d: '대표 사진과 소식이 비어 있으면 리뷰가 와도 손님이 비교에서 떠나요.' },
  { t: '상위노출 광고 대행', d: '순위는 네이버가 정해요. 보장한다는 말부터 위험 신호예요.' },
  { t: '팔로워 구매', d: '가짜 팔로워는 손님이 아니고, 반응률이 떨어져 계정 신뢰가 낮아져요.' },
  { t: '여러 채널 동시에 시작', d: '한 번에 하나씩, 효과를 확인한 채널부터 넓혀요.' },
];

/** POS 엑셀 내려받는 법 (포스별 3단계) [확인 필요] */
export const POS_GUIDES = [
  { id: 'toss', label: '토스플레이스', steps: ['토스플레이스 웹 관리자에 들어가요', '매출 → 기간 매출에서 지난 8주를 골라요', '엑셀 다운로드를 눌러 파일을 받아요'] },
  { id: 'ok', label: '오케이포스', steps: ['오케이포스 ASP(웹 매출 조회)에 들어가요', '매출 분석 → 일자별 매출에서 지난 8주를 골라요', '엑셀 저장을 눌러 파일을 받아요'] },
  { id: 'easy', label: '이지포스', steps: ['이지포스 웹 관리(매출 조회)에 들어가요', '기간별 매출에서 지난 8주·시간대별을 골라요', '엑셀로 내보내기를 눌러 파일을 받아요'] },
];

/** 30초 마감 기록 메모 칩 */
export const CLOSE_CHIPS = ['단체 손님', '예약 픽업 많음', '재료가 일찍 떨어졌어요', '직원 부족', '근처 행사·공사', '특별한 일 없음'] as const;
