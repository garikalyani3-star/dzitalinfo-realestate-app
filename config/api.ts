import { CONFIG } from './config';

export type ApiRequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: Record<string, any> | FormData;
  params?: Record<string, string | number | boolean | undefined>;
  headers?: Record<string, string>;
};

export function getUploadUrl(filename?: string | null): string {
  if (!filename) return '';
  if (filename.startsWith('http://') || filename.startsWith('https://')) {
    return filename;
  }
  const cleanBase = CONFIG.UPLOADS_BASE_URL.replace(/\/+$/, '');
  const cleanFile = filename.replace(/^\/+/, '');
  return `${cleanBase}/${cleanFile}`;
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { method = 'GET', body, params, headers = {} } = options;

  const queryEntries = params
    ? Object.entries(params).filter(([, value]) => value !== undefined)
    : [];

  const queryString =
    queryEntries.length > 0
      ? '?' +
        new URLSearchParams(
          queryEntries.map(([key, value]) => [key, String(value)])
        ).toString()
      : '';

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  const hasJsonBody = Boolean(body) && !isFormData;

  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    CONFIG.REQUEST_TIMEOUT_MS
  );

  try {
    const cleanBase = CONFIG.API_BASE_URL.replace(/\/+$/, '');
    const cleanEndpoint = endpoint.replace(/^\/+/, '');

    const requestHeaders: Record<string, string> = {
      ...(hasJsonBody ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    };

    const response = await fetch(`${cleanBase}/${cleanEndpoint}${queryString}`, {
      method,
      signal: controller.signal,
      headers: requestHeaders,
      body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
    });

    if (!response.ok) {
      throw new Error(`API request failed with status ${response.status}`);
    }

    return (await response.json()) as T;
  } finally {
    clearTimeout(timeoutId);
  }
}