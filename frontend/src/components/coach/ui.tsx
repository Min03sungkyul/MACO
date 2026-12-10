'use client';

/**
 * 코치 앱 공통 부품 (탭 전용으로 먼저 만들고 주승준에게 공통화를 요청한다).
 * 색은 토큰만 쓴다. 한 화면에 accent 버튼은 한 곳만.
 */
import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import QRCode from 'qrcode';
import { GLOSSARY, STUCK } from '@/lib/coach/content';
import type { Signal } from '@/lib/coach/seed';

// ───────── 카드 ─────────

type PanelTone = 'plain' | 'accent' | 'warm' | 'deep' | 'soft';
const PANEL: Record<PanelTone, string> = {
  plain: 'bg-bg',
  accent: 'bg-accent text-bg',
  warm: 'bg-warm',
  deep: 'bg-deep text-bg',
  soft: 'bg-soft',
};

export function Panel({ children, tone = 'plain', className = '', as: Tag = 'section' }: { children: ReactNode; tone?: PanelTone; className?: string; as?: 'section' | 'div' | 'li' | 'article' }) {
  return <Tag className={`rounded-card p-5 shadow-[0_1px_3px_rgb(0_0_0/0.05)] ${PANEL[tone]} ${className}`}>{children}</Tag>;
}

/** 아직 재지 않은 숫자 표시 (기획서: 화면과 영상 모두 "예시"로 표시) */
export function Ex({ label = '예시' }: { label?: string }) {
  return <span className="ml-1 inline-flex shrink-0 items-center rounded-[6px] border border-line bg-bg px-1.5 align-middle text-[10px] leading-[16px] font-semibold text-sub">{label}</span>;
}

export function Eyebrow({ children, tone = 'sub' }: { children: ReactNode; tone?: 'sub' | 'accent' | 'achieve' | 'onDark' }) {
  const c = { sub: 'text-sub', accent: 'text-accent', achieve: 'text-achieve-text', onDark: 'text-deep-sub' }[tone];
  return <p className={`text-xs font-bold tracking-wide ${c}`}>{children}</p>;
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mt-2 flex items-end justify-between px-1">
      <h2 className="text-[15px] font-bold text-ink">{children}</h2>
      {right}
    </div>
  );
}

export function Chip({ on, children, onClick }: { on?: boolean; children: ReactNode; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={`min-h-11 rounded-full border px-4 text-[15px] transition active:scale-[.97] ${on ? 'border-accent bg-accent-soft font-semibold text-accent' : 'border-line bg-bg text-body'}`}>
      {children}
    </button>
  );
}

export function SignalDot({ signal, size = 12 }: { signal: Signal; size?: number }) {
  const c = { good: 'bg-good', mid: 'bg-caution', bad: 'bg-bad' }[signal];
  return <span aria-hidden className={`inline-block shrink-0 rounded-full ${c}`} style={{ width: size, height: size }} />;
}
export const SIGNAL_TEXT: Record<Signal, string> = { good: '좋아요', mid: '보통', bad: '비어 있어요' };

export function Segmented<T extends string>({ items, value, onChange }: { items: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="flex rounded-[12px] bg-soft p-1">
      {items.map((it) => (
        <button key={it.id} type="button" role="tab" aria-selected={value === it.id} onClick={() => onChange(it.id)}
          className={`min-h-10 flex-1 rounded-[9px] px-2 text-[13px] transition ${value === it.id ? 'bg-bg font-bold text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08)]' : 'text-sub'}`}>
          {it.label}
        </button>
      ))}
    </div>
  );
}

// ───────── 아래에서 올라오는 창 ─────────

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="coach-fade fixed inset-0 z-50 flex items-end justify-center bg-overlay" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="coach-sheet max-h-[85dvh] w-full max-w-app overflow-y-auto rounded-t-[24px] bg-bg px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+24px)]">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line" />
        {title && <h2 className="mb-3 text-lg font-bold">{title}</h2>}
        {children}
      </div>
    </div>
  );
}

// ───────── 용어 밑줄 풀이 ─────────

export function Term({ t, children }: { t: string; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const item = GLOSSARY.find((g) => g.t === t);
  if (!item) return <>{children ?? t}</>;
  return (
    <>
      <button type="button" onClick={(e) => { e.stopPropagation(); setOpen(true); }}
        className="underline decoration-accent/60 decoration-dotted decoration-2 underline-offset-4">
        {children ?? t}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={item.t}>
        <p className="text-[15px] leading-relaxed text-body">{item.d}</p>
        <Link href="/coach/glossary" className="mt-4 inline-block text-sm font-semibold text-accent">용어 사전 전체 보기 ›</Link>
      </Sheet>
    </>
  );
}

// ───────── 막혔어요 ─────────

export function StuckButton({ step, className = '' }: { step: keyof typeof STUCK; className?: string }) {
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<number | null>(null);
  const list = STUCK[step] ?? [];
  return (
    <>
      <button type="button" onClick={() => { setPick(null); setOpen(true); }}
        className={`inline-flex min-h-9 items-center gap-1 rounded-full bg-soft px-3 text-[13px] font-semibold text-body ${className}`}>
        <span aria-hidden>🙋</span> 막혔어요
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="어디서 막히셨어요?">
        <ul className="flex flex-col gap-2">
          {list.map((it, i) => (
            <li key={it.q}>
              <button type="button" onClick={() => setPick(pick === i ? null : i)} aria-expanded={pick === i}
                className="flex w-full items-center justify-between rounded-[14px] border border-line px-4 py-3 text-left text-[15px] font-semibold">
                {it.q}<span className="text-sub">{pick === i ? '−' : '+'}</span>
              </button>
              {pick === i && <p className="coach-rise px-4 pt-2 pb-1 text-[14px] leading-relaxed text-body">{it.a}</p>}
            </li>
          ))}
        </ul>
        <Link href="/coach" className="mt-4 block text-center text-sm font-semibold text-accent">다른 질문은 코치 탭에서 ›</Link>
      </Sheet>
    </>
  );
}

// ───────── 복사 ─────────

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      return true;
    } catch {
      return false;
    }
  }
}

export function CopyButton({ text, onCopied, label = '문구 복사', variant = 'accent' }: { text: string; onCopied?: () => void; label?: string; variant?: 'accent' | 'secondary' }) {
  const [done, setDone] = useState(false);
  const cls = variant === 'accent' ? 'bg-accent text-bg' : 'border border-line bg-bg text-ink';
  return (
    <button type="button" onClick={async () => { if (await copyText(text)) { setDone(true); onCopied?.(); setTimeout(() => setDone(false), 1800); } }}
      className={`inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-button px-5 text-base font-semibold transition active:scale-[.98] ${cls}`}>
      {done ? '✓ 복사했어요' : label}
    </button>
  );
}

// ───────── 막대그래프 ─────────

export function Bars({ data, unit, low, high, height = 120 }: { data: { d: string; v: number; sub?: string }[]; unit: string; low?: string; high?: string; height?: number }) {
  const max = Math.max(...data.map((x) => x.v));
  return (
    <div className="flex items-end gap-2" style={{ height: height + 40 }} role="img" aria-label={data.map((x) => `${x.d} ${x.v}${unit}`).join(', ')}>
      {data.map((x, i) => {
        const tone = x.d === low ? 'bg-bad' : x.d === high ? 'bg-accent' : 'bg-off';
        return (
          <div key={x.d} className="flex flex-1 flex-col items-center gap-1">
            <span className={`text-[11px] font-semibold ${x.d === low ? 'text-bad' : x.d === high ? 'text-accent' : 'text-sub'}`}>{x.v}</span>
            <div className={`coach-bar w-full rounded-t-[6px] ${tone}`} style={{ height: Math.max(6, (x.v / max) * height), animationDelay: `${i * 50}ms` }} />
            <span className="text-[12px] font-semibold text-body">{x.d}</span>
            {x.sub && <span className="-mt-1 text-[10px] text-sub">{x.sub}</span>}
          </div>
        );
      })}
    </div>
  );
}

// ───────── QR ─────────

export function QrImage({ value, size = 148, label }: { value: string; size?: number; label: string }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(value, { margin: 1, width: size * 2, errorCorrectionLevel: 'M' }).then((u) => alive && setSrc(u)).catch(() => {});
    return () => { alive = false; };
  }, [value, size]);
  return src
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={src} width={size} height={size} alt={label} className="rounded-[8px]" />
    : <div style={{ width: size, height: size }} className="animate-pulse rounded-[8px] bg-soft" aria-label={label} />;
}

// ───────── 작은 진행 단계 ─────────

export function StepDots({ total, at }: { total: number; at: number }) {
  return (
    <div className="flex gap-1.5" aria-label={`${total}단계 중 ${at + 1}단계`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`h-1.5 rounded-full transition-all ${i < at ? 'w-4 bg-accent/50' : i === at ? 'w-6 bg-accent' : 'w-4 bg-line'}`} />
      ))}
    </div>
  );
}

export function Won({ v }: { v: number }) {
  return <>{v >= 10_000 ? `${Math.round(v / 10_000).toLocaleString()}만 원` : `${v.toLocaleString()}원`}</>;
}

// ───────── 주소의 #값 (탭 바로 열기) ─────────

const subHash = (cb: () => void) => {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
};
export function useHash() {
  return useSyncExternalStore(subHash, () => window.location.hash.slice(1), () => '');
}
