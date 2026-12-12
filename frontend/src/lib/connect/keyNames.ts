/** 설정 탭에서 넣는 키 이름 (화면·서버 공통). 서버는 헤더 x-maco-k-<이름> 으로 받는다 */
export type KeyName = 'naverId' | 'naverSecret' | 'ncpMap' | 'dataGoKr' | 'anthropic' | 'gemini' | 'geminiModel' | 'igToken' | 'igUser' | 'aiProvider';

export const headerOf = (k: KeyName) => `x-maco-k-${k.toLowerCase()}`;
