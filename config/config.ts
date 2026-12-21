export const CONFIG = {
  API_BASE_URL: 'https://kirbilifesciences.com/urban-estates-api',
  UPLOADS_BASE_URL: 'https://kirbilifesciences.com/urban-estates-api',
  REQUEST_TIMEOUT_MS: 15000,
} as const;

export const ENDPOINTS: Record<string, string> = {
  PROPERTIES: '/properties.php',
  ENQUIRY: '/enquiry.php',
  UPLOAD_PROPERTY: '/upload_property.php',
  ADMIN_USERS: '/users.php',
  LIKE_PROPERTY: '/like_property.php',
  VISITS: '/visits.php', // Server lo file name admin_users.php aithe '/admin_users.php' pettandi
};

export function getApiUrl(endpoint: string): string {
  if (endpoint.startsWith('http://') || endpoint.startsWith('https://')) {
    return endpoint;
  }
  const cleanBase = CONFIG.API_BASE_URL.replace(/\/+$/, '');
  const cleanEndpoint = endpoint.replace(/^\/+/, '');
  return `${cleanBase}/${cleanEndpoint}`;
}

export default CONFIG;