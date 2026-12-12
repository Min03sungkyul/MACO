/**
 * 처음 만나기 마케팅 수준 진단 (2026-12-12). 질문 6개: 고민 1개 + 점수 문항 5개(0·1·2점).
 * 합계 0~10점 → 100점 만점으로 바꿔 초급·중급·고급을 정한다. 수준에 따라 이번 주 미션 난이도와 코치에게 맡기는 정도가 달라진다.
 * 기준 점수는 모두 가정값이다.
 */
import type { IconName } from '@/components/coach/glyphs';
import type { Skill } from './planRules';
import type { Level } from './state';
import { WORRIES } from './seed';

export type DiagOption = { label: string; sub?: string; icon: IconName; score: number };
export type DiagQuestion = { id: string; area: string; title: string; icon: IconName; options: DiagOption[]; scored: boolean };

export const WORRY_UNSURE = '아직 잘 모르겠어요';

export const DIAG: DiagQuestion[] = [
  {
    id: 'worry', area: '고민', icon: 'coach', scored: false, title: '마케팅, 어디서 가장 막혀요?',
    options: [
      { label: WORRIES[0], icon: 'clock', score: 0 },
      { label: WORRIES[1], icon: 'book', score: 0 },
      { label: WORRIES[2], icon: 'map', score: 0 },
      { label: WORRY_UNSURE, icon: 'spark', score: 0 },
    ],
  },
  {
    id: 'place', area: '플레이스', icon: 'naver', scored: true, title: '네이버 플레이스는 얼마나 챙기세요?',
    options: [
      { label: '등록만 해 뒀어요', sub: '사진·메뉴는 처음 그대로', icon: 'pin', score: 0 },
      { label: '가끔 고쳐요', sub: '바뀐 메뉴·시간 정도', icon: 'fix', score: 1 },
      { label: '소식·사진까지 자주 올려요', icon: 'news', score: 2 },
    ],
  },
  {
    id: 'post', area: '인스타 게시', icon: 'insta', scored: true, title: '인스타에는 얼마나 자주 올리세요?',
    options: [
      { label: '거의 안 올려요', sub: '계정이 없어도 여기', icon: 'close', score: 0 },
      { label: '한 달에 몇 번', icon: 'post', score: 1 },
      { label: '매주 한 번 이상', icon: 'fire', score: 2 },
    ],
  },
  {
    id: 'reels', area: '릴스', icon: 'reels', scored: true, title: '릴스(짧은 영상)를 만들어 보셨어요?',
    options: [
      { label: '아직 안 해 봤어요', icon: 'camera', score: 0 },
      { label: '한두 번 해 봤어요', icon: 'reels', score: 1 },
      { label: '자주 만들어요', sub: '첫 문구·자막까지', icon: 'spark', score: 2 },
    ],
  },
  {
    id: 'review', area: '리뷰', icon: 'review', scored: true, title: '손님 리뷰에 답글을 다세요?',
    options: [
      { label: '거의 못 달아요', icon: 'clock', score: 0 },
      { label: '가끔 달아요', icon: 'coach', score: 1 },
      { label: '거의 다 달아요', icon: 'done', score: 2 },
    ],
  },
  {
    id: 'measure', area: '결과 보기', icon: 'result', scored: true, title: '올린 뒤에 효과를 확인해 보세요?',
    options: [
      { label: '확인해 본 적 없어요', icon: 'eye', score: 0 },
      { label: '느낌으로 봐요', sub: '손님 반응 정도', icon: 'users', score: 1 },
      { label: '숫자로 봐요', sub: '조회·저장·매출', icon: 'trend', score: 2 },
    ],
  },
];

/** 수준 경계 (100점 만점, 가정값): 30점 이하 초급, 70점 이하 중급, 그 위는 고급 */
export const DIAG_CUT = { beginner: 30, intermediate: 70 } as const;

export const SKILL_INFO: Record<Skill, { label: string; title: string; text: string; level: Level; help: { icon: IconName; text: string }[] }> = {
  beginner: {
    label: '초급', level: 'auto', title: '기초부터 같이 해요',
    text: '사진 한 장부터 시작해요. 글과 해시태그는 코치가 다 써 드려요.',
    help: [
      { icon: 'naver', text: '플레이스 빈칸부터 채워요' },
      { icon: 'post', text: '이번 주는 사진 한 장 올리기' },
      { icon: 'spark', text: '글·해시태그는 코치가 대신 써요' },
    ],
  },
  intermediate: {
    label: '중급', level: 'pick', title: '꾸준히 올리는 습관을 만들어요',
    text: '릴스 한 편과 빈칸 고치기를 매주 해요. 코치가 낸 안 중에서 고르기만 하세요.',
    help: [
      { icon: 'reels', text: '주 1회 릴스, 찍기만 하면 자동 편집' },
      { icon: 'fix', text: '점검에서 찾은 빈칸 하나씩 고치기' },
      { icon: 'result', text: '조회·저장으로 잘된 주제 찾기' },
    ],
  },
  advanced: {
    label: '고급', level: 'self', title: '숫자로 더 키워요',
    text: '첫 문구를 직접 쓰고 코치가 첨삭해요. 행사로 손님 발길을 숫자로 확인해요.',
    help: [
      { icon: 'reels', text: '릴스 첫 문구를 직접 쓰고 첨삭 받기' },
      { icon: 'event', text: '평일 한가한 시간 행사 열기' },
      { icon: 'won', text: '매출·예약으로 효과 확인' },
    ],
  },
};

export type DiagResult = { score: number; skill: Skill; areas: { label: string; icon: IconName; value: number }[] };

/** answers[i] = i번 질문에서 고른 보기 번호 */
export function scoreDiag(answers: number[]): DiagResult {
  const scored = DIAG.map((q, i) => ({ q, opt: q.options[answers[i] ?? -1] })).filter((x) => x.q.scored);
  const raw = scored.reduce((n, x) => n + (x.opt?.score ?? 0), 0);
  const score = Math.round((raw / (scored.length * 2)) * 100);
  const skill: Skill = score <= DIAG_CUT.beginner ? 'beginner' : score <= DIAG_CUT.intermediate ? 'intermediate' : 'advanced';
  return {
    score,
    skill,
    areas: scored.map((x) => ({ label: x.q.area, icon: x.q.icon, value: ((x.opt?.score ?? 0) / 2) * 100 })),
  };
}
