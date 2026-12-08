export async function api<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    credentials: 'include',
    headers: { ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...options.headers },
    ...options,
  });
  if (response.status === 204) return undefined as T;
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || 'The request could not be completed.');
  return body as T;
}

export async function uploadImage(file: File): Promise<string> {
  const form = new FormData(); form.append('image', file);
  const result = await api<{ imageUrl: string }>('/api/upload', { method: 'POST', body: form });
  return result.imageUrl;
}
