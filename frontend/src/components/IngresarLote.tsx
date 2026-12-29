import { useEffect, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { Product, Variant } from '@/lib/types';
import { detalleDeVariante } from '@/lib/variantes';
import { cuantos } from './ElegirDiseno';

const campo = 'h-11 border border-zinc-300 rounded-xl px-3 text-base bg-transparent text-right';

/** Un lote con varias tallas o colores del mismo producto. Cada variante va en su propia solicitud, como al ingresarla sola. */
export default function IngresarLote({ producto, bodegaId, usuario, onEnviado, onNuevaVariante, onCerrar }: {
  producto: Product; bodegaId?: string; usuario: string;
  onEnviado: (solicitudes: unknown[], filas: { variante: Variant; cantidad: number }[]) => void;
  onNuevaVariante: () => void; onCerrar: () => void;
}) {
  const [cantidades, setCantidades] = useState<Record<string, string>>({});
  const [costos, setCostos] = useState<Record<string, string>>(() => Object.fromEntries(producto.variants.map((v) => [v.id, v.costo > 0 ? String(v.costo) : ''])));
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => { panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, []);

  const filas = producto.variants.map((variante) => ({ variante, cantidad: Number(cantidades[variante.id] || 0) })).filter((f) => f.cantidad !== 0);
  const total = filas.reduce((suma, f) => suma + f.cantidad, 0);

  const enviar = async () => {
    if (filas.some((f) => !Number.isInteger(f.cantidad) || f.cantidad < 0)) return setError('Las cantidades deben ser números enteros.');
    const sinCosto = filas.find((f) => costos[f.variante.id] === '' || !(Number(costos[f.variante.id]) >= 0));
    if (sinCosto) return setError(`Falta el costo de ${detalleDeVariante(sinCosto.variante) || sinCosto.variante.sku}.`);
    setEnviando(true);
    setError('');
    const solicitudes: unknown[] = [];
    const enviadas: typeof filas = [];
    try {
      for (const fila of filas) {
        const { variante, cantidad } = fila;
        const res = await fetch('/api/solicitudes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('sandav_token')}` },
          body: JSON.stringify({
            tipo: 'STOCK_UPDATE',
            usuario,
            detalles: `Modificación de inventario: ${producto.nombre} ${detalleDeVariante(variante)} (${variante.sku}) | Cantidad: +${cantidad} | Nuevo Costo: $${costos[variante.id]}`,
            valorAfectado: JSON.stringify({ variantId: variante.id, bodegaId, stockDiff: cantidad, nuevoCosto: Number(costos[variante.id]) }),
          }),
        });
        if (!res.ok) throw new Error();
        solicitudes.push(await res.json());
        enviadas.push(fila);
      }
    } catch {
      // Lo que ya se envió se vacía: al reintentar no debe ingresar dos veces.
      setCantidades((antes) => ({ ...antes, ...Object.fromEntries(enviadas.map((f) => [f.variante.id, ''])) }));
      setError(enviadas.length > 0 ? `Se enviaron ${enviadas.length} de ${filas.length}. Vuelve a enviar las que siguen con cantidad.` : 'No se pudo enviar. Intenta de nuevo.');
    }
    setEnviando(false);
    if (enviadas.length > 0) onEnviado(solicitudes, enviadas);
    if (enviadas.length === filas.length) onCerrar();
  };

  return (
    <div ref={panel} role="region" aria-label="Ingresar lote" className="bg-white rounded-2xl border border-zinc-200 mb-8 scroll-mt-24">
      <div className="px-5 md:px-8 py-5 border-b border-zinc-200 flex items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-semibold">Ingresar lote</h3>
          <p className="text-sm text-zinc-500">{producto.nombre}</p>
        </div>
        <button type="button" onClick={onCerrar} aria-label="Cerrar" className="w-11 h-11 flex items-center justify-center text-zinc-500"><X className="w-5 h-5" /></button>
      </div>
      <div className="p-5 md:p-8 max-w-2xl">
        <p className="text-sm text-zinc-500 mb-4">Escribe cuántas unidades llegaron de cada una. Deja vacías las que no llegaron.</p>
        <ul className="divide-y divide-zinc-200 border-y border-zinc-200">
          {producto.variants.map((v) => {
            const nombre = detalleDeVariante(v) || v.sku;
            return (
              <li key={v.id} className="py-3 flex flex-wrap items-end justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium">{nombre}</p>
                  <p className="text-sm text-zinc-500 break-all">{v.sku}</p>
                </div>
                <div className="flex gap-3">
                  <label className="text-sm text-zinc-500">Unidades
                    <input type="number" min={0} step={1} inputMode="numeric" placeholder="0" aria-label={`Unidades de ${nombre}`} value={cantidades[v.id] || ''}
                      onChange={(e) => setCantidades({ ...cantidades, [v.id]: e.target.value })} className={`${campo} block w-24 mt-1`} />
                  </label>
                  <label className="text-sm text-zinc-500">Costo ($)
                    <input type="number" min={0} step="0.01" inputMode="decimal" placeholder="0.00" aria-label={`Costo de ${nombre}`} value={costos[v.id] ?? ''}
                      onChange={(e) => setCostos({ ...costos, [v.id]: e.target.value })} className={`${campo} block w-28 mt-1`} />
                  </label>
                </div>
              </li>
            );
          })}
        </ul>
        <button type="button" onClick={onNuevaVariante} className="h-11 mt-2 text-sm font-medium flex items-center gap-2"><Plus className="w-4 h-4" />Llegó una talla o color nuevo</button>
        {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
        <button type="button" disabled={total <= 0 || enviando} onClick={enviar} className="mt-4 w-full h-12 rounded-full bg-primary text-primary-foreground font-semibold disabled:opacity-50">
          {enviando ? 'Enviando…' : `Ingresar ${cuantos(total, 'unidad', 'unidades')}`}
        </button>
        <p className="mt-3 text-sm text-zinc-500">El administrador debe aprobar el ingreso. Las etiquetas se pueden imprimir enseguida.</p>
      </div>
    </div>
  );
}
