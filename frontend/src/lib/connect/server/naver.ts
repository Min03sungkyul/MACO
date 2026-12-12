/**
 * 네이버 공식 API (서버 전용): 검색 > 지역, 검색어 트렌드. 크롤링은 하지 않는다.
 * 2026년부터 검색 API는 네이버 클라우드 NAVER API HUB로 옮겨졌다 (키 이름 X-NCP-APIGW-API-KEY-ID / KEY).
 * 예전 네이버 개발자센터 키(X-Naver-Client-Id)도 받는다. 키 모양으로 먼저 고르고, 인증 오류면 다른 쪽으로 한 번 더 시도한다.
 */
import type { Place, Trend } from '../types';
import { ConnError, errorText } from './keys';

type Provider = 'hub' | 'legacy';
const API: Record<Provider, { local: string; trend: string; headers: (id: string, secret: string) => Record<string, string> }> = {
  hub: {
    local: 'https://naverapihub.apigw.ntruss.com/search/v1/local',
    trend: 'https://naverapihub.apigw.ntruss.com/search-trend/v1/search',
    headers: (id, secret) => ({ 'X-NCP-APIGW-API-KEY-ID': id, 'X-NCP-APIGW-API-KEY': secret }),
  },
  legacy: {
    local: 'https://openapi.naver.com/v1/search/local.json',
    trend: 'https://openapi.naver.com/v1/datalab/search',
    headers: (id, secret) => ({ 'X-Naver-Client-Id': id, 'X-Naver-Client-Secret': secret }),
  },
};
/** 개발자센터 Client ID는 20자 안팎, 네이버 클라우드 Client ID는 10자 안팎 */
const firstProvider = (id: string): Provider => (id.trim().length >= 16 ? 'legacy' : 'hub');

async function call(id: string, secret: string, make: (p: Provider) => [string, RequestInit]): Promise<Response> {
  const first = firstProvider(id);
  let last: ConnError | null = null;
  for (const p of [first, first === 'hub' ? 'legacy' : 'hub'] as Provider[]) {
    const [url, init] = make(p);
    const r = await fetch(url, { ...init, cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (r.ok) return r;
    last = new ConnError(r.status, await errorText(r));
    if (r.status !== 401 && r.status !== 403) break;
  }
  throw last!;
}
const strip = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

type NaverItem = { title: string; link: string; category: string; description: string; telephone: string; address: string; roadAddress: string; mapx: string; mapy: string };

/** 2023년 8월부터 지역 검색 좌표는 경위도 × 10,000,000 (WGS84) */
function coord(v: string) {
  const n = Number(v);
  return Number.isFinite(n) && Math.abs(n) > 1e6 ? n / 1e7 : null;
}

export async function localSearch(q: string, id: string, secret: string): Promise<Place[]> {
  const r = await call(id, secret, (p) => [`${API[p].local}?display=5&sort=random&query=${encodeURIComponent(q)}`, { headers: API[p].headers(id, secret) }]);
  const j = (await r.json()) as { items?: NaverItem[] };
  return (j.items ?? []).map((x, i) => {
    const name = strip(x.title);
    return {
      id: `nv-${i}-${name}-${x.roadAddress || x.address}`.slice(0, 120),
      name,
      category: x.category ?? '',
      address: x.address ?? '',
      roadAddress: x.roadAddress ?? '',
      phone: x.telephone ?? '',
      link: x.link ?? '',
      lat: coord(x.mapy),
      lng: coord(x.mapx),
    };
  });
}

function ymd(d: Date) {
  return d.toISOString().slice(0, 10);
}

/** 키워드별 지난 8주 상대 지수 (가장 높은 주 = 100) */
export async function searchTrend(keywords: string[], id: string, secret: string): Promise<Trend> {
  const end = new Date();
  const start = new Date(end.getTime() - 7 * 8 * 86_400_000);
  const body = {
    startDate: ymd(start),
    endDate: ymd(end),
    timeUnit: 'week',
    keywordGroups: keywords.map((k) => ({ groupName: k, keywords: [k] })),
  };
  const r = await call(id, secret, (p) => [API[p].trend, {
    method: 'POST',
    headers: { ...API[p].headers(id, secret), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }]);
  const j = (await r.json()) as { results?: { title: string; data: { period: string; ratio: number }[] }[] };
  const results = j.results ?? [];
  const weeks = results[0]?.data.map((d) => d.period.slice(5).replace('-', '/')) ?? [];
  return {
    keywords: results.map((x) => x.title),
    weeks,
    series: results.map((x) => weeks.map((_, i) => Math.round(x.data[i]?.ratio ?? 0))),
  };
}
