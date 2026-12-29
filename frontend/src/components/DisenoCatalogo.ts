import type { CSSProperties } from 'react';

/** Cómo se ve el catálogo. Los nombres de las claves se guardan: no cambiarlos. Los estilos están en catalogo.css. */
export interface Diseno { estilo: string; fondo: string; trama: string; modo: string }

export const ESTILOS = { clasico: 'Clásico', moderno: 'Moderno', elegante: 'Elegante', impacto: 'Impacto' } as const;
export const TRAMAS = { liso: 'Liso', lineas: 'Líneas', puntos: 'Puntos' } as const;

/** Qué fotos salen. */
export const MODOS = { todas: 'Todas las fotos', principales: 'Tres principales y los colores' } as const;

/** tinta: textos · papel: hoja · banda y oscuro: bloques · sobre: texto encima de oscuro · suave: filas */
interface Colores { tinta: string; papel: string; banda: string; oscuro: string; sobre: string; suave: string }
const FONDOS: Record<string, Colores & { nombre: string }> = {
  gris: { nombre: 'Gris', tinta: '#111111', papel: '#ffffff', banda: '#bfbfbf', oscuro: '#111111', sobre: '#ffffff', suave: '#efefef' },
  arena: { nombre: 'Arena', tinta: '#33261b', papel: '#fbf7ef', banda: '#dcc9a8', oscuro: '#4a3524', sobre: '#fff8ec', suave: '#f1e8d8' },
  rosa: { nombre: 'Rosa', tinta: '#3c1f29', papel: '#fdf6f6', banda: '#eec3cb', oscuro: '#7a2f45', sobre: '#ffffff', suave: '#f8e6e9' },
  verde: { nombre: 'Verde', tinta: '#1d2b22', papel: '#f6f8f3', banda: '#b9ccb5', oscuro: '#2f4b39', sobre: '#ffffff', suave: '#e6ede2' },
  azul: { nombre: 'Azul', tinta: '#16233a', papel: '#f5f8fc', banda: '#b4c8e0', oscuro: '#1f3a66', sobre: '#ffffff', suave: '#e3ebf5' },
  noche: { nombre: 'Noche', tinta: '#f4efe4', papel: '#17181b', banda: '#34363c', oscuro: '#c9a24b', sobre: '#17181b', suave: '#25272c' },
};

const mezcla = (tono: string, parte: number, con: string) => `color-mix(in srgb, ${tono} ${parte}%, ${con})`;
/** Sale del color registrado del producto, oscurecido o aclarado para que los textos siempre se lean. */
const delProducto = (tono: string): Colores & { nombre: string } => ({
  nombre: 'Producto', tinta: mezcla(tono, 18, '#111111'), papel: mezcla(tono, 5, '#ffffff'), banda: mezcla(tono, 40, '#ffffff'),
  oscuro: mezcla(tono, 45, '#111111'), sobre: '#ffffff', suave: mezcla(tono, 13, '#ffffff'),
});

/** Los fondos que se pueden elegir. "Producto" solo sale si su color tiene un tono conocido. */
export const fondosDe = (tono?: string) => (tono ? { ...FONDOS, producto: delProducto(tono) } : FONDOS);

const PUNTO = 'color-mix(in srgb, var(--tinta) 13%, transparent)';
const DIBUJOS: Record<string, string> = {
  liso: 'linear-gradient(transparent, transparent)',
  lineas: `repeating-linear-gradient(135deg, ${PUNTO} 0 .25cqw, transparent .25cqw 2.6cqw)`,
  puntos: `radial-gradient(circle, ${PUNTO} .42cqw, transparent .5cqw) 0 0 / 2.8cqw 2.8cqw`,
};

export const completar = (d: Partial<Diseno> = {}): Diseno => ({
  estilo: d.estilo && d.estilo in ESTILOS ? d.estilo : 'clasico',
  fondo: d.fondo || 'gris',
  trama: d.trama && d.trama in TRAMAS ? d.trama : 'liso',
  modo: d.modo && d.modo in MODOS ? d.modo : 'principales',
});

export function variablesDe({ fondo, trama }: Diseno, tono?: string): CSSProperties {
  const { nombre: _, ...colores } = fondosDe(tono)[fondo as 'gris'] ?? FONDOS.gris;
  return Object.fromEntries([...Object.entries(colores).map(([k, v]) => [`--${k}`, v]), ['--trama', DIBUJOS[trama]]]) as CSSProperties;
}
