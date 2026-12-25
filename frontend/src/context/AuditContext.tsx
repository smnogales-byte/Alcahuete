'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { AuditLog } from '@/lib/types';
import { api } from '@/services/api';
import { useRole } from '@/context/RoleContext';

interface AuditContextType {
  logs: AuditLog[];
  addLog: (log: Omit<AuditLog, 'id' | 'fecha'>) => Promise<void>;
  loading: boolean;
}

const AuditContext = createContext<AuditContextType | undefined>(undefined);

export function AuditProvider({ children }: { children: React.ReactNode }) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useRole();
  const sesion = user && !user.debeCambiarClave ? user.id : null;

  const fetchLogs = async (vigente: () => boolean) => {
    try {
      const data = await api.getAuditLogs();
      if (vigente()) setLogs(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch logs", err);
    } finally {
      setLoading(false);
    }
  };

  // Cada sesión empieza en blanco: en un mismo equipo pueden entrar negocios distintos.
  useEffect(() => {
    let activa = true;
    setLogs([]);
    if (sesion) fetchLogs(() => activa);
    return () => { activa = false; };
  }, [sesion]);

  const addLog = async (newLog: Omit<AuditLog, 'id' | 'fecha'>) => {
    try {
      const data = await api.createAuditLog(newLog);
      setLogs(prev => [data as AuditLog, ...prev]);
    } catch (err) {
      console.error("Failed to add log", err);
    }
  };

  return (
    <AuditContext.Provider value={{ logs, addLog, loading }}>
      {children}
    </AuditContext.Provider>
  );
}

export function useAudit() {
  const context = useContext(AuditContext);
  if (context === undefined) {
    throw new Error('useAudit must be used within an AuditProvider');
  }
  return context;
}
