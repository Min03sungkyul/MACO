import { aiExample } from '@/lib/connect/examples';
import { runAi } from '@/lib/connect/server/ai';
import { fail, keyOf, ok, reasonOf } from '@/lib/connect/server/keys';
import type { AiTask } from '@/lib/connect/types';

export const maxDuration = 60;

const TASKS: AiTask[] = ['read-capture', 'read-insta', 'reels-plan', 'post-caption', 'news-post', 'event-plan', 'coach-ask', 'week-plan'];
const MAX_BODY = 4_000_000; // Vercel 함수 본문 한도(4.5MB) 안쪽
const MAX_IMAGES = 12;

/**
 * AI 작업 하나: body { task, input, images?: base64 JPEG[] }.
 * 키가 없거나 실패하면 예시 결과와 이유(note)를 돌려준다 (화면은 그대로 동작).
 */
export async function POST(req: Request) {
  const text = await req.text();
  if (text.length > MAX_BODY) return fail(413, 'TOO_LARGE', '사진이 너무 커요. 장수를 줄여 주세요');
  let task: AiTask;
  let input: Record<string, unknown>;
  let images: string[];
  try {
    const b = JSON.parse(text) as { task?: unknown; input?: unknown; images?: unknown };
    if (!TASKS.includes(b.task as AiTask)) return fail(400, 'BAD_TASK', '알 수 없는 작업이에요');
    task = b.task as AiTask;
    input = b.input && typeof b.input === 'object' ? (b.input as Record<string, unknown>) : {};
    images = (Array.isArray(b.images) ? b.images : []).filter((x): x is string => typeof x === 'string' && /^[A-Za-z0-9+/=]+$/.test(x)).slice(0, MAX_IMAGES);
  } catch {
    return fail(400, 'BAD_REQUEST', '요청을 읽지 못했어요');
  }
  const keys = { claude: keyOf(req, 'anthropic'), gemini: keyOf(req, 'gemini'), geminiModel: keyOf(req, 'geminiModel'), prefer: keyOf(req, 'aiProvider') };
  try {
    const r = await runAi(task, input, images, keys);
    return ok(r.data, r.source, r.note);
  } catch (e) {
    return ok(aiExample(task, input), 'example', `AI: ${reasonOf(e, keys.claude && keys.prefer !== 'gemini' ? 'claude' : 'gemini')} · 기본 문안으로 만들었어요`);
  }
}
