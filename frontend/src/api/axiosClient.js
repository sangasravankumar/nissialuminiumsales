import axios from 'axios';

function resolveApiBaseUrl() {
  const raw = (import.meta.env.VITE_API_BASE_URL || '').trim();
  if (!raw) return '/api/v1';
  const withProtocol =
    /^https?:\/\//i.test(raw) || raw.startsWith('/') ? raw : `https://${raw}`;
  const cleaned = withProtocol.replace(/\/+$/, '');
  return cleaned.endsWith('/api/v1') ? cleaned : `${cleaned}/api/v1`;
}

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: 90000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const PUBLIC_AUTH_PATHS = [
  '/auth/admin/login',
  '/auth/shop/login',
  '/auth/shop/forgot-password',
];

// Wake up free-tier backend immediately when web app loads
if (typeof window !== 'undefined') {
  api.get('/public/health', { timeout: 60000 }).catch(() => {});
}

api.interceptors.request.use((config) => {
  const url = config.url || '';
  const isPublicEndpoint =
    PUBLIC_AUTH_PATHS.some((path) => url.startsWith(path)) || url.startsWith('/public/');
  const token = localStorage.getItem('nissi_token');
  if (token && !isPublicEndpoint) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const cfg = error?.config;
    const status = error?.response?.status;
    const method = (cfg?.method || 'get').toLowerCase();
    const url = cfg?.url || '';
    const isIdempotentLogin = url.startsWith('/auth/shop/login') || url.startsWith('/auth/admin/login');
    const retries = cfg?.__retryCount || 0;

    if (
      cfg &&
      (method === 'get' || isIdempotentLogin) &&
      retries < 2 &&
      (!status || status === 502 || status === 503 || status === 504)
    ) {
      cfg.__retryCount = retries + 1;
      await new Promise((r) => setTimeout(r, 2500));
      return api.request(cfg);
    }

    if (status === 401 && !window.location.pathname.includes('/login')) {
      localStorage.removeItem('nissi_token');
      localStorage.removeItem('nissi_user');
    }
    return Promise.reject(error);
  }
);

export const extractErrorMessage = (error, fallback = 'Something went wrong') => {
  const data = error?.response?.data;
  if (data?.fieldErrors) {
    const firstField = Object.values(data.fieldErrors)[0];
    if (firstField) return firstField;
  }
  if (!error?.response && (error?.message === 'Network Error' || error?.code === 'ECONNABORTED')) {
    return 'Server is waking up or unreachable. Please check internet and try again in 20 seconds.';
  }
  return data?.message || error?.message || fallback;
};

export default api;
