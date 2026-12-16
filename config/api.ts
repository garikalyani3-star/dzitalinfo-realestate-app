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
  const cleanFile = filename.replace(/^\/+/, '');
  return `${CONFIG.UPLOADS_BASE_URL}/${cleanFile}`;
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

  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    CONFIG.REQUEST_TIMEOUT_MS
  );

  try {
    const response = await fetch(
      `${CONFIG.API_BASE_URL}/${endpoint.replace(/^\/+/, '')}${queryString}`,
      {
        method,
        signal: controller.signal,
        headers: {
          ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
          ...headers,
        },
        body: body
          ? isFormData
            ? body
            : JSON.stringify(body)
          : undefined,
      }
    );

    if (!response.ok) {
      throw new Error(`API request failed with status ${response.status}`);
    }

    return (await response.json()) as T;
  } finally {
    clearTimeout(timeoutId);
  }
}