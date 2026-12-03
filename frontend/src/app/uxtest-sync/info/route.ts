import { lanUrls, storeMode } from '@/lib/uxtest/server/storage';

/** 평가 기록 수집이 켜져 있는지 (화면이 자동으로 감지한다). 평가 도구 전용 (담당: 강민국) */
export async function GET() {
  const mode = storeMode();
  return Response.json({ data: { enabled: mode !== 'off', mode, urls: lanUrls() } }, { headers: { 'Cache-Control': 'no-store' } });
}
