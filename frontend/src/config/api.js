import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:2021/api';

const api = axios.create({ baseURL: API_BASE_URL });

const resource = (path) => ({
  getAll: (params = {}) => api.get(path, { params }).then((res) => res.data.data ?? []),
});

export const applicationsAPI = resource('/applications');
export const skillsAPI = resource('/skills');

// The API keeps the conversation: turns with the same session_id are remembered.
export const chatAPI = {
  sendMessage: (data) => api.post('/chat', data).then((res) => res.data),
};
