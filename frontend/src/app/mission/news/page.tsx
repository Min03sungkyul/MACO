'use client';

/**
 * 플레이스 소식 쓰기: 주제만 고르면 AI가 제목·본문을 쓴다.
 * 네이버 스마트플레이스 소식은 공개 API가 없어서, 복사한 뒤 사장님이 스마트플레이스에 붙여 넣는다.
 */
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { SourceNote, SourceTag } from '@/components/coach/SourceTag';
import { BTN, Chip, copyText, Display, Panel } from '@/components/coach/ui';
import { runAiTask } from '@/lib/connect/client';
import type { NewsPlan, Source } from '@/lib/connect/types';
import { TONES, XMAS } from '@/lib/coach/seed';
import { demoToday, saveContent, storeBrief, update, useCoach } from '@/lib/coach/state';

export default function NewsPage() {
  const s = useCoach();
  const router = useRouter();
  const brief = storeBrief(s);
  const month = Number(demoToday(s).slice(5, 7));
  const topics = [month === 12 ? `크리스마스 케이크 사전예약 (${XMAS.deadlineLabel})` : '이번 달 추천 메뉴', `${brief.signature || '대표 메뉴'} 나오는 시간`, '새 메뉴 소개', '휴무·영업시간 안내', '이번 주 행사'];
  const [topic, setTopic] = useState(topics[0]);
  const [custom, setCustom] = useState('');
  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState<NewsPlan | null>(null);
  const [src, setSrc] = useState<{ source: Source; note?: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [contentId, setContentId] = useState<string | null>(null);

  const make = async () => {
    setBusy(true);
    const r = await runAiTask('news-post', { store: brief, topic: custom.trim() || topic, tone: TONES.find((t) => t.id === s.profile.tone)?.label, lastOrder: s.profile.lastOrder, closedDay: s.profile.closedDay });
    setPlan(r.data);
    setSrc({ source: r.source, note: r.note });
    setCopied(false);
    setBusy(false);
    update((st) => ({ ...st, missionDay: st.missionDay ?? demoToday(st) }));
  };

  const text = plan ? `${plan.title}\n\n${plan.text}` : '';
  return (
    <main className="flex flex-col gap-3 pt-4">
      <button type="button" onClick={() => router.push('/mission')} className="-ml-1 flex min-h-8 items-center gap-1 self-start text-[14px] text-sub">‹ 미션</button>
      <header>
        <p className="text-[14px] text-sub">플레이스 소식</p>
        <Display className="mt-1.5 text-[26px]">주제만 고르면<br />소식 글은 <span className="text-accent">코치가</span></Display>
      </header>

      <Panel className="coach-rise">
        <p className="text-[17px] font-bold">무슨 소식을 올릴까요?</p>
        <div className="mt-3 flex flex-wrap gap-1.5">{topics.map((t) => <Chip key={t} on={!custom && topic === t} onClick={() => { setTopic(t); setCustom(''); }}>{t}</Chip>)}</div>
        <input value={custom} onChange={(e) => setCustom(e.target.value.slice(0, 60))} placeholder="직접 쓰기 (예: 내일 오전 임시 휴무)" className="mt-2 min-h-12 w-full rounded-input border border-line bg-bg px-3 text-[15px]" />
        <button type="button" disabled={busy} onClick={() => void make()} className={`${BTN.primary} mt-3 w-full`}>{busy ? '코치가 쓰는 중…' : plan ? '다시 쓰기' : '코치가 쓰기'}</button>
      </Panel>

      {plan && (
        <Panel className="coach-pop">
          <div className="flex items-center justify-between">
            <p className="text-[17px] font-bold">소식 글</p>
            {src && <SourceTag source={src.source} />}
          </div>
          <input value={plan.title} maxLength={30} onChange={(e) => setPlan({ ...plan, title: e.target.value })} className="mt-3 min-h-12 w-full rounded-input border border-line bg-bg px-3 text-[16px] font-bold" />
          <textarea value={plan.text} rows={6} onChange={(e) => setPlan({ ...plan, text: e.target.value.slice(0, 1000) })} className="mt-2 w-full rounded-input border border-line bg-bg p-3 text-[15px] leading-relaxed" />
          <SourceNote source={src?.source} note={src?.note} />
          <ol className="mt-3 flex flex-col gap-1.5 rounded-input bg-soft p-3 text-[13px] leading-relaxed text-body">
            <li><b className="text-ink">1.</b> [글 복사]를 눌러요.</li>
            <li><b className="text-ink">2.</b> 스마트플레이스 → 소식 → 새 소식에 붙여 넣고, 사진 1장을 골라 올려요.</li>
            <li><b className="text-ink">3.</b> 올렸으면 [올렸어요]를 눌러 기록해요.</li>
          </ol>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={async () => { if (await copyText(text)) { setCopied(true); setContentId(saveContent(contentId, { kind: 'news', title: plan.title, how: 'copied', caption: text })); } }} className={BTN.dark}>{copied ? '✓ 복사했어요' : '글 복사'}</button>
            <a href="https://new.smartplace.naver.com/" target="_blank" rel="noreferrer" className={BTN.outline}>스마트플레이스 ↗</a>
          </div>
          <button type="button" onClick={() => setContentId(saveContent(contentId, { kind: 'news', title: plan.title, how: 'shared', caption: text }))} className={`${BTN.primary} mt-2 w-full`}>올렸어요</button>
          {contentId && <p className="coach-fade mt-2 text-center text-[13px] font-semibold text-good">✓ 결과 탭에 기록했어요. 점검 탭에서 캡처를 다시 올리면 &lsquo;최근 소식&rsquo; 칸이 바뀌어요</p>}
          <p className="mt-2 text-center text-micro text-sub">네이버 플레이스 소식은 공개 API가 없어 앱이 대신 올릴 수 없어요.</p>
        </Panel>
      )}
    </main>
  );
}
