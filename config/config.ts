export const CONFIG = {
  API_BASE_URL: 'https://kirbilifesciences.com/urban-estates-api',
  UPLOADS_BASE_URL: 'https://kirbilifesciences.com/urban-estates-api',
  REQUEST_TIMEOUT_MS: 15000,
} as const;

export const ENDPOINTS = {
  PROPERTIES: '/properties.php',
  ENQUIRY: '/enquiry.php',
} as const;

export function getApiUrl(endpoint: string): string {
  if (endpoint.startsWith('http://') || endpoint.startsWith('https://')) {
    return endpoint;
  }
  const cleanBase = CONFIG.API_BASE_URL.replace(/\/+$/, '');
  const cleanEndpoint = endpoint.replace(/^\/+/, '');
  return `${cleanBase}/${cleanEndpoint}`;
}

export default CONFIG;