export interface ProductAttribute {
  id: string;
  productId: string;
  nombre: string;
  tipo: string; // texto, numero, boolean, selector
  opciones?: string | null; // JSON array si tipo = "selector"
  requerido: boolean;
  orden: number;
}

export interface Variant {
  id: string;
  sku: string;
  color?: string | null;
  talla?: string | null;
  tamano?: string | null;
  imagenUrl?: string | null;
  attributes?: Record<string, unknown> | null;
  costo: number;
  margen: number;
  precioVenta: number;
  stock: number;
  stockMinimo: number;
  productId: string;
  bodegaStocks?: BodegaStock[];
  /** Códigos de barras que el producto ya trae de fábrica. */
  codigosFabrica?: { codigo: string }[];
}

export interface Bodega {
  id: string;
  nombre: string;
  direccion?: string;
  telefono?: string;
  activo: boolean;
  createdAt: string;
  users?: { id: string; username: string; nombre: string; rol: string }[];
  _count?: { stocks: number };
}

export interface BodegaStock {
  id: string;
  bodegaId: string;
  variantId: string;
  stock: number;
  variant?: Variant;
  bodega?: Bodega;
}

export interface CartItem {
  id: string;
  nombre: string;
  variante: string;
  sku: string;
  precio: number;
  cantidad: number;
}

export interface Product {
  id: string;
  nombre: string;
  categoria: string;
  codigoBase: string;
  descripcion?: string;
  tela?: string;
  genero?: string;
  attributes?: ProductAttribute[];
  variants: Variant[];
  createdAt: string;
}

export type ClientType = 'final' | 'retail' | 'wholesale' | 'distributor';

export interface Client {
  id: string;
  nombre: string;
  segundoNombre?: string;
  apellidos: string;
  cedula: string;
  direccion?: string;
  correo?: string;
  telefono?: string;
  tipo: ClientType;
  descuentoExtra: number;
  creditoAprobado: boolean;
  montoMaximo?: number;
  plazoDias?: number;
}

export type SolicitudType = 'descuento' | 'devolucion' | 'credito' | 'ajuste_stock' | 'editar_precio' | 'registro_cliente';

export interface Solicitud {
  id: string;
  tipo: string; // Using string to be more flexible with dynamic types like registro_cliente
  usuario: string;
  fecha: string;
  estado: 'pendiente' | 'aprobada' | 'rechazada';
  detalles: string;
  valorAfectado?: string; // e.g. "15%" or "+10 units" or "$15.00"
}

export interface AuditLog {
  id: string;
  usuario: string;
  accion: string;
  entidad: string; // e.g. "Variante SKU-001"
  detalles: string;
  fecha: string;
  tipo: 'cambio_precio' | 'ajuste_stock' | 'aprobacion' | 'venta';
}
