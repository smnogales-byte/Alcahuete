import { useId, type CSSProperties, type ReactNode } from 'react';
import type { Product } from '@/lib/types';
import { columnasDe, datoDe, ordenarTallas } from '@/lib/variantes';
import { variablesDe, type Diseno } from './DisenoCatalogo';
import '@/catalogo.css';

export interface Medidas { nombres: string[]; filas: { talla: string; valores: (number | null)[] }[] }
export interface ContenidoCatalogo {
  producto: Product;
  negocio: string;
  /** Lo que el administrador escribió en Ajustes, sin el prefijo catalogo_ */
  datos: Record<string, string>;
  descripcion: string;
  medidas: Medidas;
  fotos: string[];
}

const normal = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
const valoresDe = (producto: Product, dato: string) => [...new Set(producto.variants.map((v) => datoDe(v, dato)).filter(Boolean))];

/* ── Medidas ─────────────────────────────────────────────── */

/** Dónde va la flecha de cada medida sobre la silueta (lienzo de 200 × 300). */
const FLECHAS: Record<string, { de: [number, number]; a: [number, number]; rotulo: [number, number] }> = {
  largo: { de: [172, 62], a: [172, 172], rotulo: [180, 120] },
  pecho: { de: [68, 92], a: [132, 92], rotulo: [100, 87] },
  cintura: { de: [72, 124], a: [128, 124], rotulo: [100, 119] },
  cadera: { de: [66, 158], a: [134, 158], rotulo: [100, 153] },
  manga: { de: [52, 68], a: [30, 156], rotulo: [22, 108] },
};

/** Quita las medidas y las tallas que quedaron vacías. */
export function medidasLlenas({ nombres, filas }: Medidas): Medidas {
  const usadas = nombres.map((_, i) => i).filter((i) => filas.some((f) => f.valores[i] != null));
  return {
    nombres: usadas.map((i) => nombres[i]),
    filas: filas.map((f) => ({ talla: f.talla, valores: usadas.map((i) => f.valores[i] ?? null) })).filter((f) => f.valores.some((v) => v != null)),
  };
}

function Silueta({ nombres }: { nombres: string[] }) {
  // Propio de cada copia: una flecha no puede usar la punta de una copia oculta.
  const punta = useId();
  const flechas = nombres.filter((n) => FLECHAS[normal(n)]);
  if (flechas.length === 0) return null;
  return (
    <svg viewBox="-22 0 244 300" role="img" aria-label={`Dónde se mide: ${flechas.join(', ')}`}>
      <defs>
        <marker id={punta} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse" fill="currentColor"><path d="M0 0 8 4 0 8z" /></marker>
      </defs>
      <g fill="var(--banda)">
        <ellipse cx="100" cy="27" rx="15" ry="19" />
        <path d="M91 42h18v12c8 5 24 6 32 11 8 5 10 14 12 25l12 62c1 7-7 9-9 2l-18-56c-3 12-7 20-7 30 0 12 6 20 6 36l-6 116c0 6-15 6-16 0l-11-96h-8l-11 96c-1 6-16 6-16 0l-6-116c0-16 6-24 6-36 0-10-4-18-7-30l-18 56c-2 7-10 5-9-2l12-62c2-11 4-20 12-25 8-5 24-6 32-11z" />
      </g>
      {flechas.map((nombre) => {
        const { de, a, rotulo } = FLECHAS[normal(nombre)];
        const alCostado = normal(nombre) === 'largo';
        return (
          <g key={nombre}>
            <line x1={de[0]} y1={de[1]} x2={a[0]} y2={a[1]} stroke="currentColor" strokeWidth="1.2" markerStart={`url(#${punta})`} markerEnd={`url(#${punta})`} />
            <text x={rotulo[0]} y={rotulo[1]} fontSize="9" fill="currentColor" textAnchor={alCostado ? 'start' : normal(nombre) === 'manga' ? 'end' : 'middle'}>{nombre}</text>
          </g>
        );
      })}
    </svg>
  );
}

/* ── Colores ─────────────────────────────────────────────── */

const TONOS: Record<string, string> = {
  negro: '#1a1a1a', blanco: '#ffffff', gris: '#8f9092', plomo: '#8f9092', plateado: '#c3c5c9', plata: '#c3c5c9', dorado: '#c9a24b', oro: '#c9a24b',
  rojo: '#b3202a', vino: '#5e1a2b', burdeos: '#5e1a2b', rosa: '#e7a5b4', rosado: '#e7a5b4', fucsia: '#c2236f', naranja: '#dd7a2a', amarillo: '#e9c33c', mostaza: '#c8932b',
  verde: '#3c7049', oliva: '#6d6f3b', menta: '#a9d6bf', azul: '#2b4f8c', marino: '#1c2a48', celeste: '#9cc3e0', turquesa: '#3aa7a8', morado: '#5d3a77', lila: '#b8a0d0',
  cafe: '#6b4630', marron: '#6b4630', chocolate: '#4a2e20', beige: '#d9c7a6', crema: '#efe6d2', camel: '#b98a55', terracota: '#ab5638', coral: '#e8796a',
};

/** "Azul y negro" da dos tonos, "azul marino" uno. Vacío si el nombre no dice un color conocido. */
export function tonosDe(nombre: string): string[] {
  return normal(nombre).split(/\s*(?:,|\/|-|\by\b|\bcon\b)\s*/).flatMap((parte) => {
    const tono = parte.split(/\s+/).map((p) => TONOS[p] ?? TONOS[p.replace(/s$/, '')]).filter(Boolean).at(-1);
    return tono ? [tono] : [];
  }).slice(0, 3);
}

const franjas = (tonos: string[]) =>
  `linear-gradient(90deg, ${tonos.map((t, i) => `${t} ${(i * 100) / tonos.length}% ${((i + 1) * 100) / tonos.length}%`).join(', ')})`;

/** El tono del primer color registrado, para el fondo "Producto". */
export const tonoDe = (producto: Product) => valoresDe(producto, 'Color').flatMap(tonosDe)[0];

/* ── Páginas ─────────────────────────────────────────────── */

const REDES = [['facebook', 'Facebook'], ['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['whatsapp', 'WhatsApp']] as const;
const PAGOS = [['transporte', 'Envíos'], ['pago', 'Datos para transferencia'], ['ruc', 'RUC'], ['consejos', 'Antes de pagar']] as const;
const COLORES_POR_HOJA = 8;

const RENGLONES_POR_HOJA = 27;
/** Cuántos renglones ocupa un texto en la página de pagos, por lo alto. */
const renglones = (texto: string) => texto.split('\n').reduce((n, linea) => n + Math.max(1, Math.ceil(linea.length / 42)), 0);

/** Reparte las partes para que ninguna se corte al final de la hoja. */
function enHojas<T>(partes: readonly T[], alto: (parte: T) => number): T[][] {
  const hojas: T[][] = [];
  let libre = 0;
  partes.forEach((parte) => {
    if (alto(parte) > libre) { hojas.push([]); libre = RENGLONES_POR_HOJA; }
    hojas.at(-1)!.push(parte);
    libre -= alto(parte);
  });
  return hojas;
}

export interface Hoja { id: string; nombre: string; clase: string; cuerpo: ReactNode }

/** Las páginas que se pueden armar con lo registrado. Lo que falta no se inventa: su página no sale. */
export function hojasDe({ producto, negocio, datos, descripcion, medidas, fotos }: ContenidoCatalogo): Hoja[] {
  if (fotos.length === 0) return [];
  const foto = (i: number) => fotos[i % fotos.length];
  const marca = datos.marca || negocio;
  const { nombre } = producto;
  // La palabra más larga debe caber en el marco del título.
  const letraTitulo = Math.min(9, 74 / Math.max(...nombre.split(/\s+/).map((p) => p.length)));
  const hojas: Hoja[] = [];
  const agregar = (id: string, titulo: string, clase: string, cuerpo: ReactNode) => hojas.push({ id, nombre: titulo, clase, cuerpo });

  agregar('portada', 'Portada', 'h-portada', <>
    <div className="marco"><img src={foto(0)} alt={nombre} /></div>
    <p className="marca letra" style={{ '--escala': Math.min(1, Math.sqrt(22 / marca.length)) } as CSSProperties}><span>{marca}</span></p>
  </>);

  agregar('titulo', 'Título', 'h-titulo', <>
    <img src={foto(1)} alt="" />
    <div className="cuadro"><h3 style={{ '--letra': `${letraTitulo}cqw` } as CSSProperties}>{nombre}</h3>{producto.categoria && <p>{producto.categoria}</p>}</div>
  </>);

  const ficha = [
    ['Material', producto.tela], ['Para', producto.genero],
    ...columnasDe([producto]).filter((c) => normal(c) !== 'color').map((c) => [c, (normal(c) === 'talla' ? ordenarTallas(valoresDe(producto, c)) : valoresDe(producto, c)).join(', ')]),
  ].filter(([, valor]) => valor) as [string, string][];
  // Con menos de tres fotos no se repite la misma: se deja el bloque gris.
  agregar('detalles', 'Detalles', 'h-detalles', <>
    <div className="gris a" /><div className="gris b" />
    <div className="foto f1"><img src={foto(0)} alt={nombre} /></div>
    {fotos[1] && <div className="foto f2"><img src={fotos[1]} alt={`${nombre}, otra vista`} /></div>}
    {fotos[2] && <div className="foto f3"><img src={fotos[2]} alt={`${nombre}, detalle`} /></div>}
    <div className="texto">
      <h3>Detalles</h3>
      {descripcion && <p>{descripcion}</p>}
      <dl>{ficha.slice(0, descripcion ? 3 : 5).map(([dato, valor]) => <div key={dato}><dt>{dato}</dt><dd>{valor}</dd></div>)}</dl>
    </div>
  </>);

  const llenas = medidasLlenas(medidas);
  if (llenas.filas.length > 0) agregar('medidas', 'Medidas', 'h-lista h-medidas', <>
    <h3>Medidas</h3>
    <Silueta nombres={llenas.nombres} />
    <table style={llenas.nombres.some((n) => FLECHAS[normal(n)]) ? undefined : { marginTop: '8cqw' }}>
      <caption>Medida en cm</caption>
      <thead><tr><th scope="col">Talla</th>{llenas.nombres.map((n) => <th key={n} scope="col">{n}</th>)}</tr></thead>
      <tbody>{llenas.filas.map((f) => <tr key={f.talla}><th scope="row">{f.talla}</th>{f.valores.map((v, i) => <td key={i}>{v ?? '–'}</td>)}</tr>)}</tbody>
    </table>
  </>);

  const colores = valoresDe(producto, 'Color');
  for (let i = 0; i < colores.length; i += COLORES_POR_HOJA) agregar(`colores-${i}`, 'Colores', 'h-lista h-colores', <>
    <h3>{colores.length === 1 ? 'Color' : 'Colores'}</h3>
    <ul className={colores.length <= 2 ? 'pocos' : undefined}>{colores.slice(i, i + COLORES_POR_HOJA).map((color) => {
      const tonos = tonosDe(color);
      return <li key={color}><span className="muestra" style={tonos.length > 0 ? { background: franjas(tonos) } : undefined}>{tonos.length === 0 && <img src={foto(0)} alt="" />}</span><span className="letra">{color}</span></li>;
    })}</ul>
  </>);

  enHojas(PAGOS.filter(([clave]) => datos[clave]), ([clave]) => 4 + renglones(datos[clave])).forEach((pagos, i) => agregar(`pagos-${i}`, 'Evita estafas', 'h-lista h-pagos', <>
    <h3>Evita estafas</h3>
    {pagos.map(([clave, titulo]) => <section key={clave}><h4>{titulo}</h4><p>{datos[clave]}</p></section>)}
  </>));

  const redes = REDES.filter(([clave]) => datos[clave]);
  if (redes.length > 0) agregar('redes', 'Redes sociales', 'h-redes', <div className="marco">
    <h3>Síguenos en redes sociales</h3>
    {redes.map(([clave, red]) => <p key={clave}><b>{red}</b><span className="letra">{datos[clave]}</span></p>)}
  </div>);

  return hojas;
}

export const VerHoja = ({ hoja, diseno, tono }: { hoja: Hoja; diseno: Diseno; tono?: string }) => (
  <article className="hoja" aria-label={hoja.nombre} data-estilo={diseno.estilo} style={variablesDe(diseno, tono)}><div className={hoja.clase}>{hoja.cuerpo}</div></article>
);
