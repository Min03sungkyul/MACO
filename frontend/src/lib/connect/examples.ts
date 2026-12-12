/**
 * 키가 없거나 외부 API가 실패했을 때 쓰는 예시 응답 (화면에 "예시"로 표시). 서버·화면 모두 쓴다.
 * 예시는 입력(가게 이름·키워드·길이)을 넣어 그럴듯하게 만들되, 숫자는 재지 않은 값이므로 반드시 예시로 보여 준다.
 */
import { buildPlan, hookFor, skillOf } from '@/lib/coach/planRules';
import type {
  AiOutput, AiTask, CaptureRead, CoachAnswer, EventPlan, InstaMedia, InstaProfile, InstaRead, NewsPlan, Place, PlanItem, PostPlan, Radar, ReelsPlan, StoreBrief, Trend,
} from './types';

export const EXAMPLE_STORE: StoreBrief = {
  name: '안양 카페',
  category: '카페·디저트',
  address: '경기 안양시 동안구 예시로 12 1층',
  near: '범계역 3번 출구 2분',
  tone: '다정한 동네 가게',
  signature: '딸기 케이크',
};

/** 업종에 맞는 검색 말 (카페 → 카페, 빵 → 빵집, 그 밖 → 맛집) */
function catWord(store: StoreBrief) {
  if (/빵|베이커리|제과/.test(store.category)) return '빵집';
  if (/카페|디저트|커피/.test(store.category)) return '카페';
  return '맛집';
}
function catTags(store: StoreBrief) {
  const w = catWord(store);
  return w === '빵집' ? ['#빵스타그램', '#동네빵집'] : w === '카페' ? ['#카페스타그램', '#동네카페'] : ['#맛스타그램', '#동네맛집'];
}

/** 예시 가게 (가상의 '안양 카페'). 처음 만나기의 [예시 가게로 둘러보기]가 이 가게로 시작한다 */
export const EXAMPLE_PLACE: Place = {
  id: 'example', name: EXAMPLE_STORE.name, category: '카페,디저트>카페', address: '경기도 안양시 동안구 예시동 12',
  roadAddress: '경기도 안양시 동안구 예시로 12 1층', phone: '', link: '', lat: 37.3899, lng: 126.9516,
};

/** 네이버 지역 검색 예시 (키가 없을 때: 검색어로 만든 가상의 가게 목록) */
export function examplePlaces(q: string): Place[] {
  const w = q.trim().replace(/\s+/g, ' ').slice(0, 12) || '우리 동네';
  const others: Place[] = [
    { id: 'ex-2', name: `${w} (예시)`, category: '카페,디저트>카페', address: '경기도 안양시 동안구 예시동 20', roadAddress: '경기도 안양시 동안구 예시로 20', phone: '', link: '', lat: 37.3912, lng: 126.9531 },
    { id: 'ex-3', name: `${w} 2호점 (예시)`, category: '음식점>한식', address: '경기도 안양시 만안구 예시동 7', roadAddress: '경기도 안양시 만안구 예시로 7', phone: '', link: '', lat: 37.4012, lng: 126.9221 },
  ];
  return /안양|카페|예시/.test(q) || !q.trim() ? [EXAMPLE_PLACE, ...others] : [...others, EXAMPLE_PLACE];
}

export const EXAMPLE_CAPTURE: CaptureRead = {
  menuItems: 14,
  menuPriced: 6,
  hours: '매일 08:00~21:30',
  photos: 38,
  visitorReviews: 486,
  blogReviews: 97,
  newsDaysAgo: 41,
  reservation: true,
  order: false,
  coupon: false,
  talk: false,
  keywords: ['범계역카페', '딸기케이크'],
  amenities: ['포장', '예약', '무선 인터넷'],
  parking: false,
  notes: '예시 값이에요. 플레이스 화면 캡처를 올리고 AI 키를 연결하면 실제 값으로 바뀌어요.',
};

export function exampleTrend(keywords: string[]): Trend {
  const weeks = Array.from({ length: 8 }, (_, i) => `${i + 1}주 전`).reverse();
  const shapes = [[42, 44, 47, 46, 52, 58, 66, 74], [30, 31, 29, 33, 35, 34, 38, 41], [12, 12, 14, 18, 24, 33, 47, 62]];
  return { keywords, weeks, series: keywords.map((_, i) => shapes[i % shapes.length]) };
}

export function exampleRadar(radius: number): Radar {
  const k = radius >= 500 ? 2.6 : 1;
  return {
    radius,
    total: Math.round(214 * k),
    same: Math.round(9 * k),
    sameLabel: '제과점',
    mix: [
      { label: '한식', count: Math.round(48 * k) },
      { label: '카페', count: Math.round(31 * k) },
      { label: '주점', count: Math.round(22 * k) },
      { label: '제과·디저트', count: Math.round(9 * k) },
      { label: '그 밖', count: Math.round(104 * k) },
    ],
    nearest: [
      { name: '예시 제과 A', category: '제과점', distance: 120 },
      { name: '예시 디저트 B', category: '제과점', distance: 180 },
      { name: '예시 디저트 C', category: '제과점', distance: 260 },
    ],
    updated: '예시',
  };
}

function reelsExample(input: Record<string, unknown>): ReelsPlan {
  const store = (input.store as StoreBrief | undefined) ?? EXAMPLE_STORE;
  const keyword = String(input.keyword || store.signature || '오늘의 메뉴');
  const topic = String(input.topic || '오늘 갓 나온 메뉴');
  const length = Math.max(10, Math.min(90, Number(input.length) || 15));
  const clips = Array.isArray(input.clips) ? (input.clips as { index: number; duration: number }[]) : [{ index: 0, duration: length }];
  const endSec = 2.5;
  const body = length - endSec;
  const lines = [`${keyword}, 지금 막 나왔어요`, `${topic}`, `반죽부터 매일 직접 해요`, `${store.near}`, `따끈할 때 들러 주세요`];
  const per = body / Math.max(clips.length, Math.min(4, Math.ceil(body / 3.5)));
  const scenes = [] as ReelsPlan['scenes'];
  let t = 0;
  let i = 0;
  while (t < body - 0.5 && i < 12) {
    const c = clips[i % clips.length];
    const dur = Math.min(per, body - t);
    const start = Math.max(0, Math.min(Math.max(0, c.duration - dur), (c.duration - dur) * ((i % 3) / 2)));
    scenes.push({ clip: c.index, start: Number(start.toFixed(2)), duration: Number(dur.toFixed(2)), subtitle: lines[i % lines.length] });
    t += dur;
    i++;
  }
  const hook = (typeof input.hook === 'string' && input.hook.trim() ? input.hook.trim() : hookFor(topic, keyword)).slice(0, 16);
  return {
    title: `${keyword} 릴스`,
    hook,
    scenes,
    endLine1: store.name,
    endLine2: store.near,
    caption: `${topic} 🍞 ${store.name}에서 ${keyword}이(가) 막 나왔어요. ${store.near}, 따끈할 때 들러 주세요.`,
    hashtags: [`#${keyword.replace(/\s/g, '')}`, `#${(store.address.split(' ')[1] ?? '동네').replace(/[시구군]$/, '')}${catWord(store)}`, ...catTags(store), `#${store.name.replace(/\s/g, '')}`],
    postTime: '평일 오전 7~8시 (출근길)',
    coverText: keyword,
    hooks: Array.from(new Set([hook, `${keyword} 지금 나왔어요`.slice(0, 14), `${keyword} 이렇게 만들어요`.slice(0, 14), '오늘 딱 이만큼만'])).slice(0, 3),
    why: [
      `첫 장면에 "${hook}"를 크게 넣었어요. 첫 2초에 손이 멈춰야 끝까지 봐요.`,
      `${length}초 안에 장면 ${scenes.length}개를 3초 안팎으로 바꿨어요. 장면이 빨리 바뀌어야 끝까지 봐요.`,
      `캡션 첫 줄에 "${keyword}", 마지막 줄에 손님이 할 일(들러 주세요)을 넣었어요. 검색과 방문으로 이어져요.`,
    ],
    tryNext: '다음엔 첫 문구를 직접 써 보세요. 손님이 궁금해할 질문으로 시작하면 좋아요.',
  };
}

function postExample(input: Record<string, unknown>): PostPlan {
  const store = (input.store as StoreBrief | undefined) ?? EXAMPLE_STORE;
  const keyword = String(input.keyword || store.signature);
  const topic = String(input.topic || '오늘의 메뉴');
  return {
    headline: `${keyword}`.slice(0, 12),
    sub: topic.slice(0, 20),
    caption: `${topic}. ${store.name}의 ${keyword}, 오늘도 아침에 구웠어요. ${store.near}에서 기다릴게요.`,
    hashtags: [`#${keyword.replace(/\s/g, '')}`, ...catTags(store), `#${store.name.replace(/\s/g, '')}`],
    postTime: '오늘 오후 5~7시 (퇴근길)',
  };
}

function newsExample(input: Record<string, unknown>): NewsPlan {
  const store = (input.store as StoreBrief | undefined) ?? EXAMPLE_STORE;
  const topic = String(input.topic || `${store.signature} 나오는 시간`);
  return {
    title: topic.slice(0, 24),
    text: `${topic}을(를) 알려 드려요. ${store.name} ${store.signature}은(는) 매일 아침 8시, 오후 3시에 나와요. ${store.near}, 따끈할 때 들러 주세요.`,
  };
}

function eventExample(input: Record<string, unknown>): EventPlan {
  const store = (input.store as StoreBrief | undefined) ?? EXAMPLE_STORE;
  const type = String(input.type || '타임 세일');
  const item = String(input.item || store.signature);
  const qty = Number(input.qty) || 20;
  const period = String(input.period || '이번 주 평일 오후 2~5시');
  return {
    title: `${item} ${type}`,
    offer: `${period}, ${item} ${qty}개 한정 · 작은 덤 하나`,
    period,
    steps: ['계산대 POP 붙이기', '플레이스 소식 올리기', '인스타 스토리에 남은 수량 올리기', '끝나고 판매 수 기록하기'],
    popTitle: `${item} ${type}`,
    popSub: `${period} · ${qty}개 한정`,
    post: `${period}에 ${item}을(를) ${qty}개만 특별하게 준비해요. ${store.name}, ${store.near}.`,
    hashtags: [`#${item.replace(/\s/g, '')}`, catTags(store)[1], `#${type.replace(/\s/g, '')}`],
    measure: `QR·쿠폰으로 온 손님 수와 그 시간대 매출을 지난주와 비교해요.`,
  };
}

function coachExample(input: Record<string, unknown>): CoachAnswer {
  const q = String(input.question || '');
  if (/인스타|릴스|팔로/.test(q)) return { answer: '릴스는 첫 2초 문구와 올리는 시간이 가장 중요해요. 15초짜리부터 시작해요.', steps: ['미션 탭 → 인스타 릴스', '영상 2~3개 넣기', '코치가 만든 자막·캡션 확인 후 올리기'], missionKind: 'reels' };
  if (/가격|메뉴/.test(q)) return { answer: '가격이 안 보이면 손님은 비교 단계에서 다른 가게로 넘어가요. 대표 메뉴 5개부터 가격을 채워요.', steps: ['스마트플레이스 → 메뉴', '대표 메뉴 5개 가격 입력', '점검 탭에서 다시 캡처'], missionKind: 'fix' };
  if (/광고|문자|돈/.test(q)) return { answer: '보장·1위·무료 같은 말이 있으면 조심하세요. 코치 도구의 광고 문자 감별에 붙여 넣어 보세요.', steps: ['미션 탭 아래 코치 도구', '광고 문자 감별에 붙여 넣기'], missionKind: '' };
  return { answer: '지금 가게에서 가장 비어 있는 곳부터 채우는 게 빨라요. 점검 탭 판정표의 빨간 칸부터 보세요.', steps: ['점검 탭 판정표 보기', '빨간 칸 하나 고르기', '미션 탭에서 고치는 미션 시작'], missionKind: 'fix' };
}

function planExample(input: Record<string, unknown>): { items: PlanItem[] } {
  const store = (input.store as StoreBrief | undefined) ?? EXAMPLE_STORE;
  return {
    items: buildPlan({
      gaps: Array.isArray(input.gaps) ? (input.gaps as string[]) : [],
      month: Number(input.month) || 12,
      signature: store.signature,
      xmasDone: !!input.xmasDone,
      best: typeof input.best === 'string' ? input.best : undefined,
      weekIndex: Number(input.weekIndex) || 0,
      skill: skillOf(typeof input.skill === 'string' ? input.skill : undefined),
    }),
  };
}

/** 인스타 프로필 예시 (빈칸이 보이게) */
export const EXAMPLE_INSTA_READ: InstaRead = {
  followers: 812, photo: true, bioMenu: true, bioPlace: false, bioHours: false, link: false, highlights: 1,
  posts30d: 3, lastPostDays: 12, reelsRatio: 0.33, engagement: 2.1, grid: false,
  notes: '예시 값이에요. 인스타 프로필 화면을 캡처해 올리거나 인스타를 연결하면 실제 값으로 바뀌어요.',
};

export function aiExample<T extends AiTask>(task: T, input: Record<string, unknown>): AiOutput[T] {
  const map: { [K in AiTask]: () => AiOutput[K] } = {
    'read-capture': () => EXAMPLE_CAPTURE,
    'read-insta': () => EXAMPLE_INSTA_READ,
    'reels-plan': () => reelsExample(input),
    'post-caption': () => postExample(input),
    'news-post': () => newsExample(input),
    'event-plan': () => eventExample(input),
    'coach-ask': () => coachExample(input),
    'week-plan': () => planExample(input),
  };
  return map[task]() as AiOutput[T];
}

export const EXAMPLE_INSTA: InstaProfile = { userId: 'example', username: 'anyang_cafe_example', followers: 812, follows: 140, mediaCount: 57 };
/** 최근 게시물 예시 (인사이트 숫자 포함, 화면에 "예시" 표시) */
export const EXAMPLE_MEDIA: InstaMedia[] = [
  { id: 'ex1', caption: '딸기 케이크 만드는 과정, 이렇게 만들어요 (예시)', type: 'REELS', permalink: '', timestamp: '', likes: 64, comments: 6, reach: 1840, views: 2630, saved: 41, shares: 18 },
  { id: 'ex2', caption: '딸기 케이크 지금 나왔어요 (예시)', type: 'REELS', permalink: '', timestamp: '', likes: 48, comments: 3, reach: 1210, views: 1720, saved: 17, shares: 6 },
  { id: 'ex3', caption: '크리스마스 케이크 예약 받아요 (예시)', type: 'IMAGE', permalink: '', timestamp: '', likes: 31, comments: 5, reach: 690, views: 880, saved: 12, shares: 4 },
  { id: 'ex4', caption: '창가 자리에서 커피 한 잔 (예시)', type: 'IMAGE', permalink: '', timestamp: '', likes: 22, comments: 1, reach: 430, views: 540, saved: 3, shares: 1 },
];
