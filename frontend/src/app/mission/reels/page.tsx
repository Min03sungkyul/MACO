'use client';

/**
 * 인스타 릴스 자동 편집 (미션 탭, 2026-12-12 2차).
 * ① 촬영 가이드: 이번 주 플랜의 장면 목록대로 [찍기] (폰에서는 카메라가 바로 열림). 찍어 둔 영상·장면 사진도 된다.
 * ② 코치 설정 한 줄 (맡기는 정도에 따라 접힘): 맡기기 = 코치가 다 정함, 고르기 = 첫 문구 3안 중 고름, 직접 = 사장님이 쓰고 코치가 첨삭
 * ③ 결과: 영상 → 코치 해설(왜 이렇게 + 다음엔 직접 해 볼 것) → 캡션(접기) → 올리기
 */
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { trendKeywords } from '@/components/coach/check/TrendCard';
import { PublishBox } from '@/components/coach/PublishBox';
import { exampleClips, renderReel, sanitizePlan, type Clip, type RenderResult } from '@/components/coach/reels/render';
import { SourceNote, SourceTag } from '@/components/coach/SourceTag';
import { BTN, Chip, Display, Panel, Segmented, StepDots } from '@/components/coach/ui';
import { runAiTask } from '@/lib/connect/client';
import { shrinkImage, videoFrames } from '@/lib/connect/media';
import type { ReelsPlan, Shot, Source } from '@/lib/connect/types';
import { planNow } from '@/lib/coach/plan';
import { hookFor, SHOTS, TOPICS } from '@/lib/coach/planRules';
import { TONES } from '@/lib/coach/seed';
import { demoToday, isDemoStore, LEVELS, patch, saveContent, storeBrief, update, useCoach, useMounted, type Level } from '@/lib/coach/state';

const LENGTHS = [15, 30, 60];
const MAX_CLIPS = 6;

type Phase = 'idle' | 'frames' | 'plan' | 'choose' | 'render' | 'done';
const PHASE_LABEL: Record<Phase, string> = { idle: '', frames: '영상에서 장면 고르는 중', plan: '코치가 자막·캡션 쓰는 중', choose: '첫 문구를 골라 주세요', render: '영상 만드는 중', done: '다 만들었어요' };

async function toClip(f: File): Promise<Clip | null> {
  const url = URL.createObjectURL(f);
  if (f.type.startsWith('video/')) {
    try {
      const { duration, frames } = await videoFrames(f, 1, 240);
      return { kind: 'video', url, name: f.name, duration: Math.max(1, duration), thumb: `data:image/jpeg;base64,${frames[0]}` };
    } catch (e) {
      URL.revokeObjectURL(url);
      throw e;
    }
  }
  if (f.type.startsWith('image/')) return { kind: 'image', url, name: f.name, duration: 5, thumb: url };
  URL.revokeObjectURL(url);
  return null;
}

export default function ReelsPage() {
  const s = useCoach();
  const mounted = useMounted();
  const router = useRouter();
  const brief = storeBrief(s);
  const level: Level = s.profile.level ?? 'auto';
  const planItem = useMemo(() => {
    const items = planNow(s).items;
    return items.find((i) => i.id === s.pickedId && i.kind === 'reels') ?? items.find((i) => i.kind === 'reels');
  }, [s]);
  const camRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const slotTarget = useRef(0);
  const [slots, setSlots] = useState<(Clip | null)[]>([]);
  const [extra, setExtra] = useState<Clip[]>([]);
  const [loadErr, setLoadErr] = useState('');
  const kwChoices = useMemo(() => {
    const month = Number(demoToday(s).slice(5, 7));
    return Array.from(new Set([brief.signature, ...trendKeywords(brief.address, brief.category, brief.signature, month)].filter(Boolean))).slice(0, 4);
  }, [s, brief.signature, brief.address, brief.category]);
  const [keyword, setKeyword] = useState('');
  const [topicPick, setTopicPick] = useState<string | null>(null);
  const [length, setLength] = useState(15);
  const [sound, setSound] = useState(true);
  const [showSet, setShowSet] = useState<boolean | null>(null);
  const [myHook, setMyHook] = useState('');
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
  const topic = topicPick ?? planItem?.topic ?? TOPICS[0];
  const shots: Shot[] = planItem && planItem.topic === topic && planItem.shots.length ? planItem.shots : SHOTS[topic] ?? SHOTS[TOPICS[0]];
  const clips = [...slots.filter((c): c is Clip => !!c), ...extra].slice(0, MAX_CLIPS);
  const settingsOpen = showSet ?? level !== 'auto';
  const toneLabel = TONES.find((t) => t.id === s.profile.tone)?.label ?? TONES[0].label;

  useEffect(() => () => abort.current?.abort(), []);

  const shoot = (i: number) => {
    slotTarget.current = i;
    camRef.current?.click();
  };

  const onShot = async (list: FileList | null) => {
    setLoadErr('');
    const f = list?.[0];
    if (camRef.current) camRef.current.value = '';
    if (!f) return;
    try {
      const c = await toClip(f);
      if (!c) return;
      setSlots((cur) => {
        const next = [...cur];
        while (next.length < shots.length) next.push(null);
        next[slotTarget.current] = c;
        return next;
      });
    } catch (e) {
      setLoadErr(e instanceof Error ? e.message : '열 수 없는 파일이에요');
    }
  };

  /** 찍어 둔 영상: 빈 장면 칸부터 채우고 남으면 뒤에 붙인다 */
  const addFiles = async (list: FileList | null) => {
    setLoadErr('');
    const files = Array.from(list ?? []).slice(0, MAX_CLIPS - clips.length);
    if (fileRef.current) fileRef.current.value = '';
    const got: Clip[] = [];
    for (const f of files) {
      try {
        const c = await toClip(f);
        if (c) got.push(c);
      } catch (e) {
        setLoadErr(e instanceof Error ? e.message : '열 수 없는 파일이 있어요');
      }
    }
    fill(got);
  };

  const fill = (got: Clip[]) => {
    const next = [...slots];
    while (next.length < shots.length) next.push(null);
    const rest: Clip[] = [];
    for (const c of got) {
      const i = next.findIndex((x) => !x);
      if (i >= 0) next[i] = c;
      else rest.push(c);
    }
    setSlots(next);
    setExtra((e) => [...e, ...rest].slice(0, Math.max(0, MAX_CLIPS - shots.length)));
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
        const named = slots.filter((c): c is Clip => !!c).map((c) => shots[slots.indexOf(c)]?.name ?? '');
        for (let i = 0; i < clips.length; i++) {
          const c = clips[i];
          const shotName = named[i] ? `, 장면 "${named[i]}"` : '';
          if (c.kind === 'video') {
            const res = await fetch(c.url);
            const { frames, times } = await videoFrames(await res.blob(), clips.length > 3 ? 1 : 2, 512);
            frames.forEach((f, j) => { images.push(f); labels.push(`[클립 ${i}${shotName}, ${times[j]}초 / 길이 ${c.duration.toFixed(1)}초, 영상]`); });
          } else {
            const res = await fetch(c.url);
            images.push(await shrinkImage(await res.blob(), 512, 0.75));
            labels.push(`[클립 ${i}${shotName}, 사진 (${c.duration}초까지 보여 줄 수 있음)]`);
          }
        }
        setPhase('plan');
        const hook = level === 'self' ? myHook.trim() : '';
        const r = await runAiTask('reels-plan', {
          store: brief, keyword: kw, topic, length, tone: toneLabel, hook,
          shots: named.filter(Boolean),
          clips: clips.map((c, i) => ({ index: i, duration: Number(c.duration.toFixed(1)), kind: c.kind })),
          frameLabels: labels,
        }, images.slice(0, 10));
        p = sanitizePlan(r.data, clips, length);
        if (hook) p = { ...p, hook: hook.slice(0, 16) };
        setPlanSrc({ source: r.source, note: r.note });
        setCaption(`${p.caption}\n\n${p.hashtags.join(' ')}`);
        if (level === 'pick') {
          setPlan(p);
          setPhase('choose');
          return;
        }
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
    const id = saveContent(contentId, { kind: 'reels', title: plan?.title || `${kw} 릴스`, how, link, mediaId, caption, planId: planItem?.id, topic, length, hook: plan?.hook });
    setContentId(id);
  };

  const step = !clips.length ? 0 : phase === 'idle' ? 1 : phase === 'done' ? 3 : 2;
  const making = phase !== 'idle' && phase !== 'done' && phase !== 'choose';
  const filled = slots.filter(Boolean).length;

  return (
    <main className="flex flex-col gap-3 pt-4">
      <button type="button" onClick={() => router.push('/mission')} className="-ml-1 flex min-h-8 items-center gap-1 self-start text-[14px] text-sub">‹ 미션</button>
      <header>
        <div className="flex items-center justify-between">
          <p className="text-[14px] text-sub">릴스 · {topic}</p>
          <StepDots total={4} at={step} />
        </div>
        <Display className="mt-1.5 text-[26px]">장면 {shots.length}개만 찍으면<br />나머지는 코치가</Display>
      </header>

      {/* ① 촬영 가이드 */}
      <Panel className="coach-rise p-4">
        <div className="flex items-center justify-between">
          <p className="text-[16px] font-bold">① 이 순서로 찍어요</p>
          <span className="text-[12px] text-sub">{filled}/{shots.length} · 장면당 {shots[0]?.sec ?? 3}초 안팎</span>
        </div>
        <input ref={camRef} type="file" accept="video/*,image/*" capture="environment" className="sr-only" aria-label="장면 찍기" onChange={(e) => void onShot(e.target.files)} />
        <input ref={fileRef} type="file" accept="video/*,image/*" multiple className="sr-only" aria-label="찍어 둔 영상 넣기" onChange={(e) => void addFiles(e.target.files)} />
        <ol className="mt-2 flex flex-col">
          {shots.map((sh, i) => {
            const c = slots[i];
            return (
              <li key={sh.name} className="flex items-center gap-3 border-b border-line py-2 last:border-0">
                {c ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.thumb} alt={`${sh.name} 장면`} className="h-12 w-[34px] shrink-0 rounded-[6px] bg-soft object-cover" />
                ) : (
                  <span className="flex h-12 w-[34px] shrink-0 items-center justify-center rounded-[6px] bg-soft font-display text-[16px] text-sub">{i + 1}</span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-bold">{sh.name} <span className="text-[12px] font-normal text-sub">{sh.sec}초</span></span>
                  <span className="block truncate text-[12px] text-sub">{sh.tip}</span>
                </span>
                <button type="button" disabled={making} onClick={() => shoot(i)} className={`min-h-10 shrink-0 rounded-full px-3.5 text-[13px] font-bold ${c ? 'border-[1.5px] border-off text-ink' : 'bg-ink text-bg'}`}>{c ? '다시' : '찍기'}</button>
              </li>
            );
          })}
        </ol>
        {extra.length > 0 && <p className="mt-1 text-[12px] text-sub">+ 찍어 둔 영상 {extra.length}개도 같이 써요 <button type="button" className="font-bold text-ink underline" onClick={() => setExtra([])}>빼기</button></p>}
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" disabled={making || clips.length >= MAX_CLIPS} onClick={() => fileRef.current?.click()} className={`${BTN.outline} min-h-12 px-2 text-[14px]`}>앨범에서 넣기</button>
          <button type="button" disabled={making} onClick={async () => { setSlots([]); setExtra([]); fill(await exampleClips()); }} className={`${BTN.outline} min-h-12 px-2 text-[14px]`}>{isDemoStore(s) ? '안양 카페 사진' : '연습용 사진'}</button>
        </div>
        {loadErr && <p className="mt-2 text-[13px] text-bad">{loadErr}</p>}
      </Panel>

      {/* ② 코치 설정 */}
      {clips.length > 0 && (
        <Panel className="coach-rise p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[16px] font-bold">② 코치 설정</p>
              {!settingsOpen && <p className="mt-0.5 text-[13px] text-body">{kw} · {topic} · {length}초 · {toneLabel} · 소리 {sound ? '켬' : '끔'}</p>}
            </div>
            <button type="button" onClick={() => setShowSet(!settingsOpen)} className={`${BTN.pill} shrink-0 whitespace-nowrap`}>{settingsOpen ? '접기' : '바꾸기'}</button>
          </div>
          {settingsOpen && (
            <div className="coach-fade">
              <Ask q="코치에게 얼마나 맡길까요?">
                <div className="w-full"><Segmented items={LEVELS.map((l) => ({ id: l.id, label: l.label }))} value={level} onChange={(v) => patch.profile({ level: v })} /></div>
                <p className="w-full text-[12px] text-sub">{LEVELS.find((l) => l.id === level)?.sub}</p>
              </Ask>
              <Ask q="키워드" hint="손님이 검색하는 말이에요">
                {kwChoices.map((k) => <Chip key={k} on={kw === k} onClick={() => setKeyword(k)}>{k}</Chip>)}
              </Ask>
              <Ask q="주제">
                {TOPICS.map((t) => <Chip key={t} on={topic === t} onClick={() => setTopicPick(t)}>{t}</Chip>)}
              </Ask>
              <Ask q="길이" hint="처음엔 15초가 끝까지 보는 사람이 많아요">
                {LENGTHS.map((l) => <Chip key={l} on={length === l} onClick={() => setLength(l)}>{l}초</Chip>)}
              </Ask>
              <Ask q="말투">
                {TONES.map((t) => <Chip key={t.id} on={s.profile.tone === t.id} onClick={() => patch.profile({ tone: t.id })}>{t.label}</Chip>)}
              </Ask>
              <Ask q="원래 소리">
                <Chip on={sound} onClick={() => setSound(true)}>그대로</Chip>
                <Chip on={!sound} onClick={() => setSound(false)}>빼기</Chip>
              </Ask>
            </div>
          )}
          {level === 'self' && (
            <div className="coach-fade mt-4">
              <label className="flex flex-col gap-1 text-[15px] font-bold" htmlFor="my-hook">첫 문구 (직접 써 보기)</label>
              <input id="my-hook" value={myHook} onChange={(e) => setMyHook(e.target.value.slice(0, 20))} placeholder={`예: ${hookFor(topic, kw)}`} className="mt-1 min-h-12 w-full rounded-[12px] border-[1.5px] border-line bg-bg px-3 text-[15px]" />
              <CoachCheck items={hookChecks(myHook, kw)} />
            </div>
          )}
          <button type="button" disabled={making || (level === 'self' && !myHook.trim())} onClick={() => void build()} className={`${BTN.primary} mt-4 w-full`}>
            {making ? `${PHASE_LABEL[phase]}…` : out ? '처음부터 다시 만들기' : level === 'self' && !myHook.trim() ? '첫 문구를 써 주세요' : '코치가 자동 편집하기'}
          </button>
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

      {/* 고르기: 첫 문구 3안 */}
      {phase === 'choose' && plan && (
        <Panel className="coach-pop p-4">
          <p className="text-[16px] font-bold">첫 문구를 골라 주세요</p>
          <p className="mt-0.5 text-[12px] text-sub">첫 2초에 크게 나와요. 손이 멈출 말을 고르세요.</p>
          <div className="mt-3 flex flex-col gap-2">
            {Array.from(new Set([plan.hook, ...plan.hooks].filter(Boolean))).slice(0, 4).map((h) => (
              <button key={h} type="button" onClick={() => void build({ ...plan, hook: h.slice(0, 16) })} className="min-h-12 rounded-[12px] border-[1.5px] border-line bg-bg px-3 text-left text-[16px] font-bold active:border-accent">“{h}”</button>
            ))}
          </div>
        </Panel>
      )}

      {/* ③ 결과 */}
      {plan && out && (
        <Panel className="coach-pop p-4">
          <div className="flex items-center justify-between">
            <p className="text-[16px] font-bold">③ 다 만들었어요</p>
            {planSrc && <SourceTag source={planSrc.source} />}
          </div>
          <video src={out.url} controls playsInline className="mx-auto mt-3 aspect-[9/16] w-full max-w-[240px] rounded-[14px] bg-ink" />
          <p className="mt-2 text-center text-[12px] text-sub">{(plan.scenes.reduce((n, x) => n + x.duration, 0) + 2.5).toFixed(0)}초 · 720×1280 · {out.mime.startsWith('video/mp4') ? 'mp4' : 'webm'} · {(out.blob.size / 1024 / 1024).toFixed(1)}MB</p>
          <SourceNote source={planSrc?.source} note={planSrc?.note} className="mt-1 text-center text-[12px] text-sub" />

          <div className="mt-3 rounded-[14px] bg-accent-soft p-3.5" data-testid="coach-notes">
            <p className="text-[13px] font-bold text-accent">코치 해설 · 왜 이렇게 만들었나요</p>
            <ol className="mt-1.5 flex flex-col gap-1 text-[13px] leading-snug text-body">
              {plan.why.slice(0, 3).map((w, i) => <li key={i}>{i + 1}. {w}</li>)}
            </ol>
            {plan.tryNext && <p className="mt-2 text-[13px] font-semibold">다음엔 직접: {plan.tryNext}</p>}
          </div>

          <details className="mt-3 rounded-[12px] bg-soft p-3" open={level === 'self'}>
            <summary className="cursor-pointer text-[14px] font-bold">캡션·해시태그 {level === 'self' ? '고치기' : '보기'}</summary>
            <textarea aria-label="캡션과 해시태그" value={caption} onChange={(e) => setCaption(e.target.value.slice(0, 2200))} rows={5} className="mt-2 w-full rounded-[12px] border-[1.5px] border-line bg-bg p-3 text-[14px] leading-relaxed" />
            {level === 'self' && <CoachCheck items={captionChecks(caption, kw, brief.near)} />}
            <p className="mt-1 text-[12px] text-sub">올리기 좋은 시간: {plan.postTime}</p>
          </details>
          <details className="mt-2 rounded-[12px] bg-soft p-3">
            <summary className="cursor-pointer text-[14px] font-bold">자막 고치기 ({plan.scenes.length}장면)</summary>
            <SubtitleEditor plan={plan} onChange={setPlan} />
            <button type="button" disabled={making} onClick={() => void build(plan)} className={`${BTN.outline} mt-3 min-h-12 w-full`}>고친 자막으로 다시 만들기</button>
          </details>
          <div className="mt-3">
            <PublishBox blob={out.blob} kind="reels" caption={caption} filename={`maco-reels.${out.mime.startsWith('video/mp4') ? 'mp4' : 'webm'}`} onDone={record} />
          </div>
          {mounted && contentId && <p className="coach-fade mt-2 text-center text-[13px] font-semibold text-good">✓ 이번 주 플랜과 결과 탭에 기록했어요</p>}
        </Panel>
      )}
    </main>
  );
}

// ───────── 직접 모드: 코치 첨삭 ─────────

type Check = { ok: boolean; text: string };

function hookChecks(h: string, kw: string): Check[] {
  const t = h.trim();
  return [
    { ok: t.length > 0 && t.length <= 14, text: `14자 이내 (지금 ${t.length}자)` },
    { ok: !!t && (t.includes(kw.slice(0, 2)) || /나왔|지금|오늘|이번|딱|만/.test(t)), text: '메뉴 이름이나 "지금·오늘·딱"처럼 손이 멈추는 말' },
    { ok: !!t && !/최고|1위|무조건|대박/.test(t), text: '"최고·1위" 같은 과장은 빼기' },
  ];
}

function captionChecks(c: string, kw: string, near: string): Check[] {
  const first = c.split('\n')[0] ?? '';
  const tags = (c.match(/#[^\s#]+/g) ?? []).length;
  const area = near.split(' ')[0] ?? '';
  return [
    { ok: !!kw && first.includes(kw.slice(0, 2)), text: `첫 줄에 키워드 "${kw}"` },
    { ok: (!!area && c.includes(area)) || /역|동|출구|m\b/.test(c), text: '위치 한 줄 (동네·역·출구)' },
    { ok: /들러|예약|방문|오세요|주문|포장/.test(c), text: '손님이 할 일 (들러 주세요·예약)' },
    { ok: tags >= 5 && tags <= 8, text: `해시태그 5~8개 (지금 ${tags}개)` },
  ];
}

function CoachCheck({ items }: { items: Check[] }) {
  const ok = items.filter((i) => i.ok).length;
  return (
    <div className="mt-2 rounded-[12px] bg-bg p-3" data-testid="coach-check">
      <p className="text-[12px] font-bold text-accent">코치 첨삭 {ok}/{items.length}</p>
      <ul className="mt-1 flex flex-col gap-0.5 text-[13px]">
        {items.map((i) => <li key={i.text} className={i.ok ? 'text-good' : 'text-body'}>{i.ok ? '✓' : '○'} {i.text}</li>)}
      </ul>
    </div>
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
