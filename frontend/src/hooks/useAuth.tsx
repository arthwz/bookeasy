import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { apiFetch, storeAuthData, getAuthData, clearAuthData } from '../lib/api';

interface User {
  id: string; // UUID vindo do backend
  name: string;
  email: string;
}

interface AuthContextType {
  user: User | null;
  userType: 'customer' | 'admin' | null;
  loading: boolean;
  signIn: (email: string, password: string, type: 'customer' | 'admin') => Promise<{ error: Error | null }>;
  signUp: (name: string, email: string, password: string, type: 'customer' | 'admin') => Promise<{ error: Error | null }>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userType, setUserType] = useState<'customer' | 'admin' | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const authData = getAuthData();
    if (authData.token && authData.user && authData.userType) {
      setUser(authData.user);
      setUserType(authData.userType);
    }
    setLoading(false);
  }, []);

  const signIn = async (email: string, password: string, type: 'customer' | 'admin') => {
    try {
      const endpoint = type === 'admin' ? '/auth/login' : '/auth/customer/login';
      const key = type === 'admin' ? 'business' : 'customer';

      const res = await apiFetch(endpoint, { 
        method: 'POST', 
        body: JSON.stringify({ email, password }) 
      });

      const token = res.token;
      const u = res[key];
      storeAuthData(token, u, type);
      setUser(u);
      setUserType(type);
      
      return { error: null };
    } catch (error) {
      console.error("Erro no login:", error);
      return { error: error as Error };
    }
  };

  const signUp = async (name: string, email: string, password: string, type: 'customer' | 'admin') => {
    try {
      const endpoint = type === 'admin' ? '/auth/register' : '/auth/customer/register';

      await apiFetch(endpoint, { 
        method: 'POST', 
        body: JSON.stringify({ name, email, password }) 
      });
      
      return { error: null };
    } catch (error) {
      console.error("Erro no registro:", error);
      return { error: error as Error };
    }
  };

  const signOut = () => {
    clearAuthData();
    setUser(null);
    setUserType(null);
  };

  return (
    <AuthContext.Provider value={{ user, userType, loading, signIn, signUp, signOut }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}