export type ApiError = { message?: string; errors?: Record<string, string[]> };
type ApiInit = { method?: string; body?: string; headers?: Record<string, string> };
export async function api<T>(path: string, init: ApiInit = {}): Promise<T> {
  const token = window.document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';
  const response = await window.fetch(path, {
    ...init, credentials: 'same-origin',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-CSRF-TOKEN': token, 'X-Requested-With': 'XMLHttpRequest', ...init.headers },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(payload.message || 'تعذر إكمال الطلب.'), { status: response.status, payload });
  return payload as T;
}
