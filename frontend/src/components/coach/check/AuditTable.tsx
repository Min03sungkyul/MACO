'use client';

/** 점검 ②: 자동 판정표 (손님 여정 5칸 대신 객관적인 항목별 판정). 칸을 누르면 이유·기준·고치는 미션이 나온다 */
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

/** 점수 + 가장 급한 빈칸 3개 */
export function ScoreCard({ rows, good, total, top, capturePending }: { rows: Row[]; good: number; total: number; top: Row[]; capturePending: boolean }) {
  return (
    <Panel className="coach-rise">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[13px] font-bold text-sub">플레이스 판정</p>
          <p className="mt-1 text-[15px]"><b className="font-display text-[40px] leading-none tabular-nums">{good}</b><span className="text-[16px] font-bold text-sub"> / {total}칸 채움</span></p>
        </div>
        <ul className="flex flex-col items-end gap-0.5 text-[12px]">
          {(['bad', 'mid', 'unknown'] as Status[]).map((st) => {
            const n = rows.filter((r) => r.status === st).length;
            return n ? <li key={st} className={`font-semibold ${TEXT[st]}`}>{MARK[st]} {STATUS_TEXT[st]} {n}</li> : null;
          })}
        </ul>
      </div>
      <div className="mt-3 flex h-2.5 gap-0.5 overflow-hidden rounded-full" aria-hidden>
        {rows.map((r) => <span key={r.id} className={`flex-1 ${DOT[r.status].split(' ')[0]}`} />)}
      </div>
      {top.length > 0 && (
        <>
          <p className="mt-4 text-[14px] font-bold">가장 급한 빈칸</p>
          <ol className="mt-2 flex flex-col gap-2">
            {top.map((r, i) => (
              <li key={r.id} className="flex items-center gap-3 rounded-[14px] bg-soft p-3">
                <span className="w-4 shrink-0 font-display text-[20px] text-accent">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-bold">{r.label} <span className={`text-[13px] ${TEXT[r.status]}`}>· {STATUS_TEXT[r.status]}</span></span>
                  <span className="block text-[12px] leading-snug text-sub">{r.value}</span>
                </span>
                {r.fix && <Link href={`${r.fix.href}${r.fix.kind === 'fix' ? `#${r.id}` : ''}`} className="shrink-0 rounded-full bg-ink px-3 py-1.5 text-[12px] font-bold text-bg">{r.fix.label}</Link>}
              </li>
            ))}
          </ol>
        </>
      )}
      {capturePending && <p className="mt-3 text-[13px] leading-relaxed text-body">가격표·영업시간·사진·리뷰·소식 등 10칸은 <a href="#capture" className="font-bold text-accent underline">플레이스 캡처</a>를 올리면 AI가 자동으로 판정해요.</p>}
    </Panel>
  );
}

export function AuditTable({ rows }: { rows: Row[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const groups: { id: Row['group']; title: string; sub: string }[] = [
    { id: 'basic', title: '기본 정보', sub: '네이버 검색 API로 자동' },
    { id: 'place', title: '플레이스 화면', sub: '캡처를 AI가 읽어 자동' },
  ];
  return (
    <Panel className="coach-rise p-2" as="section">
      <div id="table" className="scroll-mt-4 px-3 pt-3 pb-1">
        <p className="text-[17px] font-bold">자동 판정표</p>
        <p className="mt-0.5 text-[12px] text-sub">✓ 있음 · ! 부족 · ✕ 없음 · ? 확인 전 · 칸을 누르면 기준과 고치는 법이 나와요</p>
      </div>
      {groups.map((g) => (
        <div key={g.id} className="mt-2">
          <p className="flex items-center justify-between px-3 py-1.5 text-[12px] font-bold text-sub"><span>{g.title}</span><span className="font-normal">{g.sub}</span></p>
          <ul className="divide-y divide-line">
            {rows.filter((r) => r.group === g.id).map((r) => {
              const on = open === r.id;
              const guide = FIX_GUIDE[r.id];
              return (
                <li key={r.id}>
                  <button type="button" onClick={() => setOpen(on ? null : r.id)} aria-expanded={on} className="grid w-full grid-cols-[24px_88px_1fr_auto] items-center gap-2 px-3 py-3 text-left">
                    <StatusDot status={r.status} />
                    <span className="text-[14px] font-bold">{r.label}</span>
                    <span className={`min-w-0 truncate text-[13px] ${r.status === 'good' ? 'text-body' : TEXT[r.status]}`}>{r.status === 'unknown' ? '확인 전' : r.value}</span>
                    <SourceTag source={r.source} />
                  </button>
                  {on && (
                    <div className="coach-fade mx-3 mb-3 rounded-[12px] bg-soft p-3 text-[13px] leading-relaxed">
                      <p className="text-body">{r.why}</p>
                      <p className="mt-1.5"><b>기준</b> <span className="text-body">{r.rule}</span> <span className="text-[11px] text-sub">(가정값)</span></p>
                      <p><b>지금</b> <span className="text-body">{r.status === 'unknown' ? (r.group === 'place' ? '캡처를 올리면 판정해요' : '가게를 고르면 판정해요') : r.value}</span></p>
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
      ))}
    </Panel>
  );
}
