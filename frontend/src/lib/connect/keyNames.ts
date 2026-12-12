/** 설정 탭에서 넣는 키 이름 (화면·서버 공통). 서버는 헤더 x-maco-k-<이름> 으로 받는다 */
export type KeyName = 'naverId' | 'naverSecret' | 'ncpMap' | 'dataGoKr' | 'anthropic' | 'gemini' | 'geminiModel' | 'igToken' | 'igUser' | 'aiProvider';

export const headerOf = (k: KeyName) => `x-maco-k-${k.toLowerCase()}`;

/** 환경 변수 이름 (Vercel·.env.example 과 같다) */
export const ENV_NAME: Record<KeyName, string> = {
  naverId: 'NAVER_SEARCH_CLIENT_ID',
  naverSecret: 'NAVER_SEARCH_CLIENT_SECRET',
  dataGoKr: 'DATA_GO_KR_KEY',
  anthropic: 'ANTHROPIC_API_KEY',
  gemini: 'GEMINI_API_KEY',
  geminiModel: 'GEMINI_MODEL',
  igToken: 'INSTAGRAM_TOKEN',
  igUser: 'INSTAGRAM_USER_ID',
  aiProvider: 'CONNECT_AI_PROVIDER',
  ncpMap: 'NCP_MAP_KEY_ID',
};

/**
 * 키 여러 개를 한 번에 붙여 넣은 글을 읽는다.
 * `NAVER_SEARCH_CLIENT_ID=abc` 처럼 .env 형식(줄마다 이름=값)이면 된다. `export `, 따옴표, # 주석은 무시한다.
 * 환경 변수 이름과 화면 키 이름(naverId 등) 둘 다 알아듣는다. 모르는 이름은 unknown 으로 돌려준다.
 */
export function parseKeyBlock(text: string): { found: Partial<Record<KeyName, string>>; unknown: string[] } {
  const byName = new Map<string, KeyName>();
  for (const [k, env] of Object.entries(ENV_NAME) as [KeyName, string][]) {
    byName.set(env.toUpperCase(), k);
    byName.set(k.toUpperCase(), k);
  }
  const found: Partial<Record<KeyName, string>> = {};
  const unknown: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = line.replace(/^export\s+/, '').match(/^([A-Za-z_][A-Za-z0-9_]*)\s*[=:]\s*(.*)$/);
    if (!m) continue;
    const value = m[2].trim().replace(/^(['"])(.*)\1$/, '$2').trim();
    const key = byName.get(m[1].toUpperCase());
    if (!key) { unknown.push(m[1]); continue; }
    if (value) found[key] = value;
  }
  return { found, unknown };
}

/** 이 기기에 넣은 키를 Vercel 환경 변수에 붙여 넣을 .env 형식으로 바꾼다 */
export function toEnvBlock(keys: Partial<Record<KeyName, string>>): string {
  return (Object.entries(keys) as [KeyName, string][]).filter(([, v]) => v).map(([k, v]) => `${ENV_NAME[k]}=${v}`).join('\n');
}
