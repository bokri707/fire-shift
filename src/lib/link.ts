import { PLAY_URL, SITE_URL } from '../config';

interface Loc { origin?: string; search?: string }

const loc = (): Loc => (globalThis as unknown as { location?: Loc }).location || {};

/** 웹에서 주소에 붙은 ?code=초대코드 를 읽습니다. */
export function codeFromUrl(): string {
  const m = /[?&]code=([^&#]+)/.exec(loc().search || '');
  if (!m) return '';
  try { return decodeURIComponent(m[1]); } catch (e) { return ''; }
}

/** 초대 코드가 들어간 바로 열리는 주소. 웹이면 지금 주소를, 앱이면 config의 SITE_URL을 씁니다. */
export function inviteLink(code: string): string {
  const o = loc().origin;
  const base = o && o.indexOf('http') === 0 ? o : SITE_URL.replace(/\/+$/, '');
  return base ? base + '/?code=' + encodeURIComponent(code) : '';
}

/** 구글 플레이 설치 주소에 초대 코드를 실어 보냅니다. 설치 뒤 앱을 처음 열면 코드가 자동으로 채워집니다. */
export function playInviteLink(code: string): string {
  return PLAY_URL + '&referrer=' + encodeURIComponent('code=' + code);
}

/** 주소(웹 주소나 fireshift://join?code=...)에서 초대 코드를 꺼냅니다. */
export function codeFromLink(url: string): string {
  const m = /[?&]code=([^&#]+)/.exec(url || '');
  if (!m) return '';
  try { return decodeURIComponent(m[1]); } catch (e) { return ''; }
}

/**
 * 안드로이드 폰 브라우저용 "앱 열기" 주소입니다.
 * 앱이 깔려 있으면 앱이 열리면서 초대 코드가 들어가고(fireshift://join?code=...),
 * 앱이 없으면 구글 플레이 설치 화면으로 갑니다(설치 뒤 처음 열 때 코드가 자동으로 채워짐).
 */
export function appOpenLink(code: string): string {
  return 'intent://join?code=' + encodeURIComponent(code)
    + '#Intent;scheme=fireshift;package=kr.fireshift.app;S.browser_fallback_url=' + encodeURIComponent(playInviteLink(code)) + ';end';
}

/** 가입을 마치면 주소의 ?code= 를 지웁니다. */
export function clearCodeFromUrl(): void {
  const g = globalThis as unknown as { history?: { replaceState?: (a: unknown, b: string, c: string) => void }; location?: { pathname?: string } };
  try { if (g.history && g.history.replaceState) g.history.replaceState(null, '', (g.location && g.location.pathname) || '/'); } catch (e) { /* 무시 */ }
}

interface Web { navigator?: { userAgent?: string }; location?: { href?: string }; sessionStorage?: { getItem: (k: string) => string | null; setItem: (k: string, v: string) => void } }
const web = (): Web => globalThis as unknown as Web;

/** 카카오톡 안의 브라우저로 열었는지 (여기서는 저장된 정보가 쉽게 사라집니다) */
export function inKakaoBrowser(): boolean {
  const ua = (web().navigator && web().navigator!.userAgent) || '';
  return /KAKAOTALK/i.test(ua);
}

/** 카카오톡 브라우저에서 지금 주소를 기본 브라우저(크롬 등)로 다시 엽니다. */
export function openInExternalBrowser(): void {
  const w = web();
  const href = (w.location && w.location.href) || '';
  if (!href || !w.location) return;
  w.location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(href);
}

/** 안드로이드 폰인지 */
export function onAndroidWeb(): boolean {
  const ua = (web().navigator && web().navigator!.userAgent) || '';
  return /Android/i.test(ua);
}

/**
 * 안드로이드 폰 브라우저에서 초대 링크(?code=)로 들어오면, 한 번만 자동으로 앱(없으면 구글 플레이)으로 넘깁니다.
 * 카카오톡 안 브라우저에서는 먼저 크롬 등으로 넘어간 뒤에 합니다.
 */
export function autoOpenApp(): void {
  const code = codeFromUrl();
  if (!code || !onAndroidWeb() || inKakaoBrowser()) return;
  const w = web();
  const ss = w.sessionStorage;
  try {
    if (ss && ss.getItem('fs-app') === '1') return;
    if (ss) ss.setItem('fs-app', '1');
  } catch (e) { /* 저장 불가면 그냥 진행 */ }
  try { if (w.location) w.location.href = appOpenLink(code); } catch (e) { /* 열리지 않으면 웹 그대로 */ }
}

/** 카카오톡 브라우저면 한 번만 자동으로 외부 브라우저로 넘깁니다. */
export function autoLeaveKakao(): void {
  if (!inKakaoBrowser()) return;
  const ss = web().sessionStorage;
  try {
    if (ss && ss.getItem('fs-ext') === '1') return;
    if (ss) ss.setItem('fs-ext', '1');
  } catch (e) { /* 저장 불가면 그냥 진행 */ }
  openInExternalBrowser();
}
