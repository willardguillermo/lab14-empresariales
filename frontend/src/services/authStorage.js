// The identity lives in React state (AuthContext) and is mirrored in localStorage so a reload keeps
// the session. The Axios interceptor reads it from here, outside React.
const KEY = 'shop.auth';

export function loadAuth() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return saved?.token && saved?.user ? saved : null;
  } catch {
    return null;
  }
}

export function saveAuth(auth) {
  localStorage.setItem(KEY, JSON.stringify(auth));
}

export function clearAuth() {
  localStorage.removeItem(KEY);
}

export function getToken() {
  return loadAuth()?.token ?? null;
}
