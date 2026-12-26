'use client';

import React, { createContext, useCallback, useContext, useState, useEffect } from 'react';
import { SESION_TERMINADA, TOKEN_PANEL } from '@/lib/sesion';

export type UserRole = string;

export interface AuthUser {
  id: string;
  username: string;
  nombre: string;
  rol: UserRole;
  bodegaId?: string | null;
  bodega?: { id: string; nombre: string } | null;
  bodegas?: { id: string; nombre: string }[];
  negocio?: { nombre: string };
  debeCambiarClave?: boolean;
}

interface RoleContextType {
  role: UserRole;
  user: AuthUser | null;
  /** El administrador puede entrar a ver cualquier área de su negocio, sin cambiar nada en ella. */
  cambiarArea: (area: UserRole) => void;
  /** Es administrador: en ventas, bodega y contabilidad solo mira. */
  soloVer: boolean;
  recargarBodegas: () => void;
  roleColor: string;
  isAuthenticated: boolean;
  /** Devuelve el mensaje de error, o null si entró. */
  login: (username: string, password: string) => Promise<string | null>;
  logout: () => void;
  /** Por qué se cerró la sesión, para mostrarlo en la entrada. */
  aviso: string;
  /** Guarda la sesión nueva que entrega el servidor al cambiar la contraseña. */
  renovarSesion: (token: string) => void;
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

const AREA = 'alcahuete_area';

/** Área que se muestra: la de su rol, o la que eligió ver si es administrador. */
const areaDe = (rol: UserRole) => (rol === 'admin' && localStorage.getItem(AREA)) || rol;

function getRoleColor(role: UserRole): string {
  return ROLE_COLORS[role] || '#1A5FB4';
}

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = useState<UserRole>('bodega');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [aviso, setAviso] = useState('');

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
            setRoleState(areaDe(freshUser.rol));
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

  const login = async (username: string, password: string): Promise<string | null> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return err.error || 'No se pudo entrar. Vuelve a intentarlo.';
      }

      const data = await res.json();

      if (data.panel) {
        localStorage.setItem(TOKEN_PANEL, data.token);
        window.location.assign('/panel');
        return null;
      }

      localStorage.setItem('sandav_token', data.token);
      localStorage.setItem('sandav_user', JSON.stringify(data.user));

      if (!data.user.bodegas.some((b: { id: string }) => b.id === selectedBodegaId)) setActiveBodegaId(null);

      localStorage.removeItem(AREA);
      setAviso('');
      setUser(data.user);
      setRoleState(data.user.rol);
      setIsAuthenticated(true);

      return null;
    } catch {
      return 'Error de conexión con el servidor';
    }
  };

  const cambiarArea = (area: UserRole) => {
    if (user?.rol !== 'admin') return;
    localStorage.setItem(AREA, area);
    setRoleState(area);
  };

  const logout = () => {
    setIsAuthenticated(false);
    setUser(null);
    setRoleState('bodega');
    localStorage.removeItem('sandav_token');
    localStorage.removeItem('sandav_user');
    localStorage.removeItem(AREA);
    setActiveBodegaId(null);
  };

  const renovarSesion = (token: string) => {
    localStorage.setItem('sandav_token', token);
    if (!user) return;
    const actualizado = { ...user, debeCambiarClave: false };
    setUser(actualizado);
    localStorage.setItem('sandav_user', JSON.stringify(actualizado));
  };

  useEffect(() => {
    const alTerminar = (e: Event) => { logout(); setAviso((e as CustomEvent<string>).detail); };
    window.addEventListener(SESION_TERMINADA, alTerminar);
    return () => window.removeEventListener(SESION_TERMINADA, alTerminar);
  }, []);

  const [themeUpdateCounter, setThemeUpdateCounter] = useState(0);
  const [selectedBodegaId, setSelectedBodegaId] = useState<string | null>(() => localStorage.getItem('sandav_active_bodega'));

  // El administrador ve todas las bodegas de su negocio, aunque no tenga una asignada.
  const [todasLasBodegas, setTodasLasBodegas] = useState<{ id: string; nombre: string }[]>([]);
  const adminId = user?.rol === 'admin' && !user.debeCambiarClave ? user.id : null;
  const recargarBodegas = useCallback(() => {
    if (!adminId) return setTodasLasBodegas([]);
    fetch('/api/bodegas/all', { headers: { Authorization: `Bearer ${localStorage.getItem('sandav_token')}` } })
      .then((res) => res.json())
      .then((data) => setTodasLasBodegas(Array.isArray(data) ? data.map(({ id, nombre }) => ({ id, nombre })) : []))
      .catch(() => {});
  }, [adminId]);
  useEffect(recargarBodegas, [recargarBodegas]);

  const userBodegas = adminId ? todasLasBodegas : user?.bodegas || [];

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
      cambiarArea,
      soloVer: user?.rol === 'admin',
      recargarBodegas,
      roleColor: getRoleColor(role),
      isAuthenticated,
      login,
      logout,
      aviso,
      renovarSesion,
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
