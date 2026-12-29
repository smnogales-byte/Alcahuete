import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Star } from 'lucide-react';
import { botonLinea } from '@/components/CrearClave';
import { mensaje } from '@/components/PublicarSandav';
import type { Product } from '@/lib/types';
import { completar } from './DisenoCatalogo';
import { cuantos, ElegirDiseno, imprimirComo, pastilla } from './ElegirDiseno';
import { hojasDeCategoria, tonoDe, VerHoja } from './HojasCatalogo';
import { Empty, Photo } from './VentasMovil';

interface Datos { negocio: string; datos: Record<string, string>; productos: { id: string; fotos: { direccion: string; color: string }[] }[] }

const FORMAS = { hoja: 'Una página por producto', juntos: 'Seis productos por página' };
/** Con más productos, una página para cada uno sale muy largo. */
const MUCHOS = 12;

/** Junta los productos de una categoría con lo que ya está guardado. No guarda ni cambia nada. */
export function CatalogoCategoria({ categoria, products, onVolver }: { categoria: string; products: Product[]; onVolver: () => void }) {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [fuera, setFuera] = useState<string[]>([]);
  const [portada, setPortada] = useState('');
  const [forma, setForma] = useState('hoja');
  const [diseno, setDiseno] = useState(completar());
  const [error, setError] = useState('');
  useEffect(() => {
    let vigente = true;
    (async () => {
      const res = await fetch(`/api/catalogos?categoria=${encodeURIComponent(categoria)}`, { headers: { Authorization: `Bearer ${localStorage.getItem('sandav_token')}` } });
      const cuerpo = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(cuerpo.error || 'No se pudo abrir el catálogo. Vuelve a intentarlo.');
      if (!vigente) return;
      setDatos(cuerpo);
      if (cuerpo.productos.filter((p: Datos['productos'][number]) => p.fotos.length > 0).length > MUCHOS) setForma('juntos');
    })().catch((e) => { if (vigente) setError(mensaje(e)); });
    return () => { vigente = false; };
  }, [categoria]);

  const volver = <button type="button" onClick={onVolver} className="inline-flex items-center gap-2 h-11 pr-4"><ArrowLeft className="w-5 h-5" />Volver a los productos</button>;
  if (!datos) return <>{volver}{error ? <p role="alert" className="text-rose-700">{error}</p> : <Empty>Abriendo el catálogo…</Empty>}</>;

  const todos = datos.productos.flatMap(({ id, fotos }) => {
    const producto = products.find((p) => p.id === id);
    return producto ? [{ producto, fotos: fotos.map((f) => ({ src: f.direccion, color: f.color })) }] : [];
  });
  const conFotos = todos.filter((p) => p.fotos.length > 0);
  const sinFotos = todos.filter((p) => p.fotos.length === 0);
  const elegidos = conFotos.filter((p) => !fuera.includes(p.producto.id)).sort((a, b) => Number(b.producto.id === portada) - Number(a.producto.id === portada));
  const hojas = hojasDeCategoria({ categoria, productos: elegidos, negocio: datos.negocio, datos: datos.datos, forma });
  const tono = elegidos[0] && tonoDe(elegidos[0].producto);
  const alternar = (id: string) => setFuera((antes) => (antes.includes(id) ? antes.filter((x) => x !== id) : [...antes, id]));

  return (
    <div>
      {volver}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h2 className="text-lg font-semibold">Catálogo de {categoria}</h2>
        <button type="button" onClick={() => imprimirComo(`Catálogo ${categoria}`)} disabled={hojas.length === 0} className={`${botonLinea} !h-12`}>Descargar PDF o imprimir</button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-8 items-start">
        <div className="space-y-8">
          {hojas.length > 0 && <ElegirDiseno portada={hojas[0]} diseno={diseno} tono={tono} onCambio={setDiseno} />}
          <section aria-label="Productos">
            <h3 className="font-semibold mb-3">Productos del catálogo</h3>
            <div className="flex flex-wrap gap-2 mb-3" role="group" aria-label="Cómo salen">
              {Object.entries(FORMAS).map(([clave, nombre]) => <button key={clave} type="button" aria-pressed={forma === clave} onClick={() => setForma(clave)} className={pastilla(forma === clave)}>{nombre}</button>)}
            </div>
            <p className="text-sm text-zinc-500">{elegidos.length} de {conFotos.length} elegidos. La estrella marca el de la portada.</p>
            <ul className="mt-2">
              {conFotos.map(({ producto: p, fotos }) => {
                const dentro = !fuera.includes(p.id);
                const primero = elegidos[0]?.producto.id === p.id;
                return (
                  <li key={p.id} className="flex items-center gap-3 border-b border-zinc-200">
                    <label className="flex-1 min-w-0 flex items-center gap-3 py-3 cursor-pointer">
                      <input type="checkbox" checked={dentro} onChange={() => alternar(p.id)} className="w-5 h-5 shrink-0 accent-zinc-900" />
                      <Photo src={fotos[0].src} alt="" className="w-12 h-12" />
                      <span className="min-w-0"><span className="block leading-snug">{p.nombre}</span><span className="block text-sm text-zinc-500">{cuantos(fotos.length, 'foto', 'fotos')}</span></span>
                    </label>
                    <button type="button" onClick={() => setPortada(p.id)} disabled={!dentro} aria-pressed={primero} aria-label={`Usar ${p.nombre} en la portada`} className="w-11 h-11 shrink-0 flex items-center justify-center disabled:text-zinc-300"><Star className="w-4 h-4" fill={primero ? 'currentColor' : 'none'} /></button>
                  </li>
                );
              })}
            </ul>
            <p className="text-sm text-zinc-500 mt-4">Para mejorar fotos con IA o cambiarlas, abre el catálogo de ese producto y guárdalo. Aquí salen las que guardes ahí.</p>
          </section>
        </div>
        <section aria-label="Páginas del catálogo">
          {hojas.length === 0 ? <Empty>{conFotos.length === 0 ? 'Los productos de esta categoría todavía no tienen fotos' : 'Elige al menos un producto'}</Empty>
            : <ul className="grid grid-cols-2 xl:grid-cols-3 gap-4 md:gap-6">
              {hojas.map((h) => <li key={h.id}><div className="border border-zinc-200"><VerHoja hoja={h} diseno={diseno} tono={tono} /></div><p className="text-sm text-zinc-500 mt-2">{h.nombre}</p></li>)}
            </ul>}
          {sinFotos.length > 0 && <div className="mt-6 rounded-2xl bg-zinc-100 p-4 text-sm"><p className="font-semibold mb-1">Sin fotos, no salen en el catálogo</p><p>{sinFotos.map((p) => p.producto.nombre).join(', ')}</p></div>}
        </section>
      </div>
      {createPortal(<div className="catalogo-papel" aria-hidden="true">{hojas.map((h) => <VerHoja key={h.id} hoja={h} diseno={diseno} tono={tono} />)}</div>, document.body)}
    </div>
  );
}
