import axios from 'axios';

const DEFAULT_PROD_API = 'https://nissialuminiumsales-services.onrender.com/api/v1';

function resolveApiBaseUrl() {
  const raw = (import.meta.env.VITE_API_BASE_URL || DEFAULT_PROD_API).trim();
  const withProtocol =
    /^https?:\/\//i.test(raw) || raw.startsWith('/') ? raw : `https://${raw}`;
  const cleaned = withProtocol.replace(/\/+$/, '');
  return cleaned.endsWith('/api/v1') ? cleaned : `${cleaned}/api/v1`;
}

const API_BASE_URL = resolveApiBaseUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 90000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const PUBLIC_AUTH_PATHS = ['/auth/shop/login', '/auth/shop/forgot-password'];

// Fast short-lived GET cache (20s TTL) automatically cleared on any write or logout
const GET_CACHE_TTL_MS = 20000;
const getCache = new Map();

export function clearApiCache() {
  getCache.clear();
}

export async function cachedGet(url, params = {}, options = {}) {
  const { ttlMs = GET_CACHE_TTL_MS, bypassCache = false } = options;
  const cacheKey = `${url}?${JSON.stringify(params || {})}`;
  if (!bypassCache && ttlMs > 0) {
    const entry = getCache.get(cacheKey);
    if (entry && entry.expiresAt > Date.now()) {
      return entry.data;
    }
  }
  const res = await api.get(url, { params });
  const payload = res.data.data;
  if (ttlMs > 0) {
    getCache.set(cacheKey, {
      data: payload,
      expiresAt: Date.now() + ttlMs,
    });
  }
  return payload;
}

// Fire-and-forget ping on app open so free-tier Render server wakes up before login
let warmedUp = false;
export function warmupBackend() {
  if (warmedUp) return;
  warmedUp = true;
  api.get('/public/health', { timeout: 45000 }).catch(() => {
    warmedUp = false;
  });
}

api.interceptors.request.use((config) => {
  const url = config.url || '';
  const method = (config.method || 'get').toLowerCase();
  if (method !== 'get') {
    clearApiCache();
  }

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

    // Auto-retry up to 2 times on Render cold-start 502/503/504 or proxy network drops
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
      clearApiCache();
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
