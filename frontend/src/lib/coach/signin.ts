/**
 * 시연용 로그인 표시. 기록(가게·진단·미션)은 그대로 두고, 앱을 새로 열 때마다 로그인 화면부터 보이게 한다.
 * 탭(브라우저 세션)이 살아 있는 동안만 유지한다. 저장소를 못 쓰는 환경이면 로그인한 것으로 본다.
 */
const KEY = 'maco-signed-in';

export function isSignedIn(): boolean {
  try {
    return sessionStorage.getItem(KEY) === '1';
  } catch {
    return true;
  }
}

export function markSignedIn() {
  try {
    sessionStorage.setItem(KEY, '1');
  } catch { /* 저장 못 해도 화면은 동작 */ }
}
