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
  return <Tag className={`rounded-card p-5 ${PANEL[tone]} ${className}`}>{children}</Tag>;
}

/** 버튼 모양 (Figma Button: 파랑 = 주 행동, 흰 테두리 = 보조, 검정 = 그다음 행동, 점선 = 복사·초안) */
export const BTN = {
  primary: 'inline-flex min-h-14 items-center justify-center rounded-button bg-accent px-5 text-[17px] font-bold text-bg transition active:scale-[.98] disabled:bg-off',
  outline: 'inline-flex min-h-14 items-center justify-center rounded-button border-[1.5px] border-off bg-bg px-5 text-[16px] font-bold text-ink transition active:scale-[.98]',
  dark: 'inline-flex min-h-14 items-center justify-center rounded-button bg-ink px-5 text-[17px] font-bold text-bg transition active:scale-[.98] disabled:bg-off',
  dashed: 'inline-flex min-h-13 items-center justify-center rounded-button border-2 border-dashed border-accent bg-accent-soft px-5 text-[15px] font-bold text-accent transition active:scale-[.98]',
  pill: 'inline-flex min-h-9 items-center justify-center rounded-full border-[1.5px] border-off bg-bg px-3 text-[13px] font-bold text-ink',
};

/** 화면 큰 제목 (Figma 제목 글꼴) */
export function Display({ children, className = '', as: Tag = 'h1' }: { children: ReactNode; className?: string; as?: 'h1' | 'h2' | 'p' }) {
  return <Tag className={`font-display leading-[1.25] text-ink ${className}`}>{children}</Tag>;
}

/**
 * 제목 글꼴에서 영문·숫자가 섞인 큰 글씨 (예: D-13, BT-0001).
 * Black Han Sans는 숫자가 대문자보다 약 15% 낮게 그려져서, 숫자만 1.17배 키워 대문자와 높이를 맞춘다.
 */
export function DisplayNum({ text }: { text: string }) {
  return <>{text.split(/(\d+)/).map((part, i) => (/^\d+$/.test(part) ? <span key={i} className="text-[1.17em] leading-none">{part}</span> : part))}</>;
}

/** 기본기 도장 ("혼자" · "같이") */
export function Stamp({ label = '혼자', size = 52, tone = 'accent' }: { label?: string; size?: number; tone?: 'accent' | 'soft' | 'line' }) {
  const c = { accent: 'bg-accent text-bg', soft: 'bg-accent-soft text-accent', line: 'border-2 border-dashed border-off text-sub' }[tone];
  return <span className={`inline-flex shrink-0 -rotate-6 items-center justify-center rounded-full font-display ${c}`} style={{ width: size, height: size, fontSize: size * 0.28 }}><span className="glyph-mid">{label}</span></span>;
}

/** 아직 재지 않은 숫자 표시 (기획서: 화면과 영상 모두 "예시"로 표시) */
export function Ex({ label = '예시' }: { label?: string }) {
  return <span className="ml-1 inline-flex shrink-0 items-center rounded-[6px] px-1 align-middle text-[11px] leading-[16px] font-medium text-sub">{label}</span>;
}

export function Eyebrow({ children, tone = 'sub' }: { children: ReactNode; tone?: 'sub' | 'accent' | 'achieve' | 'onDark' }) {
  const c = { sub: 'text-sub', accent: 'text-accent', achieve: 'text-achieve-text', onDark: 'text-deep-sub' }[tone];
  return <p className={`text-xs font-bold tracking-wide ${c}`}>{children}</p>;
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mt-2 flex items-end justify-between">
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

/** 신호 점. 16px 이상이면 색만으로 구분하지 않도록 모양(✓ · ! · ✕)도 같이 넣는다 */
export function SignalDot({ signal, size = 12 }: { signal: Signal; size?: number }) {
  const c = { good: 'bg-good text-bg', mid: 'bg-highlight text-deep', bad: 'bg-bad text-bg' }[signal];
  return (
    <span aria-hidden className={`inline-flex shrink-0 items-center justify-center rounded-full ${c}`} style={{ width: size, height: size }}>
      {size >= 16 && (
        <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {signal === 'good' ? <path d="m2.5 6.3 2.3 2.3 4.7-5" /> : signal === 'mid' ? <path d="M6 2.5v4.2M6 9.3v.1" /> : <path d="m3 3 6 6M9 3 3 9" />}
        </svg>
      )}
    </span>
  );
}
export const SIGNAL_TEXT: Record<Signal, string> = { good: '좋아요', mid: '살펴봐요', bad: '비었어요' };

export function Segmented<T extends string>({ items, value, onChange }: { items: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="flex rounded-[16px] bg-off/60 p-1">
      {items.map((it) => (
        <button key={it.id} type="button" role="tab" aria-selected={value === it.id} onClick={() => onChange(it.id)}
          className={`min-h-11 flex-1 rounded-[13px] px-2 text-[14px] transition ${value === it.id ? 'bg-bg font-bold text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08)]' : 'text-body'}`}>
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

export function StuckButton({ step, className = '', small = false }: { step: keyof typeof STUCK; className?: string; small?: boolean }) {
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<number | null>(null);
  const list = STUCK[step] ?? [];
  return (
    <>
      <button type="button" onClick={() => { setPick(null); setOpen(true); }}
        className={`inline-flex shrink-0 items-center gap-1 font-bold ${small ? 'min-h-9 rounded-full border-[1.5px] border-off bg-bg px-3 text-[13px] text-ink' : 'min-h-10 rounded-full border-[1.5px] border-off bg-bg px-3.5 text-[13px] text-ink'} ${className}`}>
        막혔어요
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
        <Link href="/mission#coach" className="mt-4 block text-center text-sm font-semibold text-accent">다른 질문은 코치에게 묻기에서 ›</Link>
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

export function CopyButton({ text, onCopied, label = '문구 복사', variant = 'accent' }: { text: string; onCopied?: () => void; label?: string; variant?: 'accent' | 'secondary' | 'dashed' | 'dark' }) {
  const [done, setDone] = useState(false);
  const cls = { accent: BTN.primary, secondary: BTN.outline, dashed: BTN.dashed, dark: BTN.dark }[variant];
  return (
    <button type="button" onClick={async () => { if (await copyText(text)) { setDone(true); onCopied?.(); setTimeout(() => setDone(false), 1800); } }}
      className={`${cls} w-full gap-2`}>
      {done ? '✓ 복사했어요' : label}
    </button>
  );
}

// ───────── 막대그래프 ─────────

export function Bars({ data, unit, low, high, height = 120 }: { data: { d: string; v: number; sub?: string }[]; unit: string; low?: string; high?: string; height?: number }) {
  const max = Math.max(...data.map((x) => x.v));
  return (
    <div className="flex items-end gap-2" style={{ height: height + (data.some((x) => x.sub) ? 56 : 40) }} role="img" aria-label={data.map((x) => `${x.d} ${x.v}${unit}`).join(', ')}>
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
  if (v < 10_000) return <>{v.toLocaleString()}원</>;
  const man = Math.round(v / 1_000) / 10;
  return <>{man.toLocaleString(undefined, { maximumFractionDigits: 1 })}만 원</>;
}

// ───────── 주소의 #값 (탭 바로 열기) ─────────

const subHash = (cb: () => void) => {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
};
export function useHash() {
  return useSyncExternalStore(subHash, () => window.location.hash.slice(1), () => '');
}

// ───────── 채널 색 (QR 레이스·결과 막대에서 같은 색) ─────────

export const CH_BG: Record<'pop' | 'naver' | 'insta', string> = { pop: 'bg-accent', naver: 'bg-good', insta: 'bg-insta' };
export const CH_TEXT: Record<'pop' | 'naver' | 'insta', string> = { pop: 'text-accent', naver: 'text-good', insta: 'text-insta' };
