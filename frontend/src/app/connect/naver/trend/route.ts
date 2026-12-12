import { exampleTrend } from '@/lib/connect/examples';
import { fail, keyOf, ok, reasonOf } from '@/lib/connect/server/keys';
import { searchTrend } from '@/lib/connect/server/naver';

/** 검색어 트렌드: 네이버 데이터랩 (지난 8주, 상대 지수). body { keywords: string[] } (최대 3개) */
export async function POST(req: Request) {
  let keywords: string[] = [];
  try {
    const b = (await req.json()) as { keywords?: unknown };
    keywords = (Array.isArray(b.keywords) ? b.keywords : []).filter((k): k is string => typeof k === 'string' && !!k.trim()).map((k) => k.trim().slice(0, 20)).slice(0, 3);
  } catch {
    return fail(400, 'BAD_REQUEST', '키워드를 읽지 못했어요');
  }
  if (!keywords.length) return fail(400, 'NO_KEYWORD', '키워드가 없어요');
  const id = keyOf(req, 'naverId');
  const secret = keyOf(req, 'naverSecret');
  if (!id || !secret) return ok(exampleTrend(keywords), 'example', '네이버 키가 없어 지난 흐름을 보여 드려요.');
  try {
    return ok(await searchTrend(keywords, id, secret), 'api');
  } catch (e) {
    return ok(exampleTrend(keywords), 'example', `데이터랩: ${reasonOf(e, 'naverSearch')} · 네이버 개발자 앱에 '데이터랩(검색어트렌드)'을 켰는지 확인하세요`);
  }
}
