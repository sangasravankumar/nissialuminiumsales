import { createContext, useContext, useState } from 'react';
import { clearApiCache } from '../api/axiosClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('nissi_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const loginSuccess = (authData) => {
    clearApiCache();
    localStorage.setItem('nissi_token', authData.token);
    const profile = {
      role: authData.role,
      userId: authData.userId,
      shopId: authData.shopId,
      shopName: authData.shopName,
      fullName: authData.fullName,
      identifier: authData.identifier,
      mustChangePassword: authData.mustChangePassword,
    };
    localStorage.setItem('nissi_user', JSON.stringify(profile));
    setUser(profile);
  };

  const logout = () => {
    clearApiCache();
    localStorage.removeItem('nissi_token');
    localStorage.removeItem('nissi_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loginSuccess, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
