'use client';

/** 가게 행사·이벤트 만들기: 종류·품목·수량·기간을 고르면 AI가 혜택·할 일·POP 문구·공지 글·효과 재는 법을 만든다 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { SourceTag } from '@/components/coach/SourceTag';
import { BTN, Chip, copyText, Display, Panel, QrImage } from '@/components/coach/ui';
import { runAiTask } from '@/lib/connect/client';
import type { EventPlan, Source } from '@/lib/connect/types';
import { STORE, TONES, XMAS } from '@/lib/coach/seed';
import { demoToday, saveContent, storeBrief, update, useCoach } from '@/lib/coach/state';

const TYPES = ['타임 세일', '시즌 사전예약', '신메뉴 시식', '단골 스탬프', '세트 할인', '첫 방문 혜택'];
const PERIODS = ['이번 주 평일 오후 2~5시', '이번 주말', '다음 주 내내', '이번 달 말까지'];

export default function EventPage() {
  const s = useCoach();
  const router = useRouter();
  const brief = storeBrief(s);
  const [type, setType] = useState(TYPES[0]);
  const [item, setItem] = useState('');
  const [qty, setQty] = useState(20);
  const [period, setPeriod] = useState(PERIODS[0]);
  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState<EventPlan | null>(null);
  const [src, setSrc] = useState<{ source: Source; note?: string } | null>(null);
  const [done, setDone] = useState<Record<number, boolean>>({});
  const [copied, setCopied] = useState(false);
  const [contentId, setContentId] = useState<string | null>(null);
  const it = item.trim() || brief.signature || '대표 메뉴';

  const make = async () => {
    setBusy(true);
    const r = await runAiTask('event-plan', { store: brief, type, item: it, qty, period, tone: TONES.find((t) => t.id === s.profile.tone)?.label });
    setPlan(r.data);
    setSrc({ source: r.source, note: r.note });
    setDone({});
    setBusy(false);
    update((st) => ({ ...st, missionDay: st.missionDay ?? demoToday(st) }));
  };

  const qrUrl = s.place?.link || `https://map.naver.com/p/search/${encodeURIComponent(brief.name)}`;
  return (
    <main className="flex flex-col gap-3 pt-4">
      <button type="button" onClick={() => router.push('/mission')} className="-ml-1 flex min-h-8 items-center gap-1 self-start text-[14px] text-sub">‹ 미션</button>
      <header>
        <p className="text-[14px] text-sub">가게 행사·이벤트</p>
        <Display className="mt-1.5 text-[26px]">무엇을 할지만 고르면<br />기획안은 코치가</Display>
      </header>

      <Link href="/mission/xmas" className="coach-rise block">
        <Panel tone="soft" className="flex items-center gap-3 py-4">
          <span className="rounded-full bg-highlight px-2.5 py-1 text-[12px] font-bold text-ink">진행 중</span>
          <span className="min-w-0 flex-1 text-[14px] font-semibold">크리스마스 케이크 사전예약 · QR 레이스 ({XMAS.deadlineLabel})</span>
          <span className="text-sub">›</span>
        </Panel>
      </Link>

      <Panel className="coach-rise">
        <p className="text-[17px] font-bold">어떤 행사를 할까요?</p>
        <div className="mt-3 flex flex-wrap gap-1.5">{TYPES.map((t) => <Chip key={t} on={type === t} onClick={() => setType(t)}>{t}</Chip>)}</div>
        <div className="mt-4 grid grid-cols-[1fr_96px] gap-2">
          <label className="flex min-w-0 flex-col gap-1 text-[12px] font-semibold text-sub">품목<input value={item} placeholder={brief.signature || '예: 딸기 케이크'} onChange={(e) => setItem(e.target.value.slice(0, 20))} className="min-h-12 w-full min-w-0 rounded-[10px] border-[1.5px] border-line bg-bg px-3 text-[15px] font-normal text-ink" /></label>
          <label className="flex min-w-0 flex-col gap-1 text-[12px] font-semibold text-sub">수량<input type="number" min={1} max={999} value={qty} onChange={(e) => setQty(Math.max(1, Math.min(999, Number(e.target.value) || 1)))} className="min-h-12 w-full min-w-0 rounded-[10px] border-[1.5px] border-line bg-bg px-3 text-[15px] font-normal text-ink tabular-nums" /></label>
        </div>
        <p className="mt-4 text-[15px] font-bold">언제 할까요?</p>
        <div className="mt-2 flex flex-wrap gap-1.5">{PERIODS.map((p) => <Chip key={p} on={period === p} onClick={() => setPeriod(p)}>{p}</Chip>)}</div>
        <button type="button" disabled={busy} onClick={() => void make()} className={`${BTN.primary} mt-4 w-full`}>{busy ? '코치가 기획하는 중…' : plan ? '다시 기획하기' : '코치가 기획하기'}</button>
      </Panel>

      {plan && (
        <>
          <Panel className="coach-pop">
            <div className="flex items-center justify-between">
              <p className="text-[13px] font-bold text-accent">행사 기획안</p>
              {src && <SourceTag source={src.source} />}
            </div>
            <p className="mt-1 text-[20px] font-bold">{plan.title}</p>
            <p className="mt-2 rounded-[12px] bg-highlight-soft px-3 py-2.5 text-[15px] font-semibold">{plan.offer}</p>
            {src?.note && <p className="mt-1 text-[12px] text-sub">{src.note}</p>}
            <p className="mt-4 text-[14px] font-bold">사장님이 할 일</p>
            <ul className="mt-2 flex flex-col gap-1.5">
              {plan.steps.map((t, i) => (
                <li key={t}>
                  <button type="button" aria-pressed={!!done[i]} onClick={() => setDone({ ...done, [i]: !done[i] })} className="flex w-full items-center gap-3 rounded-[12px] bg-soft p-3 text-left text-[14px]">
                    <span className={`flex size-6 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${done[i] ? 'bg-accent text-bg' : 'border-2 border-off bg-bg'}`}>{done[i] ? '✓' : i + 1}</span>
                    <span className={done[i] ? 'text-sub line-through' : ''}>{t}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[13px] text-body"><b>효과 재는 법</b> · {plan.measure}</p>
          </Panel>

          <Panel className="coach-rise">
            <p className="text-[17px] font-bold">계산대 POP</p>
            <div className="coach-print mx-auto mt-3 flex aspect-[210/297] w-full max-w-[240px] flex-col items-center rounded-[6px] border-[1.5px] border-line bg-bg px-4 py-5 text-center text-ink shadow-[0_6px_20px_rgb(0_0_0/0.10)]">
              <p className="text-[8px] font-bold tracking-[0.16em] text-sub">{(s.profile.storeName || s.place?.name || STORE.sign).toUpperCase()}</p>
              <span className="mt-2 rounded-full bg-accent px-3 py-1 text-[11px] font-bold text-bg">{period}</span>
              <h3 className="mt-2 font-display text-[22px] leading-[1.2]">{plan.popTitle}</h3>
              <p className="mt-2 text-[11px] leading-snug text-body">{plan.popSub}</p>
              <div className="mt-auto"><QrImage value={qrUrl} size={84} label="가게 플레이스 QR" /></div>
              <p className="mt-1 text-[9px] text-sub">QR로 가게 플레이스 열기</p>
            </div>
            <button type="button" onClick={() => window.print()} className={`${BTN.outline} mt-3 w-full`}>POP 인쇄하기</button>
          </Panel>

          <Panel className="coach-rise">
            <p className="text-[17px] font-bold">공지 글 (플레이스 소식·인스타)</p>
            <p className="mt-2 rounded-[12px] bg-soft p-3 text-[14px] leading-relaxed">{plan.post}<br /><span className="text-accent">{plan.hashtags.join(' ')}</span></p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={async () => { if (await copyText(`${plan.post}\n\n${plan.hashtags.join(' ')}`)) setCopied(true); }} className={BTN.outline}>{copied ? '✓ 복사했어요' : '글 복사'}</button>
              <Link href="/mission/post" className={BTN.outline}>사진 게시물로</Link>
            </div>
            <button type="button" onClick={() => setContentId(saveContent(contentId, { kind: 'event', title: plan.title, how: 'planned', caption: plan.offer }))} className={`${BTN.primary} mt-2 w-full`}>{contentId ? '✓ 이 행사로 할게요' : '이 행사로 할게요'}</button>
            {contentId && <p className="coach-fade mt-2 text-center text-[13px] font-semibold text-good">결과 탭 캘린더에 행사를 기록했어요</p>}
          </Panel>
        </>
      )}
    </main>
  );
}
