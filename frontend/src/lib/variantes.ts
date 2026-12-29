import type { Product, Variant } from '@/lib/types';

const normal = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
const SIN_ROTULO = ['color', 'talla', 'tamano', 'marca', 'modelo', 'material', 'tela', 'aroma'];

type Dato = { nombre: string; valor: string };

/** Datos que distinguen a una variante: color y talla de siempre, más los que definió el negocio. */
export function datosDeVariante(v: Variant): Dato[] {
  const datos: Dato[] = [];
  const agregar = (nombre: string, valor: unknown) => {
    const texto = typeof valor === 'boolean' ? (valor ? 'Sí' : 'No') : String(valor ?? '').trim();
    if (texto && !datos.some((d) => normal(d.nombre) === normal(nombre))) datos.push({ nombre, valor: texto });
  };
  agregar('Color', v.color);
  agregar('Talla', v.talla);
  agregar('Tamaño', v.tamano);
  if (v.attributes && typeof v.attributes === 'object') {
    Object.entries(v.attributes).forEach(([nombre, valor]) => agregar(nombre, valor));
  }
  return datos;
}

/** Texto corto para listas, carrito y facturas. Vacío si la variante no tiene datos propios. */
export function describirVariante(v: Variant): string {
  return datosDeVariante(v)
    .map(({ nombre, valor }) => (SIN_ROTULO.includes(normal(nombre)) ? valor : `${nombre}: ${valor}`))
    .join(' - ');
}

/** Lo mismo para mostrar en pantalla: "Rojo · Talla M". */
export function detalleDeVariante(v: Variant): string {
  return datosDeVariante(v)
    .map(({ nombre, valor }) => (normal(nombre) !== 'talla' && SIN_ROTULO.includes(normal(nombre)) ? valor : `${nombre} ${valor}`))
    .join(' · ');
}

export const datoDe = (v: Variant, nombre: string) =>
  datosDeVariante(v).find((d) => normal(d.nombre) === normal(nombre))?.valor || '';

/** Unos lectores envían los códigos UPC con un 0 delante y otros no; se guardan sin él. */
const sinCeroUpc = (codigo: string) => (/^0\d{12}$/.test(codigo) ? codigo.slice(1) : codigo);

/** La variante de un código escaneado: su SKU o el código que trae de fábrica. */
export function buscarPorCodigo(products: Product[], texto: string): { product: Product; variant: Variant } | null {
  const codigo = texto.trim().toLowerCase();
  const deFabrica = sinCeroUpc(codigo);
  for (const product of products) {
    const variant = product.variants.find((v) => v.sku.toLowerCase() === codigo
      || v.codigosFabrica?.some((c) => c.codigo.toLowerCase() === deFabrica));
    if (variant) return { product, variant };
  }
  return null;
}

export const varianteCoincide = (v: Variant, busqueda: string) =>
  v.sku.toLowerCase().includes(busqueda) || (v.codigosFabrica || []).some((c) => c.codigo.toLowerCase().includes(sinCeroUpc(busqueda))) || datosDeVariante(v).some((d) => d.valor.toLowerCase().includes(busqueda));

const TALLAS = ['xxs', 'xs', 's', 'm', 'l', 'xl', 'xxl', 'xxxl'];
/** De menor a mayor: S, M, L o 36, 37, 38. */
export const ordenarTallas = (tallas: string[]) => [...tallas].sort((a, b) => {
  const [i, j] = [TALLAS.indexOf(normal(a)), TALLAS.indexOf(normal(b))];
  return i >= 0 && j >= 0 ? i - j : a.localeCompare(b, 'es', { numeric: true });
});

/** Nombres de los datos que usan estos productos, sin repetir y con Color y Talla primero. */
export function columnasDe(products: Product[]): string[] {
  const nombres: string[] = [];
  products.forEach((p) => p.variants.forEach((v) => datosDeVariante(v).forEach(({ nombre }) => {
    if (!nombres.some((n) => normal(n) === normal(nombre))) nombres.push(nombre);
  })));
  const orden = (n: string) => { const i = ['color', 'talla'].indexOf(normal(n)); return i < 0 ? 2 : i; };
  return nombres.sort((a, b) => orden(a) - orden(b));
}
