'use client';

/**
 * 만든 릴스·게시물 올리기: 인스타그램 바로 올리기(API) · 휴대폰에 저장 · 공유하기 · 캡션 복사.
 * 인스타가 연결되지 않았으면 저장·공유로 올리고, 설정 탭 연결로 안내한다.
 */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { BTN, copyText } from '@/components/coach/ui';
import { CallError, publishToInstagram, PUBLISH_STEP_LABEL, serverStatus, type PublishStep } from '@/lib/connect/client';
import { useKeys } from '@/lib/connect/keys';
import { saveOrShare } from '@/lib/connect/media';

export function PublishBox({ blob, kind, caption, filename, onDone }: {
  blob: Blob;
  kind: 'reels' | 'image';
  caption: string;
  filename: string;
  onDone: (how: 'instagram' | 'saved' | 'shared' | 'copied', link?: string, mediaId?: string) => void;
}) {
  const keys = useKeys();
  const [envIg, setEnvIg] = useState(false);
  const [step, setStep] = useState<PublishStep | null>(null);
  const [detail, setDetail] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string; link?: string } | null>(null);

  useEffect(() => {
    let alive = true;
    serverStatus().then((st) => alive && setEnvIg(!!st?.env.instagram));
    return () => { alive = false; };
  }, []);

  const igReady = !!keys.igToken || envIg;
  const webm = kind === 'reels' && blob.type.includes('webm');

  const publish = async () => {
    setMsg(null);
    try {
      const r = await publishToInstagram(blob, kind, caption, (s, d) => { setStep(s); setDetail(d ?? ''); });
      setMsg({ ok: true, text: '인스타그램에 올렸어요!', link: r.permalink });
      onDone('instagram', r.permalink, r.id);
    } catch (e) {
      setStep(null);
      setMsg({ ok: false, text: e instanceof CallError || e instanceof Error ? e.message : '올리지 못했어요' });
    }
  };

  const busy = !!step && step !== 'done';
  return (
    <div className="flex flex-col gap-2">
      {igReady ? (
        <button type="button" disabled={busy || step === 'done' || webm} onClick={() => void publish()} className={`${BTN.primary} w-full`}>
          {step === 'done' ? '✓ 인스타에 올렸어요' : busy ? `${PUBLISH_STEP_LABEL[step!]}${detail ? ` · ${detail}` : ''}…` : webm ? '이 폰에서는 저장 후 인스타 앱에서 올려요' : '인스타그램에 바로 올리기'}
        </button>
      ) : (
        <Link href="/settings" className="flex min-h-12 items-center justify-center rounded-button border-2 border-dashed border-off px-4 text-center text-[14px] font-semibold text-sub">인스타를 연결하면 여기서 바로 올려요 · 설정 ›</Link>
      )}
      {msg && (
        <p className={`coach-fade rounded-[12px] px-3 py-2.5 text-[13px] font-semibold ${msg.ok ? 'bg-good-soft text-good' : 'bg-bad-soft text-bad'}`}>
          {msg.text} {msg.link && <a href={msg.link} target="_blank" rel="noreferrer" className="underline">게시물 보기 ↗</a>}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={async () => { await saveOrShare(blob, filename, false); onDone('saved'); }} className={BTN.outline}>휴대폰에 저장</button>
        <button type="button" onClick={async () => { await copyText(caption); const r = await saveOrShare(blob, filename, true); onDone(r); }} className={BTN.outline}>공유하기</button>
      </div>
      <button type="button" onClick={async () => { if (await copyText(caption)) onDone('copied'); }} className="min-h-11 text-[14px] font-bold text-accent">캡션만 복사</button>
      <p className="text-center text-[11px] text-sub">공유하기를 누르면 캡션이 복사돼요. 인스타 앱에서 붙여 넣으세요.</p>
    </div>
  );
}
