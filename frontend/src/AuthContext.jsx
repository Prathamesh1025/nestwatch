import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, tokens } from "./api";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!(tokens.access || tokens.refresh));

  const refreshUser = useCallback(async () => {
    if (!tokens.access && !tokens.refresh) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const me = await api("/auth/me/");
      setUser(me);
      return me;
    } catch {
      tokens.clear();
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  async function login(username, password) {
    const t = await api("/auth/login/", { method: "POST", body: { username, password } });
    tokens.set(t);
    const me = await api("/auth/me/");
    setUser(me);
    return me;
  }

  async function register(form) {
    await api("/auth/register/", { method: "POST", body: form });
    return login(form.username, form.password);
  }

  async function updateProfile(payload) {
    const updated = await api("/auth/me/", { method: "PATCH", body: payload });
    setUser(updated);
    return updated;
  }

  function logout() {
    tokens.clear();
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, refreshUser, updateProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}
