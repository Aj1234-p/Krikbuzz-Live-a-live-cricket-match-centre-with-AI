import { createContext, useContext, useState } from "react";
import { api, loadSession, saveSession, clearSession } from "./api.js";
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [session, setSession] = useState(loadSession());
  async function authenticate(path, body) {
    const data = await api(path, { method: "POST", body });
    saveSession(data);
    setSession(data);
  }
  const value = {
    user: session?.user || null,
    login: (email, password) =>
      authenticate("/api/auth/login", { email, password }),
    // Everyone who signs up is a fan. Admins are promoted later by an existing admin.
    signup: (name, email, password) =>
      authenticate("/api/auth/signup", { name, email, password }),
    logout: () => {
      clearSession();
      setSession(null);    
    },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
