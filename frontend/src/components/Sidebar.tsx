'use client';

import { useRole, UserRole } from "@/context/RoleContext";
import { 
  LayoutDashboard, Package, Calculator, ShoppingCart, Users, 
  CreditCard, Settings, ChevronRight, PieChart, FileText, 
  BarChart3, Clock, ShoppingBag, ShieldAlert, Landmark, TrendingUp, X
} from "lucide-react";

import { Link } from "react-router-dom";
import { useSearchParams } from "@/lib/useSearchParams";

const navItems: Record<UserRole, any[]> = {
  admin: [
    { name: 'Dashboard', icon: LayoutDashboard, path: '/?tab=dashboard' },
    { name: 'Solicitudes', icon: FileText, path: '/?tab=solicitudes' },
    { name: 'Productos', icon: Package, path: '/?tab=productos' },
    { name: 'Ventas', icon: ShoppingCart, path: '/?tab=ventas' },
    { name: 'Contabilidad', icon: PieChart, path: '/?tab=contabilidad' },
    { name: 'Auditoría', icon: ShieldAlert, path: '/?tab=audit' },
    { name: 'Ajustes', icon: Settings, path: '/?tab=settings' },
  ],
  bodega: [
    { name: 'Inventario General', icon: Package, path: '/?tab=inventario' },
    { name: 'Alertas de Stock', icon: PieChart, path: '/?tab=alertas' },
  ],
  contabilidad: [
    { name: 'Resumen General', icon: LayoutDashboard, path: '/?tab=resumen' },
    { name: 'Ingresos', icon: TrendingUp, path: '/?tab=ingresos' },
    { name: 'Gastos / Egresos', icon: Calculator, path: '/?tab=gastos' },
    { name: 'Presupuestos', icon: BarChart3, path: '/?tab=presupuestos' },
    { name: 'Cuentas x Cobrar', icon: Clock, path: '/?tab=por-cobrar' },
    { name: 'Cuentas x Pagar', icon: ShoppingBag, path: '/?tab=por-pagar' },
    { name: 'Bancos y Pasivos', icon: Landmark, path: '/?tab=bancos' },
  ],
  ventas: [
    { name: 'POS / Nueva Venta', icon: ShoppingCart, path: '/?tab=pos' },
    { name: 'Historial de Ventas', icon: FileText, path: '/?tab=historial' },
    { name: 'Consultar Stock', icon: Package, path: '/?tab=stock' },
  ],
};

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { role } = useRole();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get('tab');

  return (
    <aside
      className={`
        fixed left-0 top-0 h-full w-72 lg:w-64 bg-white border-r border-zinc-200 text-zinc-700 z-50 flex flex-col shadow-xl shadow-zinc-900/5
        transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0
      `}
    >
      {/* Botón cerrar - solo visible en móvil */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 p-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-500 transition-colors lg:hidden"
        aria-label="Cerrar menú"
      >
        <X className="w-4 h-4" />
      </button>

      <div className="p-6">
        <h1 className="text-xl font-black tracking-tight mb-8 text-center bg-gradient-to-r from-primary to-[color-mix(in_srgb,var(--primary)_55%,#4f9bdd)] py-3 rounded-2xl shadow-sm text-white">
          ALCAHUETE <span className="italic font-extrabold">V11</span>
        </h1>

        <nav className="space-y-1">
          {navItems[role].map((item) => {
            const itemSearchParams = new URLSearchParams(item.path.split('?')[1] || "");
            const itemTab = itemSearchParams.get('tab');
            const isActive = currentTab === itemTab || (!currentTab && itemTab === 'pos' && role === 'ventas') || (!currentTab && itemTab === 'dashboard' && role === 'admin');
            
            return (
              <Link
                key={item.name}
                to={item.path}
                onClick={onClose}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group mb-1 ${
                  isActive ? "sidebar-item-active" : "text-zinc-500 hover:bg-zinc-100 hover:text-primary"
                }`}
              >
                <div className={`p-2 rounded-lg transition-colors flex-shrink-0 ${isActive ? 'bg-white/20' : 'bg-zinc-100 group-hover:bg-primary/10 group-hover:text-primary'}`}>
                  <item.icon className="w-4 h-4" />
                </div>
                <span className="font-bold text-xs uppercase tracking-widest truncate">{item.name}</span>
                {isActive && <ChevronRight className="ml-auto w-4 h-4 flex-shrink-0 slide-in-from-left-2" />}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-auto p-6 border-t border-zinc-100">
        <p className="text-[9px] text-zinc-400 font-black uppercase tracking-[0.2em] text-center">Alcahuete V11 · Control Empresarial</p>
      </div>
    </aside>
  );
}
