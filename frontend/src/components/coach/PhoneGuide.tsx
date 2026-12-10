/**
 * 레디셋 코스 "같이 해 보기" 안내 그림 (스마트플레이스 소식 쓰기). 실제 앱 캡처가 아니라 그림이며,
 * 메뉴 이름·위치는 촬영 전에 실제 화면과 맞춘다 [확인 필요]. 상표·로고는 쓰지 않는다.
 */
export type GuideScreen = 'home' | 'menu' | 'photo' | 'text' | 'done';

function Hot({ n, className = '' }: { n: number; className?: string }) {
  return (
    <span className={`pointer-events-none absolute z-10 ${className}`} aria-hidden>
      <span className="coach-ping absolute inset-0 rounded-[10px] ring-4 ring-achieve" />
      <span className="absolute -top-2.5 -right-2.5 flex size-5 items-center justify-center rounded-full bg-achieve text-[11px] font-black text-bg">{n}</span>
    </span>
  );
}

const Bar = ({ w = 'w-full', className = '' }: { w?: string; className?: string }) => <span className={`block h-2 rounded-full bg-line ${w} ${className}`} />;

export function PhoneGuide({ screen, store, post }: { screen: GuideScreen; store: string; post: string }) {
  return (
    <figure className="mx-auto w-[220px]">
      <div className="relative overflow-hidden rounded-[28px] border-[6px] border-ink bg-bg shadow-[0_10px_30px_rgb(0_0_0/0.15)]">
        <div className="flex h-5 items-center justify-center bg-ink"><span className="h-1.5 w-14 rounded-full bg-bg/30" /></div>
        <div className="flex h-9 items-center gap-2 border-b border-line px-3">
          <span className="size-4 rounded-[5px] bg-good" />
          <span className="text-[11px] font-bold">스마트플레이스</span>
        </div>
        <div className="relative h-[300px] p-3 text-[11px]">
          {screen === 'home' && (
            <div className="flex flex-col gap-2">
              <p className="text-[10px] text-sub">내 업체</p>
              <div className="relative rounded-[10px] border border-line p-2.5">
                <p className="font-bold">{store}</p>
                <p className="text-[10px] text-sub">베이커리 · 영업 중</p>
                <Hot n={1} className="-inset-1" />
              </div>
              <div className="rounded-[10px] border border-line p-2.5 opacity-50"><Bar w="w-24" /><Bar w="w-16" className="mt-1.5" /></div>
            </div>
          )}
          {screen === 'menu' && (
            <div className="flex h-full flex-col">
              <p className="font-bold">{store}</p>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {['업체 정보', '예약', '리뷰', '통계'].map((t) => <span key={t} className="rounded-[8px] bg-soft py-2 text-center text-[10px] text-sub">{t}</span>)}
              </div>
              <div className="relative mt-auto mb-1 flex items-center justify-center rounded-[10px] bg-good py-2.5 font-bold text-bg">
                + 새 소식 쓰기
                <Hot n={2} className="-inset-1" />
              </div>
              <div className="flex justify-around border-t border-line pt-1.5 text-[10px] text-sub">
                <span>홈</span><span className="font-bold text-good">소식</span><span>쿠폰</span><span>더보기</span>
              </div>
            </div>
          )}
          {screen === 'photo' && (
            <div className="flex flex-col gap-2">
              <p className="font-bold">새 소식</p>
              <div className="relative flex h-24 items-center justify-center rounded-[10px] border-2 border-dashed border-line text-[22px]">
                🎂<span className="absolute bottom-1.5 text-[10px] text-sub">사진 추가</span>
                <Hot n={3} className="-inset-1" />
              </div>
              <Bar /><Bar w="w-3/4" /><Bar w="w-1/2" />
            </div>
          )}
          {screen === 'text' && (
            <div className="flex flex-col gap-2">
              <p className="font-bold">새 소식</p>
              <div className="flex h-12 items-center justify-center rounded-[10px] bg-warm text-[18px]">🎂</div>
              <div className="relative rounded-[10px] border border-line p-2 text-[9.5px] leading-[1.45] whitespace-pre-line text-body">
                {post.split('\n').slice(0, 6).join('\n')}
                <Hot n={4} className="-inset-1" />
              </div>
            </div>
          )}
          {screen === 'done' && (
            <div className="flex h-full flex-col">
              <p className="font-bold">새 소식</p>
              <div className="mt-2 flex h-12 items-center justify-center rounded-[10px] bg-warm text-[18px]">🎂</div>
              <Bar className="mt-2" /><Bar w="w-2/3" className="mt-1.5" />
              <div className="relative mt-auto rounded-[10px] bg-good py-2.5 text-center font-bold text-bg">
                등록
                <Hot n={5} className="-inset-1" />
              </div>
            </div>
          )}
        </div>
      </div>
      <figcaption className="mt-2 text-center text-[11px] text-sub">안내 그림 · 2026.12 화면 기준</figcaption>
    </figure>
  );
}
