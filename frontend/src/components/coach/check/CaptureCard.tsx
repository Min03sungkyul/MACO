'use client';

/**
 * 점검 · 플레이스: 화면 캡처 → AI 읽기 → 사장님 확인 → 판정표 10칸 자동 판정. 읽은 뒤에는 한 줄로 접힌다.
 * 크롤링하지 않고 사장님이 직접 캡처한 화면만 읽는다.
 * AI 키가 없을 때: 안양 카페(시연 가게)는 준비된 캡처 값을 쓰고, 실제 가게는 직접 입력으로 넣는다 (지어낸 값을 실제처럼 보이지 않게).
 */
import { useRef, useState } from 'react';
import { SourceTag } from '@/components/coach/SourceTag';
import { BTN, Panel, Sheet } from '@/components/coach/ui';
import { runAiTask } from '@/lib/connect/client';
import { EXAMPLE_CAPTURE } from '@/lib/connect/examples';
import { shrinkImage } from '@/lib/connect/media';
import type { CaptureRead, Source } from '@/lib/connect/types';
import { dateLabel, demoToday, isDemoStore, storeBrief, update, useCoach } from '@/lib/coach/state';

/** 직접 입력할 때의 빈 값 (-1 = 모름) */
const BLANK: CaptureRead = { menuItems: -1, menuPriced: -1, hours: '', photos: -1, visitorReviews: -1, blogReviews: -1, newsDaysAgo: -1, reservation: false, order: false, coupon: false, talk: false, keywords: [], amenities: [], parking: false, notes: '' };

type Draft = { read: CaptureRead; source: Source; note?: string; thumbs: string[] };

export function CaptureCard() {
  const s = useCoach();
  const demo = isDemoStore(s);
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
      const thumbs = imgs.map((b) => `data:image/jpeg;base64,${b}`);
      // AI가 없으면 올린 사진을 읽은 척하지 않는다 (시연 가게여도 준비된 값을 '읽은 값'으로 보여 주지 않음). 준비된 값은 [안양 카페 캡처] 버튼으로만 쓴다
      if (r.source !== 'example') setDraft({ read: r.data, source: 'capture', note: `AI가 캡처 ${imgs.length}장을 읽었어요. 다른 값이 있으면 고쳐 주세요.`, thumbs });
      else setDraft({ read: BLANK, source: 'input', note: 'AI 읽기가 아직 연결되지 않아 사진을 읽지 못했어요. 위 캡처를 보면서 숫자를 직접 넣어 주세요 (모르면 -1). 설정 탭에서 AI를 연결하면 자동으로 읽어요.', thumbs });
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
    <Panel className="coach-rise p-4" as="section">
      <div id="capture" className="scroll-mt-4" />
      <input ref={file} type="file" accept="image/*" multiple className="sr-only" aria-label="플레이스 캡처 고르기" onChange={(e) => void onFiles(e.target.files)} />
      {cap ? (
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[14px] font-bold">플레이스 캡처 <SourceTag source={cap.source} /></p>
            <p className="truncate text-[12px] text-sub">{dateLabel(cap.day)}에 읽음{cap.edited ? ' · 고친 값 있음' : ''} · 고친 뒤 다시 올리면 판정이 바뀌어요</p>
          </div>
          <button type="button" disabled={busy} onClick={() => file.current?.click()} className={BTN.pill}>{busy ? '읽는 중…' : '다시 올리기'}</button>
          <button type="button" disabled={busy} onClick={() => setDraft({ read: cap.read, source: cap.source, thumbs: [] })} className={BTN.pill}>고치기</button>
        </div>
      ) : (
        <>
          <p className="text-[15px] font-bold">플레이스 화면 캡처 올리기</p>
          <p className="mt-1 text-[13px] leading-relaxed text-sub">네이버 지도 앱에서 우리 가게 <b className="text-ink">홈</b>·<b className="text-ink">메뉴</b> 화면을 캡처해 올리면 AI가 가격표·영업시간·사진·리뷰 수·소식 등 10칸을 판정해요. 사장님 화면만 읽어요.</p>
          <div className="mt-3 grid grid-cols-[1.4fr_1fr] gap-2">
            <button type="button" disabled={busy} onClick={() => file.current?.click()} className={`${BTN.primary} min-h-13 px-3 text-[16px]`}>{busy ? 'AI가 읽는 중…' : '캡처 올리기'}</button>
            {demo
              ? <button type="button" disabled={busy} onClick={() => setDraft({ read: EXAMPLE_CAPTURE, source: 'example', note: '안양 카페 플레이스 홈·메뉴 캡처를 읽었어요. 다른 값이 있으면 고쳐 주세요.', thumbs: [] })} className={`${BTN.outline} min-h-13 px-3 text-[15px]`}>안양 카페 캡처</button>
              : <button type="button" disabled={busy} onClick={() => setDraft({ read: BLANK, source: 'input', note: '플레이스 화면을 보면서 숫자를 넣어 주세요 (모르면 -1).', thumbs: [] })} className={`${BTN.outline} min-h-13 px-3 text-[15px]`}>직접 입력</button>}
          </div>
        </>
      )}
      {busy && <p className="mt-2 animate-pulse text-center text-[13px] text-sub">사진을 줄여 AI에게 보내는 중이에요 (10~20초)</p>}
      {err && <p className="mt-2 text-[13px] text-bad">{err}</p>}

      <Sheet open={!!draft} onClose={() => setDraft(null)} title={draft?.source === 'input' ? '캡처 보며 값 넣기' : 'AI가 읽은 값 확인'}>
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
        className="min-h-11 rounded-[10px] border border-line bg-bg px-2.5 text-[15px] font-normal text-ink tabular-nums" />
      {hint && <span className="font-normal">{hint}</span>}
    </label>
  );
  const flag = (k: 'reservation' | 'order' | 'coupon' | 'talk' | 'parking', label: string) => (
    <button key={k} type="button" aria-pressed={r[k]} onClick={() => setR({ ...r, [k]: !r[k] })}
      className={`min-h-11 rounded-full border px-3.5 text-[14px] font-semibold ${r[k] ? 'border-accent bg-accent-soft text-accent' : 'border-line text-sub'}`}>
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
        <input value={r.hours} onChange={(e) => setR({ ...r, hours: e.target.value.slice(0, 60) })} placeholder="예: 매일 08:00~22:00" className="min-h-11 rounded-[10px] border border-line bg-bg px-2.5 text-[15px] font-normal text-ink" />
      </label>
      <div className="flex flex-wrap gap-1.5">
        {flag('reservation', '예약')}{flag('order', '주문')}{flag('coupon', '쿠폰')}{flag('talk', '톡톡·채널')}{flag('parking', '주차 정보')}
      </div>
      <label className="flex flex-col gap-1 text-[12px] font-semibold text-sub">
        대표 키워드 (쉼표로)
        <input value={r.keywords.join(', ')} onChange={(e) => setR({ ...r, keywords: e.target.value.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 8) })} className="min-h-11 rounded-[10px] border border-line bg-bg px-2.5 text-[15px] font-normal text-ink" />
      </label>
      <label className="flex flex-col gap-1 text-[12px] font-semibold text-sub">
        편의 정보 (쉼표로)
        <input value={r.amenities.join(', ')} onChange={(e) => setR({ ...r, amenities: e.target.value.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 10) })} className="min-h-11 rounded-[10px] border border-line bg-bg px-2.5 text-[15px] font-normal text-ink" />
      </label>
      {r.notes && <p className="rounded-[10px] bg-soft px-3 py-2 text-[13px] text-body">AI 메모: {r.notes}</p>}
      <button type="button" onClick={() => onSave({ ...draft, read: r }, edited)} className={`${BTN.primary} w-full`}>이 값으로 판정하기</button>
    </div>
  );
}
