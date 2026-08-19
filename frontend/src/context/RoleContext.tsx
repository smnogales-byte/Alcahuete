'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

export type UserRole = 'admin' | 'bodega' | 'contabilidad' | 'ventas';

interface RoleContextType {
  role: UserRole;
  setRole: (role: UserRole) => void;
  roleColor: string;
  isAuthenticated: boolean;
  login: (username: string, password: string) => boolean;
  logout: () => void;
  updateTheme: (color?: string) => void;
  themeUpdateCounter: number;
}

const RoleContext = createContext<RoleContextType | undefined>(undefined);

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<UserRole>('bodega');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

  useEffect(() => {
    // Restaurar sesión al cargar
    const guardada = localStorage.getItem('sandav_auth_role');
    if (guardada) {
      setRole(guardada as UserRole);
      setIsAuthenticated(true);
    }
  }, []);

  const roleColors = {
    admin: '#1A5FB4',
    bodega: '#2D6A2D',
    contabilidad: '#8B4A00',
    ventas: '#6B2060', // Morado elegante para ventas
  };

  const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : null;
  };

  useEffect(() => {
    // Update body class for CSS variables based on active role color
    if (isAuthenticated) {
       document.body.className = `role-${role}`;
       
       // Override primary color if there's a custom setting for this role
       const savedColors = localStorage.getItem('theme_colors');
       if (savedColors) {
          const parsed = JSON.parse(savedColors);
          if (parsed[role]) {
             document.documentElement.style.setProperty('--primary', parsed[role]);
             const rgb = hexToRgb(parsed[role]);
             if (rgb) document.documentElement.style.setProperty('--primary-rgb', rgb);
          } else {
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

  const login = (u: string, p: string) => {
     // Hardcoded auth as requested for phase implementation
     if (u === 'bodega' && p === 'bodega123') {
       setRole('bodega');
       setIsAuthenticated(true);
       localStorage.setItem('sandav_auth_role', 'bodega');
       return true;
     }
     
     if (u === 'admin' && p === 'admin123') {
       setRole('admin');
       setIsAuthenticated(true);
       localStorage.setItem('sandav_auth_role', 'admin');
       return true;
     }

     if (u === 'ventas' && p === 'ventas123') {
       setRole('ventas');
       setIsAuthenticated(true);
       localStorage.setItem('sandav_auth_role', 'ventas');
       return true;
     }

     if (u === 'conta' && p === 'conta123') {
       setRole('contabilidad');
       setIsAuthenticated(true);
       localStorage.setItem('sandav_auth_role', 'contabilidad');
       return true;
     }

     return false; // Credenciales inválidas
  };

  const logout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('sandav_auth_role');
  };

  const [themeUpdateCounter, setThemeUpdateCounter] = useState(0);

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

  return (
    <RoleContext.Provider value={{ role, setRole, roleColor: roleColors[role], isAuthenticated, login, logout, updateTheme, themeUpdateCounter }}>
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
