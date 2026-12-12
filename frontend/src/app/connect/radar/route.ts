import { exampleRadar } from '@/lib/connect/examples';
import { fail, keyOf, ok, reasonOf } from '@/lib/connect/server/keys';
import { radarAround } from '@/lib/connect/server/radar';

/** 상권 레이더: ?lat&lng&r(300|500)&cat(네이버 업종)&name(우리 가게, 목록에서 빼려고) */
export async function GET(req: Request) {
  const u = new URL(req.url).searchParams;
  const lat = Number(u.get('lat'));
  const lng = Number(u.get('lng'));
  const r = u.get('r') === '500' ? 500 : 300;
  const cat = (u.get('cat') ?? '').slice(0, 40);
  const name = (u.get('name') ?? '').slice(0, 40);
  const key = keyOf(req, 'dataGoKr');
  if (!key) return ok(exampleRadar(r), 'example', '공공데이터 키가 없어 지난 분기 상권 자료예요. 설정 탭에서 연결하세요.');
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !lat || !lng) return fail(400, 'NO_COORD', '가게 위치가 없어요. 점검 탭에서 가게를 먼저 골라 주세요');
  try {
    return ok(await radarAround(key, lat, lng, r, cat, name), 'api');
  } catch (e) {
    return ok(exampleRadar(r), 'example', `상권정보: ${reasonOf(e, 'dataGoKr')}`);
  }
}
