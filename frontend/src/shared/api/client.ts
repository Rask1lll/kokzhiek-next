import { API_URL } from "@/shared/config";
import { getLocale, getToken } from "./session";

/** Ошибки по полям формы: { email: ["Такой email уже занят"] } */
export type FieldErrors = Record<string, string[]>;

export type ApiFailure = {
  success: false;
  /** Код ответа. 0 - до сервера не дошли */
  status: number;
  /** Текст на языке интерфейса, его можно показывать как есть */
  message: string;
  errors: FieldErrors;
};

export type ApiResult<T> = { success: true; data: T } | ApiFailure;

type Query = Record<string, string | number | null | undefined>;

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Обычный объект уходит как JSON, FormData - как есть */
  body?: unknown;
  /** Пустые значения в адрес не попадают */
  query?: Query;
};

const NO_ANSWER: Record<string, string> = {
  ru: "Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.",
  kk: "Сервермен байланыс жоқ. Интернетті тексеріп, қайталап көріңіз.",
};

const failure = (status: number, json?: { message?: string; messages?: string[]; errors?: FieldErrors }): ApiFailure => ({
  success: false,
  status,
  message: json?.message || json?.messages?.[0] || NO_ANSWER[getLocale()] || NO_ANSWER.ru,
  errors: json?.errors ?? {},
});

function buildUrl(path: string, query: Query = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (value) params.set(key, String(value));
  const search = params.toString();
  return `${API_URL}${path}${search && `?${search}`}`;
}

/**
 * Единственное место, откуда фронт ходит в API. Исключений не бросает:
 * и отказ сервера, и обрыв сети приходят как { success: false }.
 */
export async function request<T = null>(
  path: string,
  { method = "GET", body, query }: RequestOptions = {}
): Promise<ApiResult<T>> {
  const token = getToken();
  const isForm = body instanceof FormData;

  try {
    const res = await fetch(buildUrl(path, query), {
      method,
      headers: {
        Accept: "application/json",
        "Accept-Language": getLocale(),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(!isForm && { "Content-Type": "application/json" }),
      },
      body: isForm ? body : body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : null;
    if (!res.ok || json?.success === false) return failure(res.status, json);
    // Ручки /password/* кладут поля в корень ответа, остальные - в data
    return { success: true, data: json && "data" in json ? json.data : json };
  } catch (error) {
    console.error(`${method} ${path}:`, error);
    return failure(0);
  }
}

/** Собирает multipart-форму, пропуская незаполненные поля */
export function toFormData(fields: Record<string, string | number | File | null | undefined>) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null || value === "") continue;
    form.append(key, value instanceof File ? value : String(value));
  }
  return form;
}
