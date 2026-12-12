/** 리그·지역 랭킹 한 줄: 순위 · 원형 머리글자 · 이름 · 점수. 내 줄은 강조 */
export function RankRow({ rank, name, xp, me, mark }: { rank: number; name: string; xp: number; me?: boolean; mark?: 'promote' | 'demote' }) {
  const initial = name.replace(/^\S+\s/, '').slice(0, 1);
  return (
    <li className={`flex min-h-14 items-center gap-3 rounded-option px-3 py-2 ${me ? 'bg-accent-soft' : ''}`}>
      <span className={`w-7 text-right text-[15px] font-bold tabular-nums ${mark === 'promote' ? 'text-good' : mark === 'demote' ? 'text-bad' : 'text-sub'}`}>{rank}</span>
      <span aria-hidden className={`flex size-9 shrink-0 items-center justify-center rounded-full text-[14px] font-bold ${me ? 'bg-accent text-bg' : 'bg-soft text-body'}`}>{initial}</span>
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-[15px] ${me ? 'font-bold' : 'font-semibold'}`}>{name}{me && ' (나)'}</span>
        {mark && <span className={`block text-[12px] ${mark === 'promote' ? 'text-good' : 'text-bad'}`}>{mark === 'promote' ? '승급 구간' : '강등 구간'}</span>}
      </span>
      <span className="text-[15px] font-bold tabular-nums">{xp}<span className="ml-0.5 text-[12px] font-semibold text-sub">XP</span></span>
    </li>
  );
}
