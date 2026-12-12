import { addEvent, cleanEvent, listEvents, validOwnerKey, validRoom } from '@/lib/coach/server/qrStore';

/**
 * 시연용 손님 QR 예약 (시연 도구 전용, 담당: 강민국). 앱 전환(Capacitor) 때는 이 폴더를 빼고 정식 API로 바꾼다.
 * - GET ?r=<방>[&k=<사장님 열쇠>]: 그 방의 예약 목록 (사장님 폰이 3초마다 가져감). 열쇠가 맞을 때만 전체 번호, 아니면 가린 번호
 * - POST { room, device, event }: 손님 폰의 예약 1건
 */
const noStore = { 'Cache-Control': 'no-store' };
const fail = (status: number, code: string, message: string) => Response.json({ error: { code, message } }, { status, headers: noStore });

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const room = q.get('r');
  const key = q.get('k');
  if (!validRoom(room)) return fail(400, 'BAD_ROOM', '잘못된 방 번호예요');
  try {
    return Response.json({ data: await listEvents(room, validOwnerKey(key) ? key : undefined) }, { headers: noStore });
  } catch (e) {
    return fail(500, 'STORE_ERROR', String((e as Error).message));
  }
}

export async function POST(req: Request) {
  const text = await req.text();
  if (text.length > 4000) return fail(413, 'TOO_LARGE', '요청이 너무 커요');
  try {
    const body = JSON.parse(text) as { room?: unknown; device?: unknown; event?: unknown };
    if (!validRoom(body.room)) return fail(400, 'BAD_ROOM', '잘못된 방 번호예요');
    const device = typeof body.device === 'string' && /^[a-z0-9]{4,20}$/.test(body.device) ? body.device : null;
    const ev = cleanEvent(body.event);
    if (!device || !ev) return fail(400, 'BAD_EVENT', '예약 정보가 올바르지 않아요');
    const r = await addEvent(body.room, device, ev);
    if (r === 'dup') return fail(409, 'DUPLICATE', '이 기기에서는 이미 예약했어요');
    if (r === 'full') return fail(429, 'FULL', '시연 예약이 너무 많아요');
    return Response.json({ data: r }, { headers: noStore });
  } catch (e) {
    return fail(400, 'BAD_REQUEST', String((e as Error).message));
  }
}
