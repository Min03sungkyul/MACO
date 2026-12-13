/**
 * 점검 탭 자동 판정표 (담당: 강민국). 네이버 검색 API로 받은 기본 정보 + 플레이스 화면 캡처를 AI가 읽은 값으로
 * 칸마다 ✓ 있음 / ! 부족 / ✕ 없음 / ? 확인 전 을 정한다. 기준 숫자는 모두 가정값이다.
 */
import type { CaptureRead, InstaMedia, InstaProfile, InstaRead, MissionKind, Place, Source } from '@/lib/connect/types';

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
  igPostsGood: 8, // 가정값: 최근 30일 게시물 8개 이상 (주 2회)
  igPostsSome: 4, // 가정값: 주 1회
  igLastGood: 7, // 가정값: 마지막 게시가 7일 안
  igLastSome: 14, // 가정값
  igReelsGood: 0.5, // 가정값: 릴스 비율 50% 이상
  igReelsSome: 0.25, // 가정값
  igEngGood: 3, // 가정값: 평균 반응률 3% 이상
  igEngSome: 1, // 가정값
  igHighlightsGood: 3, // 가정값: 하이라이트 3개 이상 (메뉴·위치·후기)
};

export type Status = 'good' | 'mid' | 'bad' | 'unknown';
export type Row = {
  id: string;
  group: 'basic' | 'place' | 'ig-profile' | 'ig-activity';
  label: string;
  status: Status;
  value: string;
  rule: string;
  source: Source | 'none';
  why: string;
  fix?: { kind: MissionKind; label: string; href: string };
  priority: number; // 작을수록 급함
  /** 캡처로는 빈칸이었는데 사장님이 고쳤거나 미션으로 올려서 ✓가 된 칸 (판정표에서 빈칸과 같이 보여 준다) */
  fixed?: boolean;
};

export const STATUS_TEXT: Record<Status, string> = { good: '있음', mid: '부족', bad: '없음', unknown: '확인 전' };

const fixPlace = (label: string) => ({ kind: 'fix' as const, label, href: '/mission/fix' });
const fixInsta = (label: string) => ({ kind: 'fix' as const, label, href: '/mission/fix' });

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

/** 인스타 점검 10칸 (프로필 5 + 활동 5). 기준은 가정값 */
export function judgeInsta(ig: { read: InstaRead; source: Source } | undefined): Row[] {
  const r = ig?.read;
  const src: Source | 'none' = ig ? ig.source : 'none';
  const yes = (v: boolean | undefined, good: string, bad: string) => (!r ? '-' : v ? good : bad);
  const st = (v: boolean | undefined): Status => (!r ? 'unknown' : v ? 'good' : 'bad');
  const n = (v: number | undefined) => r == null || v == null || v < 0;
  const tier = (v: number, good: number, some: number, low = false): Status => (low ? (v <= good ? 'good' : v <= some ? 'mid' : 'bad') : v >= good ? 'good' : v >= some ? 'mid' : 'bad');
  return [
    {
      id: 'ig-photo', group: 'ig-profile', label: '프로필 사진', priority: 60, status: st(r?.photo), value: yes(r?.photo, '로고·가게 사진', '없음·사람 사진'), rule: '로고나 대표 메뉴 사진', source: src,
      why: '작은 동그라미만 보고도 "그 가게"인 걸 알아봐요.', fix: fixInsta('프로필 사진 바꾸기'),
    },
    {
      id: 'ig-bio', group: 'ig-profile', label: '소개: 대표 메뉴', priority: 20, status: st(r?.bioMenu), value: yes(r?.bioMenu, '있음', '없음'), rule: '소개 첫 줄에 대표 메뉴', source: src,
      why: '처음 온 사람은 소개 첫 줄로 "뭐 하는 가게"인지 판단해요.', fix: fixInsta('소개 글 고치기'),
    },
    {
      id: 'ig-place', group: 'ig-profile', label: '소개: 위치', priority: 18, status: st(r?.bioPlace), value: yes(r?.bioPlace, '있음', '없음'), rule: '동네·역·출구', source: src,
      why: '"어디예요?" 댓글 대신 바로 찾아와요.', fix: fixInsta('위치 한 줄 넣기'),
    },
    {
      id: 'ig-hours', group: 'ig-profile', label: '소개: 시간·예약', priority: 28, status: st(r?.bioHours), value: yes(r?.bioHours, '있음', '없음'), rule: '영업시간 또는 예약 방법', source: src,
      why: '보고 가고 싶어진 손님이 "지금 열었나"를 바로 알아요.', fix: fixInsta('시간·예약 안내 넣기'),
    },
    {
      id: 'ig-link', group: 'ig-profile', label: '프로필 링크', priority: 22, status: st(r?.link), value: yes(r?.link, '있음', '없음'), rule: '플레이스·예약 링크 1개', source: src,
      why: '인스타에서 본 손님이 길찾기·예약으로 넘어가는 문이에요.', fix: fixInsta('플레이스 링크 걸기'),
    },
    {
      id: 'ig-posts', group: 'ig-activity', label: '최근 30일 게시', priority: 14,
      status: n(r?.posts30d) ? 'unknown' : tier(r!.posts30d, RULES.igPostsGood, RULES.igPostsSome), value: n(r?.posts30d) ? '-' : `${r!.posts30d}개`, rule: `30일에 ${RULES.igPostsGood}개 (주 2회)`, source: src,
      why: '꾸준히 올려야 팔로워 피드에 계속 보여요.', fix: { kind: 'reels', label: '이번 주 플랜 보기', href: '/mission' },
    },
    {
      id: 'ig-last', group: 'ig-activity', label: '마지막 게시', priority: 16,
      status: n(r?.lastPostDays) ? 'unknown' : tier(r!.lastPostDays, RULES.igLastGood, RULES.igLastSome, true), value: n(r?.lastPostDays) ? '-' : r!.lastPostDays === 0 ? '오늘' : `${r!.lastPostDays}일 전`, rule: `${RULES.igLastGood}일 안`, source: src,
      why: '마지막 글이 오래되면 "문 닫았나?" 하고 지나쳐요.', fix: { kind: 'post', label: '사진 게시물 만들기', href: '/mission/post' },
    },
    {
      id: 'ig-reels', group: 'ig-activity', label: '릴스 비율', priority: 24,
      status: n(r?.reelsRatio) ? 'unknown' : tier(r!.reelsRatio, RULES.igReelsGood, RULES.igReelsSome), value: n(r?.reelsRatio) ? '-' : `${Math.round(r!.reelsRatio * 100)}%`, rule: `최근 게시물의 ${RULES.igReelsGood * 100}% 이상`, source: src,
      why: '릴스는 팔로워가 아닌 동네 사람에게도 보여요.', fix: { kind: 'reels', label: '릴스 만들기', href: '/mission/reels' },
    },
    {
      id: 'ig-eng', group: 'ig-activity', label: '평균 반응률', priority: 40,
      status: n(r?.engagement) ? 'unknown' : tier(r!.engagement, RULES.igEngGood, RULES.igEngSome), value: n(r?.engagement) ? '-' : `${r!.engagement.toFixed(1)}%`, rule: `(좋아요+댓글)÷팔로워 ${RULES.igEngGood}% 이상`, source: src,
      why: '반응이 있어야 인스타가 더 많은 사람에게 보여 줘요.', fix: { kind: 'reels', label: '첫 문구 바꿔 보기', href: '/mission/reels' },
    },
    {
      id: 'ig-grid', group: 'ig-activity', label: '격자 통일감', priority: 65, status: st(r?.grid), value: yes(r?.grid, '한결같음', '제각각'), rule: '최근 9칸 색·톤이 비슷', source: src,
      why: '프로필에 들어온 사람이 "여기 맛있겠다"를 한눈에 느껴요.', fix: { kind: 'post', label: '같은 자리에서 찍기', href: '/mission/post' },
    },
  ];
}

/** 인스타 API(프로필·최근 게시물)로 활동 칸을 채운다. 하이라이트·격자는 캡처로만 알 수 있어 이전 값을 둔다 */
export function instaFromApi(me: InstaProfile, media: InstaMedia[], prev: InstaRead | undefined, signature: string, todayMs: number): InstaRead {
  const days = media.map((m) => (m.timestamp ? Math.floor((todayMs - new Date(m.timestamp).getTime()) / 86_400_000) : -1)).filter((d) => d >= 0);
  const bio = me.bio ?? '';
  const known = me.bio !== undefined;
  const sig = signature.replace(/\s/g, '');
  const eng = me.followers > 0 && media.length ? media.slice(0, 9).reduce((n, m) => n + m.likes + m.comments, 0) / Math.min(9, media.length) / me.followers * 100 : -1;
  return {
    followers: me.followers,
    photo: me.picture ?? prev?.photo ?? false,
    bioMenu: known ? (!!sig && bio.replace(/\s/g, '').includes(sig)) || /빵|케이크|커피|디저트|베이글|메뉴|식빵|쿠키|도넛|떡|국수|고기|치킨|피자/.test(bio) : prev?.bioMenu ?? false,
    bioPlace: known ? /역|동|구|로\s?\d|길|출구|\d+m|분 거리|시장/.test(bio) : prev?.bioPlace ?? false,
    bioHours: known ? /\d{1,2}\s?(:|시)|영업|오픈|예약|휴무|매일/.test(bio) : prev?.bioHours ?? false,
    link: me.website !== undefined ? !!me.website : prev?.link ?? false,
    highlights: prev?.highlights ?? -1,
    posts30d: days.length ? days.filter((d) => d <= 30).length : -1,
    lastPostDays: days.length ? Math.min(...days) : -1,
    reelsRatio: media.length ? media.slice(0, 12).filter((m) => m.type === 'REELS' || m.type === 'VIDEO').length / Math.min(12, media.length) : -1,
    engagement: eng >= 0 ? Math.round(eng * 10) / 10 : -1,
    grid: prev?.grid ?? false,
    notes: '인스타 연결로 읽었어요. 하이라이트·격자는 프로필 캡처로 확인해요.',
  };
}

/** 점수와 가장 급한 빈칸 3개 */
/**
 * 사장님이 [했어요]로 고친 칸을 판정에 덧씌운다 (출처: 입력).
 * 고친 날 뒤에 캡처를 새로 읽었으면(캡처 날짜가 더 늦으면) 캡처 판정을 그대로 따른다.
 */
export function applyFixed(rows: Row[], fixed: Record<string, string> | undefined, readDay?: string, value = '사장님이 고쳤어요'): Row[] {
  if (!fixed) return rows;
  return rows.map((r) => {
    const day = fixed[r.id];
    if (!day || r.status === 'good' || (readDay && readDay > day)) return r;
    return { ...r, status: 'good', value, source: 'input', fixed: true };
  });
}

/** 미션으로 올린 콘텐츠가 채우는 판정표 칸. 캡처를 읽은 날 이후에 올렸으면 ✓로 본다
 *  (행사는 매장 POP·QR이라 플레이스 쿠폰이 생기지 않으므로 칸을 채우지 않는다) */
export const CONTENT_FILLS: Record<'reels' | 'post' | 'news' | 'event', string[]> = {
  news: ['news'],
  event: [],
  post: ['ig-last'],
  reels: ['ig-last'],
};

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
  category: { where: '스마트플레이스 → 업체정보 → 업종', steps: ['손님이 찾는 말과 같은 업종을 골라요 (예: 카페)'] },
  address: { where: '스마트플레이스 → 업체정보 → 주소', steps: ['도로명 주소와 찾아오는 길(예: 역 1번 출구 55m)을 넣어요'] },
  'ig-photo': { where: '인스타 → 프로필 → 프로필 편집 → 사진 바꾸기', steps: ['가게 로고나 대표 메뉴를 가까이 찍은 사진으로 바꿔요', '작은 동그라미에서도 알아보게 배경은 단순하게'] },
  'ig-bio': { where: '인스타 → 프로필 → 프로필 편집 → 소개', steps: ['첫 줄: 대표 메뉴 한 줄 (예: 매일 만드는 딸기 케이크)', '둘째 줄: 위치 (예: 범계역 3번 출구 2분)', '셋째 줄: 시간·예약 (예: 08~21시 · 케이크 예약 DM)'] },
  'ig-place': { where: '인스타 → 프로필 편집 → 소개', steps: ['동네 이름과 역·출구를 한 줄로 넣어요 (예: 범계역 3번 출구 2분)'] },
  'ig-hours': { where: '인스타 → 프로필 편집 → 소개', steps: ['영업시간과 쉬는 날을 넣어요', '예약을 받으면 "예약은 DM·링크"를 붙여요'] },
  'ig-link': { where: '인스타 → 프로필 편집 → 링크 추가', steps: ['네이버 플레이스 주소(또는 예약 링크)를 넣어요', '링크 이름은 "길찾기·예약"으로'] },
};

/** 상권 레이더 읽는 법 (가정값) */
export const RADAR_RULE = { many: 8, few: 3 }; // 가정값: 같은 업종이 8곳 이상이면 많음, 3곳 이하면 적음

export function radarReading(same: number, total: number, label: string) {
  const pct = total ? Math.round((same / total) * 100) : 0;
  if (same >= RADAR_RULE.many) return { tone: 'bad' as const, text: `같은 업종(${label})이 ${same}곳으로 많은 편이에요 (반경 안 가게의 ${pct}%). 가격 경쟁 대신 대표 메뉴·키워드로 달라 보이게 해요.` };
  if (same <= RADAR_RULE.few) return { tone: 'good' as const, text: `같은 업종(${label})이 ${same}곳으로 적어요. 동네 검색 키워드를 먼저 잡기 좋아요.` };
  return { tone: 'mid' as const, text: `같은 업종(${label})이 ${same}곳으로 보통이에요 (반경 안 가게의 ${pct}%). 사진·소식처럼 비교 단계에서 이기는 칸부터 채워요.` };
}

/** 주소에서 동네 이름 (예: "경기 안양시 동안구 …" → "안양") */
export function areaOf(address: string) {
  const t = address.split(/\s+/);
  const gu = t.find((w, i) => i > 0 && /(구|군|시)$/.test(w)) ?? t[1] ?? '';
  return gu.replace(/(구|군|시)$/, '') || '우리 동네';
}

/** 업종에서 손님이 검색하는 말 (예: "카페,디저트>베이커리" → "빵집", "카페,디저트>카페" → "카페") */
export function categoryWord(category: string) {
  const last = category.split('>').pop()?.split(',').pop()?.trim() ?? '';
  if (/베이커리|제과|빵/.test(category)) return '빵집';
  if (/카페|커피|디저트/.test(category)) return '카페';
  return last || '맛집';
}
