/**
 * AI 어댑터 (서버 전용, 프로토타입 연결 경로). Claude(공식 SDK) 또는 Gemini(REST)를 부른다.
 * 팀 규칙 2(AI는 backend com.maco.ai 에서만)의 프로토타입 예외: backend 가 배포되지 않은 Vercel 시연에서 쓰려고 둔다.
 * 앱 전환 때 이 파일의 프롬프트·스키마를 com.maco.ai AiTask 로 옮긴다.
 *
 * - 결과는 JSON 스키마로 받고, 모양이 다르면 예시 값으로 채운다 (화면이 멈추지 않게).
 * - 가게 정보는 상호·업종·동네·말투만 보낸다. 전화번호·손님 이름 같은 개인정보는 보내지 않는다.
 */
import Anthropic from '@anthropic-ai/sdk';
import { buildPlan, mergePlan } from '@/lib/coach/planRules';
import { aiExample } from '../examples';
import type { AiOutput, AiTask, CaptureRead, InstaRead, PlanItem, ReelsPlan } from '../types';
import { ConnError, errorText, scrub } from './keys';

export const CLAUDE_MODEL = 'claude-opus-5-5';
export const GEMINI_DEFAULT_MODEL = 'gemini-3.5-flash-lite';

const SYSTEM = [
  '너는 동네 가게(빵집·카페·식당) 사장님을 돕는 마케팅 코치 MACO다.',
  '모든 글은 한국어 존댓말로, 짧고 쉬운 말로 쓴다. 마케팅 전문 용어는 쓰지 않는다.',
  '확인되지 않은 숫자·효과를 지어내지 않는다. "1위 보장", "무조건" 같은 과장 표현은 쓰지 않는다.',
  '손님 개인정보(이름·전화번호·리뷰 본문)는 옮겨 적지 않는다.',
  '반드시 주어진 JSON 스키마에 맞는 JSON 하나만 답한다.',
].join('\n');

// ───────── JSON 스키마 ─────────

const str = { type: 'string' };
const int = { type: 'integer' };
const num = { type: 'number' };
const bool = { type: 'boolean' };
const arr = (items: object) => ({ type: 'array', items });
const obj = (properties: Record<string, object>) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const kind = { type: 'string', enum: ['reels', 'post', 'news', 'event', 'fix'] };

const SCHEMA: Record<AiTask, object> = {
  'read-capture': obj({
    menuItems: int, menuPriced: int, hours: str, photos: int, visitorReviews: int, blogReviews: int, newsDaysAgo: int,
    reservation: bool, order: bool, coupon: bool, talk: bool, keywords: arr(str), amenities: arr(str), parking: bool, notes: str,
  }),
  'read-insta': obj({
    followers: int, photo: bool, bioMenu: bool, bioPlace: bool, bioHours: bool, link: bool, highlights: int,
    posts30d: int, lastPostDays: int, reelsRatio: num, engagement: num, grid: bool, notes: str,
  }),
  'reels-plan': obj({
    title: str, hook: str, scenes: arr(obj({ clip: int, start: num, duration: num, subtitle: str })), endLine1: str, endLine2: str,
    caption: str, hashtags: arr(str), postTime: str, coverText: str, hooks: arr(str), why: arr(str), tryNext: str,
  }),
  'post-caption': obj({ headline: str, sub: str, caption: str, hashtags: arr(str), postTime: str }),
  'news-post': obj({ title: str, text: str }),
  'event-plan': obj({ title: str, offer: str, period: str, steps: arr(str), popTitle: str, popSub: str, post: str, hashtags: arr(str), measure: str }),
  'coach-ask': obj({ answer: str, steps: arr(str), missionKind: { type: 'string', enum: ['reels', 'post', 'news', 'event', 'fix', ''] } }),
  'week-plan': obj({
    items: arr(obj({ id: str, kind, title: str, why: str, topic: str, day: { type: 'string', enum: ['월', '화', '수', '목', '금', '토', '일'] }, hook: str, shots: arr(obj({ name: str, sec: int, tip: str })) })),
  }),
};

// ───────── 작업별 지시 ─────────

function prompt(task: AiTask, input: Record<string, unknown>): string {
  const j = JSON.stringify(input);
  switch (task) {
    case 'read-capture':
      return [
        '첨부 이미지는 사장님이 직접 캡처한 우리 가게 네이버 플레이스(또는 스마트플레이스) 화면이다. 화면에 보이는 것만 읽어라.',
        '보이지 않는 숫자는 -1, 보이지 않는 기능은 false, 모르는 글은 빈 문자열로 둔다.',
        'menuItems: 메뉴 탭에 보이는 메뉴 수, menuPriced: 그중 가격이 적힌 메뉴 수.',
        'hours: 영업시간 한 줄. photos: 사진 수(업체 사진). visitorReviews·blogReviews: 리뷰 수.',
        'newsDaysAgo: 가장 최근 소식이 며칠 전인지(없으면 -1). reservation(예약 버튼), order(주문·포장 주문), coupon(쿠폰), talk(톡톡·카카오 채널).',
        'keywords: 대표 키워드(최대 5개), amenities: 편의 정보, parking: 주차 정보가 있는가. notes: 사장님께 한 줄 메모.',
        `가게: ${j}`,
      ].join('\n');
    case 'read-insta':
      return [
        '첨부 이미지는 사장님이 직접 캡처한 우리 가게 인스타그램 프로필 화면이다(프로필 윗부분과 게시물 격자). 화면에 보이는 것만 읽어라.',
        '보이지 않는 숫자는 -1, 보이지 않는 것은 false 로 둔다.',
        'followers: 팔로워 수. photo: 프로필 사진이 로고나 가게·메뉴 사진인가. bioMenu: 소개 글에 대표 메뉴가 있는가. bioPlace: 소개 글에 위치(동네·역·주소)가 있는가.',
        'bioHours: 소개 글에 영업시간이나 예약 방법이 있는가. link: 프로필에 링크가 있는가. highlights: 하이라이트 동그라미 수.',
        'posts30d: 격자에서 최근 30일 안 게시물 수(날짜를 모르면 -1). lastPostDays: 마지막 게시가 며칠 전(모르면 -1). reelsRatio: 보이는 게시물 중 릴스(재생 표시) 비율 0~1.',
        'engagement: 모르면 -1. grid: 최근 9칸의 색감·톤이 한결같은가. notes: 사장님께 한 줄 메모.',
        `가게: ${j}`,
      ].join('\n');
    case 'reels-plan':
      return [
        '사장님이 올린 영상에서 뽑은 장면 사진들이다. 각 사진 위 설명에 [클립 번호, 초]가 있다.',
        `아래 조건으로 인스타그램 릴스 자동 편집 계획을 만들어라. length 초 중 마지막 2.5초는 끝 장면(가게 이름·위치)이라 scenes 길이 합은 length-2.5초.`,
        '장면은 1.5~5초, 같은 장면을 반복하지 말고 가장 먹음직스럽고 움직임이 있는 구간을 앞에 둔다. clip 은 주어진 번호만, start+duration 은 그 클립 길이를 넘지 않는다.',
        'hook: 첫 장면 위 큰 글자(14자 이내, 손이 멈추게). subtitle: 장면당 18자 이내 자막. coverText: 표지 글자 10자 이내.',
        'caption: 3~4문장, 첫 문장에 키워드, 마지막 문장은 손님이 할 일(방문·예약). hashtags: # 포함 5~8개(지역+메뉴+업종). postTime: 이 업종에 맞는 올릴 시간 한 줄.',
        'shots 가 있으면 사장님이 그 순서로 찍은 장면이다. 이야기 흐름을 해치지 않게 순서를 정한다. hook 이 주어지면 그 문구를 그대로 쓴다.',
        'hooks: 첫 문구 다른 안 3개(14자 이내). why: 왜 이렇게 편집했는지 사장님이 배울 수 있게 3문장(첫 문구·장면 길이·캡션 각각 한 문장).',
        'tryNext: 다음 번에 사장님이 직접 해 볼 한 가지(한 문장).',
        `조건: ${j}`,
      ].join('\n');
    case 'post-caption':
      return [
        '첨부 사진으로 인스타그램 사진 게시물을 만든다. 사진 위에 얹을 headline(12자 이내)·sub(20자 이내), caption(2~3문장), hashtags(# 포함 5~8개), postTime(올릴 시간 한 줄).',
        `조건: ${j}`,
      ].join('\n');
    case 'news-post':
      return [`네이버 스마트플레이스 '소식' 글을 쓴다. title 24자 이내, text 3~5문장(지금 가게에서 일어나는 일 + 손님이 할 일). 조건: ${j}`].join('\n');
    case 'event-plan':
      return [
        '가게 행사 기획안을 만든다. offer: 손님이 바로 이해하는 혜택 한 줄(한정 수량·기간 포함), steps: 사장님이 할 일 4개 이하(짧게),',
        'popTitle(12자 이내)·popSub(24자 이내): 계산대 A4 POP 글자, post: 플레이스·인스타 공지 3문장, hashtags 3~6개, measure: 효과를 재는 법 한 줄(QR·쿠폰 수).',
        `조건: ${j}`,
      ].join('\n');
    case 'coach-ask':
      return [
        '사장님 질문에 답한다. answer 2~3문장(쉬운 말), steps 3개 이하(앱에서 누를 순서), missionKind: 이 질문과 이어지는 미션 종류(없으면 빈 문자열).',
        '앱 구조: 점검 탭(플레이스·인스타·우리 동네 점수), 미션 탭(이번 주 미션, 릴스·게시물·소식·행사 자동 만들기), 홈(오늘 할 일), 결과 탭(이번 주·한 달 성적표), 설정 탭(가게 정보·API 연결), 오른쪽 아래 코치 버튼.',
        `질문과 가게 상황: ${j}`,
      ].join('\n');
    case 'week-plan':
      return [
        '사장님은 바빠서 마케팅에 하루 10분만 쓸 수 있다. 점검 빈칸(gaps)·계절(month)·잘된 주제(best)를 보고 이번 주 할 일 3개를 짠다. 가장 돈이 되거나 급한 것부터.',
        'id: 영어 소문자와 - 만(fix 는 fix-빈칸id), kind: reels(릴스)/post(사진 게시물)/news(플레이스 소식)/event(행사)/fix(플레이스·인스타 정보 채우기).',
        'title 20자 이내, why 한 문장(왜 이번 주에 이걸 하는지), topic: 릴스·게시물 주제(topics 중 하나) 또는 fix 의 빈칸 id, day: 하는 요일 한 글자, 서로 다른 요일로.',
        'reels 에는 hook(첫 문구 14자 이내)과 shots(찍을 장면 4개: name 12자 이내, sec 2~4, tip 한 줄)를 꼭 넣는다. 다른 종류는 hook 빈 문자열, shots 빈 배열.',
        'skill(사장님 마케팅 수준)에 맞춘다: beginner 는 사진 게시물·소식·정보 채우기처럼 쉬운 것만(릴스 빼기), intermediate 는 릴스 하나 + 빈칸 하나, advanced 는 릴스(첫 문구 직접) + 행사.',
        'beginner 가 아니면 릴스를 꼭 하나 넣는다. best 가 있으면 그 주제를 다시 쓴다. xmasAdded 가 true 이고 xmasDone 이 false 면 크리스마스 사전예약(id xmas, kind event, day 월)을 맨 앞에 넣는다. xmasAdded 가 아니면 크리스마스 행사는 넣지 않는다 (행사는 사장님이 코치 대화에서 고른다).',
        `상황: ${j}`,
      ].join('\n');
  }
}

// ───────── 결과 다듬기 ─────────

/** 예시 값과 같은 모양으로 맞춘다 (빠진 칸은 예시·빈 값으로) */
function coerceLike(sample: unknown, v: unknown): unknown {
  if (Array.isArray(sample)) {
    if (!Array.isArray(v)) return sample;
    if (sample.length === 0) return v.filter((x) => typeof x === 'string').slice(0, 12);
    return v.slice(0, 16).map((x) => coerceLike(sample[0], x));
  }
  if (sample && typeof sample === 'object') {
    const src = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
    return Object.fromEntries(Object.entries(sample).map(([k, s]) => [k, coerceLike(s, src[k])]));
  }
  if (typeof sample === 'number') return typeof v === 'number' && Number.isFinite(v) ? v : sample;
  return typeof v === typeof sample ? v : sample;
}

const BLANK_INSTA: InstaRead = {
  followers: -1, photo: false, bioMenu: false, bioPlace: false, bioHours: false, link: false, highlights: -1,
  posts30d: -1, lastPostDays: -1, reelsRatio: -1, engagement: -1, grid: false, notes: '',
};

const BLANK_CAPTURE: CaptureRead = {
  menuItems: -1, menuPriced: -1, hours: '', photos: -1, visitorReviews: -1, blogReviews: -1, newsDaysAgo: -1,
  reservation: false, order: false, coupon: false, talk: false, keywords: [], amenities: [], parking: false, notes: '',
};

/** 릴스 장면을 실제 클립 길이·목표 길이에 맞게 자른다 */
export function fitReels(plan: ReelsPlan, clips: { index: number; duration: number }[], length: number): ReelsPlan {
  const dur = new Map(clips.map((c) => [c.index, c.duration]));
  const body = Math.max(3, length - 2.5);
  const scenes: ReelsPlan['scenes'] = [];
  let total = 0;
  for (const s of plan.scenes) {
    const cd = dur.get(s.clip);
    if (cd === undefined || total >= body - 0.3) continue;
    const d = Math.min(Math.max(1.2, s.duration || 2), 6, cd, body - total);
    const start = Math.min(Math.max(0, s.start || 0), Math.max(0, cd - d));
    scenes.push({ clip: s.clip, start: +start.toFixed(2), duration: +d.toFixed(2), subtitle: (s.subtitle || '').slice(0, 24) });
    total += d;
  }
  if (!scenes.length) return { ...plan, scenes: [] };
  // 모자라면 마지막 장면을 늘리거나 첫 클립을 한 번 더 쓴다
  if (total < body - 0.3) {
    const c = clips[0];
    const d = Math.min(body - total, c.duration);
    scenes.push({ clip: c.index, start: 0, duration: +d.toFixed(2), subtitle: plan.scenes[0]?.subtitle ?? '' });
  }
  return { ...plan, hook: plan.hook.slice(0, 16), coverText: plan.coverText.slice(0, 12), scenes };
}

function shape<T extends AiTask>(task: T, raw: unknown, input: Record<string, unknown>): AiOutput[T] {
  if (task === 'week-plan') {
    const rule = aiExample('week-plan', input).items;
    const items = raw && typeof raw === 'object' && Array.isArray((raw as { items?: unknown }).items) ? ((raw as { items: PlanItem[] }).items) : undefined;
    return { items: mergePlan(items, rule.length ? rule : buildPlan({ gaps: [], month: 1, signature: '', xmasDone: true, weekIndex: 0 })) } as AiOutput[T];
  }
  const sample = task === 'read-capture' ? BLANK_CAPTURE : task === 'read-insta' ? BLANK_INSTA : aiExample(task, input);
  let out = coerceLike(sample, raw) as AiOutput[T];
  if (task === 'reels-plan') {
    const clips = (Array.isArray(input.clips) ? input.clips : []) as { index: number; duration: number }[];
    const fitted = fitReels(out as ReelsPlan, clips.length ? clips : [{ index: 0, duration: Number(input.length) || 15 }], Number(input.length) || 15);
    out = (fitted.scenes.length ? fitted : aiExample('reels-plan', input)) as AiOutput[T];
  }
  return out;
}

function parseJson(text: string): unknown {
  const t = text.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  return JSON.parse(t);
}

// ───────── 호출 ─────────

async function callClaude(apiKey: string, task: AiTask, input: Record<string, unknown>, images: string[]): Promise<unknown> {
  const client = new Anthropic({ apiKey, maxRetries: 1, timeout: 55_000 });
  try {
    const res = await client.beta.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 8000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA[task] as Record<string, unknown> } },
      system: SYSTEM,
      messages: [{
        role: 'user',
        content: [
          ...images.map((data, i) => [
            { type: 'text' as const, text: String((input.frameLabels as string[] | undefined)?.[i] ?? `이미지 ${i + 1}`) },
            { type: 'image' as const, source: { type: 'base64' as const, media_type: 'image/jpeg' as const, data } },
          ]).flat(),
          { type: 'text' as const, text: prompt(task, stripLabels(input)) },
        ],
      }],
    });
    if (res.stop_reason === 'refusal') throw new ConnError(422, 'AI가 이 요청을 거절했어요');
    if (res.stop_reason === 'max_tokens') throw new ConnError(500, 'AI 답이 너무 길어 끊겼어요');
    const text = res.content.map((b) => (b.type === 'text' ? b.text : '')).join('');
    return parseJson(text);
  } catch (e) {
    if (e instanceof ConnError) throw e;
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) throw new ConnError(e.status ?? 401, claudeWhy(e));
    if (e instanceof Anthropic.RateLimitError) throw new ConnError(429, 'Claude 호출 한도');
    if (e instanceof Anthropic.BadRequestError) throw new ConnError(400, `Claude 요청 오류: ${e.message.slice(0, 80)}`);
    if (e instanceof Anthropic.APIError) throw new ConnError(e.status ?? 500, 'Claude 오류');
    if (e instanceof SyntaxError) throw new ConnError(500, 'AI 답을 읽지 못했어요');
    throw e;
  }
}

async function callGemini(apiKey: string, model: string, task: AiTask, input: Record<string, unknown>, images: string[]): Promise<unknown> {
  const labels = (input.frameLabels as string[] | undefined) ?? [];
  const send = () => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model || GEMINI_DEFAULT_MODEL)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{
        role: 'user',
        parts: [
          ...images.flatMap((data, i) => [{ text: labels[i] ?? `이미지 ${i + 1}` }, { inline_data: { mime_type: 'image/jpeg', data } }]),
          { text: `${prompt(task, stripLabels(input))}\n\n답은 이 JSON 스키마를 따른다:\n${JSON.stringify(SCHEMA[task])}` },
        ],
      }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.6 },
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(40_000),
  });
  // 붐빔(503)·한도(429)·일시 오류(500)는 금방 풀리는 경우가 많아 잠깐 쉬고 두 번까지 다시 묻는다
  let r = await send();
  for (const wait of [1200, 3000]) {
    if (r.ok || ![429, 500, 503].includes(r.status)) break;
    await new Promise((ok) => setTimeout(ok, wait));
    r = await send();
  }
  if (!r.ok) throw new ConnError(r.status, await errorText(r));
  const j = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[] };
  const text = j.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
  if (!text) throw new ConnError(422, 'Gemini가 답을 주지 않았어요');
  try {
    return parseJson(text);
  } catch {
    throw new ConnError(500, 'AI 답을 읽지 못했어요');
  }
}

function stripLabels(input: Record<string, unknown>) {
  const rest = { ...input };
  delete rest.frameLabels;
  return rest;
}

export type Provider = 'claude' | 'gemini';

export async function runAi<T extends AiTask>(
  task: T,
  input: Record<string, unknown>,
  images: string[],
  keys: { claude: string; gemini: string; geminiModel: string; prefer: string },
): Promise<{ data: AiOutput[T]; source: Provider | 'example'; note?: string }> {
  const order: Provider[] = keys.prefer === 'gemini' ? ['gemini', 'claude'] : ['claude', 'gemini'];
  const usable = order.filter((p) => (p === 'claude' ? keys.claude : keys.gemini));
  if (!usable.length) return { data: aiExample(task, input), source: 'example', note: 'AI 키가 없어 기본 문안으로 만들었어요. 설정 탭에서 Claude 또는 Gemini를 연결하세요.' };
  const call = (p: Provider) => (p === 'claude' ? callClaude(keys.claude, task, input, images) : callGemini(keys.gemini, keys.geminiModel, task, input, images));
  try {
    return { data: shape(task, await call(usable[0]), input), source: usable[0] };
  } catch (e) {
    // 키가 둘 다 있으면 한쪽이 붐비거나 실패해도 다른 쪽으로 한 번 더 만든다
    if (!usable[1]) throw e;
    return { data: shape(task, await call(usable[1]), input), source: usable[1] };
  }
}

/** Anthropic 오류에서 서비스가 준 이유만 꺼낸다 (예: invalid x-api-key) */
function claudeWhy(e: InstanceType<typeof Anthropic.APIError>) {
  const body = e.error as { error?: { message?: string } } | undefined;
  return scrub(body?.error?.message ?? 'Claude 인증 실패').slice(0, 160);
}

/** 연결 확인: 토큰을 쓰지 않는 모델 조회로 키만 확인한다 */
export async function testClaude(apiKey: string) {
  const client = new Anthropic({ apiKey, maxRetries: 0, timeout: 10_000 });
  try {
    const m = await client.models.retrieve(CLAUDE_MODEL);
    return m.display_name ?? CLAUDE_MODEL;
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) throw new ConnError(e.status ?? 401, claudeWhy(e));
    if (e instanceof Anthropic.APIError) throw new ConnError(e.status ?? 500, 'Claude 오류');
    throw e;
  }
}

export async function testGemini(apiKey: string, model: string) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model || GEMINI_DEFAULT_MODEL)}`, {
    headers: { 'x-goog-api-key': apiKey },
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) throw new ConnError(r.status, await errorText(r));
  const j = (await r.json()) as { displayName?: string };
  return j.displayName ?? model;
}
