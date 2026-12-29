import { useId, type CSSProperties, type ReactNode } from 'react';
import type { Product } from '@/lib/types';
import { columnasDe, datoDe, ordenarTallas } from '@/lib/variantes';
import { variablesDe, type Diseno } from './DisenoCatalogo';
import '@/catalogo.css';

export interface Medidas { nombres: string[]; filas: { talla: string; valores: (number | null)[] }[] }
export interface FotoDeColor { src: string; color: string }
export interface ContenidoCatalogo {
  producto: Product;
  negocio: string;
  /** Lo que el administrador escribió en Ajustes, sin el prefijo catalogo_ */
  datos: Record<string, string>;
  descripcion: string;
  medidas: Medidas;
  /** Las tres primeras son las principales. */
  fotos: FotoDeColor[];
  /** Ver MODOS en DisenoCatalogo.ts */
  modo: string;
}

export const normal = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
export const valoresDe = (producto: Product, dato: string) => [
  // "Verde" y "verde" son el mismo.
  ...new Map(producto.variants.map((v) => datoDe(v, dato)).filter(Boolean).reverse().map((valor) => [normal(valor), valor])).values(),
].reverse();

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
const FOTOS_POR_HOJA = 12;

/** Partes parejas: 13 fotos salen en hojas de 7 y 6, no de 12 y 1. */
function enPartes<T>(todo: T[], maximo: number): T[][] {
  const cada = Math.ceil(todo.length / Math.max(1, Math.ceil(todo.length / maximo)));
  return Array.from({ length: Math.ceil(todo.length / (cada || 1)) }, (_, i) => todo.slice(i * cada, (i + 1) * cada));
}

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

/** La palabra más larga debe caber en el marco del título. */
const letraTitulo = (titulo: string) => Math.min(9, 74 / Math.max(...titulo.split(/\s+/).map((p) => p.length)));

const portadaDe = (foto: string, alt: string, marca: string): Hoja => ({ id: 'portada', nombre: 'Portada', clase: 'h-portada', cuerpo: <>
  <div className="marco"><img src={foto} alt={alt} /></div>
  <p className="marca letra" style={{ '--escala': Math.min(1, Math.sqrt(22 / marca.length)) } as CSSProperties}><span>{marca}</span></p>
</> });

const tituloDe = (foto: string, titulo: string, detalle: string): Hoja => ({ id: 'titulo', nombre: 'Título', clase: 'h-titulo', cuerpo: <>
  <img src={foto} alt="" />
  <div className="cuadro"><h3 style={{ '--letra': `${letraTitulo(titulo)}cqw` } as CSSProperties}>{titulo}</h3>{detalle && <p>{detalle}</p>}</div>
</> });

/** Pagos y redes, con lo que el administrador escribió en Ajustes. */
function finales(datos: Record<string, string>): Hoja[] {
  const hojas: Hoja[] = enHojas(PAGOS.filter(([clave]) => datos[clave]), ([clave]) => 4 + renglones(datos[clave])).map((pagos, i) => ({ id: `pagos-${i}`, nombre: 'Evita estafas', clase: 'h-lista h-pagos', cuerpo: <>
    <h3>Evita estafas</h3>
    {pagos.map(([clave, titulo]) => <section key={clave}><h4>{titulo}</h4><p>{datos[clave]}</p></section>)}
  </> }));
  const redes = REDES.filter(([clave]) => datos[clave]);
  if (redes.length > 0) hojas.push({ id: 'redes', nombre: 'Redes sociales', clase: 'h-redes', cuerpo: <div className="marco">
    <h3>Síguenos en redes sociales</h3>
    {redes.map(([clave, red]) => <p key={clave}><b>{red}</b><span className="letra">{datos[clave]}</span></p>)}
  </div> });
  return hojas;
}

const tallasDe = (producto: Product) => ordenarTallas(valoresDe(producto, 'Talla'));
const fichaDe = (producto: Product) => [
  ['Material', producto.tela], ['Para', producto.genero],
  ...columnasDe([producto]).filter((c) => normal(c) !== 'color').map((c) => [c, (normal(c) === 'talla' ? tallasDe(producto) : valoresDe(producto, c)).join(', ')]),
].filter(([, valor]) => valor) as [string, string][];

/** Las páginas que se pueden armar con lo registrado. Lo que falta no se inventa: su página no sale. */
export function hojasDe({ producto, negocio, datos, descripcion, medidas, fotos: conColor, modo }: ContenidoCatalogo): Hoja[] {
  if (conColor.length === 0) return [];
  const fotos = conColor.map((f) => f.src);
  const foto = (i: number) => fotos[i % fotos.length];
  const colores = valoresDe(producto, 'Color');
  const fotoDeColor = (color: string) => conColor.find((f) => normal(f.color) === normal(color))?.src;
  const { nombre } = producto;
  const hojas: Hoja[] = [portadaDe(foto(0), nombre, datos.marca || negocio), tituloDe(foto(1), nombre, producto.categoria)];
  const agregar = (id: string, titulo: string, clase: string, cuerpo: ReactNode) => hojas.push({ id, nombre: titulo, clase, cuerpo });

  const ficha = fichaDe(producto);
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

  if (modo === 'todas') {
    const orden = colores.map(normal);
    const puesto = (f: FotoDeColor) => { const i = orden.indexOf(normal(f.color)); return i < 0 ? orden.length : i; };
    enPartes([...conColor].sort((a, b) => puesto(a) - puesto(b)), FOTOS_POR_HOJA).forEach((parte, i) => {
      const columnas = parte.length === 1 ? 1 : parte.length <= 4 ? 2 : 3;
      agregar(`galeria-${i}`, 'Todas las fotos', 'h-lista h-galeria', <>
        <h3>{colores.length > 1 ? 'Modelos y colores' : 'Fotos'}</h3>
        <ul style={{ gridTemplateColumns: `repeat(${columnas}, 1fr)`, gridTemplateRows: `repeat(${Math.ceil(parte.length / columnas)}, minmax(0, 1fr))` }}>
          {parte.map((f) => <li key={f.src}><span className="muestra"><img src={f.src} alt="" /></span>{f.color && <span className="letra">{f.color}</span>}</li>)}
        </ul>
      </>);
    });
  }

  // Con todas las fotos ya se ve cada color: la página solo hace falta si alguno no tiene foto.
  const conFoto = colores.some(fotoDeColor);
  if (modo !== 'todas' || !colores.every(fotoDeColor)) enPartes(colores, conFoto ? 6 : 8).forEach((parte, i) => agregar(`colores-${i}`, 'Colores', `h-lista h-colores${conFoto ? ' con-foto' : ''}`, <>
    <h3>{colores.length === 1 ? 'Color' : 'Colores'}</h3>
    <ul className={colores.length <= 2 ? 'pocos' : undefined}>{parte.map((color) => {
      const suya = fotoDeColor(color);
      const tonos = tonosDe(color);
      const tallas = ordenarTallas([...new Set(producto.variants.filter((v) => normal(datoDe(v, 'Color')) === normal(color)).map((v) => datoDe(v, 'Talla')).filter(Boolean))]);
      return (
        <li key={color}>
          <span className="muestra" style={!suya && tonos.length > 0 ? { background: franjas(tonos) } : undefined}>{suya ? <img src={suya} alt="" /> : tonos.length === 0 && <img src={foto(0)} alt="" />}</span>
          <span className="letra">{color}</span>
          {tallas.length > 0 && <span className="tallas">{tallas.length === 1 ? 'Talla' : 'Tallas'} {tallas.join(', ')}</span>}
        </li>
      );
    })}</ul>
  </>));

  return [...hojas, ...finales(datos)];
}

/* ── Una categoría ───────────────────────────────────────── */

export interface ProductoConFotos { producto: Product; fotos: FotoDeColor[] }
const PRODUCTOS_POR_HOJA = 6;
const COLORES_POR_PRODUCTO = 10;

/** Varios productos en un solo catálogo. El primero da la portada. Los que no tienen fotos no salen. */
export function hojasDeCategoria({ categoria, productos, negocio, datos, forma }: { categoria: string; productos: ProductoConFotos[]; negocio: string; datos: Record<string, string>; forma: string }): Hoja[] {
  const lista = productos.filter((p) => p.fotos.length > 0);
  if (lista.length === 0) return [];
  const [primero, segundo = primero] = lista;
  const cuerpo: Hoja[] = forma === 'juntos'
    ? enPartes(lista, PRODUCTOS_POR_HOJA).map((parte, i) => {
      const columnas = parte.length === 1 ? 1 : 2;
      return { id: `productos-${i}`, nombre: 'Productos', clase: 'h-lista h-galeria h-juntos', cuerpo: <>
        <h3>{categoria}</h3>
        <ul style={{ gridTemplateColumns: `repeat(${columnas}, 1fr)`, gridTemplateRows: `repeat(${Math.ceil(parte.length / columnas)}, minmax(0, 1fr))` }}>
          {parte.map(({ producto, fotos }) => {
            const colores = valoresDe(producto, 'Color');
            const tallas = tallasDe(producto);
            const pie = [colores.length > 1 ? `${colores.length} colores` : colores[0], tallas.length > 0 && `${tallas.length === 1 ? 'Talla' : 'Tallas'} ${tallas.join(', ')}`].filter(Boolean).join(' · ');
            return <li key={producto.id}><span className="muestra"><img src={fotos[0].src} alt="" /></span><span className="letra">{producto.nombre}</span>{pie && <span className="pie">{pie}</span>}</li>;
          })}
        </ul>
      </> };
    })
    : lista.map(({ producto, fotos }) => {
      const colores = valoresDe(producto, 'Color');
      const conFoto = colores.flatMap((color) => { const suya = fotos.find((f) => normal(f.color) === normal(color)); return suya ? [{ src: suya.src, color }] : []; });
      // Con un solo color se muestran sus otras vistas.
      const chicas = conFoto.length > 1 ? conFoto.slice(0, COLORES_POR_PRODUCTO) : fotos.slice(1).filter((f) => normal(f.color) === normal(fotos[0].color)).slice(0, 3).map((f) => ({ ...f, color: '' }));
      const ficha = [...(colores.length > 0 ? [[colores.length === 1 ? 'Color' : 'Colores', colores.join(', ')]] : []), ...fichaDe(producto)].slice(0, 6);
      return { id: `producto-${producto.id}`, nombre: producto.nombre, clase: 'h-lista h-producto', cuerpo: <>
        <h3>{producto.nombre}</h3>
        <div className="grande"><img src={fotos[0].src} alt={producto.nombre} /></div>
        {chicas.length > 0 && <ul style={{ gridTemplateColumns: `repeat(${chicas.length > 5 ? Math.ceil(chicas.length / 2) : Math.max(2, chicas.length)}, 1fr)` }}>
          {chicas.map((f) => <li key={f.src + f.color}><span className="muestra"><img src={f.src} alt="" /></span>{f.color && <span className="letra">{f.color}</span>}</li>)}
        </ul>}
        {ficha.length > 0 && <dl>{ficha.map(([dato, valor]) => <div key={dato}><dt>{dato}</dt><dd>{valor}</dd></div>)}</dl>}
      </> };
    });
  return [
    portadaDe(primero.fotos[0].src, primero.producto.nombre, datos.marca || negocio),
    tituloDe(segundo.fotos[0].src, categoria, lista.length === 1 ? '1 producto' : `${lista.length} productos`),
    ...cuerpo,
    ...finales(datos),
  ];
}

export const VerHoja = ({ hoja, diseno, tono }: { hoja: Hoja; diseno: Diseno; tono?: string }) => (
  <article className="hoja" aria-label={hoja.nombre} data-estilo={diseno.estilo} style={variablesDe(diseno, tono)}><div className={hoja.clase}>{hoja.cuerpo}</div></article>
);
