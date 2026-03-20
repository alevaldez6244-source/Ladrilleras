import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const res = await api.get('/users/me');
          setUser(res.data);
        } catch (error) {
          console.error('Failed to authenticate:', error);
          localStorage.removeItem('token');
        }
      }
      setLoading(false);
    };
    initAuth();
  }, []);

  const login = async (email, password) => {
    // OAuth2 requiere x-www-form-urlencoded con campo 'username'
    const params = new URLSearchParams();
    params.append('username', email);
    params.append('password', password);

    const tokenRes = await api.post('/login/access-token', params, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    const { access_token } = tokenRes.data;
    localStorage.setItem('token', access_token);

    // Obtener perfil del usuario
    const userRes = await api.get('/users/me');
    setUser(userRes.data);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('x-empresa-id');
    localStorage.removeItem('x-fabrica-id');
    localStorage.removeItem('x-oficina-id');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
