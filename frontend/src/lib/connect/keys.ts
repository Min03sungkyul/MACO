'use client';

/**
 * 설정 탭에서 사장님이 넣은 API 키 (이 기기 localStorage 에만 저장, 담당: 강민국).
 * 호출할 때 x-maco-k-<이름> 헤더로 앱의 Vercel 서버 경로(app/connect)에만 보낸다. 서버에 환경 변수 키가 있으면 그것을 먼저 쓴다.
 */

import { useSyncExternalStore } from 'react';
import { headerOf, type KeyName } from './keyNames';

export type { KeyName };
export type Keys = Partial<Record<KeyName, string>>;

const STORAGE = 'maco-keys-v1';
const EMPTY: Keys = {};
let cache: Keys | null = null;
const listeners = new Set<() => void>();

function read(): Keys {
  if (cache) return cache;
  if (typeof window === 'undefined') return EMPTY;
  try {
    const raw = window.localStorage.getItem(STORAGE);
    cache = raw ? (JSON.parse(raw) as Keys) : {};
  } catch {
    cache = {};
  }
  return cache;
}

export function getKeys(): Keys {
  return read();
}

export function setKey(k: KeyName, value: string) {
  const next = { ...read() };
  const v = value.trim();
  if (v) next[k] = v;
  else delete next[k];
  cache = next;
  try {
    window.localStorage.setItem(STORAGE, JSON.stringify(next));
  } catch {
    // 저장 공간이 막힌 브라우저: 이번 화면에서만 쓴다
  }
  listeners.forEach((l) => l());
}

export function clearKeys() {
  cache = {};
  try {
    window.localStorage.removeItem(STORAGE);
  } catch {
    // 무시
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE) {
      cache = null;
      l();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener('storage', onStorage);
  };
}

export function useKeys(): Keys {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

/** 서버 경로로 보낼 헤더. 헤더에는 ASCII 만 들어갈 수 있어 다른 글자가 섞인 값은 빼고 보낸다 */
export function keyHeaders(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(read()) as [KeyName, string][]) {
    if (v && /^[\x21-\x7e]+$/.test(v)) out[headerOf(k)] = v;
  }
  return out;
}

/** 설정 탭 입력 칸 */
export type KeyField = { name: KeyName; label: string; placeholder: string; secret: boolean };

export const KEY_FIELDS: Record<'naverMap' | 'naverSearch' | 'dataGoKr' | 'claude' | 'gemini' | 'instagram', KeyField[]> = {
  naverMap: [{ name: 'ncpMap', label: '지도 Client ID (NCP Maps)', placeholder: '예: abcd1234ef', secret: false }],
  naverSearch: [
    { name: 'naverId', label: 'Client ID', placeholder: '네이버 개발자센터 애플리케이션', secret: false },
    { name: 'naverSecret', label: 'Client Secret', placeholder: '••••••••', secret: true },
  ],
  dataGoKr: [{ name: 'dataGoKr', label: '일반 인증키 (Encoding 또는 Decoding)', placeholder: '공공데이터포털 마이페이지', secret: true }],
  claude: [{ name: 'anthropic', label: 'API 키', placeholder: 'sk-ant-…', secret: true }],
  gemini: [
    { name: 'gemini', label: 'API 키', placeholder: 'AIza…', secret: true },
    { name: 'geminiModel', label: '모델 (비우면 기본)', placeholder: 'gemini-3.5-flash-lite', secret: false },
  ],
  instagram: [
    { name: 'igToken', label: '장기 액세스 토큰', placeholder: 'IGAA…', secret: true },
    { name: 'igUser', label: '인스타 사용자 ID (비우면 자동)', placeholder: '1784…', secret: false },
  ],
};
