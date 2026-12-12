'use client';

/** 인스타 사진 게시물 자동: 사진 1장 → AI 문구·캡션·해시태그 → 문구 얹은 이미지 → 바로 올리기·저장·공유 */
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { trendKeywords } from '@/components/coach/check/TrendCard';
import { composePost } from '@/components/coach/post/compose';
import { PublishBox } from '@/components/coach/PublishBox';
import { exampleClips } from '@/components/coach/reels/render';
import { SourceNote, SourceTag } from '@/components/coach/SourceTag';
import { BTN, Chip, Display, Panel } from '@/components/coach/ui';
import { runAiTask } from '@/lib/connect/client';
import { shrinkImage } from '@/lib/connect/media';
import type { PostPlan, Source } from '@/lib/connect/types';
import { TONES } from '@/lib/coach/seed';
import { demoToday, isDemoStore, saveContent, storeBrief, update, useCoach } from '@/lib/coach/state';

const TOPICS = ['오늘의 메뉴', '새 메뉴', '시즌 한정', '가게 소개', '행사 안내'];

export default function PostPage() {
  const s = useCoach();
  const router = useRouter();
  const brief = storeBrief(s);
  const fileRef = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<string>('');
  const kwChoices = useMemo(() => Array.from(new Set([brief.signature, ...trendKeywords(brief.address, brief.category, brief.signature, Number(demoToday(s).slice(5, 7)))].filter(Boolean))).slice(0, 4), [s, brief.signature, brief.address, brief.category]);
  const [keyword, setKeyword] = useState('');
  const [topic, setTopic] = useState(TOPICS[0]);
  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState<PostPlan | null>(null);
  const [src, setSrc] = useState<{ source: Source; note?: string } | null>(null);
  const [img, setImg] = useState<{ blob: Blob; url: string } | null>(null);
  const [caption, setCaption] = useState('');
  const [err, setErr] = useState('');
  const [contentId, setContentId] = useState<string | null>(null);
  const kw = keyword || kwChoices[0] || '대표 메뉴';

  // 문구를 고치면 이미지를 다시 그린다
  useEffect(() => {
    if (!photo || !plan) return;
    let alive = true;
    const t = setTimeout(() => {
      composePost(photo, { headline: plan.headline, sub: plan.sub, store: brief.name }).then((r) => alive && setImg(r)).catch((e: Error) => alive && setErr(e.message));
    }, 250);
    return () => { alive = false; clearTimeout(t); };
  }, [photo, plan, brief.name]);

  const make = async () => {
    if (!photo) return;
    setBusy(true);
    setErr('');
    try {
      const b64 = await shrinkImage(await (await fetch(photo)).blob(), 1024, 0.8);
      const r = await runAiTask('post-caption', { store: brief, keyword: kw, topic, tone: TONES.find((t) => t.id === s.profile.tone)?.label }, [b64]);
      setPlan(r.data);
      setSrc({ source: r.source, note: r.note });
      setCaption(`${r.data.caption}\n\n${r.data.hashtags.join(' ')}`);
      update((st) => ({ ...st, missionDay: st.missionDay ?? demoToday(st) }));
    } catch (e) {
      setErr(e instanceof Error ? e.message : '만들지 못했어요');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex flex-col gap-3 pt-4">
      <button type="button" onClick={() => router.push('/mission')} className="-ml-1 flex min-h-8 items-center gap-1 self-start text-[14px] text-sub">‹ 미션</button>
      <header>
        <p className="text-[14px] text-sub">인스타 사진 게시물</p>
        <Display className="mt-1.5 text-[26px]"><span className="text-accent">사진 한 장</span>이면<br />문구 얹은 게시물로</Display>
      </header>

      <Panel className="coach-rise">
        <p className="text-[17px] font-bold">① 사진 넣기</p>
        <input ref={fileRef} type="file" accept="image/*" className="sr-only" aria-label="사진 고르기" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setPhoto(URL.createObjectURL(f)); setPlan(null); setImg(null); } }} />
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="넣은 사진" className="mt-3 aspect-[4/5] w-full max-w-[220px] rounded-input object-cover" />
        )}
        <div className="mt-3 grid grid-cols-[1.4fr_1fr] gap-2">
          <button type="button" onClick={() => fileRef.current?.click()} className={`${BTN.dark} min-h-13 px-3 text-[16px]`}>{photo ? '사진 바꾸기' : '사진 넣기'}</button>
          <button type="button" onClick={async () => { const [c] = await exampleClips(); if (c) { setPhoto(c.url); setPlan(null); setImg(null); } }} className={`${BTN.outline} min-h-13 px-3 text-[15px]`}>{isDemoStore(s) ? '안양 카페 사진' : '연습용 사진'}</button>
        </div>
      </Panel>

      {photo && (
        <Panel className="coach-rise">
          <p className="text-[17px] font-bold">② 코치 질문</p>
          <p className="mt-3 text-[15px] font-bold">어떤 키워드로 할까요?</p>
          <div className="mt-2 flex flex-wrap gap-1.5">{kwChoices.map((k) => <Chip key={k} on={kw === k} onClick={() => setKeyword(k)}>{k}</Chip>)}</div>
          <p className="mt-4 text-[15px] font-bold">무슨 이야기예요?</p>
          <div className="mt-2 flex flex-wrap gap-1.5">{TOPICS.map((t) => <Chip key={t} on={topic === t} onClick={() => setTopic(t)}>{t}</Chip>)}</div>
          <button type="button" disabled={busy} onClick={() => void make()} className={`${BTN.primary} mt-4 w-full`}>{busy ? '코치가 만드는 중…' : plan ? '다시 만들기' : '코치가 만들기'}</button>
          {err && <p className="mt-2 text-[13px] text-bad">{err}</p>}
        </Panel>
      )}

      {plan && (
        <Panel className="coach-pop">
          <div className="flex items-center justify-between">
            <p className="text-[17px] font-bold">③ 다 만들었어요</p>
            {src && <SourceTag source={src.source} />}
          </div>
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img.url} alt="문구를 얹은 게시물" className="mx-auto mt-3 aspect-[4/5] w-full max-w-[280px] rounded-input" />
          ) : <div className="mx-auto mt-3 aspect-[4/5] w-full max-w-[280px] animate-pulse rounded-input bg-soft" />}
          <SourceNote source={src?.source} note={src?.note} className="mt-1 text-center text-[12px] text-sub" />
          <div className="mt-3 grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-[12px] font-semibold text-sub">큰 문구<input value={plan.headline} maxLength={16} onChange={(e) => setPlan({ ...plan, headline: e.target.value })} className="min-h-11 rounded-[10px] border border-line bg-bg px-2.5 text-[15px] font-normal text-ink" /></label>
            <label className="flex flex-col gap-1 text-[12px] font-semibold text-sub">작은 문구<input value={plan.sub} maxLength={24} onChange={(e) => setPlan({ ...plan, sub: e.target.value })} className="min-h-11 rounded-[10px] border border-line bg-bg px-2.5 text-[15px] font-normal text-ink" /></label>
          </div>
          <label className="mt-3 flex flex-col gap-1 text-[13px] font-bold">
            캡션과 해시태그
            <textarea value={caption} onChange={(e) => setCaption(e.target.value.slice(0, 2200))} rows={4} className="rounded-input border border-line bg-bg p-3 text-[14px] font-normal leading-relaxed" />
          </label>
          <p className="mt-1 text-[12px] text-sub">올리기 좋은 시간: {plan.postTime}</p>
          {img && (
            <div className="mt-3">
              <PublishBox blob={img.blob} kind="image" caption={caption} filename="maco-post.jpg" onDone={(how, link, mediaId) => setContentId(saveContent(contentId, { kind: 'post', title: `${plan.headline} 게시물`, how, link, mediaId, caption }))} />
            </div>
          )}
          {contentId && <p className="coach-fade mt-2 text-center text-[13px] font-semibold text-good">✓ 결과 탭 &lsquo;올린 콘텐츠&rsquo;에 기록했어요</p>}
        </Panel>
      )}
    </main>
  );
}
