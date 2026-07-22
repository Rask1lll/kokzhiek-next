const TOKEN_KEY = "token";
const TOKEN_MAX_AGE = 60 * 60 * 24 * 7; // 7 дней

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${TOKEN_KEY}=([^;]*)`)
  );
  return match ? match[1] : null;
}

export function getLocale(): string {
  if (typeof window === "undefined") return "ru";
  const match = document.cookie.match(/(?:^|; )locale=([^;]*)/);
  return match ? match[1] : "ru";
}

/** remember = false: вход живёт, пока не закрыт браузер. */
export function setToken(token: string, remember = true): void {
  const maxAge = remember ? `; max-age=${TOKEN_MAX_AGE}` : "";
  document.cookie = `${TOKEN_KEY}=${token}; path=/${maxAge}`;
}

export function removeToken(): void {
  document.cookie = `${TOKEN_KEY}=; path=/; max-age=0`;
}

export function getAuthHeaders() {
  const token = getToken();
  const locale = getLocale();
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    Accept: "application/json",
    "Accept-Language": locale,
  };
}

export function getAuthHeadersFormdata() {
  const token = getToken();
  const locale = getLocale();
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
    "Accept-Language": locale,
  };
}

export function getHeaders() {
  const locale = getLocale();
  return {
    "Content-Type": "application/json",
    Accept: "application/json",
    "Accept-Language": locale,
  };
}
