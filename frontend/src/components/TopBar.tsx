'use client';

import { useRole } from "@/context/RoleContext";
import { User, Bell, ChevronDown, Menu, KeyRound, LogOut } from "lucide-react";
import ChangePasswordModal from "@/components/ChangePasswordModal";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AuditLog, Solicitud } from "@/lib/types";
import { useNavItems } from "@/lib/useNavItems";

interface TopBarProps {
  onMenuToggle: () => void;
}

export default function TopBar({ onMenuToggle }: TopBarProps) {
  const { role: area, user, logout, cambiarArea, recargarBodegas, userBodegas, activeBodegaId, setActiveBodegaId } = useRole();
  const role = user?.rol || area;
  const navigate = useNavigate();
  const irA = (destino: string, bodegaId?: string) => {
    setShowUserMenu(false);
    if (bodegaId) setActiveBodegaId(bodegaId);
    cambiarArea(destino);
    // En Bodega se abre una bodega concreta: ahí están las acciones, el inventario general solo se consulta.
    navigate(destino === 'bodega' ? `/?tab=inventario&bodega=${activeBodegaId}` : '/');
  };
  const opcionDeArea = 'w-full text-left px-4 py-3 rounded-xl text-sm hover:bg-primary/10 hover:text-primary transition-colors';
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([]);
  const [avisos, setAvisos] = useState<AuditLog[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [hidden, setHidden] = useState<string[]>([]);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [passwordChanged, setPasswordChanged] = useState(false);

  useEffect(() => {
    if (!passwordChanged) return;
    const timer = setTimeout(() => setPasswordChanged(false), 6000);
    return () => clearTimeout(timer);
  }, [passwordChanged]);

  useEffect(() => {
    // Cargar notificaciones ocultas del almacenamiento local
    const savedHidden = localStorage.getItem(`hidden_notifs_${role}`);
    if (savedHidden) {
      try { setHidden(JSON.parse(savedHidden)); } catch { localStorage.removeItem(`hidden_notifs_${role}`); }
    }

    // El token se lee en cada consulta: cambia cuando la persona cambia su contraseña.
    const cargar = () => {
      const headers = { Authorization: `Bearer ${localStorage.getItem('sandav_token')}` };
      fetch('/api/solicitudes', { headers }).then(res => res.json()).then(data => { if (Array.isArray(data)) setSolicitudes(data); }).catch(() => {});
      if (role === 'admin') fetch('/api/avisos', { headers }).then(res => res.json()).then(data => { if (Array.isArray(data)) setAvisos(data); }).catch(() => {});
    };
    cargar();
    const interval = setInterval(cargar, 15000);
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

  const avisosVisibles = role === 'admin' ? avisos.filter(a => !hidden.includes(a.id)) : [];
  const pendientes = notifications.length + avisosVisibles.length;

  const activeItem = useNavItems().find((item) => item.isActive);
  const currentSection = activeItem?.short || activeItem?.name || 'Alcahuete';

  return (
    <header className="h-14 md:h-16 bg-white sticky top-0 z-40 px-4 lg:px-8 flex items-center justify-between ">
      <div className="flex items-center gap-3 min-w-0">
        <div className="md:order-2 min-w-0">
          <p className="text-xl md:text-2xl font-semibold text-zinc-900 truncate">{currentSection}</p>
          {/* En computadora el nombre del negocio ya está en el menú lateral */}
          {user?.negocio && <p className="lg:hidden text-xs text-zinc-500 truncate">{user.negocio.nombre}</p>}
        </div>
        {/* Botón hamburguesa - solo visible en tablet */}
        <button
          onClick={onMenuToggle}
          className="hidden md:block lg:hidden p-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-400 transition-colors"
          aria-label="Abrir menú"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      <div className="flex items-center gap-2 md:gap-4 flex-shrink-0">

        <div className="relative cursor-pointer">
           <button 
             onClick={() => setShowNotifications(!showNotifications)}
             aria-label="Notificaciones"
             className="relative p-3 md:p-2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-100 transition-colors"
           >
             <Bell className="w-5 h-5" />
             {pendientes > 0 && <span className="absolute top-1 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-background animate-pulse" />}
             {pendientes > 0 && (
               <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-semibold text-white">
                 {pendientes}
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
               <div className="fixed top-14 inset-x-4 md:absolute md:top-full md:inset-x-auto md:right-0 mt-2 md:w-80 bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 duration-200 origin-top-right">
                  <h4 className="text-xs font-black uppercase tracking-widest text-zinc-400 mb-4 px-2">
                    {role === 'admin' ? 'Notificaciones (Pendientes)' : 'Estado de Solicitudes'}
                  </h4>
                  <div className="space-y-2 max-h-80 overflow-y-auto pr-2">
                     {avisosVisibles.map(a => (
                       <div key={a.id} className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl hover:bg-primary/5 transition-colors border-l-4 border-l-primary cursor-default relative">
                          <button
                            onClick={(e) => hideNotification(a.id, e)}
                            className="absolute top-2 right-2 p-1 text-zinc-300 hover:text-rose-500 bg-white dark:bg-zinc-800 rounded-full shadow-sm transition-colors"
                            title="Ocultar Notificación"
                          >
                             <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
                          </button>
                          <p className="text-[10px] font-black uppercase mb-1 text-primary">{a.accion}</p>
                          <p className="text-xs font-bold leading-tight dark:text-zinc-300 pr-4">{a.detalles}</p>
                       </div>
                     ))}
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
                     {pendientes === 0 && (
                       <p className="text-center text-[10px] font-bold text-zinc-400 py-4 italic">No hay notificaciones recientes</p>
                     )}
                  </div>
               </div>
             </>
           )}
        </div>

        <div className="relative">
        <button
          type="button"
          onClick={() => { if (!showUserMenu) recargarBodegas(); setShowUserMenu(!showUserMenu); }}
          aria-label="Menú de usuario"
          aria-expanded={showUserMenu}
          className="flex items-center gap-1 md:gap-3 pl-1 border-zinc-200 dark:border-zinc-800 cursor-pointer group text-left"
        >
          <div className="w-10 h-10 rounded-full md:bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-500 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
            <User className="w-6 h-6" />
          </div>
          <div className="hidden lg:block">
            <p className="text-sm text-zinc-900 leading-none">{user?.nombre || 'Usuario'}</p>
            <p className="text-xs text-zinc-400 mt-1 capitalize">{user?.rol || role}</p>
          </div>
          <ChevronDown className="hidden md:block w-4 h-4 text-zinc-400 group-hover:text-zinc-600 transition-colors" />
        </button>
        {showUserMenu && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setShowUserMenu(false)} />
            <div className="absolute top-full right-0 mt-2 w-60 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-100 dark:border-zinc-800 shadow-2xl p-2 z-50 max-h-[80dvh] overflow-y-auto">
              {role === 'admin' && (
                <div className="border-b border-zinc-100 dark:border-zinc-800 pb-2 mb-2">
                  <p className="px-4 pt-2 pb-1 text-xs text-zinc-400">Trabajar en</p>
                  <button type="button" onClick={() => irA('admin')} className={`${opcionDeArea} ${area === 'admin' ? 'font-semibold text-zinc-900' : 'text-zinc-700'}`}>Administración</button>
                  {userBodegas.map((b) => (
                    <button key={b.id} type="button" onClick={() => irA('ventas', b.id)} className={`${opcionDeArea} ${area === 'ventas' && activeBodegaId === b.id ? 'font-semibold text-zinc-900' : 'text-zinc-700'}`}>Vender en {b.nombre}</button>
                  ))}
                  {userBodegas.length > 0
                    ? <button type="button" onClick={() => irA('bodega')} className={`${opcionDeArea} ${area === 'bodega' ? 'font-semibold text-zinc-900' : 'text-zinc-700'}`}>Bodega e inventario</button>
                    : <p className="px-4 py-2 text-sm text-zinc-500">Para vender y manejar inventario, primero crea una bodega en Bodegas.</p>}
                </div>
              )}
              <button
                type="button"
                onClick={() => { setShowUserMenu(false); setPasswordChanged(false); setShowChangePassword(true); }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-zinc-700 dark:text-zinc-200 hover:bg-primary/10 hover:text-primary transition-colors"
              >
                <KeyRound className="w-4 h-4" />
                Cambiar contraseña
              </button>
              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-rose-600 hover:bg-rose-50 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Cerrar sesión
              </button>
            </div>
          </>
        )}
        </div>
      </div>

      {showChangePassword && user && (
        <ChangePasswordModal
          username={user.username}
          onClose={() => setShowChangePassword(false)}
          onSuccess={() => { setShowChangePassword(false); setPasswordChanged(true); }}
        />
      )}
      {passwordChanged && (
        <div
          role="status"
          className="fixed top-20 inset-x-4 md:top-28 md:left-auto md:right-6 z-50 md:max-w-sm bg-emerald-50 border border-emerald-200 text-emerald-700 p-4 rounded-xl text-sm font-bold shadow-xl"
        >
          ✅ Su cambio de contraseña fue realizado con éxito
        </div>
      )}
    </header>
  );
}
