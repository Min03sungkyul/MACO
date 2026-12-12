/**
 * 이번 주 플랜 규칙 (담당: 강민국). 서버(AI 예시)와 화면이 함께 쓰는 순수 함수만 둔다.
 * AI 키가 없거나 AI가 실패하면 이 규칙으로 플랜 3개를 만든다. 숫자는 모두 가정값이다.
 */
import type { MissionKind, PlanItem, Shot } from '@/lib/connect/types';

/** 콘텐츠 주제 (릴스 주제 = 주마다 돌려 쓰는 콘텐츠 기둥) */
export const TOPICS = ['갓 나온 메뉴', '만드는 과정', '시즌 메뉴', '가게 분위기', '행사 안내'] as const;
/** 주마다 돌려 쓰는 기둥 (행사 안내는 행사가 있을 때만) */
export const PILLARS = TOPICS.slice(0, 4);

/** 주제별 촬영 목록 (가정값: 장면 4개, 장면당 2~4초) */
export const SHOTS: Record<string, Shot[]> = {
  '갓 나온 메뉴': [
    { name: '오븐 문 열기', sec: 3, tip: '김이 보이게 가까이 찍어요' },
    { name: '빵 자르기·단면', sec: 3, tip: '칼이 들어가는 순간을 담아요' },
    { name: '진열대에 놓기', sec: 3, tip: '사장님 손이 보이면 좋아요' },
    { name: '가게 입구', sec: 2, tip: '밝은 낮에 간판이 보이게' },
  ],
  '만드는 과정': [
    { name: '반죽 치대기', sec: 3, tip: '위에서 손만 보이게' },
    { name: '모양 만들기', sec: 3, tip: '가까이, 천천히' },
    { name: '굽기 전·후', sec: 3, tip: '같은 자리에서 두 번 찍어요' },
    { name: '완성품', sec: 2, tip: '창가 자연광에서' },
  ],
  '시즌 메뉴': [
    { name: '시즌 메뉴 가까이', sec: 3, tip: '장식이 보이게 45도로' },
    { name: '포장하는 손', sec: 3, tip: '리본·상자를 묶는 순간' },
    { name: '진열된 모습', sec: 3, tip: '여러 개를 한 번에' },
    { name: '안내 POP', sec: 2, tip: '가격·기간이 읽히게' },
  ],
  '가게 분위기': [
    { name: '문 열고 들어가기', sec: 3, tip: '손님 눈높이로 걸어 들어가요' },
    { name: '진열대 한 바퀴', sec: 3, tip: '천천히 옆으로 움직여요' },
    { name: '앉을 자리', sec: 2, tip: '빛이 들어오는 자리' },
    { name: '사장님 손·인사', sec: 3, tip: '얼굴 대신 손도 좋아요' },
  ],
  '행사 안내': [
    { name: '행사 상품', sec: 3, tip: '가까이, 가격표와 함께' },
    { name: '포장하는 손', sec: 3, tip: '받아 가는 모습처럼' },
    { name: '계산대 POP', sec: 2, tip: '글자가 읽히게 정면으로' },
    { name: '가게 입구', sec: 2, tip: '간판이 보이게' },
  ],
};

export const POST_SHOTS: Shot[] = [{ name: '대표 메뉴 사진 1장', sec: 0, tip: '창가 자연광, 45도 위에서' }];

/** 만들면 줄어드는 시간 (가정값: 혼자 할 때 걸리는 시간 - 앱으로 걸리는 시간, 분) */
export const SAVED_MIN: Record<MissionKind, number> = { reels: 60, post: 25, news: 15, event: 30, fix: 0 };
/** 오늘의 10분: 단계별 걸리는 시간 (가정값, 분) */
export const TASK_MIN = { check: 5, shoot: 10, make: 3, post: 2, news: 3, event: 10, fix: 5 };

/** 첫 문구 틀 (주제별) */
export function hookFor(topic: string, signature: string) {
  const m: Record<string, string> = {
    '갓 나온 메뉴': `${signature} 지금 나왔어요`,
    '만드는 과정': `${signature} 이렇게 만들어요`,
    '시즌 메뉴': '이번 달만 나와요',
    '가게 분위기': '여기 들어와 보실래요?',
    '행사 안내': '이번 주만 이 가격',
  };
  return (m[topic] ?? `${signature} 보러 오세요`).slice(0, 14);
}

export type PlanInput = {
  gaps: string[]; // 판정표 빈칸 id (price, news, ig-bio …)
  month: number;
  signature: string;
  /** 크리스마스 레이스를 마쳤는가 */
  xmasDone: boolean;
  /** 결과 탭 "무엇이 통했나"에서 가장 잘된 주제 */
  best?: string;
  /** 몇 번째 주인가 (기둥 돌리기) */
  weekIndex: number;
};

const IG_GAPS = ['ig-photo', 'ig-bio', 'ig-place', 'ig-hours', 'ig-link'];

/** 규칙 플랜 3개 */
export function buildPlan(p: PlanInput): PlanItem[] {
  const items: PlanItem[] = [];
  const sig = p.signature || '대표 메뉴';
  if (p.month === 12 && !p.xmasDone) {
    items.push({ id: 'xmas', kind: 'event', title: '크리스마스 케이크 예약 30개', why: '12월엔 케이크 예약 검색이 늘어요. 미리 받으면 재료 낭비도 줄어요.', topic: '시즌 메뉴', day: '월', hook: '', shots: [] });
  }
  const topic = p.best && (TOPICS as readonly string[]).includes(p.best) ? p.best : PILLARS[((p.weekIndex % PILLARS.length) + PILLARS.length) % PILLARS.length];
  items.push({
    id: 'reels', kind: 'reels', title: `${topic} 릴스 15초`,
    why: p.best === topic ? `지난번 '${topic}' 릴스가 저장·공유가 가장 많았어요. 한 번 더 해요.` : '장면 4개만 찍으면 자막·캡션은 코치가 만들어요.',
    topic, day: '화', hook: hookFor(topic, sig), shots: SHOTS[topic] ?? SHOTS['갓 나온 메뉴'],
  });
  if (p.gaps.includes('price')) {
    items.push({ id: 'fix-price', kind: 'fix', title: '플레이스 가격표 채우기', why: '메뉴의 가격이 비어 있으면 손님이 비교하다 떠나요.', topic: 'price', day: '수', hook: '', shots: [] });
  } else if (p.gaps.includes('news')) {
    items.push({ id: 'news', kind: 'news', title: '플레이스 소식 올리기', why: '소식이 오래되면 "영업 중인가?" 하고 지나쳐요.', topic: `${sig} 나오는 시간`, day: '수', hook: '', shots: [] });
  } else if (p.gaps.some((g) => IG_GAPS.includes(g))) {
    items.push({ id: 'fix-insta', kind: 'fix', title: '인스타 프로필 다듬기', why: '프로필 소개에 메뉴·위치·시간이 있어야 보고 찾아와요.', topic: 'ig-bio', day: '수', hook: '', shots: [] });
  }
  if (items.length < 3) {
    items.push({ id: 'post', kind: 'post', title: `오늘의 ${sig} 사진 게시물`, why: '사진 한 장이면 글자 얹은 게시물을 만들어 드려요.', topic: '갓 나온 메뉴', day: '금', hook: '', shots: POST_SHOTS });
  }
  if (items.length < 3) {
    items.push({ id: 'news', kind: 'news', title: '플레이스 소식 올리기', why: '이번 주 소식 하나면 검색한 손님이 "영업 중"을 알아요.', topic: `${sig} 나오는 시간`, day: '토', hook: '', shots: [] });
  }
  return items.slice(0, 3);
}

const KINDS: MissionKind[] = ['reels', 'post', 'news', 'event', 'fix'];
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];

/** AI 플랜을 다듬는다: 모양이 다르면 규칙 플랜으로 채우고, 12월 크리스마스와 촬영 목록을 보장한다 */
export function mergePlan(ai: PlanItem[] | undefined, rule: PlanItem[]): PlanItem[] {
  const seen = new Set<string>();
  const out: PlanItem[] = [];
  for (const it of ai ?? []) {
    if (!it || !KINDS.includes(it.kind) || typeof it.title !== 'string' || !it.title) continue;
    const id = String(it.id || it.kind).toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 24) || it.kind;
    if (seen.has(id)) continue;
    seen.add(id);
    const topic = typeof it.topic === 'string' && it.topic ? it.topic.slice(0, 20) : it.kind === 'reels' ? PILLARS[0] : '';
    const shots = it.kind === 'reels'
      ? (Array.isArray(it.shots) && it.shots.length >= 2 ? it.shots.slice(0, 6).map((s) => ({ name: String(s.name).slice(0, 16), sec: Math.min(6, Math.max(1, Number(s.sec) || 3)), tip: String(s.tip ?? '').slice(0, 30) })) : SHOTS[topic] ?? SHOTS['갓 나온 메뉴'])
      : it.kind === 'post' ? POST_SHOTS : [];
    out.push({ ...it, id, topic, day: DAYS.includes(it.day) ? it.day : DAYS[out.length + 1], title: it.title.slice(0, 28), why: String(it.why ?? '').slice(0, 80), hook: String(it.hook ?? '').slice(0, 16), shots });
  }
  const xmas = rule.find((r) => r.id === 'xmas');
  if (xmas && !out.some((o) => o.id === 'xmas')) out.unshift(xmas);
  for (const r of rule) if (out.length < 3 && !out.some((o) => o.id === r.id)) out.push(r);
  return out.slice(0, 3);
}

/** 캡션·제목에서 주제를 짐작한다 (주제를 기록하지 않은 예전 콘텐츠·인스타 게시물용) */
export function topicOf(text: string): string {
  if (/과정|반죽|만드는|만들어/.test(text)) return '만드는 과정';
  if (/크리스마스|시즌|케이크|한정|새해/.test(text)) return '시즌 메뉴';
  if (/분위기|자리|인테리어|들어와/.test(text)) return '가게 분위기';
  if (/행사|세일|할인|이벤트/.test(text)) return '행사 안내';
  return '갓 나온 메뉴';
}
