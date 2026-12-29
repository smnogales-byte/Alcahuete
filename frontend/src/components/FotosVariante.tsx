import { useState } from 'react';
import { Camera, Loader2, X } from 'lucide-react';
import { mensaje, prepararFoto } from '@/components/PublicarSandav';

/** Cómo se guardan en la variante: una dirección, o varias como lista escrita en texto. */
export const escribirFotos = (fotos: string[]) => (fotos.length > 1 ? JSON.stringify(fotos) : fotos[0] ?? '');
export function leerFotos(valor?: string | null): string[] {
  if (!valor?.trim()) return [];
  try { const lista = JSON.parse(valor); return Array.isArray(lista) ? lista : [valor]; } catch { return [valor.trim()]; }
}

/** Bodega sube desde su equipo las fotos de una variante. El catálogo y las ventas las toman de ahí. */
export default function FotosVariante({ fotos, onCambio, nombre }: { fotos: string[]; onCambio: (fotos: string[]) => void; nombre: string }) {
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState('');
  const subir = async (archivos: File[]) => {
    if (archivos.length === 0) return;
    setSubiendo(true);
    setError('');
    try {
      const datos = new FormData();
      for (const archivo of archivos.slice(0, 8)) datos.append('fotos', await prepararFoto(archivo), 'foto.jpg');
      const res = await fetch('/api/variants/fotos', { method: 'POST', body: datos, headers: { Authorization: `Bearer ${localStorage.getItem('sandav_token')}` } });
      const cuerpo = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(cuerpo.error || 'No se pudieron subir las fotos.');
      onCambio([...fotos, ...cuerpo.direcciones]);
    } catch (e) { setError(mensaje(e)); }
    setSubiendo(false);
  };
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {fotos.map((f, i) => (
          <span key={f} className="relative">
            <img src={f} alt={`${nombre}, foto ${i + 1}`} className="w-11 h-11 rounded-lg object-cover bg-zinc-50 border border-zinc-200" />
            <button type="button" onClick={() => onCambio(fotos.filter((x) => x !== f))} aria-label={`Quitar foto ${i + 1} de ${nombre}`} className="absolute -right-2 -top-2 w-6 h-6 rounded-full bg-zinc-900 text-white flex items-center justify-center"><X className="w-3 h-3" /></button>
          </span>
        ))}
        <label className="h-11 px-4 inline-flex items-center gap-2 rounded-xl border border-zinc-300 text-sm font-semibold cursor-pointer whitespace-nowrap has-[:focus-visible]:outline-2 dark:text-white">
          <input type="file" accept="image/*" multiple disabled={subiendo} aria-label={`Subir fotos de ${nombre}`} className="sr-only" onChange={(e) => { subir([...(e.target.files ?? [])]); e.target.value = ''; }} />
          {subiendo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}{subiendo ? 'Subiendo' : 'Subir fotos'}
        </label>
      </div>
      {error && <p role="alert" className="text-sm text-rose-700 mt-2">{error}</p>}
    </div>
  );
}
