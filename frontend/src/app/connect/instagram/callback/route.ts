import { errorText } from '@/lib/connect/server/keys';

/**
 * Instagram 로그인 뒤 돌아오는 곳: code → 짧은 토큰 → 60일 토큰으로 바꿔 설정 화면에 넘긴다.
 * 토큰은 주소 # 뒤에 실어 보내 서버 기록에 남지 않게 하고, 화면이 받자마자 이 기기에 저장하고 주소에서 지운다.
 */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const origin = u.origin;
  const back = (hash: string) => new Response(null, { status: 302, headers: { Location: `${origin}/settings#${hash}`, 'Set-Cookie': 'ig_state=; Path=/connect/instagram; Max-Age=0' } });
  const err = (m: string) => back(`ig-error=${encodeURIComponent(m)}`);

  const code = u.searchParams.get('code');
  const state = u.searchParams.get('state');
  const saved = /(?:^|;\s*)ig_state=([^;]+)/.exec(req.headers.get('cookie') ?? '')?.[1];
  if (u.searchParams.get('error')) return err('인스타그램 로그인을 취소했어요');
  if (!code || !state || state !== saved) return err('로그인 확인값이 맞지 않아요. 다시 시도해 주세요');
  const appId = process.env.INSTAGRAM_APP_ID?.trim();
  const secret = process.env.INSTAGRAM_APP_SECRET?.trim();
  if (!appId || !secret) return err('Vercel에 인스타그램 앱 ID·시크릿이 없어요');

  try {
    const r1 = await fetch('https://api.instagram.com/oauth/access_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: appId, client_secret: secret, grant_type: 'authorization_code', redirect_uri: `${origin}/connect/instagram/callback`, code: code.replace(/#_$/, '') }),
      cache: 'no-store',
    });
    if (!r1.ok) return err(`토큰 받기 실패: ${await errorText(r1)}`);
    const short = (await r1.json()) as { access_token?: string; user_id?: string | number };
    if (!short.access_token) return err('토큰을 받지 못했어요');
    const r2 = await fetch(`https://graph.instagram.com/access_token?${new URLSearchParams({ grant_type: 'ig_exchange_token', client_secret: secret, access_token: short.access_token })}`, { cache: 'no-store' });
    const long = r2.ok ? ((await r2.json()) as { access_token?: string; expires_in?: number }) : {};
    const token = long.access_token ?? short.access_token;
    return back(`ig-token=${encodeURIComponent(token)}&ig-user=${encodeURIComponent(String(short.user_id ?? ''))}`);
  } catch {
    return err('인스타그램에 연결하지 못했어요');
  }
}
