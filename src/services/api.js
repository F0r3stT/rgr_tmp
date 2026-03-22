import axios from 'axios';

const API_URL = 'http://localhost:5000';

const api = axios.create({
  baseURL: API_URL,
});

export const extinguisherService = {
  getAll: () => api.get('/extinguishers'),
  getOne: (id) => api.get(`/extinguishers/${id}`),
  create: (data) => api.post('/extinguishers', data),
  update: (id, data) => api.put(`/extinguishers/${id}`, data),
  remove: (id) => api.delete(`/extinguishers/${id}`),
};