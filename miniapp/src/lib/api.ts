import { getWebApp } from '@/hooks/useTelegram';

export class ApiError extends Error {
  code: string;
  status: number;
  constructor(code: string, status: number) {
    super(code);
    this.code = code;
    this.status = status;
  }
}

async function request<T>(path: string, init: { method?: string; body?: unknown; form?: FormData } = {}): Promise<T> {
  const headers: Record<string, string> = { 'X-Telegram-Init-Data': getWebApp()?.initData || '' };
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method: init.method || 'GET',
      headers,
      body: init.form || (init.body !== undefined ? JSON.stringify(init.body) : undefined),
      cache: 'no-store',
    });
  } catch {
    throw new ApiError('NETWORK', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data?.error || 'SERVER_ERROR', res.status);
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body: body ?? {} }),
  upload: <T>(path: string, file: Blob) => {
    const form = new FormData();
    form.append('file', file, file.type === 'application/pdf' ? 'chek.pdf' : 'chek.jpg');
    return request<T>(path, { method: 'POST', form });
  },
  patch: <T>(path: string, body: unknown) => request<T>(path, { method: 'PATCH', body }),
};
