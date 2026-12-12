import { examplePlaces } from '@/lib/connect/examples';
import { keyOf, ok, reasonOf } from '@/lib/connect/server/keys';
import { localSearch } from '@/lib/connect/server/naver';

/** 가게 찾기: 네이버 검색 > 지역 (상호·업종·주소·전화·링크·좌표). 키가 없으면 가짜 가게 없이 시연 가게(안양 카페)만 찾는다 */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get('q')?.trim().slice(0, 40) ?? '';
  if (!q) return ok([], 'api');
  const id = keyOf(req, 'naverId');
  const secret = keyOf(req, 'naverSecret');
  if (!id || !secret) return ok(examplePlaces(q), 'example', 'NO_KEY');
  try {
    return ok(await localSearch(q, id, secret), 'api');
  } catch (e) {
    return ok(examplePlaces(q), 'example', `네이버 검색: ${reasonOf(e, 'naverSearch')}`);
  }
}
