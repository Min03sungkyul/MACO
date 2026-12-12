'use client';

/**
 * 설정 탭 (2026-12-12 2차: "어떻게 맡길까요?"에 답하는 화면).
 * 우리 가게 한 줄([고치기] 시트) · 코치에게 맡기는 정도(맡기기·고르기·직접) · 인스타 연결 · 화면.
 * API 키·앱 상태 점검·키 지우기·시연 도구는 "개발자·시연 설정" 안에 접어 둔다.
 * 키는 이 기기에만 저장하고, 앱 서버 경로(app/connect)를 거쳐 그 회사에만 보낸다. Vercel 환경 변수에 키가 있으면 그것이 먼저다.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { BRAND_SRC, BrandLogo } from '@/components/coach/glyphs';
import { BTN, Chip, ListRow, Panel, Segmented, Sheet } from '@/components/coach/ui';
import { ThemeSwitch } from '@/components/ui/ThemeSwitch';
import { serverStatus, testConnection } from '@/lib/connect/client';
import { clearKeys, KEY_FIELDS, setKey, useKeys, type Keys } from '@/lib/connect/keys';
import { parseKeyBlock, toEnvBlock, type KeyName } from '@/lib/connect/keyNames';
import type { ConnId, ServerStatus } from '@/lib/connect/types';
import { CLOSED_DAYS, STORE, TONES } from '@/lib/coach/seed';
import { SKILL_LABEL, skillOf } from '@/lib/coach/planRules';
import { LEVELS, patch, resetCoach, skipFourWeeks, storeBrief, useCoach, useMounted } from '@/lib/coach/state';

type ConnDef = { id: ConnId; logo: keyof typeof BRAND_SRC; field: keyof typeof KEY_FIELDS | null; name: string; does: string; how: string[]; site: string };

const CONNS: ConnDef[] = [
  { id: 'naverMap', logo: 'naverMap', field: 'naverMap', name: '네이버 지도', does: '점검 탭에서 지도로 우리 가게 고르기', how: ['NAVER Cloud Platform 콘솔 → Maps → Application 등록', 'Dynamic Map을 켜고 Web 서비스 URL에 이 앱 주소를 넣기', 'Client ID를 아래에 붙여 넣기'], site: 'console.ncloud.com' },
  { id: 'naverSearch', logo: 'naver', field: 'naverSearch', name: '네이버 검색 · 데이터랩', does: '가게 이름·주소·전화·링크 자동 입력, 검색 키워드 추세', how: ['네이버 클라우드 콘솔 → NAVER API HUB → Application 등록', 'API에 "NAVER 검색 > 지역"과 "Data Lab > 검색어트렌드" 추가', '인증 정보의 Client ID와 Secret을 아래에 붙여 넣기'], site: 'console.ncloud.com' },
  { id: 'dataGoKr', logo: 'dataGoKr', field: 'dataGoKr', name: '공공데이터 상권정보', does: '우리 동네 상권 레이더 (반경 안 가게 수·업종)', how: ['공공데이터포털에서 "소상공인시장진흥공단_상가(상권)정보" 활용 신청', '마이페이지 → 일반 인증키를 아래에 붙여 넣기'], site: 'data.go.kr' },
  { id: 'claude', logo: 'claude', field: 'claude', name: 'Claude (AI)', does: '캡처 읽기, 릴스 자동 편집, 캡션·소식·행사 기획, 코치 답변', how: ['Claude Console → API Keys에서 키 만들기', '아래에 붙여 넣기 (사용한 만큼 요금이 나가요)'], site: 'console.anthropic.com' },
  { id: 'gemini', logo: 'gemini', field: 'gemini', name: 'Gemini (AI)', does: 'Claude 대신 쓸 수 있는 AI', how: ['Google AI Studio → Get API key', '아래에 붙여 넣기'], site: 'aistudio.google.com' },
  { id: 'instagram', logo: 'insta', field: 'instagram', name: '인스타그램', does: '릴스·게시물 바로 올리기, 팔로워·반응 숫자', how: ['인스타 계정을 프로페셔널(비즈니스·크리에이터)로 바꾸기', '[인스타로 로그인] 또는 Meta 개발자 앱에서 받은 장기 토큰 붙여 넣기'], site: 'developers.facebook.com' },
];

const STATE_LABEL = { env: '서버 키', device: '이 기기 키', none: '기본값으로 동작' } as const;
/** 사장님 화면에 보이는 짧은 상태 */
const STATE_SHORT = { env: '연결됨', device: '연결됨', none: '기본 자료' } as const;

function connState(c: ConnDef, st: ServerStatus | null, keys: Keys): keyof typeof STATE_LABEL {
  if (st?.env[c.id]) return 'env';
  if (c.field && KEY_FIELDS[c.field].some((f) => !f.name.toLowerCase().includes('model') && f.name !== 'igUser' && keys[f.name])) return 'device';
  return 'none';
}

export default function SettingsPage() {
  const s = useCoach();
  const mounted = useMounted();
  const router = useRouter();
  const keys = useKeys();
  const [st, setSt] = useState<ServerStatus | null>(null);
  const [stLoaded, setStLoaded] = useState(false);
  const [open, setOpen] = useState<ConnId | null>(null);
  const [tests, setTests] = useState<Partial<Record<ConnId, { ok: boolean; message: string } | 'busy'>>>({});
  const [igMsg, setIgMsg] = useState('');
  const [resetAsk, setResetAsk] = useState(false);
  const [health, setHealth] = useState<{ label: string; state: string; ok: boolean }[] | null>(null);
  const [healthBusy, setHealthBusy] = useState(false);
  const [dev, setDev] = useState(false);
  const [storeEdit, setStoreEdit] = useState(false);

  useEffect(() => {
    let alive = true;
    serverStatus().then((r) => {
      if (!alive) return;
      setSt(r);
      setStLoaded(true);
    });
    return () => { alive = false; };
  }, []);

  // 인스타 로그인에서 돌아오면 주소의 #ig-token 을 이 기기에 저장하고 주소에서 지운다
  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (!h.startsWith('ig-')) return;
    const p = new URLSearchParams(h);
    const token = p.get('ig-token');
    const err = p.get('ig-error');
    if (token) {
      setKey('igToken', token);
      const user = p.get('ig-user');
      if (user) setKey('igUser', user);
    }
    const t = setTimeout(() => {
      setIgMsg(token ? '인스타그램을 연결했어요. 토큰은 이 기기에만 저장했어요.' : `인스타그램 연결 실패: ${err ?? '알 수 없는 이유'}`);
      setOpen('instagram');
    }, 0);
    history.replaceState(null, '', '/settings');
    return () => clearTimeout(t);
  }, []);

  const test = async (id: ConnId) => {
    setTests((t) => ({ ...t, [id]: 'busy' }));
    const r = id === 'naverMap' ? await testMapKey(keys.ncpMap || st?.mapKeyId || '') : await testConnection(id);
    setTests((t) => ({ ...t, [id]: r }));
    return r;
  };

  const runHealth = async () => {
    setHealthBusy(true);
    const rows: { label: string; state: string; ok: boolean }[] = [];
    let storageOk = false;
    try {
      localStorage.setItem('maco-health', '1');
      storageOk = localStorage.getItem('maco-health') === '1';
      localStorage.removeItem('maco-health');
    } catch {
      storageOk = false;
    }
    rows.push({ label: '이 기기 저장', state: storageOk ? '정상' : '막힘 (사생활 보호 모드?)', ok: storageOk });
    for (const c of CONNS) {
      const r = await test(c.id);
      rows.push({ label: c.name, state: r.ok ? `실제 · ${r.message}` : `기본값 · ${r.message}`, ok: r.ok });
    }
    try {
      const q = await fetch(`/demo-sync/qr?r=${encodeURIComponent(s.room)}`, { cache: 'no-store' });
      rows.push({ label: '손님 QR 기기 연결', state: q.ok ? '정상 (다른 폰 예약이 들어와요)' : `이 기기 안에서만 (${q.status})`, ok: q.ok });
    } catch {
      rows.push({ label: '손님 QR 기기 연결', state: '이 기기 안에서만', ok: false });
    }
    const blob = await testConnection('blob');
    rows.push({ label: '인스타 바로 올리기 파일 보관', state: blob.ok ? '정상' : `없음 · 저장·공유로 올려요 (${blob.message})`, ok: blob.ok });
    setHealth(rows);
    setHealthBusy(false);
  };

  const brief = mounted ? storeBrief(s) : null;

  return (
    <main className="flex flex-col gap-3 pt-5">
      <header>
        <h1 className="text-title font-extrabold">설정</h1>
        <p className="mt-0.5 text-[12px] text-sub">코치에게 얼마나 맡길지 정해요</p>
      </header>

      {/* 우리 가게 한 줄 */}
      {!mounted || !brief ? <div className="h-16 animate-pulse rounded-card bg-bg shadow-card" /> : (
        <div className="coach-rise flex items-center gap-2 rounded-card bg-bg shadow-card px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[16px] font-bold">{brief.name} <span className="text-[12px] font-semibold text-sub">· {s.place ? (s.place.source === 'example' ? '우리 가게' : '네이버 정보') : `시연 가게`}</span></p>
            <p className="truncate text-[12px] text-sub">{brief.category} · 대표 메뉴 {brief.signature} · {TONES.find((t) => t.id === s.profile.tone)?.label}</p>
          </div>
          <button type="button" onClick={() => setStoreEdit(true)} className={BTN.pill}>고치기</button>
        </div>
      )}

      {/* 마케팅 수준 (처음 만나기 진단) */}
      {mounted && (
        <Panel className="coach-rise flex items-center gap-3 p-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-input bg-accent text-[15px] font-bold text-bg">{SKILL_LABEL[skillOf(s.profile.experience)]}</span>
          <div className="min-w-0 flex-1">
            <p className="text-[16px] font-bold">마케팅 수준 · {SKILL_LABEL[skillOf(s.profile.experience)]}</p>
            <p className="text-[12px] text-sub">{s.profile.diag ? `진단 ${s.profile.diag.score}점 · 이번 주 미션 난이도가 여기에 맞춰져요` : '진단하면 이번 주 미션 난이도가 맞춰져요'}</p>
          </div>
          <Link href="/start#diag" className={BTN.pill}>다시 진단</Link>
        </Panel>
      )}

      {/* 맡기는 정도 */}
      <Panel className="coach-rise p-4">
        <p className="text-[16px] font-bold">코치에게 맡기는 정도</p>
        <p className="mt-0.5 text-[12px] text-sub">처음엔 맡기기로 시작해, 익숙해지면 직접 해 봐요.</p>
        <div className="mt-3">
          <Segmented items={LEVELS.map((l) => ({ id: l.id, label: l.label }))} value={mounted ? s.profile.level ?? 'auto' : 'auto'} onChange={(v) => patch.profile({ level: v })} />
        </div>
        <p className="mt-2 text-[13px] text-body">{LEVELS.find((l) => l.id === (s.profile.level ?? 'auto'))?.sub}{(s.profile.level ?? 'auto') === 'self' ? ' · 릴스에서 첫 문구·캡션을 직접 쓰면 코치가 첨삭해요.' : (s.profile.level ?? 'auto') === 'pick' ? ' · 릴스 첫 문구를 3안 중에서 골라요.' : ' · 장면만 찍으면 편집·자막·캡션은 코치가 해요.'}</p>
      </Panel>

      {/* 연결된 서비스: 키는 앱 서버(Vercel)에 한 번 넣어 두고, 사장님은 상태만 본다 */}
      <Panel className="coach-rise px-4 pt-4 pb-1">
        <p className="text-[16px] font-bold">연결된 서비스</p>
        <p className="mt-0.5 text-[12px] text-sub">로그인만 하면 바로 써요. 연결이 없으면 기본 자료로 동작해요.</p>
        {igMsg && <p className="mt-2 rounded-input bg-accent-soft px-3 py-2 text-[13px] font-semibold text-accent">{igMsg}</p>}
        <ul className="mt-1 flex flex-col">
          {CONNS.map((c) => {
            const state = mounted ? connState(c, st, keys) : 'none';
            const ig = c.id === 'instagram' && state === 'none';
            return (
              <li key={c.id} className="flex items-center border-b border-line last:border-0">
                <ListRow className="min-w-0 flex-1" chevron={false} onClick={() => { setDev(true); setOpen(c.id); }}
                  icon={<BrandLogo name={c.logo} className="size-10 rounded-[11px]" />}
                  title={c.name} sub={<span className="block truncate">{c.does}</span>}
                  right={ig ? undefined : <span className={`rounded-chip px-2.5 py-1 text-micro font-bold ${state === 'none' ? 'bg-soft text-sub' : 'bg-good-soft text-good'}`}>{STATE_SHORT[state]}</span>} />
                {ig && (st?.instaLogin
                  ? <a href="/connect/instagram/login" className={`${BTN.pill.replace('bg-soft text-ink', 'bg-ink text-bg')} ml-2 shrink-0`}>로그인</a>
                  : <button type="button" onClick={() => { setDev(true); setOpen('instagram'); }} className={`${BTN.pill.replace('bg-soft text-ink', 'bg-ink text-bg')} ml-2 shrink-0`}>연결</button>)}
              </li>
            );
          })}
        </ul>
      </Panel>

      {/* 화면 */}
      <Panel className="coach-rise flex items-center justify-between p-4">
        <div>
          <p className="text-[16px] font-bold">화면</p>
          <p className="text-[12px] text-sub">밤에는 어두운 화면이 눈이 편해요</p>
        </div>
        <ThemeSwitch />
      </Panel>

      {/* 개발자·시연 설정 (접기) */}
      <button type="button" onClick={() => setDev(!dev)} aria-expanded={dev} className="flex min-h-12 items-center justify-between rounded-card bg-bg/60 px-4 text-[14px] font-semibold text-sub">
        개발자·시연 설정 <span aria-hidden>{dev ? '−' : '+'}</span>
      </button>
      {dev && (
        <div className="coach-fade flex flex-col gap-3">
      {/* 연결 */}
      <p className="mt-2 flex items-center justify-between px-1 text-[14px] font-bold">API 연결 <span className="text-[12px] font-normal text-sub">{stLoaded ? (st ? '앱 서버 연결됨' : '앱 서버 없음 · 모두 기본값') : '확인 중…'}</span></p>
      <p className="-mt-1 px-1 text-[12px] leading-relaxed text-sub">키를 넣지 않아도 앱은 기본값(안양 카페 자료)으로 동작해요. 키는 이 기기에만 저장되고, 앱 서버를 거쳐 그 회사에만 보내요. 여러 사람이 쓰는 폰에는 넣지 마세요.</p>
      <BulkKeys keys={keys} />
      <Panel className="coach-rise p-2">
        <ul className="divide-y divide-line">
          {CONNS.map((c) => {
            const state = mounted ? connState(c, st, keys) : 'none';
            const on = open === c.id;
            const t = tests[c.id];
            return (
              <li key={c.id}>
                <button type="button" onClick={() => setOpen(on ? null : c.id)} aria-expanded={on} className="flex w-full items-center gap-3 px-3 py-3.5 text-left">
                  <span className="relative shrink-0"><BrandLogo name={c.logo} className="size-8 rounded-[9px]" /><span className={`absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full ring-2 ring-bg ${state === 'none' ? 'bg-off' : 'bg-good'}`} aria-hidden /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold">{c.name}</span>
                    <span className="block truncate text-[12px] text-sub">{c.does}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-micro font-bold ${state === 'none' ? 'bg-soft text-sub' : 'bg-good-soft text-good'}`}>{STATE_LABEL[state]}</span>
                  <span aria-hidden className="w-4 text-center text-sub">{on ? '−' : '+'}</span>
                </button>
                {on && (
                  <div className="coach-fade px-3 pb-4">
                    <ol className="flex flex-col gap-1 rounded-input bg-soft p-3 text-[13px] leading-relaxed text-body">
                      {c.how.map((h, i) => <li key={h}>{i + 1}. {h}</li>)}
                      <li className="text-[12px] text-sub">사이트: {c.site}</li>
                    </ol>
                    {st?.env[c.id] && <p className="mt-2 text-[13px] font-semibold text-good">앱 서버(Vercel)에 키가 있어서 이 기기에 넣지 않아도 돼요.</p>}
                    {c.id === 'instagram' && (
                      <div className="mt-3">
                        {st?.instaLogin ? (
                          <a href="/connect/instagram/login" className={`${BTN.dark} w-full`}>인스타로 로그인</a>
                        ) : (
                          <p className="text-[12px] leading-relaxed text-sub">[인스타로 로그인] 버튼은 앱 서버에 인스타 앱 ID·시크릿이 있을 때 나와요. 지금은 장기 토큰을 붙여 넣어 연결해요.</p>
                        )}
                        {igMsg && <p className="mt-2 rounded-[10px] bg-accent-soft px-3 py-2 text-[13px] text-accent">{igMsg}</p>}
                      </div>
                    )}
                    {c.field && (
                      <div className="mt-3 flex flex-col gap-2">
                        {KEY_FIELDS[c.field].map((f) => (
                          <KeyInput key={f.name} label={f.label} placeholder={f.placeholder} secret={f.secret} value={keys[f.name] ?? ''} onSave={(v) => setKey(f.name, v)} />
                        ))}
                      </div>
                    )}
                    {(c.id === 'claude' || c.id === 'gemini') && (
                      <div className="mt-3">
                        <p className="text-[12px] font-semibold text-sub">둘 다 있으면 먼저 쓸 AI</p>
                        <div className="mt-1.5 flex gap-1.5">
                          <Chip on={(keys.aiProvider ?? st?.aiDefault ?? 'claude') !== 'gemini'} onClick={() => setKey('aiProvider', 'claude')}>Claude</Chip>
                          <Chip on={(keys.aiProvider ?? st?.aiDefault) === 'gemini'} onClick={() => setKey('aiProvider', 'gemini')}>Gemini</Chip>
                        </div>
                      </div>
                    )}
                    <button type="button" disabled={t === 'busy'} onClick={() => void test(c.id)} className={`${BTN.outline} mt-3 min-h-12 w-full`}>{t === 'busy' ? '확인 중…' : '연결 확인'}</button>
                    {t && t !== 'busy' && <p className={`coach-fade mt-2 text-[13px] font-semibold ${t.ok ? 'text-good' : 'text-bad'}`}>{t.ok ? '✓ ' : '✕ '}{t.message}</p>}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Panel>

      {/* 앱 상태 점검 */}
      <Panel className="coach-rise">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[17px] font-bold">앱 상태 점검</p>
            <p className="mt-0.5 text-[13px] text-sub">기능마다 실제로 도는지, 기본값으로 도는지 한 번에 확인해요</p>
          </div>
        </div>
        <button type="button" disabled={healthBusy} onClick={() => void runHealth()} className={`${BTN.dark} mt-3 w-full`}>{healthBusy ? '점검 중…' : '전체 점검하기'}</button>
        {health && (
          <ul className="coach-fade mt-3 flex flex-col divide-y divide-line rounded-input border border-line">
            {health.map((h) => (
              <li key={h.label} className="flex items-start gap-2 px-3 py-2.5 text-[13px]">
                <span className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-micro font-bold ${h.ok ? 'bg-good text-bg' : 'bg-off text-ink'}`}>{h.ok ? '✓' : '–'}</span>
                <span className="w-28 shrink-0 font-semibold">{h.label}</span>
                <span className="min-w-0 flex-1 text-body">{h.state}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel className="coach-rise p-2">
        <div className="flex flex-col">
          <Row href="/demo">시연 순서·엔딩 카드</Row>
          <Row href={mounted ? `/c/pop?r=${s.room}` : '#'}>손님 예약 화면 열기 (이 기기)</Row>
          <button type="button" disabled={s.weekOffset >= 4} onClick={() => { skipFourWeeks(); router.push('/result#month'); }} className="flex min-h-13 items-center justify-between rounded-input px-3 text-left text-[15px] font-semibold disabled:text-sub">
            4주 넘기기 (기록 채우기)<span className="text-sub">{s.weekOffset >= 4 ? '완료' : '⏩'}</span>
          </button>
          <button type="button" onClick={() => clearKeys()} className="flex min-h-13 items-center justify-between rounded-input px-3 text-left text-[15px] font-semibold">
            이 기기에 저장한 키 모두 지우기<span className="text-sub">⌫</span>
          </button>
          <button type="button" onClick={() => setResetAsk(true)} className="flex min-h-13 items-center justify-between rounded-input px-3 text-left text-[15px] font-semibold text-bad">
            처음부터 다시 (초기화)<span>↺</span>
          </button>
        </div>
        <p className="px-3 pb-2 text-[12px] leading-relaxed text-sub">로그인 없이 이 기기에 기록을 저장해요. 손님 예약은 방 번호 <b>{mounted ? s.room : ''}</b>로 들어와요.</p>
      </Panel>
        </div>
      )}

      <Sheet open={storeEdit} onClose={() => setStoreEdit(false)} title="우리 가게 정보">
        {mounted && brief && (
          <>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Field label="가게 이름 (바꿀 때만)" value={s.profile.storeName ?? ''} placeholder={s.place?.name || STORE.name} onChange={(v) => patch.profile({ storeName: v.slice(0, 30) || undefined })} />
              <Field label="대표 메뉴" value={s.profile.signature ?? ''} placeholder={brief.signature || '예: 딸기 케이크'} onChange={(v) => patch.profile({ signature: v.slice(0, 20) || undefined })} />
              <Field label="라스트오더" value={s.profile.lastOrder} placeholder="21:20" onChange={(v) => patch.profile({ lastOrder: v.slice(0, 5) })} />
              <label className="flex flex-col gap-1 text-[12px] font-semibold text-sub">
                쉬는 날
                <select value={s.profile.closedDay} onChange={(e) => patch.profile({ closedDay: e.target.value })} className="min-h-11 rounded-[10px] border border-line bg-bg px-2 text-[15px] font-normal text-ink">
                  {CLOSED_DAYS.map((d) => <option key={d}>{d}</option>)}
                </select>
              </label>
            </div>
            <p className="mt-4 text-[12px] font-semibold text-sub">AI가 쓰는 말투</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {TONES.map((t) => <Chip key={t.id} on={s.profile.tone === t.id} onClick={() => patch.profile({ tone: t.id })}>{t.label}</Chip>)}
            </div>
            <p className="mt-2 rounded-input bg-soft px-3 py-2 text-[13px] text-body">예: {TONES.find((t) => t.id === s.profile.tone)?.sample}</p>
          </>
        )}
        <Link href="/check#pick" className={`${BTN.outline} mt-4 min-h-12 w-full`}>지도에서 다시 고르기</Link>
      </Sheet>

      <Sheet open={resetAsk} onClose={() => setResetAsk(false)} title="처음부터 다시 할까요?">
        <p className="text-[15px] text-body">이 기기의 기록(가게 선택, 점검, 미션, 콘텐츠, QR 예약)을 모두 지워요. API 키는 남겨 둬요.</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setResetAsk(false)} className={BTN.outline}>그대로 두기</button>
          <button type="button" onClick={() => { resetCoach(); router.replace('/start'); }} className={BTN.dark}>지우고 시작</button>
        </div>
      </Sheet>
    </main>
  );
}

function Row({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="flex min-h-13 items-center justify-between rounded-input px-3 text-[15px] font-semibold">{children}<span className="text-sub">›</span></Link>;
}

function Field({ label, value, placeholder, onChange }: { label: string; value: string; placeholder: string; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-1 text-[12px] font-semibold text-sub">
      {label}
      <input value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="min-h-11 min-w-0 rounded-[10px] border border-line bg-bg px-2.5 text-[15px] font-normal text-ink outline-none focus:border-accent" />
    </label>
  );
}

/** 키 입력 칸: 저장된 키는 끝 4자리만 보여 주고, 고칠 때만 다시 입력 */
function KeyInput({ label, placeholder, secret, value, onSave }: { label: string; placeholder: string; secret: boolean; value: string; onSave: (v: string) => void }) {
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState(!value);
  const masked = value ? (secret ? `••••${value.slice(-4)}` : value) : '';
  if (!editing && value) {
    return (
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1">
          <span className="block text-[12px] font-semibold text-sub">{label}</span>
          <span className="block truncate text-[14px] font-semibold">{masked}</span>
        </span>
        <button type="button" onClick={() => { setDraft(''); setEditing(true); }} className="min-h-10 rounded-[10px] border border-off px-3 text-[13px] font-bold">바꾸기</button>
        <button type="button" onClick={() => onSave('')} className="min-h-10 rounded-[10px] px-2 text-[13px] font-bold text-bad">지우기</button>
      </div>
    );
  }
  return (
    <form className="flex flex-col gap-1" onSubmit={(e) => { e.preventDefault(); onSave(draft); setEditing(false); }}>
      <span className="text-[12px] font-semibold text-sub">{label}</span>
      <div className="flex gap-2">
        <input type={secret ? 'password' : 'text'} autoComplete="off" spellCheck={false} value={draft} placeholder={placeholder} onChange={(e) => setDraft(e.target.value.trim())}
          className="min-h-11 min-w-0 flex-1 rounded-[10px] border border-line bg-bg px-2.5 text-[14px] outline-none focus:border-accent" />
        <button type="submit" disabled={!draft} className="min-h-11 shrink-0 rounded-[10px] bg-ink px-3.5 text-[14px] font-bold text-bg disabled:bg-off">저장</button>
      </div>
    </form>
  );
}

/** 지도 키는 브라우저에서만 확인할 수 있다 (지도 스크립트를 불러 인증 실패 여부를 본다) */
async function testMapKey(id: string): Promise<{ ok: boolean; message: string }> {
  if (!id) return { ok: false, message: '지도 Client ID가 없어요' };
  const { loadNaverMaps } = await import('@/components/coach/NaverMap');
  const r = await loadNaverMaps(id);
  return r.ok ? { ok: true, message: '지도를 불러왔어요' } : { ok: false, message: r.reason };
}

/**
 * 키 여러 개를 한 번에 넣기 (.env 형식: 줄마다 이름=값).
 * 예: NAVER_SEARCH_CLIENT_ID=… / NAVER_SEARCH_CLIENT_SECRET=… / ANTHROPIC_API_KEY=… / NCP_MAP_KEY_ID=… / DATA_GO_KR_KEY=…
 * 넣은 키는 이 기기에만 저장한다. [Vercel용으로 복사]로 같은 형식을 복사해 Vercel 환경 변수 화면에 한 번에 붙여 넣을 수 있다.
 */
function BulkKeys({ keys }: { keys: Keys }) {
  const [text, setText] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const apply = () => {
    const { found, unknown } = parseKeyBlock(text);
    const names = Object.keys(found) as KeyName[];
    names.forEach((k) => setKey(k, found[k] ?? ''));
    setText('');
    setMsg(names.length
      ? { ok: true, text: `키 ${names.length}개를 넣었어요${unknown.length ? ` · 모르는 이름 ${unknown.length}개는 건너뛰었어요 (${unknown.slice(0, 3).join(', ')})` : ''}` }
      : { ok: false, text: '알아들은 키가 없어요. "이름=값" 형식으로 한 줄에 하나씩 넣어 주세요.' });
  };
  const copy = async () => {
    const block = toEnvBlock(keys);
    if (!block) { setMsg({ ok: false, text: '이 기기에 넣은 키가 없어요' }); return; }
    try {
      await navigator.clipboard.writeText(block);
      setMsg({ ok: true, text: 'Vercel → Settings → Environment Variables 화면에 그대로 붙여 넣으면 한 번에 들어가요' });
    } catch {
      setMsg({ ok: false, text: '복사하지 못했어요. 브라우저가 클립보드를 막았어요' });
    }
  };
  return (
    <Panel className="coach-rise">
      <p className="text-[16px] font-bold">키 한 번에 넣기</p>
      <p className="mt-0.5 text-[12px] leading-relaxed text-sub">네이버 검색(플레이스 정보)·지도·공공데이터·Claude·Gemini·인스타 키를 한 줄에 하나씩 &ldquo;이름=값&rdquo;으로 붙여 넣어요. .env 파일 내용을 그대로 붙여도 돼요.</p>
      <label htmlFor="bulk-keys" className="sr-only">키 여러 개</label>
      <textarea id="bulk-keys" value={text} onChange={(e) => setText(e.target.value)} rows={5} spellCheck={false} autoComplete="off"
        placeholder={'NAVER_SEARCH_CLIENT_ID=…\nNAVER_SEARCH_CLIENT_SECRET=…\nNCP_MAP_KEY_ID=…\nDATA_GO_KR_KEY=…\nANTHROPIC_API_KEY=sk-ant-…'}
        className="mt-3 w-full rounded-input bg-soft px-3 py-2.5 font-mono text-[13px] leading-relaxed outline-none focus:ring-2 focus:ring-accent" />
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => void copy()} className={BTN.outline}>Vercel용 복사</button>
        <button type="button" disabled={!text.trim()} onClick={apply} className={BTN.primary}>한 번에 넣기</button>
      </div>
      {msg && <p className={`coach-fade mt-2 text-[13px] font-semibold ${msg.ok ? 'text-good' : 'text-bad'}`}>{msg.text}</p>}
    </Panel>
  );
}
