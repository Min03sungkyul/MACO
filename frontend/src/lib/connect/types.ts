/**
 * 외부 연결(네이버·공공데이터·AI·인스타그램) 응답 형식. 서버 경로(app/connect)와 화면이 함께 쓴다.
 * 모든 응답은 { data, source, note? } 이다. source 가 'example' 이면 화면에 "예시"를 붙인다.
 */

export type Source = 'api' | 'claude' | 'gemini' | 'capture' | 'input' | 'example';
export type Wrapped<T> = { data: T; source: Source; note?: string };

/** 지도에서 고른 가게 (네이버 검색 > 지역) */
export type Place = {
  id: string;
  name: string;
  category: string;
  address: string;
  roadAddress: string;
  phone: string;
  link: string;
  lat: number | null;
  lng: number | null;
};

/** 플레이스 화면 캡처를 AI가 읽은 값. 모르는 값은 -1 또는 빈 값 */
export type CaptureRead = {
  menuItems: number;
  menuPriced: number;
  hours: string;
  photos: number;
  visitorReviews: number;
  blogReviews: number;
  newsDaysAgo: number;
  reservation: boolean;
  order: boolean;
  coupon: boolean;
  talk: boolean;
  keywords: string[];
  amenities: string[];
  parking: boolean;
  notes: string;
};

/** 데이터랩 검색어 트렌드 (상대 지수, 주 단위) */
export type Trend = { keywords: string[]; weeks: string[]; series: number[][] };

/** 상권 레이더 (소상공인 상가(상권)정보) */
export type RadarShop = { name: string; category: string; distance: number };
export type Radar = {
  radius: number;
  total: number;
  same: number;
  sameLabel: string;
  mix: { label: string; count: number }[];
  nearest: RadarShop[];
  updated: string;
};

/** 릴스 자동 편집 계획 */
export type ReelScene = { clip: number; start: number; duration: number; subtitle: string };
export type ReelsPlan = {
  title: string;
  hook: string;
  scenes: ReelScene[];
  endLine1: string;
  endLine2: string;
  caption: string;
  hashtags: string[];
  postTime: string;
  coverText: string;
};

/** 사진 게시물 자동 */
export type PostPlan = { headline: string; sub: string; caption: string; hashtags: string[]; postTime: string };

/** 플레이스 소식 문구 */
export type NewsPlan = { title: string; text: string };

/** 가게 행사 기획 */
export type EventPlan = {
  title: string;
  offer: string;
  period: string;
  steps: string[];
  popTitle: string;
  popSub: string;
  post: string;
  hashtags: string[];
  measure: string;
};

/** 코치에게 묻기 */
export type CoachAnswer = { answer: string; steps: string[]; missionKind: MissionKind | '' };

/** 코치 추천 미션 */
export type MissionKind = 'reels' | 'post' | 'news' | 'event' | 'fix';
export type MissionPick = { id: string; kind: MissionKind; title: string; why: string };

export type AiTask = 'read-capture' | 'reels-plan' | 'post-caption' | 'news-post' | 'event-plan' | 'coach-ask' | 'mission-pick';

export type AiOutput = {
  'read-capture': CaptureRead;
  'reels-plan': ReelsPlan;
  'post-caption': PostPlan;
  'news-post': NewsPlan;
  'event-plan': EventPlan;
  'coach-ask': CoachAnswer;
  'mission-pick': { picks: MissionPick[] };
};

/** AI에 같이 보내는 가게 정보 (개인정보 없음) */
export type StoreBrief = { name: string; category: string; address: string; near: string; tone: string; signature: string };

/** 인스타그램 계정 */
export type InstaProfile = { userId: string; username: string; followers: number; follows: number; mediaCount: number };
export type InstaMedia = { id: string; caption: string; type: string; permalink: string; timestamp: string; likes: number; comments: number };

/** 연결 상태 (설정 탭) */
export type ConnId = 'naverMap' | 'naverSearch' | 'dataGoKr' | 'claude' | 'gemini' | 'instagram' | 'blob';
export type ServerStatus = {
  env: Record<ConnId, boolean>;
  mapKeyId: string;
  instaLogin: boolean;
  aiDefault: 'claude' | 'gemini' | '';
};
