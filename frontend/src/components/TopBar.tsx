'use client';

import { useRole } from "@/context/RoleContext";
import { User, Bell, ChevronDown, Menu } from "lucide-react";
import { useState, useEffect } from "react";
import { Solicitud } from "@/lib/types";

interface TopBarProps {
  onMenuToggle: () => void;
}

export default function TopBar({ onMenuToggle }: TopBarProps) {
  const { role, logout } = useRole();
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [hidden, setHidden] = useState<string[]>([]);

  useEffect(() => {
    // Cargar notificaciones ocultas del almacenamiento local
    const savedHidden = localStorage.getItem(`hidden_notifs_${role}`);
    if (savedHidden) setHidden(JSON.parse(savedHidden));

    fetch('/api/solicitudes').then(res => res.json()).then(setSolicitudes);
    
    const interval = setInterval(() => {
       fetch('/api/solicitudes').then(res => res.json()).then(setSolicitudes);
    }, 15000);
    return () => clearInterval(interval);
  }, [role]);

  const hideNotification = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const nextHidden = [...hidden, id];
    setHidden(nextHidden);
    localStorage.setItem(`hidden_notifs_${role}`, JSON.stringify(nextHidden));
  };

  // Admin ve pendientes. Otros roles ven sus solicitudes finalizadas de las últimas 24 horas.
  const notifications = solicitudes.filter(s => {
    if (hidden.includes(s.id)) return false;

    if (role === 'admin') {
      return s.estado === 'pendiente';
    } else {
      // Simplificado: asume que 'Vendedor' -> 'ventas'
      const roleMatch = s.usuario.toLowerCase().includes(role) || 
                        (role === 'ventas' && s.usuario.toLowerCase().includes('vendedor')) ||
                        (role === 'contabilidad' && s.usuario.toLowerCase().includes('contabilidad'));
      
      return roleMatch && (s.estado === 'aprobada' || s.estado === 'rechazada');
    }
  }).sort((a,b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());

  const roleLabel = {
    admin: 'Administrador',
    bodega: 'Bodega',
    contabilidad: 'Contabilidad',
    ventas: 'Ventas',
  }[role];

  return (
    <header className="h-16 lg:h-20 bg-background border-b border-zinc-200 dark:border-zinc-800 sticky top-0 z-40 px-4 lg:px-8 flex items-center justify-between shadow-sm transition-all duration-300">
      <div className="flex items-center gap-3">
        {/* Botón hamburguesa - solo visible en móvil/tablet */}
        <button
          onClick={onMenuToggle}
          className="lg:hidden p-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-400 transition-colors"
          aria-label="Abrir menú"
        >
          <Menu className="w-5 h-5" />
        </button>
        <span className="hidden md:inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
          Rol: {roleLabel}
        </span>
      </div>

      <div className="flex items-center gap-8">
        <div className="relative group">
           <button 
             onClick={logout}
             className="flex items-center gap-2 px-4 py-2 bg-rose-500/10 text-rose-500 border border-rose-500/20 hover:bg-rose-500 hover:text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-sm hover:shadow-lg hover:shadow-rose-500/20 active:scale-95 group"
           >
             <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="group-hover:-translate-x-0.5 transition-transform"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>
             Cerrar Sesión
           </button>
        </div>

        <div className="relative cursor-pointer">
           <button 
             onClick={() => setShowNotifications(!showNotifications)}
             className="relative p-2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-100 transition-colors"
           >
             <Bell className="w-5 h-5" />
             {notifications.length > 0 && <span className="absolute top-1 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-background animate-pulse" />}
             {notifications.length > 0 && (
               <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-black text-white shadow-lg">
                 {notifications.length}
               </span>
             )}
           </button>
           
           {/* Dropdown Notificaciones Global - Ahora por Click */}
           {showNotifications && (
             <>
               <div 
                 className="fixed inset-0 z-40" 
                 onClick={() => setShowNotifications(false)} 
               />
               <div className="absolute top-full right-0 mt-2 w-80 bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 duration-200 origin-top-right">
                  <h4 className="text-xs font-black uppercase tracking-widest text-zinc-400 mb-4 px-2">
                    {role === 'admin' ? 'Notificaciones (Pendientes)' : 'Estado de Solicitudes'}
                  </h4>
                  <div className="space-y-2 max-h-80 overflow-y-auto pr-2">
                     {notifications.slice(0, 10).map(s => (
                       <div key={s.id} className={`p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl hover:bg-primary/5 transition-colors border-l-4 cursor-default relative ${
                          s.estado === 'pendiente' ? 'border-l-primary' : 
                          s.estado === 'aprobada' ? 'border-l-emerald-500' : 'border-l-rose-500'
                       }`}>
                          <button 
                            onClick={(e) => hideNotification(s.id, e)}
                            className="absolute top-2 right-2 p-1 text-zinc-300 hover:text-rose-500 bg-white dark:bg-zinc-800 rounded-full shadow-sm transition-colors"
                            title="Ocultar Notificación"
                          >
                             <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
                          </button>
                          <p className={`text-[10px] font-black uppercase mb-1 ${
                             s.estado === 'pendiente' ? 'text-primary' : 
                             s.estado === 'aprobada' ? 'text-emerald-500' : 'text-rose-500'
                          }`}>
                             {s.tipo.replace('_', ' ')}: {s.estado}
                          </p>
                          <p className="text-xs font-bold leading-tight line-clamp-3 dark:text-zinc-300 pr-4">{s.detalles}</p>
                       </div>
                     ))}
                     {notifications.length === 0 && (
                       <p className="text-center text-[10px] font-bold text-zinc-400 py-4 italic">No hay notificaciones recientes</p>
                     )}
                  </div>
               </div>
             </>
           )}
        </div>

        <div className="flex items-center gap-3 pl-4 border-l border-zinc-200 dark:border-zinc-800 cursor-pointer group">
          <div className="w-10 h-10 rounded-full bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center text-zinc-500 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
            <User className="w-6 h-6" />
          </div>
          <div className="hidden lg:block">
            <p className="text-sm font-bold text-zinc-700 dark:text-zinc-200 leading-none">Usuario Alcahuete</p>
            <p className="text-xs text-zinc-400 mt-1 capitalize">{roleLabel}</p>
          </div>
          <ChevronDown className="w-4 h-4 text-zinc-400 group-hover:text-zinc-600 transition-colors" />
        </div>
      </div>
    </header>
  );
}
