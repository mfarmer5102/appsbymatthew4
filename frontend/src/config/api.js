import axios from 'axios';
import { readStorage } from '../lib/storage';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:2021/api';

export const ADMIN_CODE_KEY = 'APPSBYMATTHEW_ADMIN_CODE';

const api = axios.create({ baseURL: API_BASE_URL });

api.interceptors.request.use((config) => {
  const adminCode = readStorage(ADMIN_CODE_KEY);
  if (adminCode) config.headers.Authorization = adminCode;
  return config;
});

const resource = (path) => ({
  getAll: (params = {}) => api.get(path, { params }).then((res) => res.data.data ?? []),
  create: (data) => api.post(path, data),
  update: (data) => api.put(path, data),
  delete: (data) => api.delete(path, { data }),
});

export const applicationsAPI = {
  ...resource('/applications'),
  vectorize: () => api.post('/applications/vectorize').then((res) => res.data),
};
export const skillsAPI = resource('/skills');
export const skillTypesAPI = resource('/skill-types');
export const supportStatusAPI = resource('/support-status');

export const adminAPI = {
  /** Resolves true only when the server accepts the stored admin code. */
  verify: () => api.post('/admin/verify').then((res) => res.data?.is_admin === true),
};

// Chat is stateless for the model: each question is answered on its own.
export const chatAPI = {
  sendMessage: (data) => api.post('/chat', data).then((res) => res.data),
};

/** The API's error bodies are plain JSON strings, so they can be shown as they are. */
export const errorMessage = (error, fallback) => {
  const body = error?.response?.data;
  return typeof body === 'string' && body && body.length < 200 ? body : fallback;
};
