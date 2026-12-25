'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

export type UserRole = string;

export interface AuthUser {
  id: string;
  username: string;
  nombre: string;
  rol: UserRole;
  bodegaId?: string | null;
  bodega?: { id: string; nombre: string } | null;
  bodegas?: { id: string; nombre: string }[];
}

interface RoleContextType {
  role: UserRole;
  user: AuthUser | null;
  setRole: (role: UserRole) => void;
  roleColor: string;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  updateTheme: (color?: string) => void;
  themeUpdateCounter: number;
  activeBodegaId: string | null;
  setActiveBodegaId: (id: string | null) => void;
  userBodegas: { id: string; nombre: string }[];
}

const RoleContext = createContext<RoleContextType | undefined>(undefined);

const ROLE_COLORS: Record<string, string> = {
  admin: '#1A5FB4',
  bodega: '#2D6A2D',
  contabilidad: '#8B4A00',
  ventas: '#6B2060',
};

function getRoleColor(role: UserRole): string {
  return ROLE_COLORS[role] || '#1A5FB4';
}

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = useState<UserRole>('bodega');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('sandav_token');
      const savedUser = localStorage.getItem('sandav_user');

      if (token && savedUser) {
        try {
          const parsedUser = JSON.parse(savedUser) as AuthUser;
          // Validar con el backend que el token no haya expirado
          const res = await fetch('/api/auth/verify', {
            headers: { Authorization: `Bearer ${token}` },
          });

          if (res.ok) {
            const data = await res.json();
            const freshUser = { ...parsedUser, ...data.user };
            setUser(freshUser);
            setRoleState(freshUser.rol);
            setIsAuthenticated(true);
          } else {
            // Token expirado o revocado: limpiar sesión para volver al login
            localStorage.removeItem('sandav_token');
            localStorage.removeItem('sandav_user');
            setUser(null);
            setIsAuthenticated(false);
          }
        } catch {
          // Si no hay conexión o error al parsear, limpiar para evitar bloqueos
          localStorage.removeItem('sandav_token');
          localStorage.removeItem('sandav_user');
          setUser(null);
          setIsAuthenticated(false);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : null;
  };

  useEffect(() => {
    if (isAuthenticated) {
      document.body.className = `role-${role}`;

      const savedColors = localStorage.getItem('theme_colors');
      if (savedColors) {
        try {
          const parsed = JSON.parse(savedColors);
          if (parsed[role]) {
            document.documentElement.style.setProperty('--primary', parsed[role]);
            const rgb = hexToRgb(parsed[role]);
            if (rgb) document.documentElement.style.setProperty('--primary-rgb', rgb);
          } else {
            document.documentElement.style.removeProperty('--primary');
            document.documentElement.style.removeProperty('--primary-rgb');
          }
        } catch {
          localStorage.removeItem('theme_colors');
          document.documentElement.style.removeProperty('--primary');
          document.documentElement.style.removeProperty('--primary-rgb');
        }
      } else {
        document.documentElement.style.removeProperty('--primary');
        document.documentElement.style.removeProperty('--primary-rgb');
      }
    } else {
      document.body.className = '';
      document.documentElement.style.removeProperty('--primary');
      document.documentElement.style.removeProperty('--primary-rgb');
    }
  }, [role, isAuthenticated]);

  const login = async (username: string, password: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Credenciales inválidas');
      }

      const data = await res.json();

      localStorage.setItem('sandav_token', data.token);
      localStorage.setItem('sandav_user', JSON.stringify(data.user));

      setUser(data.user);
      setRoleState(data.user.rol);
      setIsAuthenticated(true);

      return true;
    } catch (e: any) {
      console.error('Error en login:', e.message);
      return false;
    }
  };

  const setRole = (newRole: UserRole) => {
    setRoleState(newRole);
    if (user) {
      const updatedUser = { ...user, rol: newRole };
      setUser(updatedUser);
      localStorage.setItem('sandav_user', JSON.stringify(updatedUser));
    }
  };

  const logout = () => {
    setIsAuthenticated(false);
    setUser(null);
    setRoleState('bodega');
    localStorage.removeItem('sandav_token');
    localStorage.removeItem('sandav_user');
  };

  const [themeUpdateCounter, setThemeUpdateCounter] = useState(0);
  const [selectedBodegaId, setSelectedBodegaId] = useState<string | null>(() => localStorage.getItem('sandav_active_bodega'));

  const userBodegas = user?.bodegas || [];

  const activeBodegaId = selectedBodegaId || user?.bodegaId || userBodegas[0]?.id || null;

  const setActiveBodegaId = (id: string | null) => {
    setSelectedBodegaId(id);
    if (id) localStorage.setItem('sandav_active_bodega', id);
    else localStorage.removeItem('sandav_active_bodega');
  };

  const updateTheme = (color?: string) => {
    if (color) {
      document.documentElement.style.setProperty('--primary', color);
      const rgb = hexToRgb(color);
      if (rgb) document.documentElement.style.setProperty('--primary-rgb', rgb);
    } else {
      document.documentElement.style.removeProperty('--primary');
      document.documentElement.style.removeProperty('--primary-rgb');
    }
    setThemeUpdateCounter(prev => prev + 1);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-screen">Cargando...</div>;
  }

  return (
    <RoleContext.Provider value={{
      role,
      user,
      setRole,
      roleColor: getRoleColor(role),
      isAuthenticated,
      login,
      logout,
      updateTheme,
      themeUpdateCounter,
      activeBodegaId,
      setActiveBodegaId,
      userBodegas,
    }}>
      {children}
    </RoleContext.Provider>
  );
}

export function useRole() {
  const context = useContext(RoleContext);
  if (context === undefined) {
    throw new Error('useRole must be used within a RoleProvider');
  }
  return context;
}
