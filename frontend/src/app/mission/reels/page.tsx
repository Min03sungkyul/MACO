'use client';

/**
 * 인스타 릴스 자동 편집 (미션 탭). 사장님은 영상(또는 사진)만 넣고 코치 질문 몇 개에 답하면,
 * AI가 장면 순서·구간·자막·첫 문구·끝 장면·캡션·해시태그를 정하고, 이 폰에서 세로 영상을 만들어 바로 올린다.
 */
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { trendKeywords } from '@/components/coach/check/TrendCard';
import { PublishBox } from '@/components/coach/PublishBox';
import { exampleClips, renderReel, sanitizePlan, type Clip, type RenderResult } from '@/components/coach/reels/render';
import { SourceTag } from '@/components/coach/SourceTag';
import { BTN, Chip, Display, Panel, StepDots } from '@/components/coach/ui';
import { runAiTask } from '@/lib/connect/client';
import { shrinkImage, videoFrames } from '@/lib/connect/media';
import type { ReelsPlan, Source } from '@/lib/connect/types';
import { TONES } from '@/lib/coach/seed';
import { demoToday, patch, saveContent, storeBrief, update, useCoach, useMounted } from '@/lib/coach/state';

const TOPICS = ['갓 나온 메뉴', '만드는 과정', '시즌 메뉴', '가게 분위기', '행사 안내'];
const LENGTHS = [15, 30, 60];
const MAX_CLIPS = 5;

type Phase = 'idle' | 'frames' | 'plan' | 'render' | 'done';
const PHASE_LABEL: Record<Phase, string> = { idle: '', frames: '영상에서 장면 고르는 중', plan: '코치가 자막·캡션 쓰는 중', render: '영상 만드는 중', done: '다 만들었어요' };

export default function ReelsPage() {
  const s = useCoach();
  const mounted = useMounted();
  const router = useRouter();
  const brief = storeBrief(s);
  const fileRef = useRef<HTMLInputElement>(null);
  const [clips, setClips] = useState<Clip[]>([]);
  const [loadErr, setLoadErr] = useState('');
  const kwChoices = useMemo(() => {
    const month = Number(demoToday(s).slice(5, 7));
    return Array.from(new Set([brief.signature, ...trendKeywords(brief.address, brief.category, brief.signature, month)].filter(Boolean))).slice(0, 4);
  }, [s, brief.signature, brief.address, brief.category]);
  const [keyword, setKeyword] = useState('');
  const [topic, setTopic] = useState(TOPICS[0]);
  const [length, setLength] = useState(15);
  const [sound, setSound] = useState(true);
  const [phase, setPhase] = useState<Phase>('idle');
  const [progress, setProgress] = useState(0);
  const [plan, setPlan] = useState<ReelsPlan | null>(null);
  const [planSrc, setPlanSrc] = useState<{ source: Source; note?: string } | null>(null);
  const [out, setOut] = useState<RenderResult | null>(null);
  const [err, setErr] = useState('');
  const [caption, setCaption] = useState('');
  const [contentId, setContentId] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const kw = keyword || kwChoices[0] || '대표 메뉴';

  useEffect(() => () => abort.current?.abort(), []);

  const addFiles = async (list: FileList | null) => {
    setLoadErr('');
    const files = Array.from(list ?? []).slice(0, MAX_CLIPS - clips.length);
    const next: Clip[] = [];
    for (const f of files) {
      const url = URL.createObjectURL(f);
      try {
        if (f.type.startsWith('video/')) {
          const { duration, frames } = await videoFrames(f, 1, 240);
          next.push({ kind: 'video', url, name: f.name, duration: Math.max(1, duration), thumb: `data:image/jpeg;base64,${frames[0]}` });
        } else if (f.type.startsWith('image/')) {
          next.push({ kind: 'image', url, name: f.name, duration: 5, thumb: url });
        }
      } catch (e) {
        URL.revokeObjectURL(url);
        setLoadErr(e instanceof Error ? e.message : '열 수 없는 파일이 있어요');
      }
    }
    setClips((c) => [...c, ...next].slice(0, MAX_CLIPS));
    if (fileRef.current) fileRef.current.value = '';
  };

  const build = async (reuse?: ReelsPlan) => {
    if (!clips.length) return;
    setErr('');
    setOut(null);
    abort.current?.abort();
    const ac = new AbortController();
    abort.current = ac;
    try {
      let p = reuse;
      if (!p) {
        setPhase('frames');
        const images: string[] = [];
        const labels: string[] = [];
        for (let i = 0; i < clips.length; i++) {
          const c = clips[i];
          if (c.kind === 'video') {
            const res = await fetch(c.url);
            const { frames, times } = await videoFrames(await res.blob(), clips.length > 3 ? 1 : 2, 512);
            frames.forEach((f, j) => { images.push(f); labels.push(`[클립 ${i}, ${times[j]}초 / 길이 ${c.duration.toFixed(1)}초, 영상]`); });
          } else {
            const res = await fetch(c.url);
            images.push(await shrinkImage(await res.blob(), 512, 0.75));
            labels.push(`[클립 ${i}, 사진 (${c.duration}초까지 보여 줄 수 있음)]`);
          }
        }
        setPhase('plan');
        const r = await runAiTask('reels-plan', {
          store: brief, keyword: kw, topic, length, tone: TONES.find((t) => t.id === s.profile.tone)?.label,
          clips: clips.map((c, i) => ({ index: i, duration: Number(c.duration.toFixed(1)), kind: c.kind })),
          frameLabels: labels,
        }, images.slice(0, 10));
        p = sanitizePlan(r.data, clips, length);
        setPlanSrc({ source: r.source, note: r.note });
        setCaption(`${p.caption}\n\n${p.hashtags.join(' ')}`);
      }
      setPlan(p);
      setPhase('render');
      setProgress(0);
      const result = await renderReel({ plan: p, clips, sound, onProgress: setProgress, signal: ac.signal });
      setOut(result);
      setPhase('done');
      update((st) => ({ ...st, missionDay: st.missionDay ?? demoToday(st) }));
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      setErr(e instanceof Error ? e.message : '만들지 못했어요');
      setPhase('idle');
    }
  };

  const record = (how: 'instagram' | 'saved' | 'shared' | 'copied', link?: string, mediaId?: string) => {
    const id = saveContent(contentId, { kind: 'reels', title: plan?.title || `${kw} 릴스`, how, link, mediaId, caption });
    setContentId(id);
  };

  const step = !clips.length ? 0 : phase === 'idle' ? 1 : phase === 'done' ? 3 : 2;
  const making = phase !== 'idle' && phase !== 'done';

  return (
    <main className="flex flex-col gap-3 pt-4">
      <button type="button" onClick={() => router.push('/mission')} className="-ml-1 flex min-h-8 items-center gap-1 self-start text-[14px] text-sub">‹ 미션</button>
      <header>
        <div className="flex items-center justify-between">
          <p className="text-[14px] text-sub">인스타 릴스 자동 편집</p>
          <StepDots total={4} at={step} />
        </div>
        <Display className="mt-1.5 text-[26px]">영상만 넣으면<br />자막·편집·캡션은 코치가</Display>
      </header>

      {/* ① 영상 넣기 */}
      <Panel className="coach-rise">
        <p className="text-[17px] font-bold">① 영상·사진 넣기 <span className="text-[13px] font-normal text-sub">최대 {MAX_CLIPS}개</span></p>
        <p className="mt-1 text-[13px] text-sub">휴대폰으로 찍은 영상 그대로 넣어요. 사진도 섞을 수 있어요.</p>
        <input ref={fileRef} type="file" accept="video/*,image/*" multiple className="sr-only" aria-label="영상·사진 고르기" onChange={(e) => void addFiles(e.target.files)} />
        {clips.length > 0 && (
          <ul className="mt-3 grid grid-cols-5 gap-1.5">
            {clips.map((c, i) => (
              <li key={c.url} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.thumb} alt={c.name} className="aspect-[9/16] w-full rounded-[8px] bg-soft object-cover" />
                <span className="absolute bottom-1 left-1 rounded bg-ink/80 px-1 text-[10px] font-bold text-bg">{c.kind === 'video' ? `${c.duration.toFixed(0)}초` : '사진'}</span>
                <button type="button" aria-label={`${i + 1}번 빼기`} disabled={making} onClick={() => setClips(clips.filter((x) => x !== c))} className="absolute -top-1.5 -right-1.5 flex size-6 items-center justify-center rounded-full bg-ink text-[12px] text-bg">×</button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 grid grid-cols-[1.4fr_1fr] gap-2">
          <button type="button" disabled={making || clips.length >= MAX_CLIPS} onClick={() => fileRef.current?.click()} className={`${BTN.dark} min-h-13 px-3 text-[16px]`}>{clips.length ? '더 넣기' : '영상 넣기'}</button>
          <button type="button" disabled={making} onClick={async () => setClips(await exampleClips())} className={`${BTN.outline} min-h-13 px-3 text-[15px]`}>예시로 해 보기</button>
        </div>
        {loadErr && <p className="mt-2 text-[13px] text-bad">{loadErr}</p>}
      </Panel>

      {/* ② 코치 질문 */}
      {clips.length > 0 && (
        <Panel className="coach-rise">
          <p className="text-[17px] font-bold">② 코치 질문 몇 개만</p>
          <Ask q="어떤 키워드로 할까요?" hint="손님이 검색하는 말이에요 (점검 탭 키워드 추세)">
            {kwChoices.map((k) => <Chip key={k} on={kw === k} onClick={() => setKeyword(k)}>{k}</Chip>)}
          </Ask>
          <Ask q="주제는 뭘로 할까요?">
            {TOPICS.map((t) => <Chip key={t} on={topic === t} onClick={() => setTopic(t)}>{t}</Chip>)}
          </Ask>
          <Ask q="영상 길이는요?" hint="처음엔 15초가 끝까지 보는 사람이 많아요">
            {LENGTHS.map((l) => <Chip key={l} on={length === l} onClick={() => setLength(l)}>{l}초</Chip>)}
          </Ask>
          <Ask q="말투는요?">
            {TONES.map((t) => <Chip key={t.id} on={s.profile.tone === t.id} onClick={() => patch.profile({ tone: t.id })}>{t.label}</Chip>)}
          </Ask>
          <Ask q="영상의 원래 소리는요?">
            <Chip on={sound} onClick={() => setSound(true)}>그대로 넣기</Chip>
            <Chip on={!sound} onClick={() => setSound(false)}>소리 빼기</Chip>
          </Ask>
          <button type="button" disabled={making} onClick={() => void build()} className={`${BTN.primary} mt-4 w-full`}>{making ? `${PHASE_LABEL[phase]}…` : out ? '처음부터 다시 만들기' : '코치가 자동 편집하기'}</button>
          {making && (
            <div className="coach-fade mt-3">
              <div className="h-2.5 overflow-hidden rounded-full bg-soft"><div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${phase === 'frames' ? 8 : phase === 'plan' ? 20 : 20 + progress * 80}%` }} /></div>
              <p className="mt-1.5 text-center text-[12px] text-sub">{phase === 'render' ? `${Math.round(progress * 100)}% · 화면을 켜 둔 채 기다려 주세요 (영상 길이만큼 걸려요)` : PHASE_LABEL[phase]}</p>
              <button type="button" onClick={() => { abort.current?.abort(); setPhase('idle'); }} className="mt-1 w-full text-[13px] font-semibold text-sub">멈추기</button>
            </div>
          )}
          {err && <p className="mt-2 text-[13px] text-bad">{err}</p>}
        </Panel>
      )}

      {/* ③ 결과 */}
      {plan && out && (
        <Panel className="coach-pop">
          <div className="flex items-center justify-between">
            <p className="text-[17px] font-bold">③ 다 만들었어요</p>
            {planSrc && <SourceTag source={planSrc.source} />}
          </div>
          <video src={out.url} controls playsInline className="mx-auto mt-3 aspect-[9/16] w-full max-w-[260px] rounded-[14px] bg-ink" />
          <p className="mt-2 text-center text-[12px] text-sub">{(plan.scenes.reduce((n, x) => n + x.duration, 0) + 2.5).toFixed(0)}초 · 720×1280 · {out.mime.startsWith('video/mp4') ? 'mp4' : 'webm'} · {(out.blob.size / 1024 / 1024).toFixed(1)}MB</p>
          {planSrc?.note && <p className="mt-1 text-center text-[12px] text-sub">{planSrc.note}</p>}

          <details className="mt-3 rounded-[12px] bg-soft p-3">
            <summary className="cursor-pointer text-[14px] font-bold">자막 고치기 ({plan.scenes.length}장면)</summary>
            <SubtitleEditor plan={plan} onChange={setPlan} />
            <button type="button" disabled={making} onClick={() => void build(plan)} className={`${BTN.outline} mt-3 min-h-12 w-full`}>고친 자막으로 다시 만들기</button>
          </details>

          <label className="mt-3 flex flex-col gap-1 text-[13px] font-bold">
            캡션과 해시태그
            <textarea value={caption} onChange={(e) => setCaption(e.target.value.slice(0, 2200))} rows={5} className="rounded-[12px] border-[1.5px] border-line bg-bg p-3 text-[14px] font-normal leading-relaxed" />
          </label>
          <p className="mt-1 text-[12px] text-sub">올리기 좋은 시간: {plan.postTime}</p>
          <div className="mt-3">
            <PublishBox blob={out.blob} kind="reels" caption={caption} filename={`maco-reels.${out.mime.startsWith('video/mp4') ? 'mp4' : 'webm'}`} onDone={record} />
          </div>
          {mounted && contentId && <p className="coach-fade mt-2 text-center text-[13px] font-semibold text-good">✓ 결과 탭 &lsquo;올린 콘텐츠&rsquo;에 기록했어요</p>}
        </Panel>
      )}
    </main>
  );
}

function Ask({ q, hint, children }: { q: string; hint?: string; children: ReactNode }) {
  return (
    <div className="mt-4">
      <p className="text-[15px] font-bold">{q}</p>
      {hint && <p className="text-[12px] text-sub">{hint}</p>}
      <div className="mt-2 flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function SubtitleEditor({ plan, onChange }: { plan: ReelsPlan; onChange: (p: ReelsPlan) => void }) {
  return (
    <div className="mt-3 flex flex-col gap-2">
      <label className="flex flex-col gap-1 text-[12px] font-semibold text-sub">
        첫 장면 큰 문구
        <input value={plan.hook} maxLength={20} onChange={(e) => onChange({ ...plan, hook: e.target.value })} className="min-h-11 rounded-[10px] border-[1.5px] border-line bg-bg px-2.5 text-[15px] font-normal text-ink" />
      </label>
      {plan.scenes.map((sc, i) => (
        <label key={i} className="flex flex-col gap-1 text-[12px] font-semibold text-sub">
          장면 {i + 1} · 클립 {sc.clip + 1} · {sc.duration.toFixed(1)}초
          <input value={sc.subtitle} maxLength={30} onChange={(e) => onChange({ ...plan, scenes: plan.scenes.map((x, j) => (j === i ? { ...x, subtitle: e.target.value } : x)) })} className="min-h-11 rounded-[10px] border-[1.5px] border-line bg-bg px-2.5 text-[15px] font-normal text-ink" />
        </label>
      ))}
      <label className="flex flex-col gap-1 text-[12px] font-semibold text-sub">
        끝 장면 (가게 이름 · 위치)
        <input value={plan.endLine1} maxLength={20} onChange={(e) => onChange({ ...plan, endLine1: e.target.value })} className="min-h-11 rounded-[10px] border-[1.5px] border-line bg-bg px-2.5 text-[15px] font-normal text-ink" />
        <input value={plan.endLine2} maxLength={30} onChange={(e) => onChange({ ...plan, endLine2: e.target.value })} className="min-h-11 rounded-[10px] border-[1.5px] border-line bg-bg px-2.5 text-[15px] font-normal text-ink" />
      </label>
    </div>
  );
}
