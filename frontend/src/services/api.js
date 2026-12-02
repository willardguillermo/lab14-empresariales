import axios from 'axios';

// Base URL in ONE place: every service builds on this instance.
export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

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
