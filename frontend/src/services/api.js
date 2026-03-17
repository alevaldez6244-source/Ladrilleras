import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8000/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    const xEmpresaId = localStorage.getItem('x-empresa-id');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (xEmpresaId) {
      config.headers['X-Empresa-Id'] = xEmpresaId;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
