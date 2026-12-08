import React, { createContext, useCallback, useContext, useState } from 'react';

const AuthContext = createContext(null);
const storageKey = 'medislot-session';

function readSession() {
  try {
    const session = JSON.parse(sessionStorage.getItem(storageKey));
    if (session?.user && session?.token) return session;
  } catch {
    // A missing or unreadable session falls back to the login screen.
  }
  return null;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);

  function login(user, token) {
    const next = { user, token, role: user.role };
    sessionStorage.setItem(storageKey, JSON.stringify(next));
    setSession(next);
  }

  const logout = useCallback(() => {
    sessionStorage.removeItem(storageKey);
    setSession(null);
  }, []);

  const value = { user: null, token: null, role: null, ...session, login, logout };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
