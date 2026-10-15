const TOKEN_KEY = "token";
const TOKEN_MAX_AGE = 60 * 60 * 24 * 7; // 7 дней

function readCookie(name: string): string | null {
  if (typeof window === "undefined") return null;
  return document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))?.[1] ?? null;
}

export const getToken = () => readCookie(TOKEN_KEY);

export const getLocale = () => readCookie("locale") ?? "ru";

/** remember = false: вход живёт, пока не закрыт браузер. */
export function setToken(token: string, remember = true): void {
  const maxAge = remember ? `; max-age=${TOKEN_MAX_AGE}` : "";
  document.cookie = `${TOKEN_KEY}=${token}; path=/${maxAge}`;
}

export function removeToken(): void {
  document.cookie = `${TOKEN_KEY}=; path=/; max-age=0`;
}
