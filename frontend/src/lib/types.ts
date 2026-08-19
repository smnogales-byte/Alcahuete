export interface Variant {
  id: string;
  sku: string;
  color: string;
  talla: string;
  tamano?: string;
  imagenUrl?: string;
  costo: number;
  margen: number;
  precioVenta: number;
  stock: number;
  stockMinimo: number;
  productId: string;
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
  codigoBase: string; // e.g., "CPV6"
  descripcion?: string;
  tela?: string;
  genero?: string;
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
