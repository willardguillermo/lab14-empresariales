import axios from 'axios';
import { getToken } from './authStorage';

// Base URL in ONE place: every service builds on this instance.
export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Every request that leaves the client carries the token when there is one. Endpoints that do not
// need an identity simply ignore it; the ones protected with IsAuthenticated require it.
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Token ${token}`;
  return config;
});

// A 401 on a request that DID send a token means the token is no longer valid (logout elsewhere,
// deleted by the admin...). Whoever registers here (AuthContext) closes the local session.
let unauthorizedHandler = null;
export function onUnauthorized(handler) {
  unauthorizedHandler = handler;
}
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const sentToken = Boolean(error.config?.headers?.Authorization);
    if (error.response?.status === 401 && sentToken && unauthorizedHandler) unauthorizedHandler();
    return Promise.reject(error);
  },
);

/** Turns an Axios error into a message a person can read. */
export function describeError(error, fallback = 'Ocurrió un error inesperado.') {
  if (!error.response) {
    return 'No hay conexión con el servidor. ¿Está corriendo Django en el puerto 8000?';
  }
  const data = error.response.data;
  if (data?.detail) return data.detail;
  if (data && typeof data === 'object') {
    const first = Object.values(data).flat()[0];
    if (typeof first === 'string') return first;
  }
  return fallback;
}

export default api;
