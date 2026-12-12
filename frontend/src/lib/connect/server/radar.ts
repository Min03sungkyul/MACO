/**
 * 우리 동네 상권 레이더 (서버 전용): 공공데이터포털 '소상공인시장진흥공단_상가(상권)정보' 반경 조회.
 * 가게 좌표 반경 r m 안의 상가를 세고, 같은 업종 수·업종 구성·가까운 같은 업종 가게를 돌려준다. 분기마다 갱신되는 공공데이터다.
 */
import type { Radar, RadarShop } from '../types';
import { ConnError, errorText } from './keys';

type Item = { bizesNm: string; brchNm?: string; indsLclsNm?: string; indsMclsNm?: string; indsSclsNm?: string; lon: number | string; lat: number | string; stdrYm?: string };

/** 네이버 업종 → 상가정보 업종 이름에 들어 있는 말 */
const SAME: [RegExp, string[], string][] = [
  [/베이커리|제과|빵|케이크|도넛/, ['제과', '빵', '케이크', '도넛', '베이커리'], '제과·빵'],
  [/카페|커피|디저트/, ['카페', '커피', '디저트'], '카페·디저트'],
  [/한식|백반|국밥|찌개/, ['한식', '백반', '국밥'], '한식'],
  [/치킨/, ['치킨'], '치킨'],
  [/피자/, ['피자'], '피자'],
  [/분식|떡볶이|김밥/, ['분식', '김밥', '떡볶이'], '분식'],
  [/미용|헤어/, ['미용', '헤어'], '미용실'],
  [/네일/, ['네일'], '네일'],
];

export function sameRule(category: string): { words: string[]; label: string } {
  for (const [re, words, label] of SAME) if (re.test(category)) return { words, label };
  const last = category.split(/[>,]/).pop()?.trim() || category;
  return { words: last ? [last] : [], label: last || '같은 업종' };
}

/** 두 좌표 사이 거리 (m) */
export function distance(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
}

/** 공공데이터 키는 '인코딩 키'(이미 %로 바뀐 것)와 '디코딩 키' 두 가지가 있다. 둘 다 받는다 */
const encodeKey = (k: string) => (k.includes('%') ? k : encodeURIComponent(k));

export async function radarAround(key: string, lat: number, lng: number, radius: number, category: string, storeName: string): Promise<Radar> {
  const url = `https://apis.data.go.kr/B553077/api/open/sdsc2/storeListInRadius?serviceKey=${encodeKey(key)}&pageNo=1&numOfRows=1000&radius=${radius}&cx=${lng}&cy=${lat}&type=json`;
  const r = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new ConnError(r.status, await errorText(r));
  const text = await r.text();
  let j: { header?: { resultCode?: string; resultMsg?: string }; body?: { items?: Item[]; totalCount?: number } };
  try {
    j = JSON.parse(text);
  } catch {
    // 키가 틀리면 XML 오류를 돌려준다 (SERVICE_KEY_IS_NOT_REGISTERED_ERROR 등)
    const m = text.match(/<returnAuthMsg>([^<]+)</)?.[1] ?? text.match(/<resultMsg>([^<]+)</)?.[1] ?? '응답을 읽지 못했어요';
    throw new ConnError(401, m.slice(0, 80));
  }
  if (j.header?.resultCode && j.header.resultCode !== '00' && j.header.resultCode !== '03') throw new ConnError(400, j.header.resultMsg ?? '조회 실패');
  const items = j.body?.items ?? [];
  const total = j.body?.totalCount ?? items.length;
  const rule = sameRule(category);
  const isSame = (x: Item) => rule.words.some((w) => `${x.indsMclsNm ?? ''} ${x.indsSclsNm ?? ''}`.includes(w));
  const self = (x: Item) => !!storeName && x.bizesNm.replace(/\s/g, '').includes(storeName.replace(/\s/g, ''));

  const counts = new Map<string, number>();
  items.forEach((x) => {
    const k = x.indsMclsNm || x.indsLclsNm || '그 밖';
    counts.set(k, (counts.get(k) ?? 0) + 1);
  });
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, 4).map(([label, count]) => ({ label, count }));
  const rest = sorted.slice(4).reduce((n, [, c]) => n + c, 0);
  const mix = rest ? [...top, { label: '그 밖', count: rest }] : top;

  const sameShops = items.filter((x) => isSame(x) && !self(x));
  const nearest: RadarShop[] = sameShops
    .map((x) => ({ name: `${x.bizesNm}${x.brchNm ? ` ${x.brchNm}` : ''}`, category: x.indsSclsNm || x.indsMclsNm || '', distance: distance(lat, lng, Number(x.lat), Number(x.lon)) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 5);
  const ym = items.find((x) => x.stdrYm)?.stdrYm;

  return {
    radius,
    total,
    same: sameShops.length,
    sameLabel: rule.label,
    mix,
    nearest,
    updated: ym ? `${ym.slice(0, 4)}.${ym.slice(4, 6)} 기준` : '분기마다 갱신',
  };
}
