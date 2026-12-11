'use client';

/**
 * 시연 안내 (발표 영상 2분 촬영용, 실제 서비스에는 없음).
 * 장면 순서·시간, 손님 폰 QR, 4주 넘기기·초기화, 마지막 엔딩 카드를 한곳에 모았다.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Panel, QrImage } from '@/components/coach/ui';
import { channelUrl } from '@/components/coach/MissionRun';
import { resetCoach, skipFourWeeks, useCoach, useMounted } from '@/lib/coach/state';

const SCENES = [
  { t: '0:00', title: '문제', body: '혼자 하는 사장님의 막막함 (내레이션)', href: '' },
  { t: '0:10', title: '처음 만나기 + 첫 점검', body: '가게 찾기 → 고민·경험·도구·라스트오더·말투 → 한 줄 진단·손님 여정 5칸', href: '/start' },
  { t: '0:35', title: '미션 받기', body: '베스트 1안 하나 · 왜 1순위인지 3줄 · [이걸로 할게요]', href: '/mission' },
  { t: '0:50', title: '실행 + 레디셋 코스', body: '문구 복사 → 같이 올리기(번호 그림) → POP → 이길 QR 찍기 → 고!', href: '/mission/xmas' },
  { t: '1:15', title: '손님 반응 · QR 레이스', body: '손님 폰으로 POP QR 찍고 예약 → 예약 번호 → 사장님 폰 레이스·알림', href: '/mission/xmas#race' },
  { t: '1:35', title: '한 달 뒤', body: '이번 주에 배운 것 한 줄 → 4주 넘기기 → 늘어난 이익 → 기본기 도장 → 2단계 열림', href: '/result#month' },
  { t: '1:55', title: '마무리', body: '엔딩 카드 "같이하는 가치성장, MACO."', href: '' },
];

export default function DemoPage() {
  const s = useCoach();
  const mounted = useMounted();
  const router = useRouter();
  const [ending, setEnding] = useState(false);
  const [confirm, setConfirm] = useState(false);

  if (ending) {
    return (
      <button type="button" onClick={() => setEnding(false)} aria-label="엔딩 카드 닫기"
        className="coach-fade fixed inset-0 z-[80] flex flex-col items-center justify-center bg-deep px-8 text-center text-bg">
        <span className="coach-pop rounded-[14px] bg-accent px-3 py-1.5 text-[28px] font-black">MACO</span>
        <p className="coach-rise mt-8 text-[26px] leading-snug font-bold" style={{ animationDelay: '300ms' }}>혼자 하던 마케팅,<br />이제 같이 키워요</p>
        <p className="coach-rise mt-4 text-[16px] text-deep-sub" style={{ animationDelay: '700ms' }}>같이하는 가치성장, MACO.</p>
        <p className="absolute bottom-10 text-[12px] text-deep-sub/70">팀 레디셋</p>
      </button>
    );
  }

  return (
    <main className="flex flex-col gap-3 pb-6">
      <header className="sticky top-0 z-20 -mx-4 flex h-14 items-center gap-2 bg-page/95 px-4 backdrop-blur">
        <button type="button" aria-label="뒤로" onClick={() => router.push('/')} className="-ml-2 flex size-10 items-center justify-center text-2xl">‹</button>
        <h1 className="flex-1 text-[16px] font-bold">시연 안내 · 영상 2분</h1>
      </header>

      <Panel tone="soft" className="text-[13px] leading-relaxed text-body">
        사장님 폰 1대 + 손님 폰 1대로 찍어요. 두 폰 모두 <b>배포 주소(Vercel)</b>로 열어야 손님 예약이 사장님 폰에 실시간으로 들어와요.
        노트북 주소(localhost)는 다른 폰에서 열리지 않아요.
      </Panel>

      <Panel className="p-2">
        <ol>
          {SCENES.map((sc, i) => (
            <li key={sc.t} className="flex gap-3 rounded-[12px] px-3 py-3">
              <span className="w-10 shrink-0 pt-0.5 text-[12px] font-bold text-accent tabular-nums">{sc.t}</span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-bold">{i}. {sc.title}</p>
                <p className="text-[13px] text-sub">{sc.body}</p>
              </div>
              {sc.href && <Link href={sc.href} className="self-center rounded-full bg-soft px-3 py-1.5 text-[12px] font-semibold">열기</Link>}
            </li>
          ))}
        </ol>
      </Panel>

      {mounted && (
        <Panel className="flex items-center gap-4">
          <QrImage value={channelUrl('pop', s.room)} size={96} label="손님 폰으로 찍는 매장 POP QR" />
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-bold">손님 폰으로 찍기</p>
            <p className="text-[13px] text-sub">매장 POP QR과 같아요. 방 번호 <b className="text-ink">{s.room}</b></p>
            <p className="mt-1 text-[12px] text-sub">한 손님 폰은 한 번만 예약돼요. 다시 찍을 땐 손님 화면 아래 &lsquo;다른 손님으로&rsquo;를 눌러요.</p>
          </div>
        </Panel>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button type="button" disabled={s.weekOffset >= 4} onClick={() => { skipFourWeeks(); router.push('/'); }} className="min-h-13 rounded-button border border-line bg-bg font-semibold disabled:text-sub">
          {s.weekOffset >= 4 ? '4주 넘김 ✓' : '⏩ 4주 넘기기'}
        </button>
        <button type="button" onClick={() => setEnding(true)} className="min-h-13 rounded-button bg-deep font-semibold text-bg">엔딩 카드</button>
      </div>

      {!confirm ? (
        <button type="button" onClick={() => setConfirm(true)} className="min-h-12 rounded-button text-[14px] font-semibold text-bad">↺ 처음부터 다시 찍기 (초기화)</button>
      ) : (
        <Panel className="bg-bad-soft">
          <p className="text-[14px] font-semibold text-bad">이 기기의 시연 기록을 모두 지울까요? 방 번호도 새로 바뀌어요.</p>
          <div className="mt-3 flex gap-2">
            <button type="button" className="min-h-11 flex-1 rounded-button border border-line bg-bg font-semibold" onClick={() => setConfirm(false)}>취소</button>
            <button type="button" className="min-h-11 flex-1 rounded-button bg-bad font-semibold text-bg" onClick={() => { resetCoach(); router.replace('/start'); }}>지우기</button>
          </div>
        </Panel>
      )}
    </main>
  );
}
