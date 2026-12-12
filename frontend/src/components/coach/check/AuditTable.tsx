'use client';

/** 점검: 요약 카드와 판정표 (플레이스·인스타 공용). 칸을 누르면 이유·기준·고치는 곳이 나온다 */
import Link from 'next/link';
import { useState } from 'react';
import { SourceTag } from '@/components/coach/SourceTag';
import { Panel } from '@/components/coach/ui';
import { FIX_GUIDE, STATUS_TEXT, type Row, type Status } from '@/lib/coach/checkRules';

const DOT: Record<Status, string> = { good: 'bg-good text-bg', mid: 'bg-highlight text-deep', bad: 'bg-bad text-bg', unknown: 'bg-off text-ink' };
const MARK: Record<Status, string> = { good: '✓', mid: '!', bad: '✕', unknown: '?' };
const TEXT: Record<Status, string> = { good: 'text-good', mid: 'text-caution', bad: 'text-bad', unknown: 'text-sub' };

export function StatusDot({ status, size = 22 }: { status: Status; size?: number }) {
  return (
    <span aria-hidden className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ${DOT[status]}`} style={{ width: size, height: size, fontSize: size * 0.55 }}>
      {MARK[status]}
    </span>
  );
}

/** 점검 요약: 플레이스 · 인스타 점수 + 이번 달 고칠 3가지 */
export function SummaryCard({ place, insta, top, onPick }: { place: { good: number; total: number; known: number }; insta: { good: number; total: number; known: number }; top: Row[]; onPick: (tab: 'place' | 'insta') => void }) {
  const score = (label: string, v: { good: number; total: number; known: number }, tab: 'place' | 'insta') => (
    <button type="button" onClick={() => onPick(tab)} className="flex-1 rounded-[14px] bg-soft px-3 py-2.5 text-left">
      <span className="block text-[12px] font-bold text-sub">{label}</span>
      <span className="block text-[14px]"><b className="font-display text-[28px] leading-none tabular-nums">{v.known ? v.good : '-'}</b><span className="font-bold text-sub"> / {v.total}</span></span>
      {!v.known && <span className="block text-[11px] text-sub">확인 전</span>}
    </button>
  );
  return (
    <Panel className="coach-rise p-4">
      <div className="flex gap-2">
        {score('플레이스', place, 'place')}
        {score('인스타', insta, 'insta')}
      </div>
      <p className="mt-3 text-[14px] font-bold">이번 달 고칠 3가지</p>
      {top.length === 0 ? (
        <p className="mt-1.5 text-[13px] text-sub">아직 빈칸을 못 찾았어요. 아래에서 캡처를 올리거나 예시로 해 보세요.</p>
      ) : (
        <ol className="mt-1.5 flex flex-col gap-1.5">
          {top.map((r, i) => (
            <li key={r.id} className="flex items-center gap-2.5">
              <span className="w-4 shrink-0 font-display text-[18px] text-accent">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-bold">{r.group.startsWith('ig') ? '인스타 ' : ''}{r.label} <span className={`text-[12px] ${TEXT[r.status]}`}>· {STATUS_TEXT[r.status]}</span></span>
              </span>
              {r.fix && <Link href={`${r.fix.href}${r.fix.kind === 'fix' ? `#${r.id}` : ''}`} className="shrink-0 rounded-full bg-ink px-3 py-1.5 text-[12px] font-bold text-bg">{r.fix.label}</Link>}
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

const GROUPS: Record<Row['group'], { title: string; sub: string; unknown: string }> = {
  basic: { title: '기본 정보', sub: '네이버 검색으로 자동', unknown: '가게를 고르면 판정해요' },
  place: { title: '플레이스 화면', sub: '캡처를 AI가 읽어 자동', unknown: '캡처를 올리면 판정해요' },
  'ig-profile': { title: '프로필', sub: '캡처·연결로 자동', unknown: '캡처를 올리면 판정해요' },
  'ig-activity': { title: '활동', sub: '연결하면 자동', unknown: '캡처하거나 인스타를 연결하면 판정해요' },
};

/** 판정표. 처음엔 빈칸만 보여 주고 [전체 보기]로 펼친다 */
export function AuditTable({ rows, title = '판정표' }: { rows: Row[]; title?: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const gaps = rows.filter((r) => r.status === 'bad' || r.status === 'mid');
  const showAll = all || gaps.length === 0;
  const shown = showAll ? rows : gaps;
  const groups = Array.from(new Set(rows.map((r) => r.group)));
  return (
    <Panel className="coach-rise p-2" as="section">
      <div id="table" className="flex scroll-mt-4 items-center justify-between gap-2 px-3 pt-2.5 pb-1">
        <p className="text-[15px] font-bold">{title} <span className="text-[13px] font-semibold text-sub">{showAll ? `${rows.length}칸` : `빈칸 ${gaps.length}개`}</span></p>
        {gaps.length > 0 && <button type="button" onClick={() => setAll(!all)} className="min-h-9 text-[13px] font-bold text-accent">{all ? '빈칸만' : '전체 보기'}</button>}
      </div>
      {groups.map((g) => {
        const list = shown.filter((r) => r.group === g);
        if (!list.length) return null;
        return (
          <div key={g} className="mt-1">
            {showAll && <p className="flex items-center justify-between px-3 py-1 text-[12px] font-bold text-sub"><span>{GROUPS[g].title}</span><span className="font-normal">{GROUPS[g].sub}</span></p>}
            <ul className="divide-y divide-line">
              {list.map((r) => {
                const on = open === r.id;
                const guide = FIX_GUIDE[r.id];
                return (
                  <li key={r.id}>
                    <button type="button" onClick={() => setOpen(on ? null : r.id)} aria-expanded={on} className="grid w-full grid-cols-[22px_96px_1fr_auto] items-center gap-2 px-3 py-2.5 text-left">
                      <StatusDot status={r.status} size={20} />
                      <span className="text-[14px] font-bold">{r.label}</span>
                      <span className={`min-w-0 truncate text-[13px] ${r.status === 'good' ? 'text-body' : TEXT[r.status]}`}>{r.status === 'unknown' ? '확인 전' : r.value}</span>
                      <SourceTag source={r.source} />
                    </button>
                    {on && (
                      <div className="coach-fade mx-3 mb-3 rounded-[12px] bg-soft p-3 text-[13px] leading-relaxed">
                        <p className="text-body">{r.why}</p>
                        <p className="mt-1.5"><b>기준</b> <span className="text-body">{r.rule}</span> <span className="text-[11px] text-sub">(가정값)</span></p>
                        <p><b>지금</b> <span className="text-body">{r.status === 'unknown' ? GROUPS[r.group].unknown : r.value}</span></p>
                        {guide && r.status !== 'good' && r.status !== 'unknown' && <p className="mt-1.5"><b>고치는 곳</b> <span className="text-body">{guide.where}</span></p>}
                        {r.fix && r.status !== 'good' && r.status !== 'unknown' && (
                          <Link href={`${r.fix.href}${r.fix.kind === 'fix' ? `#${r.id}` : ''}`} className="mt-2 inline-flex min-h-10 items-center rounded-full bg-ink px-4 text-[13px] font-bold text-bg">{r.fix.label} ›</Link>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </Panel>
  );
}
