
import { createContext, useContext, useState } from 'react';
import * as services from '../api/services.js';
import { api } from '../api/client.js';
import { endpoints } from '../api/endpoints.js';

const AuthContext = createContext(null);

function normalizeUser(user) {
  if (!user) return null;

  return {
    ...user,
    role: user.role
      ? String(user.role).trim().toLowerCase()
      : null,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return normalizeUser(
        JSON.parse(localStorage.getItem('sbp_user') || 'null')
      );
    } catch {
      return null;
    }
  });

  function persist(nextUser) {
    const normalized = normalizeUser(nextUser);

    setUser(normalized);

    if (normalized) {
      localStorage.setItem('sbp_user', JSON.stringify(normalized));
    } else {
      localStorage.removeItem('sbp_user');
    }

    return normalized;
  }

  function startSession(token, nextUser) {
    if (!token || !nextUser) {
      throw new Error('Authentication response is incomplete.');
    }

    localStorage.setItem('sbp_token', token);
    return persist(nextUser);
  }

  async function login(email, password) {
    const result = await services.login(email, password);
    return startSession(result.token, result.user);
  }

  async function register(form) {
    const result = await services.register(form);
    return startSession(result.token, result.user);
  }

  function setBusiness(business) {
    if (!business?.id) {
      throw new Error('Business ID is missing.');
    }

    const currentUser = JSON.parse(
      localStorage.getItem('sbp_user') || 'null'
    );

    if (!currentUser) {
      throw new Error('Please sign in again.');
    }

    return persist({
      ...currentUser,
      businessId: business.id,
      businessName: business.name,
      businessType: business.type,
      role: String(business.role || 'owner').trim().toLowerCase(),
    });
  }

  async function refreshBusinessAccess() {
    const currentUser = JSON.parse(
      localStorage.getItem('sbp_user') || 'null'
    );

    if (!currentUser?.businessId) {
      throw new Error('No business is connected to this account.');
    }

    const response = await api.get(endpoints.businesses);
    const data = response.data;

    const businesses = Array.isArray(data?.businesses)
      ? data.businesses
      : [];

    const membership = businesses.find(
      (business) =>
        String(business.id) === String(currentUser.businessId)
    );

    if (!membership?.role) {
      throw new Error('Your business membership could not be verified.');
    }

    return persist({
      ...currentUser,
      businessId: membership.id,
      businessName: membership.business_name,
      businessType: membership.business_type,
      role: String(membership.role).trim().toLowerCase(),
    });
  }

  // Called after the user changes their password.
  function clearMustChangePassword() {
    const currentUser = JSON.parse(localStorage.getItem('sbp_user') || 'null');
    if (currentUser) persist({ ...currentUser, mustChangePassword: false });
  }

  async function logout() {
    try {
      await services.logout();
    } finally {
      localStorage.removeItem('sbp_token');
      persist(null);
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        register,
        logout,
        setBusiness,
        refreshBusinessAccess,
        clearMustChangePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
