import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { onUnauthorized } from '../services/api';
import * as authService from '../services/authService';
import { clearAuth, loadAuth, saveAuth } from '../services/authStorage';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Read localStorage once, when the app starts: the identity is NOT asked to the server on
  // every screen. The token is checked by the API itself on each protected request.
  const [auth, setAuth] = useState(loadAuth);

  const login = useCallback(async (username, password) => {
    const data = await authService.login(username, password);
    saveAuth(data);
    setAuth(data);
    return data.user;
  }, []);

  const endLocalSession = useCallback(() => {
    clearAuth();
    setAuth(null);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Even if the server is down, the local session ends.
    }
    endLocalSession();
  }, [endLocalSession]);

  useEffect(() => onUnauthorized(endLocalSession), [endLocalSession]);

  const value = useMemo(
    () => ({ user: auth?.user ?? null, token: auth?.token ?? null, isAuthenticated: Boolean(auth), login, logout }),
    [auth, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
