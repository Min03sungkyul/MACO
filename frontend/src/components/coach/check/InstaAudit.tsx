'use client';

/**
 * 점검 · 인스타: 우리 가게 인스타 프로필을 10칸으로 판정한다.
 * 읽는 곳: ① 인스타 연결(API: 소개 글·링크·최근 게시물로 활동 칸 자동) ② 프로필 캡처를 AI가 읽기(read-insta)
 * ③ 안양 카페(시연 가게)는 준비된 프로필 값. 실제 가게에 AI가 연결되지 않았으면 지어낸 값을 넣지 않고 안내만 한다.
 * 크롤링하지 않는다. 사장님 계정의 API 또는 사장님이 직접 캡처한 화면만 읽는다.
 */
import { useRef, useState } from 'react';
import { SourceTag } from '@/components/coach/SourceTag';
import { BTN, Panel } from '@/components/coach/ui';
import { instaMe, instaMedia, runAiTask } from '@/lib/connect/client';
import { EXAMPLE_INSTA, EXAMPLE_INSTA_READ } from '@/lib/connect/examples';
import { shrinkImage } from '@/lib/connect/media';
import type { InstaRead, Source } from '@/lib/connect/types';
import { instaFromApi } from '@/lib/coach/checkRules';
import { dateLabel, demoToday, isDemoStore, setMetric, storeBrief, update, useCoach, weekStart } from '@/lib/coach/state';

export function InstaAudit() {
  const s = useCoach();
  const demo = isDemoStore(s);
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<'' | 'api' | 'capture'>('');
  const [note, setNote] = useState('');

  const save = (read: InstaRead, source: Source) =>
    update((st) => ({ ...st, insta: { read, source, day: demoToday(st) }, checkDay: st.checkDay ?? demoToday(st), check: { ...st.check, seen: true } }));

  const fromApi = async () => {
    setBusy('api');
    setNote('');
    const [me, media] = await Promise.all([instaMe(), instaMedia()]);
    if (me.source === 'api') {
      save(instaFromApi(me.data, media.source === 'api' ? media.data : [], s.insta?.read, storeBrief(s).signature, Date.now()), 'api');
      if (me.data.followers > 0) setMetric(weekStart(demoToday(s)), 'followers', me.data.followers, 'api');
      setNote(media.source === 'api' ? `최근 게시물 ${media.data.length}개를 읽었어요. 하이라이트·격자는 캡처로 확인해요.` : '프로필만 읽었어요. 게시물은 다시 시도해 주세요.');
    } else {
      setNote(`${me.note ?? '인스타가 연결되지 않았어요'} · 설정 탭에서 연결하거나 프로필 캡처를 올려 주세요.`);
    }
    setBusy('');
  };

  const onFiles = async (list: FileList | null) => {
    const files = Array.from(list ?? []).filter((f) => f.type.startsWith('image/')).slice(0, 3);
    if (file.current) file.current.value = '';
    if (!files.length) return;
    setBusy('capture');
    setNote('');
    try {
      const imgs = await Promise.all(files.map((f) => shrinkImage(f, 1280, 0.8)));
      const r = await runAiTask('read-insta', { store: storeBrief(s) }, imgs);
      if (r.source !== 'example') {
        save(r.data, 'capture');
        setNote(`AI가 캡처 ${imgs.length}장을 읽었어요.`);
      } else if (demo) {
        save(r.data, 'example');
        setNote(`${storeBrief(s).name} 프로필 화면을 읽었어요.`);
      } else {
        setNote('AI 읽기가 아직 연결되지 않았어요. 설정 탭에서 AI나 인스타그램을 연결해 주세요.');
      }
    } catch (e) {
      setNote(e instanceof Error ? e.message : '사진을 읽지 못했어요');
    } finally {
      setBusy('');
    }
  };

  const ig = s.insta;
  return (
    <Panel className="coach-rise p-4" as="section">
      <div id="insta" className="scroll-mt-4" />
      <input ref={file} type="file" accept="image/*" multiple className="sr-only" aria-label="인스타 프로필 캡처 고르기" onChange={(e) => void onFiles(e.target.files)} />
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[15px] font-bold">인스타 프로필 점검</p>
          <p className="mt-0.5 text-[12px] text-sub">
            {ig ? `${dateLabel(ig.day)}에 읽음${ig.read.followers >= 0 ? ` · 팔로워 ${ig.read.followers.toLocaleString()}` : ''}` : '내 프로필 화면(게시물 격자까지)을 캡처해 올리거나, 인스타를 연결해 불러와요.'}
          </p>
        </div>
        {ig && <SourceTag source={ig.source} />}
      </div>
      <div className={`mt-3 grid gap-1.5 ${demo ? 'grid-cols-3' : 'grid-cols-2'}`}>
        <button type="button" disabled={!!busy} onClick={() => file.current?.click()} className={`${ig ? BTN.outline : BTN.primary} min-h-12 px-1 text-[14px]`}>{busy === 'capture' ? '읽는 중…' : '캡처 올리기'}</button>
        <button type="button" disabled={!!busy} onClick={() => void fromApi()} className={`${BTN.outline} min-h-12 px-1 text-[14px]`}>{busy === 'api' ? '불러오는 중…' : '인스타에서'}</button>
        {demo && <button type="button" disabled={!!busy} onClick={() => { save(EXAMPLE_INSTA_READ, 'example'); setNote(`@${EXAMPLE_INSTA.username} 프로필 화면을 읽었어요.`); }} className={`${BTN.outline} min-h-12 px-1 text-[14px]`}>안양 카페</button>}
      </div>
      {note && <p className="mt-2 text-[12px] text-sub">{note}</p>}
    </Panel>
  );
}
