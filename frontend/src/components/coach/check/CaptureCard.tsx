'use client';

/**
 * 점검 ③: 플레이스 화면 캡처 → AI 읽기 → 사장님 확인 → 판정표 10칸 자동 판정.
 * 크롤링하지 않고 사장님이 직접 캡처한 화면만 읽는다. AI 키가 없으면 예시 값으로 동작한다.
 */
import { useRef, useState } from 'react';
import { SourceTag } from '@/components/coach/SourceTag';
import { BTN, Panel, Sheet } from '@/components/coach/ui';
import { runAiTask } from '@/lib/connect/client';
import { EXAMPLE_CAPTURE } from '@/lib/connect/examples';
import { shrinkImage } from '@/lib/connect/media';
import type { CaptureRead, Source } from '@/lib/connect/types';
import { dateLabel, demoToday, storeBrief, update, useCoach } from '@/lib/coach/state';

type Draft = { read: CaptureRead; source: Source; note?: string; thumbs: string[] };

export function CaptureCard() {
  const s = useCoach();
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [err, setErr] = useState('');

  const onFiles = async (list: FileList | null) => {
    const files = Array.from(list ?? []).filter((f) => f.type.startsWith('image/')).slice(0, 4);
    if (!files.length) return;
    setErr('');
    setBusy(true);
    try {
      const imgs = await Promise.all(files.map((f) => shrinkImage(f, 1280, 0.8)));
      const r = await runAiTask('read-capture', { store: storeBrief(s) }, imgs);
      setDraft({ read: r.data, source: r.source === 'example' ? 'example' : 'capture', note: r.source === 'example' ? r.note : `${r.source === 'gemini' ? 'Gemini' : 'Claude'}가 캡처 ${imgs.length}장을 읽었어요. 다른 값이 있으면 고쳐 주세요.`, thumbs: imgs.map((b) => `data:image/jpeg;base64,${b}`) });
    } catch (e) {
      setErr(e instanceof Error ? e.message : '사진을 읽지 못했어요');
    } finally {
      setBusy(false);
      if (file.current) file.current.value = '';
    }
  };

  const save = (d: Draft, edited: boolean) => {
    update((st) => ({ ...st, capture: { read: d.read, source: d.source, day: demoToday(st), edited }, check: { ...st.check, captured: true, seen: true }, checkDay: st.checkDay ?? demoToday(st) }));
    setDraft(null);
  };

  const cap = s.capture;
  return (
    <Panel className="coach-rise" as="section">
      <div id="capture" className="scroll-mt-4" />
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[17px] font-bold">플레이스 화면 자동 판정</p>
          <p className="mt-1 text-[13px] leading-relaxed text-sub">캡처를 올리면 AI가 가격표·영업시간·사진·리뷰 수·소식·예약·쿠폰·톡톡·키워드·편의 정보 10칸을 읽어 판정해요.</p>
        </div>
        {cap && <SourceTag source={cap.source} />}
      </div>
      {cap ? (
        <p className="mt-3 rounded-[12px] bg-soft px-3 py-2.5 text-[13px] text-body">{dateLabel(cap.day)}에 읽었어요{cap.edited ? ' · 사장님이 고친 값 있음' : ''}. 플레이스를 고친 뒤 다시 올리면 판정이 바뀌어요.</p>
      ) : (
        <ol className="mt-3 flex flex-col gap-1.5 rounded-[12px] bg-soft p-3 text-[13px] leading-relaxed text-body">
          <li><b className="text-ink">1.</b> 네이버 지도 앱에서 우리 가게를 열어요.</li>
          <li><b className="text-ink">2.</b> <b className="text-ink">홈</b> 화면 1장, <b className="text-ink">메뉴</b> 화면 1장을 캡처해요 (최대 4장).</li>
          <li><b className="text-ink">3.</b> 아래 버튼으로 올려요. 사장님 화면만 읽고, 다른 사람 정보는 읽지 않아요.</li>
        </ol>
      )}
      <input ref={file} type="file" accept="image/*" multiple className="sr-only" aria-label="플레이스 캡처 고르기" onChange={(e) => void onFiles(e.target.files)} />
      <div className="mt-3 grid grid-cols-[1.4fr_1fr] gap-2">
        <button type="button" disabled={busy} onClick={() => file.current?.click()} className={`${BTN.primary} min-h-13 px-3 text-[16px]`}>{busy ? 'AI가 읽는 중…' : cap ? '캡처 다시 올리기' : '캡처 올리기'}</button>
        {cap ? (
          <button type="button" disabled={busy} onClick={() => setDraft({ read: cap.read, source: cap.source, thumbs: [] })} className={`${BTN.outline} min-h-13 px-3 text-[15px]`}>값 고치기</button>
        ) : (
          <button type="button" disabled={busy} onClick={() => setDraft({ read: EXAMPLE_CAPTURE, source: 'example', note: '예시 가게 화면을 읽은 값이에요. 실제 캡처를 올리면 우리 가게 값으로 바뀌어요.', thumbs: [] })} className={`${BTN.outline} min-h-13 px-3 text-[15px]`}>예시로 해 보기</button>
        )}
      </div>
      {busy && <p className="mt-2 animate-pulse text-center text-[13px] text-sub">사진을 줄여 AI에게 보내는 중이에요 (10~20초)</p>}
      {err && <p className="mt-2 text-[13px] text-bad">{err}</p>}

      <Sheet open={!!draft} onClose={() => setDraft(null)} title="AI가 읽은 값 확인">
        {draft && <DraftForm draft={draft} onSave={save} />}
      </Sheet>
    </Panel>
  );
}

function DraftForm({ draft, onSave }: { draft: Draft; onSave: (d: Draft, edited: boolean) => void }) {
  const [r, setR] = useState<CaptureRead>(draft.read);
  const edited = JSON.stringify(r) !== JSON.stringify(draft.read);
  const num = (k: keyof CaptureRead, label: string, hint?: string) => (
    <label className="flex flex-col gap-1 text-[12px] font-semibold text-sub">
      {label}
      <input type="number" inputMode="numeric" min={-1} value={Number(r[k])} onChange={(e) => setR({ ...r, [k]: Math.max(-1, Math.round(Number(e.target.value) || 0)) })}
        className="min-h-11 rounded-[10px] border-[1.5px] border-line bg-bg px-2.5 text-[15px] font-normal text-ink tabular-nums" />
      {hint && <span className="font-normal">{hint}</span>}
    </label>
  );
  const flag = (k: 'reservation' | 'order' | 'coupon' | 'talk' | 'parking', label: string) => (
    <button key={k} type="button" aria-pressed={r[k]} onClick={() => setR({ ...r, [k]: !r[k] })}
      className={`min-h-11 rounded-full border-[1.5px] px-3.5 text-[14px] font-semibold ${r[k] ? 'border-accent bg-accent-soft text-accent' : 'border-line text-sub'}`}>
      {r[k] ? '✓ ' : ''}{label}
    </button>
  );
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] text-body">{draft.note ?? '다른 값이 있으면 고쳐 주세요.'}</p>
        <SourceTag source={draft.source} />
      </div>
      {draft.thumbs.length > 0 && (
        <div className="flex gap-2 overflow-x-auto">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {draft.thumbs.map((t, i) => <img key={i} src={t} alt={`올린 캡처 ${i + 1}`} className="h-28 w-auto rounded-[8px] border border-line" />)}
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        {num('menuItems', '메뉴 수')}
        {num('menuPriced', '가격 적힌 메뉴 수')}
        {num('photos', '업체 사진 수')}
        {num('newsDaysAgo', '최근 소식 (며칠 전)', '없으면 -1')}
        {num('visitorReviews', '방문자 리뷰')}
        {num('blogReviews', '블로그 리뷰')}
      </div>
      <label className="flex flex-col gap-1 text-[12px] font-semibold text-sub">
        영업시간
        <input value={r.hours} onChange={(e) => setR({ ...r, hours: e.target.value.slice(0, 60) })} placeholder="예: 매일 08:00~22:00" className="min-h-11 rounded-[10px] border-[1.5px] border-line bg-bg px-2.5 text-[15px] font-normal text-ink" />
      </label>
      <div className="flex flex-wrap gap-1.5">
        {flag('reservation', '예약')}{flag('order', '주문')}{flag('coupon', '쿠폰')}{flag('talk', '톡톡·채널')}{flag('parking', '주차 정보')}
      </div>
      <label className="flex flex-col gap-1 text-[12px] font-semibold text-sub">
        대표 키워드 (쉼표로)
        <input value={r.keywords.join(', ')} onChange={(e) => setR({ ...r, keywords: e.target.value.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 8) })} className="min-h-11 rounded-[10px] border-[1.5px] border-line bg-bg px-2.5 text-[15px] font-normal text-ink" />
      </label>
      <label className="flex flex-col gap-1 text-[12px] font-semibold text-sub">
        편의 정보 (쉼표로)
        <input value={r.amenities.join(', ')} onChange={(e) => setR({ ...r, amenities: e.target.value.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 10) })} className="min-h-11 rounded-[10px] border-[1.5px] border-line bg-bg px-2.5 text-[15px] font-normal text-ink" />
      </label>
      {r.notes && <p className="rounded-[10px] bg-soft px-3 py-2 text-[13px] text-body">AI 메모: {r.notes}</p>}
      <button type="button" onClick={() => onSave({ ...draft, read: r }, edited)} className={`${BTN.primary} w-full`}>이 값으로 판정하기</button>
    </div>
  );
}
