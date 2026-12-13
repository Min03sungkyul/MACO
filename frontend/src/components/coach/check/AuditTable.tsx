'use client';

/** 점검: 요약 카드와 판정표 (플레이스·인스타 공용). 칸을 누르면 이유·기준·고치는 곳이 나온다 */
import Link from 'next/link';
import { useState } from 'react';
import { Icon } from '@/components/coach/glyphs';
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
/** 이번 달 고칠 3가지 (점수 카드 아래). 누르면 고치는 화면으로 간다 */
export function SummaryCard({ top }: { top: Row[] }) {
  return (
    <Panel className="coach-rise p-4">
      <p className="text-[16px] font-bold">이번 달 고칠 3가지</p>
      {top.length === 0 ? (
        <p className="mt-1.5 text-[13px] text-sub">아직 빈칸을 못 찾았어요. 아래에서 플레이스 캡처를 올려 주세요.</p>
      ) : (
        <ol className="mt-2 flex flex-col">
          {top.map((r, i) => (
            <li key={r.id} className="flex items-center gap-3 border-b border-line py-2.5 last:border-0">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent font-display text-[15px] text-bg">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-bold">{r.group.startsWith('ig') ? '인스타 ' : ''}{r.label}</span>
                <span className={`block text-[12px] font-semibold ${TEXT[r.status]}`}>{STATUS_TEXT[r.status]}</span>
              </span>
              {r.fix && <Link href={`${r.fix.href}${r.fix.kind === 'fix' ? `#${r.id}` : ''}`} className="shrink-0 whitespace-nowrap rounded-full bg-ink px-3 py-2 text-[13px] font-bold text-bg">{r.fix.label}</Link>}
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
  // 고친 칸은 ✓로 바뀌어도 빈칸 목록 제자리에 남겨 둔다 (사라지면 "어디 갔지?" 하고 헷갈린다)
  const done = rows.filter((r) => r.fixed);
  const showAll = all || gaps.length + done.length === 0;
  const shown = showAll ? rows : rows.filter((r) => r.fixed || r.status === 'bad' || r.status === 'mid');
  const groups = Array.from(new Set(rows.map((r) => r.group)));
  return (
    <Panel className="coach-rise p-2" as="section">
      <div id="table" className="flex scroll-mt-4 items-center justify-between gap-2 px-3 pt-2.5 pb-1">
        <p className="text-[15px] font-bold">{title} <span className="text-[13px] font-semibold text-sub">{showAll ? `${rows.length}칸` : `빈칸 ${gaps.length}개${done.length ? ` · 고친 칸 ${done.length}개` : ''}`}</span></p>
        {gaps.length + done.length > 0 &&<button type="button" onClick={() => setAll(!all)} className="min-h-9 text-[13px] font-bold text-accent">{all ? '빈칸만' : '전체 보기'}</button>}
      </div>
      <p className="px-3 pb-1 text-[12px] text-sub">칸을 누르면 이유·기준·고치는 곳이 나와요.</p>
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
                    <button type="button" onClick={() => setOpen(on ? null : r.id)} aria-expanded={on} className="grid w-full grid-cols-[22px_96px_1fr_auto_16px] items-center gap-2 px-3 py-2.5 text-left">
                      <StatusDot status={r.status} size={20} />
                      <span className="text-[14px] font-bold">{r.label}</span>
                      <span className={`min-w-0 truncate text-[13px] ${r.status === 'good' ? 'text-body' : TEXT[r.status]}`}>{r.status === 'unknown' ? '확인 전' : r.value}</span>
                      <SourceTag source={r.source} />
                      {/* 누르면 이유·기준·고치는 곳이 열린다는 표시 */}
                      <Icon name="chevron" className={`size-4 text-sub transition ${on ? 'rotate-90' : ''}`} />
                    </button>
                    {on && (
                      <div className="coach-fade mx-3 mb-3 rounded-input bg-soft p-3 text-[13px] leading-relaxed">
                        <p className="text-body">{r.why}</p>
                        <p className="mt-1.5"><b>기준</b> <span className="text-body">{r.rule}</span> <span className="text-micro text-sub">(가정값)</span></p>
                        <p><b>지금</b> <span className="text-body">{r.status === 'unknown' ? GROUPS[r.group].unknown : r.value}</span></p>
                        {r.fixed && <p className="mt-1.5 text-sub">고친 화면을 다시 캡처해 올리면 그 값으로 다시 판정해요.</p>}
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
