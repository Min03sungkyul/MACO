import { IG_SCOPES } from '@/lib/connect/server/instagram';

/**
 * [인스타로 로그인] 시작: Instagram 로그인 화면으로 보낸다.
 * Vercel 환경 변수 INSTAGRAM_APP_ID·INSTAGRAM_APP_SECRET 이 있어야 하고, 메타 앱의 리디렉션 주소에 <도메인>/connect/instagram/callback 을 넣어 둔다.
 */
export async function GET(req: Request) {
  const appId = process.env.INSTAGRAM_APP_ID?.trim();
  const origin = new URL(req.url).origin;
  if (!appId || !process.env.INSTAGRAM_APP_SECRET) return Response.redirect(`${origin}/settings#ig-error=${encodeURIComponent('Vercel에 인스타그램 앱 ID·시크릿이 없어요. 토큰 붙여넣기로 연결하세요')}`, 302);
  const state = crypto.randomUUID();
  const url = new URL('https://www.instagram.com/oauth/authorize');
  url.searchParams.set('client_id', appId);
  url.searchParams.set('redirect_uri', `${origin}/connect/instagram/callback`);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', IG_SCOPES);
  url.searchParams.set('state', state);
  return new Response(null, {
    status: 302,
    headers: { Location: url.toString(), 'Set-Cookie': `ig_state=${state}; Path=/connect/instagram; HttpOnly; Secure; SameSite=Lax; Max-Age=600` },
  });
}
