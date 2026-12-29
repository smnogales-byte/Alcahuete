import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { Product, Variant } from '@/lib/types';
import { detalleDeVariante } from '@/lib/variantes';

/** Códigos de barras que el producto ya trae impresos. Con uno registrado, Ventas lo escanea sin etiqueta nueva. */
export default function CodigosFabrica({ producto, variante, onCambio, onCerrar }: {
  producto: Product; variante: Variant; onCambio: (codigos: { codigo: string }[]) => void; onCerrar: () => void;
}) {
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const entrada = useRef<HTMLInputElement>(null);
  const codigos = variante.codigosFabrica || [];

  useEffect(() => {
    panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    entrada.current?.focus({ preventScroll: true });
  }, []);

  const enviar = async (accion: '' | '/quitar', valor: string) => {
    if (!valor.trim() || guardando) return;
    setGuardando(true);
    setError('');
    try {
      const res = await fetch(`/api/variants/${variante.id}/codigos-fabrica${accion}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('sandav_token')}` },
        body: JSON.stringify({ codigo: valor }),
      });
      const datos = await res.json();
      if (!res.ok) throw new Error(datos.error);
      onCambio(datos);
      if (!accion) setCodigo('');
    } catch (e: any) {
      setError(e.message || 'No se pudo guardar. Intenta de nuevo.');
    } finally {
      setGuardando(false);
      entrada.current?.focus();
    }
  };

  return (
    <div ref={panel} role="region" aria-label="Código de fábrica" className="bg-white rounded-2xl border border-zinc-200 mb-8 scroll-mt-24">
      <div className="px-5 md:px-8 py-5 border-b border-zinc-200 flex items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-semibold">Código de fábrica</h3>
          <p className="text-sm text-zinc-500">{[producto.nombre, detalleDeVariante(variante)].filter(Boolean).join(' · ')}</p>
        </div>
        <button type="button" onClick={onCerrar} aria-label="Cerrar" className="w-11 h-11 flex items-center justify-center text-zinc-500"><X className="w-5 h-5" /></button>
      </div>
      <div className="p-5 md:p-8 max-w-xl space-y-5">
        <p className="text-sm text-zinc-500">Si el producto ya trae código de barras, escanéalo aquí. Ventas lo reconocerá y no hace falta imprimir otra etiqueta.</p>
        <form onSubmit={(e) => { e.preventDefault(); enviar('', codigo); }} className="flex gap-2">
          <input ref={entrada} value={codigo} onChange={(e) => setCodigo(e.target.value)} aria-label="Código de fábrica" placeholder="Escanear o escribir" autoComplete="off"
            className="h-12 flex-1 min-w-0 border border-zinc-300 rounded-xl px-4 text-base bg-transparent" />
          <button type="submit" disabled={!codigo.trim() || guardando} className="h-12 px-6 rounded-full bg-primary text-primary-foreground font-semibold disabled:opacity-50">Guardar</button>
        </form>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {codigos.length > 0 && (
          <ul className="divide-y divide-zinc-200 border-y border-zinc-200">
            {codigos.map(({ codigo: c }) => (
              <li key={c} className="py-2 flex items-center justify-between gap-4">
                <span className="break-all">{c}</span>
                <button type="button" disabled={guardando} onClick={() => enviar('/quitar', c)} className="h-11 px-3 text-sm text-red-600">Quitar</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
