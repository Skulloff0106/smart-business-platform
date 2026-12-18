import { createContext, useContext, useState } from 'react';
import * as services from '../api/services.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('sbp_user'));
    } catch {
      return null;
    }
  });

  const persist = (next) => {
    setUser(next);
    if (next) localStorage.setItem('sbp_user', JSON.stringify(next));
    else localStorage.removeItem('sbp_user');
  };

  const startSession = (token, nextUser) => {
    localStorage.setItem('sbp_token', token);
    persist(nextUser);
    return nextUser;
  };

  const login = async (email, password) => {
    const { token, user: u } = await services.login(email, password);
    return startSession(token, u);
  };

  const register = async (form) => {
    const { token, user: u } = await services.register(form);
    return startSession(token, u);
  };

  const setBusiness = (business) => {
    persist({ ...user, businessId: business.id, businessName: business.name, businessType: business.type, role: business.role ?? 'Owner' });
  };

  const logout = async () => {
    try {
      if (localStorage.getItem('sbp_token')) {
        await services.logout();
      }
    } finally {
      localStorage.removeItem('sbp_token');
      persist(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, setBusiness }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
