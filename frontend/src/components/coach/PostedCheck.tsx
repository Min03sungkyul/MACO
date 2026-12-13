'use client';

/**
 * 만든 콘텐츠를 저장한 뒤: "인스타 앱에 올렸나요?" → [올렸어요]로 미션 완료.
 * 전에는 [올렸어요]가 결과 탭에만 있어서 미션이 '만듦'에서 멈춘 것처럼 보였다 (사용자 평가 12/13).
 */
import Link from 'next/link';
import { BTN } from '@/components/coach/ui';
import { markPosted, POSTED } from '@/lib/coach/plan';
import { useCoach } from '@/lib/coach/state';

export function PostedCheck({ id, where = '인스타' }: { id: string; where?: string }) {
  const s = useCoach();
  const c = (s.contents ?? []).find((x) => x.id === id);
  if (!c) return null;
  const posted = POSTED.includes(c.how);
  return (
    <div className="coach-fade mt-3 rounded-input bg-soft p-3.5">
      {posted ? (
        <>
          <p className="text-[14px] font-bold text-good">✓ 올렸어요 · 이번 주 미션 완료</p>
          <p className="mt-0.5 text-[12px] text-sub">결과 탭에서 손님 반응(조회·저장)을 볼 수 있어요.</p>
          <Link href="/mission" className={`${BTN.primary} mt-2.5 w-full`}>이번 주 미션으로</Link>
        </>
      ) : (
        <>
          <p className="text-[14px] font-bold">{where} 앱에 올렸나요?</p>
          <p className="mt-0.5 text-[12px] text-sub">{c.how === 'copied' ? '캡션을 복사했어요.' : '휴대폰에 저장했어요.'} {where} 앱에서 올린 뒤 아래를 누르면 미션이 완료돼요.</p>
          <button type="button" onClick={() => markPosted(c.id)} className={`${BTN.dark} mt-2.5 w-full`}>올렸어요</button>
        </>
      )}
    </div>
  );
}
