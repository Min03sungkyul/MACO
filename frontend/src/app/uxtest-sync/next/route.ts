import { maxParticipantNumber, storeMode } from '@/lib/uxtest/server/storage';

/** 다음 참가자 번호 계산용: 지금까지 가장 큰 P 번호만 알려 준다 (기록 내용은 보내지 않음) */
export async function GET() {
  if (storeMode() === 'off') return Response.json({ error: { code: 'SYNC_OFF', message: '기록 수집이 꺼져 있어요' } }, { status: 404 });
  try {
    return Response.json({ data: { maxNumber: await maxParticipantNumber() } }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return Response.json({ error: { code: 'STORE_ERROR', message: String((e as Error).message) } }, { status: 500 });
  }
}
