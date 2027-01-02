import {
  LayoutDashboard, Package, Calculator, ShoppingCart, Users, Settings, PieChart, FileText,
  BarChart3, BookOpen, Clock, ShoppingBag, ShieldAlert, Landmark, TrendingUp, Warehouse, ArrowRightLeft, Eye, Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { useRole } from '@/context/RoleContext';
import { useSearchParams } from '@/lib/useSearchParams';

export interface NavItem {
  name: string;
  /** Nombre corto para la barra inferior del celular */
  short?: string;
  /** Aparece directamente en la barra inferior del celular */
  primary?: boolean;
  icon: LucideIcon;
  path: string;
}

const ROLE_NAV_ITEMS: Record<string, NavItem[]> = {
  admin: [
    { name: 'Dashboard', short: 'Inicio', primary: true, icon: LayoutDashboard, path: '/?tab=dashboard' },
    { name: 'Usuarios', icon: Users, path: '/?tab=usuarios' },
    { name: 'Bodegas', icon: Warehouse, path: '/?tab=bodegas' },
    { name: 'Solicitudes', primary: true, icon: FileText, path: '/?tab=solicitudes' },
    { name: 'Productos', icon: Package, path: '/?tab=productos' },
    { name: 'Fotos con IA', icon: Sparkles, path: '/?tab=fotos' },
    { name: 'Ventas', primary: true, icon: ShoppingCart, path: '/?tab=ventas' },
    { name: 'Contabilidad', icon: PieChart, path: '/?tab=contabilidad' },
    { name: 'Auditoría', icon: ShieldAlert, path: '/?tab=audit' },
    { name: 'Ajustes', icon: Settings, path: '/?tab=settings' },
  ],
  contabilidad: [
    { name: 'Resumen General', short: 'Resumen', primary: true, icon: LayoutDashboard, path: '/?tab=resumen' },
    { name: 'Ingresos', primary: true, icon: TrendingUp, path: '/?tab=ingresos' },
    { name: 'Gastos / Egresos', short: 'Gastos', primary: true, icon: Calculator, path: '/?tab=gastos' },
    { name: 'Presupuestos', icon: BarChart3, path: '/?tab=presupuestos' },
    { name: 'Cuentas x Cobrar', icon: Clock, path: '/?tab=por-cobrar' },
    { name: 'Cuentas x Pagar', icon: ShoppingBag, path: '/?tab=por-pagar' },
    { name: 'Bancos y Pasivos', icon: Landmark, path: '/?tab=bancos' },
  ],
  ventas: [
    { name: 'POS / Nueva Venta', short: 'Vender', primary: true, icon: ShoppingCart, path: '/?tab=pos' },
    { name: 'Historial de Ventas', short: 'Historial', primary: true, icon: FileText, path: '/?tab=historial' },
    { name: 'Inventario', primary: true, icon: Package, path: '/?tab=inventario' },
    { name: 'Catálogos', primary: true, icon: BookOpen, path: '/?tab=catalogos' },
  ],
};

const DEFAULT_TABS: Record<string, string> = {
  admin: 'dashboard',
  ventas: 'pos',
  bodega: 'inventario',
  contabilidad: 'resumen',
};

function getBodegaItems(userBodegas: { id: string; nombre: string }[]): NavItem[] {
  const items: NavItem[] = [];

  userBodegas.forEach((b) => {
    items.push({ name: b.nombre, icon: Warehouse, path: `/?tab=inventario&bodega=${b.id}` });
    items.push({
      name: `Transferir ${b.nombre.split(' ').pop() || b.nombre}`,
      icon: ArrowRightLeft,
      path: `/?tab=transferencias&bodega=${b.id}`,
    });
  });

  if (userBodegas.length >= 1) {
    items.push({ name: 'Inventario General', short: 'Inventario', primary: true, icon: Eye, path: '/?tab=inventario' });
  }

  items.push({ name: 'Alertas de Stock', short: 'Alertas', primary: true, icon: PieChart, path: '/?tab=alertas' });
  return items;
}

/** Secciones del rol actual, con la activa marcada. La usan el menú lateral, la barra superior y la inferior. */
export function useNavItems(): (NavItem & { isActive: boolean })[] {
  const { role, userBodegas, soloVer } = useRole();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get('tab');
  const currentBodega = searchParams.get('bodega');
  const defaultTab = soloVer && role === 'ventas' ? 'historial' : DEFAULT_TABS[role] || 'dashboard';

  const todos = role === 'bodega' ? getBodegaItems(userBodegas) : (ROLE_NAV_ITEMS[role] || ROLE_NAV_ITEMS['ventas']);
  // Vender es solo de los vendedores: el administrador ve el historial y el inventario.
  const items = soloVer ? todos.filter((item) => item.path !== '/?tab=pos') : todos;

  return items.map((item) => {
    const params = new URLSearchParams(item.path.split('?')[1] || '');
    const itemTab = params.get('tab');
    const itemBodega = params.get('bodega');
    const isActive = (currentTab === itemTab && (itemBodega ? currentBodega === itemBodega : !currentBodega))
      || (!currentTab && itemTab === defaultTab && !itemBodega);
    return { ...item, isActive };
  });
}
