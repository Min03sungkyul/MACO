/**
 * 점검 탭 자동 판정표 (담당: 강민국). 네이버 검색 API로 받은 기본 정보 + 플레이스 화면 캡처를 AI가 읽은 값으로
 * 칸마다 ✓ 있음 / ! 부족 / ✕ 없음 / ? 확인 전 을 정한다. 기준 숫자는 모두 가정값이다.
 */
import type { CaptureRead, MissionKind, Place, Source } from '@/lib/connect/types';

/** 판정 기준 (가정값: 파일럿에서 업종별로 다시 정한다) */
export const RULES = {
  priceGoodRatio: 0.8, // 가정값: 메뉴의 80% 이상 가격 표시면 ✓
  priceSomeRatio: 0.4, // 가정값: 40% 이상이면 !
  photosGood: 10, // 가정값: 업체 사진 10장 이상
  photosSome: 4, // 가정값
  reviewsGood: 50, // 가정값: 방문자 리뷰 50개 이상
  reviewsSome: 10, // 가정값
  newsGoodDays: 14, // 가정값: 최근 소식이 2주 안
  newsSomeDays: 30, // 가정값: 한 달 안
  keywordsGood: 3, // 가정값: 대표 키워드 3개 이상
  amenitiesGood: 3, // 가정값: 편의 정보 3개 이상
};

export type Status = 'good' | 'mid' | 'bad' | 'unknown';
export type Row = {
  id: string;
  group: 'basic' | 'place';
  label: string;
  status: Status;
  value: string;
  rule: string;
  source: Source | 'none';
  why: string;
  fix?: { kind: MissionKind; label: string; href: string };
  priority: number; // 작을수록 급함
};

export const STATUS_TEXT: Record<Status, string> = { good: '있음', mid: '부족', bad: '없음', unknown: '확인 전' };

const fixPlace = (label: string) => ({ kind: 'fix' as const, label, href: '/mission/fix' });

export function judge(place: (Place & { source: Source }) | undefined, cap: { read: CaptureRead; source: Source } | undefined): Row[] {
  const ps: Source | 'none' = place ? place.source : 'none';
  const has = (v: string | undefined) => !!v && v.trim().length > 0;
  const basic: Row[] = [
    {
      id: 'name', group: 'basic', label: '상호', priority: 90,
      status: place ? (has(place.name) ? 'good' : 'bad') : 'unknown', value: place?.name || '-', rule: '검색 결과에 나옴', source: ps,
      why: '손님이 이름으로 찾을 수 있어야 해요.',
    },
    {
      id: 'category', group: 'basic', label: '업종', priority: 60,
      status: place ? (has(place.category) ? 'good' : 'bad') : 'unknown', value: place?.category || '-', rule: '업종이 등록됨', source: ps,
      why: '"빵집", "카페"처럼 업종으로 찾는 손님을 만나요.', fix: fixPlace('업종 맞추기'),
    },
    {
      id: 'address', group: 'basic', label: '주소', priority: 80,
      status: place ? (has(place.roadAddress) ? 'good' : has(place.address) ? 'mid' : 'bad') : 'unknown', value: place?.roadAddress || place?.address || '-', rule: '도로명 주소', source: ps,
      why: '길찾기와 지도 노출의 기본이에요.', fix: fixPlace('도로명 주소 넣기'),
    },
    {
      id: 'phone', group: 'basic', label: '전화번호', priority: 20,
      status: place ? (has(place.phone) ? 'good' : 'bad') : 'unknown', value: place?.phone || '없음', rule: '검색 결과에 번호 표시', source: ps,
      why: '전화번호가 안 보이면 예약·문의 손님이 바로 떠나요.', fix: fixPlace('전화번호 넣기'),
    },
    {
      id: 'link', group: 'basic', label: '홈페이지·SNS', priority: 40,
      status: place ? (has(place.link) ? 'good' : 'bad') : 'unknown', value: place?.link ? place.link.replace(/^https?:\/\//, '').slice(0, 32) : '없음', rule: '인스타·블로그 등 링크 1개 이상', source: ps,
      why: '사진과 소식을 더 보고 싶은 손님이 갈 곳이 생겨요.', fix: { kind: 'reels', label: '인스타 시작하기', href: '/mission/reels' },
    },
    {
      id: 'location', group: 'basic', label: '지도 위치', priority: 85,
      status: place ? (place.lat != null && place.lng != null ? 'good' : 'bad') : 'unknown', value: place?.lat != null ? '지도에 표시됨' : '-', rule: '좌표가 있음', source: ps,
      why: '지도 검색과 상권 레이더가 이 위치로 동작해요.',
    },
  ];

  const c = cap?.read;
  const cs: Source | 'none' = cap ? cap.source : 'none';
  const unk = (v: number) => v < 0;
  const ratio = c && c.menuItems > 0 && c.menuPriced >= 0 ? c.menuPriced / c.menuItems : -1;
  const placeRows: Row[] = [
    {
      id: 'price', group: 'place', label: '가격표', priority: 10,
      status: !c || unk(c.menuItems) ? 'unknown' : c.menuItems === 0 ? 'bad' : ratio >= RULES.priceGoodRatio ? 'good' : ratio >= RULES.priceSomeRatio ? 'mid' : 'bad',
      value: !c || unk(c.menuItems) ? '-' : c.menuItems === 0 ? '메뉴 없음' : `메뉴 ${c.menuItems}개 중 ${Math.max(0, c.menuPriced)}개 가격 표시`,
      rule: `메뉴의 ${RULES.priceGoodRatio * 100}% 이상 가격 표시`, source: cs,
      why: '가격이 안 보이면 손님은 비교하다 다른 가게로 넘어가요.', fix: fixPlace('가격표 채우기'),
    },
    {
      id: 'hours', group: 'place', label: '영업시간', priority: 15,
      status: !c ? 'unknown' : has(c.hours) ? 'good' : 'bad', value: c ? c.hours || '없음' : '-', rule: '요일별 영업시간 표시', source: cs,
      why: '"지금 열었나?"를 모르면 손님이 오지 않아요.', fix: fixPlace('영업시간 넣기'),
    },
    {
      id: 'photos', group: 'place', label: '대표 사진', priority: 30,
      status: !c || unk(c.photos) ? 'unknown' : c.photos >= RULES.photosGood ? 'good' : c.photos >= RULES.photosSome ? 'mid' : 'bad',
      value: !c || unk(c.photos) ? '-' : `${c.photos}장`, rule: `업체 사진 ${RULES.photosGood}장 이상`, source: cs,
      why: '손님은 사진으로 먼저 고르고, 글은 나중에 읽어요.', fix: { kind: 'post', label: '사진 게시물 만들기', href: '/mission/post' },
    },
    {
      id: 'reviews', group: 'place', label: '리뷰', priority: 50,
      status: !c || unk(c.visitorReviews) ? 'unknown' : c.visitorReviews >= RULES.reviewsGood ? 'good' : c.visitorReviews >= RULES.reviewsSome ? 'mid' : 'bad',
      value: !c || unk(c.visitorReviews) ? '-' : `방문자 ${c.visitorReviews.toLocaleString()} · 블로그 ${Math.max(0, c.blogReviews).toLocaleString()}`, rule: `방문자 리뷰 ${RULES.reviewsGood}개 이상`, source: cs,
      why: '리뷰 수는 처음 온 손님이 믿는 근거예요. (리뷰 내용 분석은 하지 않아요)', fix: { kind: 'event', label: '재방문 행사 만들기', href: '/mission/event' },
    },
    {
      id: 'news', group: 'place', label: '최근 소식', priority: 12,
      status: !c ? 'unknown' : c.newsDaysAgo < 0 ? 'bad' : c.newsDaysAgo <= RULES.newsGoodDays ? 'good' : c.newsDaysAgo <= RULES.newsSomeDays ? 'mid' : 'bad',
      value: !c ? '-' : c.newsDaysAgo < 0 ? '소식 없음' : c.newsDaysAgo === 0 ? '오늘' : `${c.newsDaysAgo}일 전`, rule: `${RULES.newsGoodDays}일 안에 소식 1개`, source: cs,
      why: '소식이 오래되면 "영업 중인가?" 하고 지나쳐요.', fix: { kind: 'news', label: '소식 올리기', href: '/mission/news' },
    },
    {
      id: 'booking', group: 'place', label: '예약·주문', priority: 35,
      status: !c ? 'unknown' : c.reservation || c.order ? 'good' : 'bad', value: !c ? '-' : [c.reservation && '예약', c.order && '주문'].filter(Boolean).join(' · ') || '없음', rule: '예약 또는 주문 버튼', source: cs,
      why: '"지금 가야겠다"고 마음먹은 손님이 바로 행동할 곳이에요.', fix: fixPlace('예약 켜기'),
    },
    {
      id: 'coupon', group: 'place', label: '쿠폰', priority: 55,
      status: !c ? 'unknown' : c.coupon ? 'good' : 'bad', value: !c ? '-' : c.coupon ? '있음' : '없음', rule: '플레이스 쿠폰 1개', source: cs,
      why: '첫 방문 손님에게 지금 올 이유를 줘요.', fix: { kind: 'event', label: '첫 방문 혜택 만들기', href: '/mission/event' },
    },
    {
      id: 'talk', group: 'place', label: '톡톡·카카오 채널', priority: 45,
      status: !c ? 'unknown' : c.talk ? 'good' : 'bad', value: !c ? '-' : c.talk ? '있음' : '없음', rule: '손님이 말 걸 통로 1개', source: cs,
      why: '다녀간 손님에게 다시 알릴 통로예요 (재방문).', fix: fixPlace('톡톡 켜기'),
    },
    {
      id: 'keywords', group: 'place', label: '대표 키워드', priority: 25,
      status: !c ? 'unknown' : c.keywords.length >= RULES.keywordsGood ? 'good' : c.keywords.length > 0 ? 'mid' : 'bad',
      value: !c ? '-' : c.keywords.length ? c.keywords.slice(0, 5).join(', ') : '없음', rule: `키워드 ${RULES.keywordsGood}개 이상`, source: cs,
      why: '손님이 검색하는 말과 같아야 검색에 걸려요.', fix: fixPlace('대표 키워드 넣기'),
    },
    {
      id: 'amenities', group: 'place', label: '편의·주차 정보', priority: 70,
      status: !c ? 'unknown' : c.amenities.length >= RULES.amenitiesGood || (c.amenities.length > 0 && c.parking) ? 'good' : c.amenities.length > 0 || c.parking ? 'mid' : 'bad',
      value: !c ? '-' : [...c.amenities.slice(0, 4), c.parking ? '주차' : ''].filter(Boolean).join(', ') || '없음', rule: `편의 정보 ${RULES.amenitiesGood}개 이상`, source: cs,
      why: '포장·주차·단체 같은 정보로 "갈 수 있나?"를 바로 풀어 줘요.', fix: fixPlace('편의 정보 넣기'),
    },
  ];
  return [...basic, ...placeRows];
}

/** 점수와 가장 급한 빈칸 3개 */
export function summary(rows: Row[]) {
  const good = rows.filter((r) => r.status === 'good').length;
  const known = rows.filter((r) => r.status !== 'unknown').length;
  const gaps = rows.filter((r) => r.status === 'bad' || r.status === 'mid').sort((a, b) => (a.status === b.status ? a.priority - b.priority : a.status === 'bad' ? -1 : 1));
  return { good, known, total: rows.length, top: gaps.slice(0, 3), gaps };
}

/** 플레이스 정보 채우기 안내 (스마트플레이스에서 사장님이 직접 고친다) */
export const FIX_GUIDE: Record<string, { where: string; steps: string[] }> = {
  price: { where: '스마트플레이스 → 업체정보 → 메뉴', steps: ['대표 메뉴 5개부터 가격을 넣어요', '"변동"이면 "시가" 대신 대략 가격을 적어요', '저장 후 점검 탭에서 캡처를 다시 올려요'] },
  hours: { where: '스마트플레이스 → 업체정보 → 영업시간', steps: ['요일별 시간과 라스트오더를 넣어요', '쉬는 날과 임시 휴무도 같이 넣어요'] },
  phone: { where: '스마트플레이스 → 업체정보 → 전화번호', steps: ['가게 전화나 스마트콜 번호를 넣어요'] },
  booking: { where: '스마트플레이스 → 예약·주문', steps: ['네이버 예약(무료)을 켜요', '픽업 예약 상품을 1개 만들어요'] },
  talk: { where: '스마트플레이스 → 고객관리 → 톡톡', steps: ['톡톡 버튼을 켜요', '자동 인사말에 영업시간을 적어요'] },
  keywords: { where: '스마트플레이스 → 업체정보 → 대표 키워드', steps: ['손님이 실제로 검색하는 말 5개를 넣어요 (점검 탭 키워드 추세 참고)', '"맛집" 같은 넓은 말보다 동네+메뉴가 좋아요'] },
  amenities: { where: '스마트플레이스 → 업체정보 → 편의시설', steps: ['포장·예약·단체·주차·무선 인터넷 중 해당하는 것을 모두 체크해요'] },
  category: { where: '스마트플레이스 → 업체정보 → 업종', steps: ['손님이 찾는 말과 같은 업종을 골라요 (예: 베이커리)'] },
  address: { where: '스마트플레이스 → 업체정보 → 주소', steps: ['도로명 주소와 찾아오는 길(예: 역 1번 출구 55m)을 넣어요'] },
};

/** 상권 레이더 읽는 법 (가정값) */
export const RADAR_RULE = { many: 8, few: 3 }; // 가정값: 같은 업종이 8곳 이상이면 많음, 3곳 이하면 적음

export function radarReading(same: number, total: number, label: string) {
  const pct = total ? Math.round((same / total) * 100) : 0;
  if (same >= RADAR_RULE.many) return { tone: 'bad' as const, text: `같은 업종(${label})이 ${same}곳으로 많은 편이에요 (반경 안 가게의 ${pct}%). 가격 경쟁 대신 대표 메뉴·키워드로 달라 보이게 해요.` };
  if (same <= RADAR_RULE.few) return { tone: 'good' as const, text: `같은 업종(${label})이 ${same}곳으로 적어요. 동네 검색 키워드를 먼저 잡기 좋아요.` };
  return { tone: 'mid' as const, text: `같은 업종(${label})이 ${same}곳으로 보통이에요 (반경 안 가게의 ${pct}%). 사진·소식처럼 비교 단계에서 이기는 칸부터 채워요.` };
}

/** 주소에서 동네 이름 (예: "인천 부평구 육동로 36" → "부평") */
export function areaOf(address: string) {
  const t = address.split(/\s+/);
  const gu = t.find((w, i) => i > 0 && /(구|군|시)$/.test(w)) ?? t[1] ?? '';
  return gu.replace(/(구|군|시)$/, '') || '우리 동네';
}

/** 업종에서 손님이 검색하는 말 (예: "카페,디저트>베이커리" → "빵집") */
export function categoryWord(category: string) {
  const last = category.split('>').pop()?.split(',').pop()?.trim() ?? '';
  if (/베이커리|제과|빵/.test(category)) return '빵집';
  return last || '맛집';
}
