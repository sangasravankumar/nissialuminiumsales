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
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('nissi_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !window.location.pathname.includes('/login')) {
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
  return data?.message || error?.message || fallback;
};

export default api;
