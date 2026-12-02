import type { CSSProperties } from 'react';
import type { PathUnit } from '@/lib/types/training';

/**
 * 트레이닝 로드맵 구조 (담당: 주승준). 시안: docs/design/training-prototype
 * - 섹션 7개(사장님이 배우는 것) → 섹션마다 유닛 5개(마케팅 스킬) → 유닛마다 레슨 1개
 * - 서버 /training/path 는 스킬 6개 × 레슨(level)으로 내려온다. 유닛에 `lesson`(스킬·레벨)을 적어 두고 그 레슨을 연결한다.
 *   연결된 레슨이 없는 유닛은 '준비 중'으로 보여 준다.
 * TODO(주승준): 유닛 문장과 레슨 연결은 content CSV로 옮기기 (이동성과 협의). 레슨 연결은 가정값이다.
 */

export type LessonRef = { skill: string; level: number };
type UnitInfo = { name: string; point: string; lesson?: LessonRef };
type SectionInfo = { title: string; goal: string; units: UnitInfo[] };

export const SECTION_INFO: SectionInfo[] = [
  {
    title: '우리 가게를 찾기 쉽게',
    goal: '손님이 검색했을 때 가게 정보를 한 번에 찾게 해요.',
    units: [
      { name: '가게 이름과 업종 확인하기', point: '가게 이름과 업종은 손님이 검색하는 말과 같아야 해요.', lesson: { skill: 'INFO', level: 1 } },
      { name: '영업시간과 휴무일 정리하기', point: '영업시간에는 휴무일과 마지막 주문 시간까지 적어요.', lesson: { skill: 'INFO', level: 3 } },
      { name: '위치와 주차 안내하기', point: '길 안내는 눈에 띄는 기준점 하나로 시작해요.' },
      { name: '메뉴와 가격 보여주기', point: '메뉴에는 이름과 가격을 함께 적어요.' },
      { name: '검색 화면에서 빠진 정보 찾기', point: '가게 정보는 손님처럼 직접 검색해 보며 점검해요.', lesson: { skill: 'INFO', level: 5 } },
    ],
  },
  {
    title: '손님이 보고 싶은 사진 만들기',
    goal: '메뉴와 매장이 한눈에 보이는 사진을 고를 수 있어요.',
    units: [
      { name: '밝고 선명한 사진 고르기', point: '밝고 선명한 사진이 메뉴를 맛있어 보이게 해요.', lesson: { skill: 'PHOTO', level: 1 } },
      { name: '메뉴가 돋보이는 구도 찾기', point: '대표 사진에서는 배경보다 메뉴가 먼저 보여야 해요.', lesson: { skill: 'PHOTO', level: 3 } },
      { name: '산만한 배경 알아보기', point: '찍기 전에 테이블 위를 먼저 정리해요.' },
      { name: '매장 분위기를 보여주는 사진 고르기', point: '매장 사진은 손님이 앉을 자리가 보이게 찍어요.' },
      { name: '대표 사진과 사진 순서 정하기', point: '첫 번째 사진은 가게를 대표하는 메뉴로 정해요.', lesson: { skill: 'PHOTO', level: 5 } },
    ],
  },
  {
    title: '리뷰로 신뢰 쌓기',
    goal: '리뷰 답글로 손님이 믿고 찾아오게 해요.',
    units: [
      { name: '답글이 필요한 리뷰 구분하기', point: '불편을 적은 리뷰에는 꼭, 빨리 답해요.', lesson: { skill: 'REVIEW', level: 1 } },
      { name: '좋은 리뷰에 구체적으로 감사하기', point: '칭찬 리뷰에는 손님이 칭찬한 점을 다시 불러 줘요.', lesson: { skill: 'REVIEW', level: 3 } },
      { name: '불만 리뷰에서 손님의 불편 파악하기', point: '답하기 전에 손님이 무엇이 불편했는지 한 줄로 정리해요.' },
      { name: '공감·사과·개선 안내 담기', point: '불만 답글은 공감 → 사과 → 개선 안내 → 다시 방문 순서로 써요.', lesson: { skill: 'REVIEW', level: 5 } },
      { name: '변명처럼 들리는 답글 고쳐 쓰기', point: '‘원래’, ‘어쩔 수 없었다’는 변명처럼 들려요.' },
    ],
  },
  {
    title: '우리 가게를 한 문장으로 소개하기',
    goal: '손님이 궁금한 것을 담아 우리 가게를 짧게 소개할 수 있어요.',
    units: [
      { name: '우리 가게의 강점 찾기', point: '강점은 손님 리뷰에 자주 나오는 말에서 찾아요.' },
      { name: '손님이 궁금해하는 정보 고르기', point: '소개에는 손님이 자주 묻는 정보를 먼저 넣어요.' },
      { name: '메뉴·가격이 들어간 소개 쓰기', point: '소개 문장에 대표 메뉴와 가격을 함께 넣어요.', lesson: { skill: 'COPY', level: 1 } },
      { name: '방문이나 예약을 안내하는 문장 쓰기', point: '소개 끝에는 손님이 할 일을 한 가지 알려 줘요.', lesson: { skill: 'COPY', level: 3 } },
      { name: '채널에 맞춰 소개 문구 줄이기', point: '채널마다 보이는 길이에 맞춰 핵심만 남겨요.', lesson: { skill: 'COPY', level: 5 } },
    ],
  },
  {
    title: '신메뉴와 이벤트 알리기',
    goal: '신메뉴와 이벤트 소식을 손님에게 분명하게 알릴 수 있어요.',
    units: [
      { name: '게시물의 목표 정하기', point: '게시물 하나에는 목표 하나만 담아요.', lesson: { skill: 'PROMO', level: 1 } },
      { name: '첫 줄에서 신메뉴 알리기', point: '첫 줄에 가장 중요한 소식을 써요.', lesson: { skill: 'PROMO', level: 3 } },
      { name: '혜택과 기간이 한눈에 보이게 쓰기', point: '이벤트에는 무엇을, 언제까지 주는지 숫자로 써요.' },
      { name: '소식에 맞는 게시 채널 고르기', point: '급한 소식은 손님이 지금 보는 곳에 올려요.', lesson: { skill: 'PROMO', level: 5 } },
      { name: '게시물 사진과 문구 조합하기', point: '사진과 첫 줄이 같은 메뉴를 말해야 해요.' },
    ],
  },
  {
    title: '광고 기초 익히기',
    goal: '광고를 왜, 누구에게, 얼마로 할지 정할 수 있어요.',
    units: [
      { name: '광고를 하는 이유 정하기', point: '광고 전에 원하는 결과 하나를 정해요.', lesson: { skill: 'ADS', level: 3 } },
      { name: '광고를 보여줄 손님 정하기', point: '광고는 올 수 있는 손님에게만 보여 줘요.' },
      { name: '예산과 기간 계획하기', point: '처음 광고는 작은 예산으로 짧게 시험해요.', lesson: { skill: 'ADS', level: 5 } },
      { name: '광고에 쓸 사진과 문구 비교하기', point: '광고는 스쳐 지나가요. 메뉴와 혜택이 바로 보이게 해요.' },
      { name: '광고를 시작하기 전에 가게 정보 점검하기', point: '광고를 보고 들어온 손님이 볼 정보부터 점검해요.' },
    ],
  },
  {
    title: '숫자를 보고 다음 홍보 개선하기',
    goal: '광고와 게시물 숫자를 읽고 다음 홍보를 고칠 수 있어요.',
    units: [
      { name: '노출과 클릭 구분하기', point: '노출은 본 횟수, 클릭은 눌러 본 횟수예요.', lesson: { skill: 'ADS', level: 1 } },
      { name: '광고 목표에 맞는 숫자 고르기', point: '목표에 따라 확인할 숫자가 달라요.' },
      { name: '반응이 저조한 이유 추정하기', point: '어느 단계에서 줄었는지 보면 원인을 좁힐 수 있어요.' },
      { name: '사진이나 문구를 하나씩 바꿔 비교하기', point: '비교할 때는 하나만 바꾸고 나머지는 그대로 둬요.' },
      { name: '결과를 바탕으로 다음 홍보 계획 정하기', point: '다음 계획은 ‘무엇을, 얼마나, 언제까지’로 한 줄에 써요.' },
    ],
  },
];

/** DONE 완료 · OPEN 지금 할 수 있음 · LOCKED 앞 레슨을 마치면 열림 · SOON 레슨 준비 중 */
export type UnitStatus = 'DONE' | 'OPEN' | 'LOCKED' | 'SOON';

export type RoadmapUnit = {
  key: string;
  sectionNo: number;
  no: number;
  name: string;
  point: string;
  status: UnitStatus;
  lessonId: number | null;
  bestAccuracy: number | null;
};

export type RoadmapSection = {
  no: number;
  title: string;
  goal: string;
  units: RoadmapUnit[];
  doneCount: number;
};

/** 서버 경로(스킬별 레슨)를 섹션 7개 × 유닛 5개 로드맵으로 바꾼다 */
export function buildRoadmap(skills: PathUnit[]): RoadmapSection[] {
  const findNode = (ref?: LessonRef) =>
    ref ? skills.find((s) => s.skillCode === ref.skill && s.ready)?.nodes.find((n) => n.level === ref.level) : undefined;

  return SECTION_INFO.map((s, si) => {
    const units = s.units.map((u, ui): RoadmapUnit => {
      const node = findNode(u.lesson);
      return {
        key: `${si + 1}-${ui + 1}`,
        sectionNo: si + 1,
        no: ui + 1,
        name: u.name,
        point: u.point,
        status: node ? node.status : 'SOON',
        lessonId: node?.lessonId ?? null,
        bestAccuracy: node?.bestAccuracy ?? null,
      };
    });
    return { no: si + 1, title: s.title, goal: s.goal, units, doneCount: units.filter((u) => u.status === 'DONE').length };
  });
}

/** 지금 할 유닛: 첫 OPEN 유닛 */
export function currentUnit(sections: RoadmapSection[]): RoadmapUnit | null {
  return sections.flatMap((s) => s.units).find((u) => u.status === 'OPEN') ?? null;
}

/** 섹션 색을 CSS 변수로 넘긴다. 화면에서는 var(--sec), var(--sec-tint)로 쓴다 */
export function sectionVars(no: number): CSSProperties {
  return { '--sec': `var(--color-sec-${no})`, '--sec-tint': `var(--color-sec-${no}-tint)` } as CSSProperties;
}
