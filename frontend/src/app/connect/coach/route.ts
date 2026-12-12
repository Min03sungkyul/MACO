import { QUESTIONS } from '@/lib/coach/content';
import { cleanMessages, streamCoach, type CoachContext } from '@/lib/connect/server/coach';
import { fail, keyOf, reasonOf } from '@/lib/connect/server/keys';

export const maxDuration = 60;

const MAX_BODY = 40_000;

/** 키가 없을 때 먼저 보는 자주 묻는 질문 (코치 창의 질문 예시와 짝) */
const QUICK: { test: RegExp; reply: (ctx: CoachContext) => string }[] = [
  {
    // 이번 달 행사·주의할 점 → 시즌 행사 제안 (화면이 답 아래에 [할 일에 추가] 버튼을 붙인다)
    test: /이번\s*달|이달|이벤트|행사|주의|시즌|크리스마스|연말|할 만한/,
    reply: (ctx) => {
      const today = /^\d{4}-\d{2}-\d{2}$/.test(ctx.today ?? '') ? ctx.today! : '';
      const month = today ? Number(today.slice(5, 7)) : 12;
      const day = today ? Number(today.slice(8, 10)) : 1;
      const added = (ctx.added ?? []).join(' ');
      if (month === 12 && day <= 24) {
        const left = 25 - day;
        if (/크리스마스/.test(added)) return `크리스마스 케이크 예약은 이미 할 일에 있어요. 홈의 [오늘 할 일]에서 시작하면 POP·QR·소식을 코치가 한 번에 만들어요. 예약 마감(21일) 전에 소식을 한 번 더 올리면 좋아요.`;
        return `크리스마스까지 ${left}일 남았어요. 이맘때는 '케이크 예약' 검색이 많이 늘어요. ${ctx.store?.signature || '케이크'}로 크리스마스 케이크 사전 예약을 받아 보시면 좋겠어요. 수량을 30개처럼 정해 두면 재료 낭비가 없고, 예약할 때 전화번호를 같이 받으면 노쇼도 막을 수 있어요. 주의할 점: 마감일(21일)과 포장 상자는 미리 정해 두세요. 할 일에 추가할까요?`;
      }
      return `이번 달은 손님이 적은 평일 오후를 채우는 '타임 세일'을 추천해요. 오후 2~5시에만 세트 할인을 걸고, 계산대 QR로 몇 명이 왔는지 세어 봐요. 주의할 점: 할인 폭보다 '이 시간에만'이라는 이유가 더 중요해요. 할 일에 추가할까요?`;
    },
  },
  {
    test: /어떻게 고쳐/,
    reply: () => '점검 탭 맨 위 "이번 달 고칠 3가지"에서 그 칸의 버튼을 누르면, 어디 화면에서 무엇을 바꾸는지 순서대로 보여 드려요. 보통 5분이면 끝나요. 고친 뒤 캡처를 다시 올리면 점수가 바로 올라가요.',
  },
  {
    test: /뭐부터|무엇부터|이번\s*주/,
    reply: (ctx) => {
      const plan = (ctx.plan ?? []).slice(0, 3);
      return plan.length
        ? `이번 주 할 일은 ${plan.map((t, i) => `${i + 1}) ${t}`).join(', ')}예요. 오늘은 1번부터 해요. 홈의 [시작하기]를 누르면 코치가 한 단계씩 같이 해요.`
        : '미션 탭의 이번 주 플랜 첫 번째부터 해요. 한 주에 3개면 충분해요.';
    },
  },
  {
    test: /릴스|영상|숏폼/,
    reply: (ctx) => `처음엔 15초면 충분해요. 첫 2초에 가장 맛있어 보이는 장면(예: ${ctx.store?.signature || '대표 메뉴'} 단면)을 넣고, 장면 4개를 3~4초씩 이어요. 자막은 한 줄씩, 마지막에 가게 위치를 넣어요. 미션 탭 [릴스]에서 장면만 찍으면 자르기·자막·캡션은 코치가 해요.`,
  },
  {
    test: /리뷰|답글|후기/,
    reply: (ctx) => `답글은 3줄이면 돼요. ① 고마움 ② 손님이 말한 메뉴를 한 번 더 ③ 다음에 올 이유. 예: "${ctx.store?.signature || '케이크'} 맛있게 드셨다니 기뻐요! 주말엔 새 메뉴도 나와요. 또 들러 주세요." 나쁜 리뷰는 변명 없이 사과하고 바꾼 점을 적어요.`,
  },
  {
    test: /대행|영업|전화|상위\s*노출|광고 문자/,
    reply: () => '"상위노출 보장", "1년 약정", "선입금"은 위험 신호예요. 바로 결정하지 말고, 코치 창 위의 [광고 문자 감별]에 받은 문자를 붙여 넣어 확인해 보세요. 무료로 할 수 있는 기본기부터 채우는 게 먼저예요.',
  },
];

/** 키가 없을 때: 자주 묻는 질문 → 미리 써 둔 질문표에서 가장 비슷한 답 */
function exampleReply(q: string, ctx: CoachContext) {
  const quick = QUICK.find((x) => x.test.test(q));
  if (quick) return quick.reply(ctx);
  const words = q.replace(/[?？.!,]/g, ' ').split(/\s+/).filter((w) => w.length >= 2);
  let best: { score: number; a: string } | null = null;
  for (const item of QUESTIONS) {
    const score = words.filter((w) => item.q.includes(w) || item.a.includes(w)).length;
    if (score > 0 && (!best || score > best.score)) best = { score, a: item.a };
  }
  const gap = ctx.gaps?.[0];
  return best?.a ?? `좋은 질문이에요. 지금 ${ctx.store?.name ?? '우리 가게'}는 ${gap ? `'${gap}'부터` : '이번 주 미션부터'} 하시면 가장 빨리 달라져요. 미션 탭에서 [시작]을 누르면 코치가 한 단계씩 같이 해요.`;
}

function textStream(text: string) {
  const enc = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    async start(c) {
      // 실제 대화처럼 조금씩 보여 준다
      for (const part of text.match(/.{1,6}/gsu) ?? []) {
        c.enqueue(enc.encode(part));
        await new Promise((r) => setTimeout(r, 18));
      }
      c.close();
    },
  });
}

function respond(body: ReadableStream<Uint8Array>, source: string, note?: string) {
  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Maco-Source': source,
      ...(note ? { 'X-Maco-Note': encodeURIComponent(note) } : {}),
    },
  });
}

/**
 * 코치와 대화: body { messages: [{ role, content }], context }. 답은 글자 스트림(text/plain).
 * 머리글 X-Maco-Source: claude | example, X-Maco-Note: 예시로 답한 이유.
 */
export async function POST(req: Request) {
  const text = await req.text();
  if (text.length > MAX_BODY) return fail(413, 'TOO_LARGE', '대화가 너무 길어요. 새 대화로 시작해 주세요');
  let messages;
  let ctx: CoachContext = {};
  try {
    const b = JSON.parse(text) as { messages?: unknown; context?: unknown };
    messages = cleanMessages(b.messages);
    if (b.context && typeof b.context === 'object') ctx = b.context as CoachContext;
  } catch {
    return fail(400, 'BAD_REQUEST', '요청을 읽지 못했어요');
  }
  if (!messages) return fail(400, 'BAD_MESSAGES', '질문을 읽지 못했어요');
  const last = messages[messages.length - 1].content;
  const key = keyOf(req, 'anthropic');
  if (!key) return respond(textStream(exampleReply(last, ctx)), 'example', 'Claude 키가 없어 기본 답으로 답했어요');
  try {
    return respond(await streamCoach(key, messages, ctx), 'claude');
  } catch (e) {
    return respond(textStream(exampleReply(last, ctx)), 'example', `Claude: ${reasonOf(e, 'claude')} · 기본 답으로 답했어요`);
  }
}
