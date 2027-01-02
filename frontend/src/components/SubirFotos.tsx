import { useEffect, useRef, useState } from 'react';
import { Camera, Loader2, X } from 'lucide-react';
import type { Product } from '@/lib/types';
import { pedirFotos, type FotoSubida } from '@/lib/fotos';
import { datoDe } from '@/lib/variantes';
import { botonLinea } from './CrearClave';
import { mensaje, prepararFoto } from './PublicarSandav';

const textoDe = (f: FotoSubida) =>
  f.estado === 'aprobada' ? 'Ya está en el producto'
    : f.estado === 'mejorando' ? 'La IA la está mejorando'
      : 'Guardada. Falta que el administrador la apruebe';

/** Bodega sube fotos normales del celular por color. El producto cambia cuando el administrador las aprueba. */
export default function SubirFotos({ producto, onCerrar }: { producto: Product; onCerrar: () => void }) {
  const colores = [...new Set(producto.variants.map((v) => datoDe(v, 'Color')))];
  const [color, setColor] = useState(colores[0] ?? '');
  const [fotos, setFotos] = useState<FotoSubida[] | null>(null);
  const [avance, setAvance] = useState('');
  const [error, setError] = useState('');
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    pedirFotos<FotoSubida[]>(`/${producto.id}`).then(setFotos).catch((e) => setError(mensaje(e)));
  }, [producto.id]);

  const subir = async (archivos: File[]) => {
    setError('');
    const fallas: string[] = [];
    for (const [i, archivo] of archivos.entries()) {
      setAvance(`Subiendo ${i + 1} de ${archivos.length}`);
      try {
        const datos = new FormData();
        datos.append('color', color);
        datos.append('foto', await prepararFoto(archivo), 'foto.jpg');
        setFotos(await pedirFotos<FotoSubida[]>(`/${producto.id}`, { method: 'POST', body: datos }));
      } catch (e) { fallas.push(mensaje(e)); }
    }
    if (fallas.length > 0) setError(`${fallas.length === 1 ? 'Una foto no se subió' : `${fallas.length} fotos no se subieron`}. ${fallas[0]}`);
    setAvance('');
  };

  const quitar = async (id: string) => {
    setError('');
    try { setFotos(await pedirFotos<FotoSubida[]>(`/${id}`, { method: 'DELETE' })); } catch (e) { setError(mensaje(e)); }
  };

  return (
    <div ref={panel} role="region" aria-label="Subir fotos" className="bg-white rounded-2xl border border-zinc-200 mb-8 scroll-mt-24">
      <div className="px-5 md:px-8 py-5 border-b border-zinc-200 flex items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-semibold">Subir fotos</h3>
          <p className="text-sm text-zinc-500">{producto.nombre}</p>
        </div>
        <button type="button" onClick={onCerrar} disabled={!!avance} aria-label="Cerrar" className="w-11 h-11 flex items-center justify-center text-zinc-500"><X className="w-5 h-5" /></button>
      </div>
      <div className="p-5 md:p-8 space-y-5">
        <p className="text-zinc-600">Toma fotos normales con el celular. El administrador las mejora y elige cuáles usar.</p>
        {colores.length > 1 && (
          <div role="group" aria-label="Color" className="flex flex-wrap gap-2">
            {colores.map((c) => (
              <button key={c} type="button" aria-pressed={c === color} disabled={!!avance} onClick={() => setColor(c)}
                className={`h-11 px-4 rounded-full border text-sm ${c === color ? 'bg-primary text-primary-foreground border-primary font-semibold' : 'border-zinc-300 text-zinc-600'}`}>{c || 'Sin color'}</button>
            ))}
          </div>
        )}
        <label className={`flex flex-col items-center justify-center gap-2 min-h-32 rounded-2xl border-2 border-dashed border-zinc-300 bg-zinc-50 text-zinc-900 font-medium has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-zinc-900 ${avance ? '' : 'cursor-pointer'}`}>
          <input type="file" accept="image/*" multiple disabled={!!avance} className="sr-only"
            onChange={(e) => { const elegidos = [...(e.target.files ?? [])]; e.target.value = ''; if (elegidos.length > 0) subir(elegidos); }} />
          {avance ? <Loader2 className="w-7 h-7 animate-spin" /> : <Camera className="w-7 h-7" />}
          <span>{avance || `Tomar o subir fotos${color ? ` de ${color}` : ''}`}</span>
        </label>
        <p role="alert" className="text-sm text-rose-700 empty:hidden">{error}</p>
        {fotos && fotos.length > 0 && (
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {fotos.map((f) => (
              <li key={f.id} className="flex items-center gap-3 p-2 rounded-2xl border border-zinc-200">
                <img src={f.usada === 'mejorada' && f.mejorada ? f.mejorada : f.original} alt={`${producto.nombre} ${f.color}`} className="w-20 h-20 object-cover rounded-xl shrink-0" />
                <div className="min-w-0">
                  {f.color && <p className="font-medium">{f.color}</p>}
                  <p className="text-sm text-zinc-600">{textoDe(f)}</p>
                  {f.estado !== 'aprobada' && <button type="button" onClick={() => quitar(f.id)} disabled={!!avance} className="min-h-11 text-sm text-rose-700 underline">Quitar</button>}
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="text-right"><button type="button" onClick={onCerrar} disabled={!!avance} className={botonLinea}>Listo</button></div>
      </div>
    </div>
  );
}
