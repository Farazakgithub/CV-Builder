import React, { createContext, useContext, useState } from "react";
import { storage, uid } from "../utils/storage";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => storage.getUser());

  const register = (name, email, password) => {
    const newUser = { id: uid(), name, email, plan: "free", createdAt: new Date().toISOString() };
    storage.setUser(newUser);
    setUser(newUser);
    return newUser;
  };

  const login = (email) => {
    // No real auth — just restore or create user by email
    const existing = storage.getUser();
    if (existing && existing.email === email) {
      setUser(existing);
      return existing;
    }
    return null;
  };

  const logout = () => {
    storage.clearUser();
    setUser(null);
  };

  const upgradePlan = (planName) => {
    const updated = { ...user, plan: planName || "pro" };
    storage.setUser(updated);
    setUser(updated);
  };

  return (
    <AuthContext.Provider value={{ user, register, login, logout, upgradePlan }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
