/**
 * 코치와 대화 (Claude Messages API, 글자 단위 스트리밍). app/connect/coach 에서만 부른다.
 * 대화 기록은 글자만 다시 보낸다 (생각 블록은 다시 보내지 않으므로 대화 앞부분이 바뀌어도 거절되지 않는다).
 */
import Anthropic from '@anthropic-ai/sdk';
import { CLAUDE_MODEL } from './ai';
import { ConnError, scrub } from './keys';

export type ChatMsg = { role: 'user' | 'assistant'; content: string };

/** 화면이 같이 보내는 우리 가게 상황 (가게·수준·고민·빈칸·이번 주 할 일) */
export type CoachContext = {
  store?: { name?: string; category?: string; near?: string; signature?: string };
  skill?: string;
  worry?: string;
  gaps?: string[];
  plan?: string[];
  scores?: { place?: string; insta?: string };
  /** 앱 날짜 (YYYY-MM-DD, 시연은 4주 넘기기를 반영한 날짜) */
  today?: string;
  /** 코치 대화에서 이미 할 일에 넣은 것 */
  added?: string[];
};

export const CHAT_LIMITS = { messages: 20, chars: 1200, total: 12_000 }; // 가정값

function clean(v: unknown, n: number) {
  return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '';
}

export function coachSystem(ctx: CoachContext) {
  const st = ctx.store ?? {};
  const facts = [
    `가게: ${clean(st.name, 30) || '이름 모름'} (${clean(st.category, 30) || '업종 모름'}, ${clean(st.near, 40) || '위치 모름'})`,
    `대표 메뉴: ${clean(st.signature, 20) || '모름'}`,
    `마케팅 수준: ${clean(ctx.skill, 10) || '모름'}`,
    `사장님 고민: ${clean(ctx.worry, 60) || '모름'}`,
    `점검에서 비어 있는 곳: ${(ctx.gaps ?? []).map((g) => clean(g, 30)).filter(Boolean).slice(0, 6).join(', ') || '아직 점검 전'}`,
    `점수: 플레이스 ${clean(ctx.scores?.place, 10) || '-'}, 인스타 ${clean(ctx.scores?.insta, 10) || '-'}`,
    `이번 주 할 일: ${(ctx.plan ?? []).map((g) => clean(g, 30)).filter(Boolean).slice(0, 3).join(' / ') || '없음'}`,
    `오늘: ${clean(ctx.today, 10) || '모름'}`,
    `코치 대화에서 이미 할 일에 넣은 것: ${(ctx.added ?? []).map((g) => clean(g, 30)).filter(Boolean).join(', ') || '없음'}`,
  ];
  return [
    '너는 MACO의 마케팅 코치다. 동네 가게(카페·빵집·식당) 사장님이 하루 10분으로 네이버 플레이스와 인스타그램을 꾸리도록 돕는다.',
    '말투: 쉬운 한국어 존댓말. 전문 용어는 쓰지 않거나 바로 풀어 쓴다. 답은 3~5문장, 필요하면 번호 단계 3개 이하.',
    '우리 가게 상황을 보고 구체적으로 답한다. 앱에서 할 수 있으면 어디를 누르는지 알려 준다:',
    '점검 탭(플레이스·인스타·우리 동네 점수), 미션 탭(이번 주 미션, 릴스·게시물·소식·행사 자동 만들기), 결과 탭(이번 주·한 달 성적표), 설정 탭(가게 정보, 맡기는 정도).',
    '모르는 숫자는 지어내지 않는다. "순위를 올려 준다"는 유료 광고 대행 연락은 조심하라고 알려 준다. 마케팅과 상관없는 부탁은 짧게 정중히 돌려 말한다.',
    '이번 달 행사·이벤트·주의할 점을 물으면: 12월이고 크리스마스 전이면 크리스마스 케이크 사전 예약(한정 수량, 손님 QR 예약, 전화번호를 같이 받아 노쇼 방지)을 제안한다. 그 밖의 달은 한가한 시간대 타임 세일을 제안한다.',
    '그때 주의할 점(예약 마감일, 재료·포장 준비)도 한 줄 덧붙이고, 아직 할 일에 넣지 않았으면 마지막 문장을 "할 일에 추가할까요?"로 끝낸다. 앱이 그 아래에 [할 일에 추가] 버튼을 보여 준다.',
    '',
    '우리 가게 상황:',
    ...facts,
  ].join('\n');
}

/** 대화 기록 검사: user 로 시작·끝, 번갈아, 길이 제한 */
export function cleanMessages(raw: unknown): ChatMsg[] | null {
  if (!Array.isArray(raw)) return null;
  const msgs = raw
    .filter((m): m is ChatMsg => !!m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, CHAT_LIMITS.chars) }))
    .filter((m) => m.content)
    .slice(-CHAT_LIMITS.messages);
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return null;
  for (let i = 1; i < msgs.length; i++) if (msgs[i].role === msgs[i - 1].role) return null;
  let total = 0;
  for (let i = msgs.length - 1; i >= 0; i--) {
    total += msgs[i].content.length;
    if (total > CHAT_LIMITS.total) return msgs.slice(i + 1).length ? cleanMessages(msgs.slice(i + 1)) : null;
  }
  return msgs;
}

/**
 * 코치 답을 글자 조각으로 흘려보내는 스트림. 첫 조각을 받기 전에 난 오류(키·한도·네트워크)는 ConnError로 던져
 * 경로가 예시 답으로 바꿀 수 있게 한다.
 */
export async function streamCoach(apiKey: string, messages: ChatMsg[], ctx: CoachContext): Promise<ReadableStream<Uint8Array>> {
  const client = new Anthropic({ apiKey, maxRetries: 1, timeout: 55_000 });
  const enc = new TextEncoder();
  const stream = client.beta.messages.stream({
    model: CLAUDE_MODEL,
    max_tokens: 2000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low' },
    system: coachSystem(ctx),
    messages,
  });
  const it = stream[Symbol.asyncIterator]();
  let first: IteratorResult<Anthropic.Beta.Messages.BetaRawMessageStreamEvent>;
  try {
    first = await it.next();
  } catch (e) {
    throw toConnError(e);
  }
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const push = (ev: Anthropic.Beta.Messages.BetaRawMessageStreamEvent) => {
        if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta') controller.enqueue(enc.encode(ev.delta.text));
      };
      try {
        if (!first.done) push(first.value);
        for (let r = await it.next(); !r.done; r = await it.next()) push(r.value);
        const final = await stream.finalMessage();
        if (final.stop_reason === 'refusal') controller.enqueue(enc.encode('\n\n(이 질문에는 코치가 답하기 어려워요. 다르게 물어봐 주세요.)'));
        if (final.stop_reason === 'max_tokens') controller.enqueue(enc.encode('…'));
      } catch {
        controller.enqueue(enc.encode('\n\n(연결이 끊겼어요. 다시 물어봐 주세요.)'));
      } finally {
        controller.close();
      }
    },
    cancel() {
      stream.abort();
    },
  });
}

function toConnError(e: unknown) {
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return new ConnError(e.status ?? 401, scrub((e.error as { error?: { message?: string } } | undefined)?.error?.message ?? 'Claude 인증 실패').slice(0, 160));
  if (e instanceof Anthropic.RateLimitError) return new ConnError(429, 'Claude 호출 한도');
  if (e instanceof Anthropic.BadRequestError) return new ConnError(400, `Claude 요청 오류: ${e.message.slice(0, 80)}`);
  if (e instanceof Anthropic.APIError) return new ConnError(e.status ?? 500, 'Claude 오류');
  return new ConnError(500, e instanceof Error ? e.message.slice(0, 80) : 'Claude 오류');
}
