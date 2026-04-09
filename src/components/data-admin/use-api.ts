"use client";

type ApiResult<T> =
  | ({ ok: true } & T)
  | { ok: false; error: string };

export async function apiFetch<T extends Record<string, unknown> = Record<string, unknown>>(
  url: string,
  init?: RequestInit,
): Promise<ApiResult<T>> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const json = (await res.json()) as T & { ok?: boolean; error?: string };
  if (!res.ok || json.ok === false) {
    return { ok: false, error: json.error ?? res.statusText };
  }
  return { ok: true, ...(json as T) };
}

export async function apiFormRaw(url: string, formData: FormData) {
  const res = await fetch(url, { method: "POST", body: formData });
  const json = await res.json();
  if (!res.ok) {
    return { ok: false as const, error: (json as { error?: string }).error ?? res.statusText };
  }
  return { ok: true as const, ...(json as Record<string, unknown>) };
}
