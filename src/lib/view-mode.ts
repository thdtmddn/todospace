export const VIEW_COOKIE = "todospace-view"
export const MOBILE_PREFIX = "/m"

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365

/** 내부 모바일 경로(`/m/…`)를 주소창에 보이는 경로로 바꾼다. */
export function toAppPath(pathname: string): string {
  if (pathname === MOBILE_PREFIX) return "/"
  return pathname.startsWith(`${MOBILE_PREFIX}/`)
    ? pathname.slice(MOBILE_PREFIX.length)
    : pathname
}

export function isDesktopViewForced(): boolean {
  return document.cookie.split("; ").includes(`${VIEW_COOKIE}=desktop`)
}

export function showDesktopView(): void {
  document.cookie = `${VIEW_COOKIE}=desktop; path=/; max-age=${ONE_YEAR_SECONDS}; samesite=lax`
  location.reload()
}

export function showDefaultView(): void {
  document.cookie = `${VIEW_COOKIE}=; path=/; max-age=0; samesite=lax`
  location.reload()
}
