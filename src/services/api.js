// src/services/api.js
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
  
const api = axios.create({
  baseURL: API_URL,
});

// 1. Добавляем токен к каждому запросу перед отправкой
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 2. Ловим ошибки от сервера (особенно 401 - Нет доступа)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Если сервер ответил ошибкой авторизации
    if (error.response && (error.response.status === 401 || error.response.status === 403)) {
      localStorage.removeItem('token'); // Удаляем невалидный токен
      window.location.href = '/login'; // Жесткий редирект на страницу входа
    }
    return Promise.reject(error);
  }
);


// Сервисы для авторизации
export const authService = {
  login: (data) => api.post('/login', data),
  registerInit: (data) => api.post('/register-init', data), // 2FA Этап 1
  registerVerify: (data) => api.post('/register-verify', data), // 2FA Этап 2
};
export const sensorService = {
  getAll: () => api.get('/sensors'),
  getOne: (id) => api.get(`/sensors/${id}`),
  create: (data) => api.post('/sensors', data), // Добавлено
  update: (id, data) => api.put(`/sensors/${id}`, data), // Добавлено
  remove: (id) => api.delete(`/sensors/${id}`), // Добавлено
  changeStatus: (id, status) => api.put(`/sensors/${id}/status`, { status }),
};

export const extinguisherService = {
  getAll: () => api.get('/extinguishers'),
  getOne: (id) => api.get(`/extinguishers/${id}`),
  create: (data) => api.post('/extinguishers', data),
  update: (id, data) => api.put(`/extinguishers/${id}`, data),
  remove: (id) => api.delete(`/extinguishers/${id}`),
};
export const notificationService = {
  getReadIds: () => api.get('/notifications/read'),
  markAsRead: (ids) => api.post('/notifications/read', { ids })
};
export const auditService = {
  getAll: () => api.get('/audit-logs'),
};

export default api;