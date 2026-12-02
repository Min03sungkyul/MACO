/**
 * UX 평가 진행 내용 (과업·설문·인터뷰). 진행 문서: docs/08_사용자평가_계획.md
 * 과업은 "목표만 제시하고 방법은 알려 주지 않는다" (UX 평가 자료 13쪽).
 */

export type TaskDef = {
  id: string;
  title: string;
  /** 참가자에게 보여 줄 목표 (조작 방법을 쓰지 않는다) */
  goal: string;
  /** 과업 시작 화면 */
  start: string;
  /** 진행자용 성공 기준 */
  success: string;
  /** 진행자용 관찰 포인트 */
  observe: string[];
  /** 제한 시간(초). 넘으면 진행자가 중단할 수 있다 */
  limitSec: number;
  /** AI 기능 과업이면 AI 평가 관찰도 함께 */
  ai?: boolean;
};

export const TASKS: TaskDef[] = [
  {
    id: 'T1',
    title: '트레이닝',
    goal: '가게 마케팅을 처음 배워 보려고 합니다.\n오늘의 첫 트레이닝을 끝까지 해 보세요.',
    start: '/training',
    success: '유닛 완료(보상) 화면까지 도달',
    observe: ['시작할 곳(첫 유닛)을 바로 찾는가', '개념 설명을 읽는가, 건너뛰는가', '틀렸을 때 힌트·이유를 이해하는가', 'XP·연속 기록을 알아차리는가'],
    limitSec: 300,
  },
  {
    id: 'T2',
    title: '쪽지시험',
    goal: '오늘 배운 것을 제대로 알고 있는지 확인하고 싶어요.\n오늘의 쪽지시험을 보고 점수를 확인하세요.',
    start: '/training',
    success: '쪽지시험 점수 화면 도달',
    observe: ['시험 탭을 찾는 경로·시간', '문제를 읽고 푸는 시간, 망설이는 문제', '점수와 오답 노트 안내를 이해하는가'],
    limitSec: 240,
  },
  {
    id: 'T3',
    title: 'AI 손님 상황극',
    goal: '"라떼가 미지근했어요"라는 불만 리뷰를 받았어요.\n손님과 대화하며 답해 보고, 내 답에 대한 피드백을 확인하세요.',
    start: '/exam',
    success: '대화 3번 → 리포트(점수·잘한 점·고칠 점) 확인',
    observe: ['연습용 가상 상황이라는 안내를 이해하는가', '손님 반응이 내 답에 맞게 바뀐다고 느끼는가', '피드백(점수·고칠 문장)을 이해하고 수긍하는가', 'AI 피드백을 믿는가, 의심하는가'],
    limitSec: 360,
    ai: true,
  },
  {
    id: 'T4',
    title: '내 가게 진단',
    goal: '우리 가게가 손님에게 어떻게 보이는지 점검하려고 해요.\n가게 화면을 진단받고, 손님이 떠날 만한 곳이 어디인지 확인하세요.',
    start: '/training',
    success: '진단 결과(관문 점수·진단 카드) 화면 도달',
    observe: ['내 가게 탭과 진단 시작을 찾는가', 'AI가 읽은 값을 확인·수정하는가 (통제)', '관문 점수·진단 카드의 뜻을 이해하는가', '다음에 할 일(연습·틀린 곳 찾기)을 알아차리는가'],
    limitSec: 300,
    ai: true,
  },
  {
    id: 'T5',
    title: '지역 랭킹',
    goal: '이번 주 우리 동네에서 내가 몇 등인지 궁금해요.\n순위를 확인해 보세요.',
    start: '/training',
    success: '지역 순위("○위 / ○명") 확인',
    observe: ['랭킹 탭을 찾는 시간', '지역 랭킹과 주간 리그의 차이를 이해하는가', '순위가 동기가 되는지 (인터뷰에서)'],
    limitSec: 120,
  },
];

export type TaskResult = 'SUCCESS' | 'PARTIAL' | 'FAIL';
export const RESULT_LABEL: Record<TaskResult, string> = { SUCCESS: '성공', PARTIAL: '부분 성공', FAIL: '실패' };

/** SEQ: 과업 난이도 1문항 (7점). 과업을 이어서 한 뒤 과업마다 한 줄씩 답한다 */
export const SEQ_QUESTION = '각 과업은 얼마나 쉬웠나요?';
export const SEQ_LABELS = ['매우 어려움', '', '', '보통', '', '', '매우 쉬움'];

/** 과업을 한 번에 이어서 할 때 보여 주는 시나리오 */
export const SCENARIO = '오늘 처음 MACO를 설치한 사장님이라고 생각해 주세요. 아래 다섯 가지를 순서대로 해 보시면 돼요.';

export const LIKERT5 = ['전혀 그렇지 않다', '그렇지 않다', '보통이다', '그렇다', '매우 그렇다'];
export const LIKERT7 = ['전혀 그렇지 않다', '', '', '보통', '', '', '매우 그렇다'];

/**
 * 사용성: UMUX-Lite 2문항 (Lewis, Utesch & Maher, 2013), 7점.
 * SUS 10문항과 높은 상관 → SUS 환산 점수 = 0.65 × UMUX-Lite + 22.9 로 SUS 평균(68)과 비교한다.
 */
export const UMUX_ITEMS = [
  'MACO는 내가 필요한 것(가게 마케팅 배우기)을 할 수 있게 해 준다.',
  'MACO는 사용하기 쉽다.',
];

/** 학습 효과 자각 (5점) */
export const LEARN_ITEM = '오늘 트레이닝으로 우리 가게(창업 준비)에서 무엇을 해야 할지 더 분명해졌다.';

/** AI 서비스 평가 3문항 (UX 평가 자료 20쪽: 이해 가능성·신뢰·통제). 하나라도 3점 이하면 이유를 묻는다 */
export const AI_ITEMS = [
  { key: 'understand', label: '이해 가능성', text: 'AI(상황극 손님·가게 진단)가 왜 그런 피드백·점수를 줬는지 이해할 수 있었다.' },
  { key: 'trust', label: '신뢰', text: 'AI의 피드백을 믿고 따를 수 있었다.' },
  { key: 'control', label: '통제·오류 복구', text: 'AI가 읽은 값이나 결과가 틀렸을 때 내가 확인하고 고칠 수 있었다.' },
];
export const AI_WHY = '어떤 순간에 그렇게 느끼셨나요? (한 줄)';

/** 결정적 사건 기법: 가장 도움이 된 과업 / 가장 막힌 과업 + 이유 */
export const CRITICAL = {
  best: '오늘 해 본 것 중 가장 도움이 된 것은?',
  worst: '가장 막히거나 헷갈렸던 것은?',
  why: '왜 그랬나요? (한 줄)',
};

/** 추천 의향 0~10 (NPS). 9~10 추천, 7~8 중립, 0~6 비추천 */
export const NPS_ITEM = '주변 사장님이나 예비 창업자에게 MACO를 추천할 가능성은?';
export const ACTION_ITEM = '내일 가게(창업 준비)에서 바로 해 볼 것 한 가지는?';
export const PRICE_ITEM = '유료라면 적당하다고 느끼는 월 이용료는? (선택, 원)';

/**
 * 사후 인터뷰 4개 주제. 질문 문장은 참가자 기록을 보고 자동으로 만든다 (Steps.tsx Interview).
 * UX 평가 자료 15쪽: 어려웠던 부분과 이유, 기대와 실제의 차이, 만족도·개선 의견 + AI 평가.
 */
export const INTERVIEW_TOPICS = [
  { key: 'stuck', title: '막힌 순간', fallback: '오늘 해 본 것 중 가장 어렵거나 헷갈렸던 순간은 언제였고, 무엇을 기대하셨나요?' },
  { key: 'learned', title: '배운 것', fallback: '오늘 새로 알게 된 것 하나와, 그걸 어디서 알게 됐는지 말씀해 주세요.' },
  { key: 'ai', title: 'AI 신뢰', fallback: 'AI 손님·진단의 피드백이 틀렸거나 엉뚱하다고 느낀 순간이 있었나요?' },
  { key: 'habit', title: '지속', fallback: '매일 10분씩 계속하려면 무엇이 도움이 되고, 무엇이 방해가 될까요?' },
];

export const SEVERITY = ['Critical', 'Major', 'Minor', 'Cosmetic'] as const;

/** 예전 기록(SUS 10문항) 계산용 */
export const SUS_ITEMS_LEGACY_COUNT = 10;

/** 사전 질문 (참가자 배경) */
export const BACKGROUND = {
  experience: '마케팅(플레이스·SNS·리뷰 관리)을 해 본 경험은 어느 정도인가요?',
  experienceLabels: ['전혀 없음', '조금', '보통', '꽤 있음', '많음'],
  appUse: '학습 앱(듀오링고, 스픽 등)을 써 본 적이 있나요?',
};
