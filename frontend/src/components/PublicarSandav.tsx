'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Camera, Loader2, Store, Trash2 } from 'lucide-react';
import { botonLinea, botonPrincipal } from '@/components/CrearClave';
import type { Product } from '@/lib/types';
import { columnasDe, datoDe } from '@/lib/variantes';

const VISTAS = [
  { id: 'frente', nombre: 'Frente' },
  { id: 'lateral', nombre: 'Lateral' },
  { id: 'atras', nombre: 'Atrás' },
] as const;
type Vista = (typeof VISTAS)[number]['id'];

interface Publicacion { productId: string; activo: boolean; fotos: { vista: string; direccion: string }[] }
interface Estado { negocio: string; limite: number; usados: number; publicaciones: Publicacion[] }

async function pedir(ruta = '', opciones: RequestInit = {}): Promise<Estado> {
  const res = await fetch(`/api/publicaciones${ruta}`, {
    ...opciones,
    headers: { Authorization: `Bearer ${localStorage.getItem('sandav_token')}` },
  });
  const cuerpo = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(cuerpo.error || 'No se pudo completar. Vuelve a intentarlo.');
  return cuerpo;
}

const mensaje = (e: unknown) => (e instanceof Error ? e.message : 'No se pudo completar.');

/** Reduce la foto antes de enviarla. Así también se quitan los datos ocultos, como el lugar donde se tomó. */
async function prepararFoto(archivo: File): Promise<Blob> {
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

/** Productos que este negocio tiene en Sandav. Solo lo consulta el administrador. */
export function usePublicaciones(esAdmin: boolean) {
  const [estado, setEstado] = useState<Estado | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (esAdmin) pedir().then(setEstado).catch((e) => setError(mensaje(e)));
  }, [esAdmin]);
  return { estado, setEstado, error };
}

export function ResumenSandav({ estado, error }: { estado: Estado | null; error: string }) {
  if (error) return <p role="alert" className="text-sm text-rose-700">{error}</p>;
  if (!estado) return null;
  const { usados, limite } = estado;
  return (
    <p className="flex items-center gap-2 text-sm text-zinc-600">
      <Store className="w-5 h-5 shrink-0" />
      <span>En Sandav: <strong className="font-semibold text-zinc-900">{usados} de {limite}</strong> {limite === 1 ? 'producto' : 'productos'}.{usados >= limite && ' Para enviar otro, retira uno.'}</span>
    </p>
  );
}

export function BotonSandav({ producto, estado, onCambio }: { producto: Product; estado: Estado | null; onCambio: (e: Estado) => void }) {
  const [abierto, setAbierto] = useState(false);
  if (!estado) return null;
  const publicacion = estado.publicaciones.find((p) => p.productId === producto.id);
  const activo = !!publicacion?.activo;
  return (
    <>
      <button type="button" onClick={() => setAbierto(true)} disabled={!activo && estado.usados >= estado.limite}
        aria-label={activo ? `Ver ${producto.nombre} en Sandav` : `Publicar ${producto.nombre} en Sandav`}
        className={activo ? botonLinea : `${botonPrincipal} !h-11 !px-5`}>
        {/* estilo-simple.css oculta los elementos con "opacity-5…" que tienen un icono como hijo directo. */}
        <span className="inline-flex items-center gap-2"><Store className="w-4 h-4" />{activo ? 'Enviado a Sandav' : 'Publicar en Sandav'}</span>
      </button>
      {abierto && <Catalogo producto={producto} negocio={estado.negocio} publicacion={publicacion} onCerrar={() => setAbierto(false)} onCambio={onCambio} />}
    </>
  );
}

function Catalogo({ producto, negocio, publicacion, onCerrar, onCambio }: {
  producto: Product; negocio: string; publicacion?: Publicacion; onCerrar: () => void; onCambio: (e: Estado) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const activo = !!publicacion?.activo;
  const guardada = (nombre: string) => publicacion?.fotos.find((f) => f.vista === nombre)?.direccion;
  const [nuevas, setNuevas] = useState<Partial<Record<Vista, { foto: Blob; vista: string }>>>({});
  const [quitadas, setQuitadas] = useState<Vista[]>([]);
  const [ocupado, setOcupado] = useState('');
  const [error, setError] = useState('');
  const [listo, setListo] = useState('');

  useEffect(() => { ref.current?.showModal(); }, []);
  const abiertas = useRef<string[]>([]);
  useEffect(() => () => abiertas.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const elegir = useCallback(async (id: Vista, archivo?: File) => {
    if (!archivo) return;
    setError('');
    try {
      const foto = await prepararFoto(archivo);
      const vista = URL.createObjectURL(foto);
      abiertas.current.push(vista);
      setNuevas((n) => ({ ...n, [id]: { foto, vista } }));
      setQuitadas((q) => q.filter((v) => v !== id));
    } catch (e) { setError(mensaje(e)); }
  }, []);

  const quitar = (id: Vista) => {
    setNuevas(({ [id]: _, ...resto }) => resto);
    setQuitadas((q) => [...q, id]);
  };
  const fotoDe = (id: Vista, nombre: string) => nuevas[id]?.vista ?? (quitadas.includes(id) ? undefined : guardada(nombre));
  const cambio = Object.keys(nuevas).length > 0 || quitadas.some((id) => guardada(VISTAS.find((v) => v.id === id)!.nombre));

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!fotoDe('frente', 'Frente')) return setError('Falta la foto del frente.');
    setOcupado('enviar');
    setError('');
    try {
      const datos = new FormData();
      Object.entries(nuevas).forEach(([id, n]) => datos.append(id, n!.foto, `${id}.jpg`));
      datos.append('quitar', quitadas.join(','));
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
          <p className="text-zinc-600 mt-2 mb-5">El asistente de Sandav recibe las fotos y los datos de {producto.nombre}, prepara su ficha y la muestra en la página cuando Sandav la aprueba.</p>
          <div className="text-right"><button type="button" onClick={onCerrar} className={botonPrincipal}>Listo</button></div>
        </div>
      ) : (
        <form onSubmit={enviar}>
          <h2>{producto.nombre}</h2>
          <p className="text-sm text-zinc-500 mb-4">De {negocio}</p>

          <div className="grid grid-cols-3 gap-3">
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
                  <span className="flex items-center justify-between min-h-11 text-sm">
                    <span>{nombre}{id !== 'frente' && !foto && <span className="block text-zinc-500">Opcional</span>}</span>
                    {foto && id !== 'frente' && <button type="button" onClick={() => quitar(id)} aria-label={`Quitar foto: ${nombre}`} className="p-3 -mr-2 text-zinc-500"><Trash2 className="w-4 h-4" /></button>}
                  </span>
                </div>
              );
            })}
          </div>

          <h3 className="mt-3 mb-1">Datos que se envían</h3>
          <dl>
            {ficha.map(([nombre, valor]) => (
              <div key={nombre} className="flex justify-between gap-6 py-2 border-t border-zinc-200 text-sm">
                <dt className="text-zinc-500">{nombre}</dt><dd className="font-medium text-right min-w-0 break-words">{valor}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-zinc-500 mt-2">También van las existencias. No se envían costos, clientes ni ventas.</p>

          <p role="alert" className="text-rose-700 text-sm min-h-5 my-2">{error}</p>
          <div className="flex flex-wrap justify-end gap-3">
            {activo && <button type="button" onClick={retirar} disabled={!!ocupado} className={`${botonLinea} !h-12 !text-rose-700 mr-auto`}>Retirar de Sandav</button>}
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
