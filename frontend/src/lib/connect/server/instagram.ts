/**
 * 인스타그램 API (Instagram 로그인 방식, 서버 전용). 비즈니스·크리에이터 계정의 액세스 토큰으로 동작한다.
 * - 계정: 팔로워·게시물 수·소개 글 / 최근 게시물 반응과 인사이트(도달·저장·공유·조회)
 * - 게시: 컨테이너 만들기 → 상태 확인(동영상은 처리 시간이 걸린다) → 게시
 * 인스타그램이 영상·사진을 가져갈 수 있게 공개 주소(app/connect/media)를 넘긴다.
 */
import type { InstaMedia, InstaProfile } from '../types';
import { ConnError, errorText } from './keys';

export const IG_GRAPH = 'https://graph.instagram.com/v24.0';
export const IG_SCOPES = 'instagram_business_basic,instagram_business_content_publish,instagram_business_manage_insights';

async function igFetch<T>(path: string, token: string, init?: { method?: 'GET' | 'POST'; params?: Record<string, string> }): Promise<T> {
  const params = new URLSearchParams({ ...(init?.params ?? {}), access_token: token });
  const method = init?.method ?? 'GET';
  const url = method === 'GET' ? `${IG_GRAPH}${path}?${params}` : `${IG_GRAPH}${path}`;
  const r = await fetch(url, {
    method,
    headers: method === 'POST' ? { 'Content-Type': 'application/x-www-form-urlencoded' } : undefined,
    body: method === 'POST' ? params : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(20_000),
  });
  if (!r.ok) throw new ConnError(r.status, `인스타그램: ${await errorText(r)}`);
  return (await r.json()) as T;
}

type IgUser = { user_id?: string; id?: string; username?: string; followers_count?: number; follows_count?: number; media_count?: number; biography?: string; website?: string; profile_picture_url?: string };

export async function igMe(token: string): Promise<InstaProfile> {
  const base = 'user_id,username,followers_count,follows_count,media_count';
  let j: IgUser;
  try {
    // 소개 글·링크·프로필 사진은 인스타 점검(프로필 칸)에 쓴다. 못 받으면 기본 칸만
    j = await igFetch<IgUser>('/me', token, { params: { fields: `${base},biography,website,profile_picture_url` } });
  } catch {
    j = await igFetch<IgUser>('/me', token, { params: { fields: base } });
  }
  return {
    userId: String(j.user_id ?? j.id ?? ''),
    username: j.username ?? '',
    followers: j.followers_count ?? 0,
    follows: j.follows_count ?? 0,
    mediaCount: j.media_count ?? 0,
    bio: j.biography,
    website: j.website,
    picture: j.profile_picture_url === undefined ? undefined : !!j.profile_picture_url,
  };
}

type Insight = { name: string; values?: { value?: number }[]; total_value?: { value?: number } };
const INSIGHT_MEDIA = 8; // 인사이트는 최근 8개만 (호출 한도 아끼기)

/** 게시물 하나의 인사이트. views·shares 를 못 받는 게시물은 reach·saved 만 */
async function igInsights(token: string, id: string) {
  const read = (list: Insight[]) => Object.fromEntries(list.map((m) => [m.name, m.total_value?.value ?? m.values?.[0]?.value ?? 0])) as Partial<Record<'reach' | 'saved' | 'shares' | 'views', number>>;
  try {
    return read((await igFetch<{ data?: Insight[] }>(`/${id}/insights`, token, { params: { metric: 'reach,saved,shares,views' } })).data ?? []);
  } catch {
    return read((await igFetch<{ data?: Insight[] }>(`/${id}/insights`, token, { params: { metric: 'reach,saved' } })).data ?? []);
  }
}

export async function igMedia(token: string): Promise<InstaMedia[]> {
  const j = await igFetch<{ data?: { id: string; caption?: string; media_type?: string; media_product_type?: string; permalink?: string; timestamp?: string; like_count?: number; comments_count?: number }[] }>(
    '/me/media', token, { params: { fields: 'id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count', limit: '12' } },
  );
  const list: InstaMedia[] = (j.data ?? []).map((m) => ({
    id: m.id,
    caption: (m.caption ?? '').slice(0, 80),
    type: m.media_product_type === 'REELS' ? 'REELS' : m.media_type ?? '',
    permalink: m.permalink ?? '',
    timestamp: m.timestamp ?? '',
    likes: m.like_count ?? 0,
    comments: m.comments_count ?? 0,
  }));
  const ins = await Promise.allSettled(list.slice(0, INSIGHT_MEDIA).map((m) => igInsights(token, m.id)));
  ins.forEach((r, i) => {
    if (r.status === 'fulfilled') Object.assign(list[i], r.value);
  });
  return list;
}

/** 게시 1단계: 컨테이너 만들기 */
export async function igCreate(token: string, userId: string, kind: 'reels' | 'image', mediaUrl: string, caption: string) {
  const params: Record<string, string> = kind === 'reels'
    ? { media_type: 'REELS', video_url: mediaUrl, caption, share_to_feed: 'true' }
    : { image_url: mediaUrl, caption };
  const j = await igFetch<{ id: string }>(`/${userId}/media`, token, { method: 'POST', params });
  return j.id;
}

/** 게시 2단계: 처리 상태 (FINISHED 가 되면 게시할 수 있다) */
export async function igStatus(token: string, containerId: string) {
  const j = await igFetch<{ status_code?: string; status?: string }>(`/${containerId}`, token, { params: { fields: 'status_code,status' } });
  return { code: j.status_code ?? 'IN_PROGRESS', detail: (j.status ?? '').slice(0, 120) };
}

/** 게시 3단계: 게시하고 주소 받기 */
export async function igPublish(token: string, userId: string, containerId: string) {
  const j = await igFetch<{ id: string }>(`/${userId}/media_publish`, token, { method: 'POST', params: { creation_id: containerId } });
  let permalink = '';
  try {
    permalink = (await igFetch<{ permalink?: string }>(`/${j.id}`, token, { params: { fields: 'permalink' } })).permalink ?? '';
  } catch {
    /* 주소는 없어도 게시는 됐다 */
  }
  return { id: j.id, permalink };
}
