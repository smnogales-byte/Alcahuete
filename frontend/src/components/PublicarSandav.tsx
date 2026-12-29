'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Camera, Loader2, Sparkles, Store } from 'lucide-react';
import { botonLinea, botonPrincipal } from '@/components/CrearClave';
import type { Product } from '@/lib/types';
import { columnasDe, datoDe } from '@/lib/variantes';

const VISTAS = [
  { id: 'frente', nombre: 'Frente' },
  { id: 'lateral', nombre: 'Lateral' },
  { id: 'atras', nombre: 'Atrás' },
] as const;
type Vista = (typeof VISTAS)[number]['id'];

interface Publicacion { productId: string; elegido: boolean; activo: boolean; fotos: { vista: string; direccion: string; original?: string }[] }
interface Estado { negocio: string; limite: number; usados: number; publicaciones: Publicacion[]; ia: Ia }
/** Sin conexión con la IA, la pantalla funciona con un ejemplo hecho aquí mismo. */
export interface Ia { conectada: boolean; autorizadas: number; restantes: number; nombre?: string; enEsteEquipo?: boolean }
/** Cuántas fotos puede mejorar todavía el negocio, de las que autorizó el super administrador. */
export const cupoDeFotos = ({ autorizadas, restantes }: Ia) =>
  autorizadas === 0 ? 'El super administrador todavía no autorizó fotos con IA para este negocio.'
    : restantes === 0 ? `Ya se usaron las ${autorizadas} fotos autorizadas. Pide más al super administrador.`
      : `Te ${restantes === 1 ? 'queda 1 foto' : `quedan ${restantes} fotos`} de ${autorizadas} para mejorar con IA.`;
interface Foto { foto: Blob; vista: string }
type Nueva = Foto & { mejorada?: Foto; usarMejorada?: boolean };

async function pedir(ruta = '', opciones: RequestInit = {}): Promise<Estado> {
  const res = await fetch(`/api/publicaciones${ruta}`, {
    ...opciones,
    headers: { Authorization: `Bearer ${localStorage.getItem('sandav_token')}` },
  });
  const cuerpo = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(cuerpo.error || 'No se pudo completar. Vuelve a intentarlo.');
  return cuerpo;
}

export const mensaje = (e: unknown) => (e instanceof Error ? e.message : 'No se pudo completar.');

/** Reduce la foto antes de enviarla. Así también se quitan los datos ocultos, como el lugar donde se tomó. */
export async function prepararFoto(archivo: File): Promise<Blob> {
  const MAXIMO = 1600;
  const imagen = await createImageBitmap(archivo).catch(() => { throw new Error('Esa foto no se puede abrir. Prueba con una en JPG o PNG.'); });
  const escala = Math.min(1, MAXIMO / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(imagen.width * escala);
  lienzo.height = Math.round(imagen.height * escala);
  const dibujo = lienzo.getContext('2d')!;
  dibujo.fillStyle = '#fff';
  dibujo.fillRect(0, 0, lienzo.width, lienzo.height);
  dibujo.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  imagen.close();
  return new Promise((listo, fallo) =>
    lienzo.toBlob((foto) => (foto ? listo(foto) : fallo(new Error('No se pudo preparar la foto.'))), 'image/jpeg', 0.88));
}

/** Ejemplo sin IA: aclara la foto y le pone un letrero. No sale del equipo y nunca se publica. */
async function mejoraDeEjemplo(foto: Blob): Promise<Blob> {
  const imagen = await createImageBitmap(foto);
  const lienzo = document.createElement('canvas');
  lienzo.width = imagen.width;
  lienzo.height = imagen.height;
  const dibujo = lienzo.getContext('2d')!;
  dibujo.drawImage(imagen, 0, 0);
  imagen.close();
  const puntos = dibujo.getImageData(0, 0, lienzo.width, lienzo.height);
  for (let i = 0; i < puntos.data.length; i += 4) {
    const gris = (puntos.data[i] + puntos.data[i + 1] + puntos.data[i + 2]) / 3;
    for (let c = 0; c < 3; c++) puntos.data[i + c] = (gris + (puntos.data[i + c] - gris) * 1.35 - 128) * 1.12 + 150;
  }
  dibujo.putImageData(puntos, 0, 0);
  const alto = Math.round(lienzo.height * 0.09);
  dibujo.fillStyle = '#18181b';
  dibujo.fillRect(0, lienzo.height - alto, lienzo.width, alto);
  dibujo.fillStyle = '#fff';
  dibujo.font = `600 ${Math.round(alto * 0.5)}px sans-serif`;
  dibujo.textAlign = 'center';
  dibujo.textBaseline = 'middle';
  dibujo.fillText('EJEMPLO', lienzo.width / 2, lienzo.height - alto / 2);
  await new Promise((r) => setTimeout(r, 700));
  return new Promise((listo, fallo) =>
    lienzo.toBlob((b) => (b ? listo(b) : fallo(new Error('No se pudo preparar el ejemplo.'))), 'image/jpeg', 0.88));
}

export async function mejorarConIa(ruta: string, foto: Blob): Promise<Blob> {
  const datos = new FormData();
  datos.append('foto', foto, 'foto.jpg');
  const res = await fetch(`/api/${ruta}/mejorar`, {
    method: 'POST', body: datos, headers: { Authorization: `Bearer ${localStorage.getItem('sandav_token')}` },
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'No se pudo mejorar la foto.');
  return res.blob();
}

/** Sección de Productos del administrador: cuántas publicaciones le asignó el super administrador y con qué productos las usa. */
export function SeccionSandav({ productos }: { productos: Product[] }) {
  const [estado, setEstado] = useState<Estado | null>(null);
  const [error, setError] = useState('');
  const [busqueda, setBusqueda] = useState('');
  useEffect(() => { pedir().then(setEstado).catch((e) => setError(mensaje(e))); }, []);

  const elegidos = new Set(estado?.publicaciones.filter((p) => p.elegido).map((p) => p.productId));
  const texto = busqueda.trim().toLowerCase();
  // Una sola lista, con los elegidos primero: separarla en dos cerraría la ventana al elegir un producto.
  const visibles = productos
    .filter((p) => !texto || `${p.nombre} ${p.codigoBase}`.toLowerCase().includes(texto))
    .sort((a, b) => Number(elegidos.has(b.id)) - Number(elegidos.has(a.id)) || a.nombre.localeCompare(b.nombre, 'es'));

  return (
    <section aria-label="Publicar en Sandav" className="border border-zinc-200 rounded-2xl p-5 mb-6 bg-white">
      <h2 className="text-lg font-semibold">Publicar en Sandav</h2>
      {error && <p role="alert" className="text-sm text-rose-700 mt-1">{error}</p>}
      {estado && (
        <>
          <p className="text-zinc-600 mt-1">
            {estado.limite === 0 ? 'El super administrador todavía no te asignó publicaciones.'
              : `El super administrador te asignó ${estado.limite} ${estado.limite === 1 ? 'publicación' : 'publicaciones'}. Cada producto usa una.`}
          </p>
          <dl className="grid grid-cols-3 gap-3 my-4 max-w-md">
            {([['Asignadas', estado.limite], ['Usadas', estado.usados], ['Quedan', Math.max(0, estado.limite - estado.usados)]] as const).map(([dato, valor]) => (
              <div key={dato} className="flex flex-col-reverse rounded-xl bg-zinc-100 px-4 py-3">
                <dt className="text-sm text-zinc-600">{dato}</dt><dd className="text-2xl font-semibold text-zinc-900">{valor}</dd>
              </div>
            ))}
          </dl>
          {estado.limite > 0 && estado.usados >= estado.limite && <p className="text-sm text-zinc-600 mb-3">Para publicar otro producto, quita uno de los que ya elegiste.</p>}
          <input type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar producto" aria-label="Buscar producto para Sandav"
            className="w-full max-w-md h-11 px-4 rounded-full bg-zinc-100 text-zinc-900 outline-none focus-visible:outline-2 focus-visible:outline-zinc-900" />
          <ul className="mt-3 max-h-96 overflow-y-auto divide-y divide-zinc-200">
            {visibles.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3 pr-2">
                <span className="min-w-0"><span className="block font-medium text-zinc-900">{p.nombre}</span><span className="block text-sm text-zinc-500">{p.codigoBase}</span></span>
                <BotonSandav producto={p} estado={estado} onCambio={setEstado} />
              </li>
            ))}
          </ul>
          {visibles.length === 0 && <p className="text-sm text-zinc-500 py-3">{texto ? 'Ningún producto coincide.' : 'Todavía no tienes productos.'}</p>}
        </>
      )}
    </section>
  );
}

function BotonSandav({ producto, estado, onCambio }: { producto: Product; estado: Estado; onCambio: (e: Estado) => void }) {
  const [abierto, setAbierto] = useState(false);
  const publicacion = estado.publicaciones.find((p) => p.productId === producto.id);
  const activo = !!publicacion?.activo;
  const elegido = !!publicacion?.elegido;
  return (
    <>
      <button type="button" onClick={() => setAbierto(true)} disabled={!elegido && estado.usados >= estado.limite}
        aria-label={activo ? `Ver ${producto.nombre} en Sandav` : `Publicar ${producto.nombre} en Sandav`}
        className={elegido ? botonLinea : `${botonPrincipal} !h-11 !px-5`}>
        {/* estilo-simple.css oculta los elementos con "opacity-5…" que tienen un icono como hijo directo. */}
        <span className="inline-flex items-center gap-2"><Store className="w-4 h-4" />{activo ? 'Enviado a Sandav' : elegido ? 'Elegido, falta enviar' : 'Publicar en Sandav'}</span>
      </button>
      {abierto && <Catalogo producto={producto} negocio={estado.negocio} ia={estado.ia} publicacion={publicacion} onCerrar={() => setAbierto(false)} onCambio={onCambio} />}
    </>
  );
}

function Catalogo({ producto, negocio, ia, publicacion, onCerrar, onCambio }: {
  producto: Product; negocio: string; ia: Ia; publicacion?: Publicacion; onCerrar: () => void; onCambio: (e: Estado) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const activo = !!publicacion?.activo;
  const elegido = !!publicacion?.elegido;
  const guardada = (nombre: string) => publicacion?.fotos.find((f) => f.vista === nombre);
  const [nuevas, setNuevas] = useState<Partial<Record<Vista, Nueva>>>({});
  const [avance, setAvance] = useState('');
  const [paso, setPaso] = useState<'fotos' | 'comparar' | 'catalogo'>('fotos');
  const [huboEjemplo, setHuboEjemplo] = useState(false);
  const [ocupado, setOcupado] = useState('');
  const [error, setError] = useState('');
  const [listo, setListo] = useState('');

  useEffect(() => { ref.current?.showModal(); }, []);
  const abiertas = useRef<string[]>([]);
  useEffect(() => () => abiertas.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const abrir = (foto: Blob): Foto => {
    const vista = URL.createObjectURL(foto);
    abiertas.current.push(vista);
    return { foto, vista };
  };

  const elegir = useCallback(async (id: Vista, archivo?: File) => {
    if (!archivo) return;
    setError('');
    try {
      const nueva = abrir(await prepararFoto(archivo));
      setNuevas((n) => ({ ...n, [id]: nueva }));
    } catch (e) { setError(mensaje(e)); }
  }, []);

  const fotoDe = (id: Vista, nombre: string) => {
    const nueva = nuevas[id];
    return (ia.conectada && nueva?.usarMejorada && nueva.mejorada ? nueva.mejorada.vista : nueva?.vista) ?? guardada(nombre)?.direccion;
  };
  // Las ya mejoradas no se vuelven a cobrar si solo se cambió otra foto.
  const sinMejorar = VISTAS.filter((v) => !nuevas[v.id]?.mejorada);
  const porMejorar = sinMejorar.length > 0 ? sinMejorar : VISTAS;
  const completas = VISTAS.every((v) => fotoDe(v.id, v.nombre));
  const cambio = Object.keys(nuevas).length > 0;

  /** Siempre parte de la foto real, aunque ya se haya publicado una mejorada. */
  const mejorar = async () => {
    setOcupado('mejorar');
    setError('');
    try {
      if (!elegido) onCambio(await pedir(`/${producto.id}/elegir`, { method: 'POST' }));
      for (const [i, { id, nombre }] of porMejorar.entries()) {
        setAvance(`${i + 1} de ${porMejorar.length}`);
        let real: Foto | undefined = nuevas[id];
        if (!real) {
          const previa = guardada(nombre)!;
          const res = await fetch(previa.original ?? previa.direccion);
          if (!res.ok) throw new Error(`No se pudo abrir la foto: ${nombre}.`);
          real = abrir(await res.blob());
        }
        const { foto, vista } = real;
        const mejorada = abrir(await (ia.conectada ? mejorarConIa(`publicaciones/${producto.id}`, foto) : mejoraDeEjemplo(foto)));
        setNuevas((n) => ({ ...n, [id]: { foto, vista, mejorada, usarMejorada: true } }));
        setPaso('comparar');
      }
      if (!ia.conectada) setHuboEjemplo(true);
    } catch (err) { setError(mensaje(err)); }
    // Trae cuántas fotos quedan. Si no se puede, sigue valiendo el número anterior.
    if (ia.conectada) await pedir().then(onCambio).catch(() => {});
    setOcupado('');
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const faltan = VISTAS.filter((v) => !fotoDe(v.id, v.nombre)).map((v) => v.nombre);
    if (faltan.length > 0) return setError(`Faltan fotos: ${faltan.join(', ')}.`);
    setOcupado('enviar');
    setError('');
    try {
      const datos = new FormData();
      Object.entries(nuevas).forEach(([id, n]) => {
        datos.append(id, n.foto, `${id}.jpg`);
        if (ia.conectada && n.usarMejorada && n.mejorada) datos.append(`${id}_mejorada`, n.mejorada.foto, `${id}_mejorada.jpg`);
      });
      onCambio(await pedir(`/${producto.id}`, { method: 'PUT', body: datos }));
      setListo(activo ? 'Fotos actualizadas' : 'Producto enviado');
    } catch (err) { setError(mensaje(err)); }
    setOcupado('');
  };
  const retirar = async () => {
    setOcupado('retirar');
    setError('');
    try { onCambio(await pedir(`/${producto.id}`, { method: 'DELETE' })); onCerrar(); }
    catch (err) { setError(mensaje(err)); setOcupado(''); }
  };

  const precios = producto.variants.map((v) => v.precioVenta).filter((p) => p > 0);
  const precio = precios.length === 0 ? 'Sin precio'
    : [...new Set([Math.min(...precios), Math.max(...precios)])].map((p) => `$${p.toFixed(2)}`).join(' a ');
  const ficha = [
    ['Categoría', producto.categoria], ['Material', producto.tela], ['Para', producto.genero],
    ...columnasDe([producto]).map((c) => [c, [...new Set(producto.variants.map((v) => datoDe(v, c)).filter(Boolean))].join(', ')]),
    ['Precio', precio],
  ].filter(([, valor]) => valor) as [string, string][];

  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); if (!ocupado) onCerrar(); }} aria-label={`${producto.nombre} en Sandav`}
      className="m-auto w-[min(40rem,calc(100vw-1.5rem))] max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-3xl p-5 md:p-6 bg-white text-zinc-900 text-left backdrop:bg-black/50">
      {listo ? (
        <div role="status">
          <h2>{listo}</h2>
          <p className="text-zinc-600 mt-2 mb-5">El asistente de Sandav recibe las fotos y los datos de {producto.nombre}, prepara su ficha y la muestra en la página cuando Sandav la aprueba.{huboEjemplo && ' Se enviaron las fotos originales, porque la mejora fue solo un ejemplo.'}</p>
          <div className="text-right"><button type="button" onClick={onCerrar} className={botonPrincipal}>Listo</button></div>
        </div>
      ) : (
        <form onSubmit={enviar}>
          <h2>{producto.nombre}</h2>
          <p className="text-sm text-zinc-500 mb-4">De {negocio}. Sube tres fotos reales del producto.</p>

          {paso === 'catalogo' ? (
            <VerCatalogo nombre={producto.nombre} negocio={negocio} ficha={ficha} ejemplo={!ia.conectada}
              fotos={VISTAS.map(({ id, nombre }) => { const n = nuevas[id]; return { nombre, vista: (n?.usarMejorada && n.mejorada ? n.mejorada.vista : fotoDe(id, nombre)) ?? '' }; })} />
          ) : paso === 'comparar' ? (
            <Comparar nuevas={nuevas} ia={ia} bloqueado={!!ocupado} onElegir={(id, usarMejorada) => setNuevas((n) => ({ ...n, [id]: { ...n[id]!, usarMejorada } }))} />
          ) : <div className="grid grid-cols-3 gap-3">
            {VISTAS.map(({ id, nombre }) => {
              const foto = fotoDe(id, nombre);
              return (
                <div key={id}>
                  <label className="relative block aspect-[3/4] rounded-2xl overflow-hidden bg-zinc-100 cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-zinc-900">
                    <input type="file" accept="image/*" aria-label={`${foto ? 'Cambiar' : 'Subir'} foto: ${nombre}`} className="sr-only"
                      onChange={(e) => { elegir(id, e.target.files?.[0]); e.target.value = ''; }} />
                    {foto ? <img src={foto} alt={`${producto.nombre}, ${nombre}`} className="w-full h-full object-cover" />
                      : <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-zinc-600"><Camera className="w-6 h-6" />Subir foto</span>}
                  </label>
                  <span className="block mt-2 text-sm">{nombre}</span>
                </div>
              );
            })}
          </div>}

          <div className="flex flex-wrap items-center gap-3 mt-4">
            <button type="button" onClick={mejorar} disabled={!!ocupado || !completas || (ia.conectada && ia.restantes < porMejorar.length)} className={botonLinea}>
              <span className="inline-flex items-center gap-2">
                {ocupado === 'mejorar' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {ocupado === 'mejorar' ? `Mejorando foto ${avance}` : sinMejorar.length === 0 ? 'Generar otra vez' : 'Generar catálogo con IA'}
              </span>
            </button>
            {sinMejorar.length < VISTAS.length && ([['fotos', 'Cambiar fotos'], ['comparar', 'Comparar fotos'], ['catalogo', 'Ver catálogo']] as const).filter(([p]) => p !== paso).map(([p, rotulo]) => (
              <button key={p} type="button" onClick={() => setPaso(p)} disabled={!!ocupado} className={botonLinea}>{rotulo}</button>
            ))}
          </div>
          <p className="text-sm text-zinc-500 mt-2">
            {!ia.conectada ? 'La IA todavía no está conectada. El botón muestra un ejemplo de cómo funcionará.'
              : ia.restantes < porMejorar.length ? `${cupoDeFotos(ia)}${ia.restantes > 0 ? ` Aquí hacen falta ${porMejorar.length}: pide más al super administrador.` : ''}`
              : ia.enEsteEquipo ? 'Es opcional. La IA gratuita de este equipo mejora la luz y el fondo. Tarda unos 2 minutos por foto: no cierres esta página.'
              : `Es opcional. Las fotos se envían a ${ia.nombre} para mejorar la luz y el fondo.`}{ia.conectada && ia.restantes >= porMejorar.length && ` ${cupoDeFotos(ia)}`}{!elegido && ' Al generarlo, este producto ocupa uno de tus lugares.'}
          </p>

          {paso !== 'catalogo' && <><h3 className="mt-5 mb-1">Datos que se envían</h3>
          <dl>
            {ficha.map(([nombre, valor]) => (
              <div key={nombre} className="flex justify-between gap-6 py-2 border-t border-zinc-200 text-sm">
                <dt className="text-zinc-500">{nombre}</dt><dd className="font-medium text-right min-w-0 break-words">{valor}</dd>
              </div>
            ))}
          </dl></>}
          <p className="text-sm text-zinc-500 mt-2">También van las existencias. No se envían costos, clientes ni ventas.</p>

          <p role="alert" className="text-rose-700 text-sm min-h-5 my-2">{error}</p>
          <div className="flex flex-wrap justify-end gap-3">
            {elegido && <button type="button" onClick={retirar} disabled={!!ocupado} className={`${botonLinea} !h-12 !text-rose-700 mr-auto`}>{activo ? 'Retirar de Sandav' : 'Quitar de elegidos'}</button>}
            <button type="button" onClick={onCerrar} disabled={!!ocupado} className={`${botonLinea} !h-12`}>Cerrar</button>
            <button type="submit" disabled={!!ocupado || (activo && !cambio)} className={botonPrincipal}>
              <span className="inline-flex items-center gap-2">{ocupado === 'enviar' && <Loader2 className="w-5 h-5 animate-spin" />}{activo ? 'Guardar fotos' : 'Enviar a Sandav'}</span>
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}

/** Cada foto real junto a la mejorada. La IA puede cambiar un detalle, así que decide una persona. */
function Comparar({ nuevas, ia, bloqueado, onElegir }: {
  nuevas: Partial<Record<Vista, Nueva>>; ia: Ia; bloqueado: boolean; onElegir: (id: Vista, usarMejorada: boolean) => void;
}) {
  return (
    <div>
      <p className="text-sm text-zinc-600 mb-3">{ia.conectada
        ? 'Compara y elige una de cada par. Si la IA cambió algo del producto, usa la original.'
        : 'Ejemplo: aquí compararás y elegirás una de cada par. Por ahora se envían siempre las originales.'}</p>
      {VISTAS.map(({ id, nombre }) => {
        const n = nuevas[id];
        if (!n?.mejorada) return null;
        return (
          <fieldset key={id} disabled={bloqueado} className="mb-4">
            <legend className="text-sm font-medium mb-2">{nombre}</legend>
            <div className="grid grid-cols-2 gap-3">
              {([[false, 'Original', n.vista], [true, 'Mejorada', n.mejorada.vista]] as const).map(([mejorada, rotulo, vista]) => (
                <label key={rotulo} className="block cursor-pointer rounded-2xl border border-zinc-200 overflow-hidden has-[:checked]:outline-2 has-[:checked]:outline-zinc-900 has-[:focus-visible]:outline-4">
                  <img src={vista} alt={`${nombre}, ${rotulo.toLowerCase()}`} className="w-full aspect-square object-contain bg-white" />
                  <span className="flex items-center gap-2 px-3 min-h-11 text-sm text-zinc-900">
                    <input type="radio" name={`foto-${id}`} checked={!!n.usarMejorada === mejorada} onChange={() => onElegir(id, mejorada)} className="w-4 h-4 accent-zinc-900" />{rotulo}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}

/** Cómo se ve el producto armado: sus tres fotos, sus datos y el negocio que lo vende. */
function VerCatalogo({ nombre, negocio, ficha, fotos, ejemplo }: {
  nombre: string; negocio: string; ficha: [string, string][]; fotos: { nombre: string; vista: string }[]; ejemplo: boolean;
}) {
  const [frente, ...otras] = fotos;
  return (
    <section aria-label="Catálogo" className="rounded-2xl border border-zinc-200 p-4 md:grid md:grid-cols-2 md:gap-5">
      <div>
        <img src={frente.vista} alt={`${nombre}, ${frente.nombre}`} className="w-full aspect-square object-contain rounded-xl" />
        <div className="grid grid-cols-2 gap-2 mt-2">
          {otras.map((f) => <img key={f.nombre} src={f.vista} alt={`${nombre}, ${f.nombre}`} className="w-full aspect-square object-contain rounded-xl" />)}
        </div>
      </div>
      <div className="mt-4 md:mt-0">
        <p className="text-sm text-zinc-500">{negocio}</p>
        <h3>{nombre}</h3>
        <dl className="mt-3">
          {ficha.map(([dato, valor]) => (
            <div key={dato} className="flex justify-between gap-4 py-2 border-t border-zinc-200 text-sm">
              <dt className="text-zinc-500">{dato}</dt><dd className="font-medium text-right min-w-0 break-words">{valor}</dd>
            </div>
          ))}
        </dl>
        {ejemplo && <p className="text-sm text-zinc-500 mt-3">Vista de ejemplo. En Sandav el asistente escribe además la descripción.</p>}
      </div>
    </section>
  );
}
