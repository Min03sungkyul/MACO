import { checkAdmin, listSessions, removeSession, saveSessions, storeMode, validId, type StoredSession } from '@/lib/uxtest/server/storage';

/**
 * 사용자 평가 기록 모으기 (평가 도구 전용, 담당: 강민국)
 * - POST: 휴대폰이 바뀐 기록을 보낸다 (누구나)
 * - GET·DELETE: 전체 기록 보기·삭제 (진행자 키 x-uxtest-key 필요, 노트북 모드는 키 없이)
 */
const MAX_BYTES = 1_000_000;
const noStore = { 'Cache-Control': 'no-store' };
const fail = (status: number, code: string, message: string) => Response.json({ error: { code, message } }, { status, headers: noStore });

function guard(req: Request): Response | null {
  if (storeMode() === 'off') return fail(404, 'SYNC_OFF', '기록 수집이 꺼져 있어요');
  const a = checkAdmin(req);
  if (a === 'missing-key') return fail(503, 'NO_ADMIN_KEY', 'Vercel 환경 변수 UXTEST_ADMIN_KEY(진행자 키)를 먼저 설정해 주세요');
  if (a === 'denied') return fail(401, 'BAD_KEY', '진행자 키가 맞지 않아요');
  return null;
}

export async function GET(req: Request) {
  const g = guard(req);
  if (g) return g;
  try {
    return Response.json({ data: await listSessions() }, { headers: noStore });
  } catch (e) {
    return fail(500, 'STORE_ERROR', String((e as Error).message));
  }
}

export async function POST(req: Request) {
  if (storeMode() === 'off') return fail(404, 'SYNC_OFF', '기록 수집이 꺼져 있어요');
  const text = await req.text();
  if (text.length > MAX_BYTES) return fail(413, 'TOO_LARGE', '기록이 너무 커요');
  try {
    const body = JSON.parse(text) as { sessions?: StoredSession[] };
    const sessions = (Array.isArray(body.sessions) ? body.sessions : []).slice(0, 50);
    const saved = await saveSessions(sessions);
    if (saved) console.log(`[평가 기록] ${sessions.map((s) => `${String(s.participant)}(${String(s.step)})`).join(', ')} 저장`);
    return Response.json({ data: { saved } }, { headers: noStore });
  } catch (e) {
    return fail(400, 'BAD_REQUEST', String((e as Error).message));
  }
}

export async function DELETE(req: Request) {
  const g = guard(req);
  if (g) return g;
  const id = new URL(req.url).searchParams.get('id');
  if (!validId(id)) return fail(400, 'BAD_ID', '잘못된 기록 id');
  await removeSession(id);
  return Response.json({ data: { deleted: id } }, { headers: noStore });
}
