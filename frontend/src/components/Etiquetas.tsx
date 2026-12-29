import { useEffect, useRef, useState } from 'react';
import { Printer, X } from 'lucide-react';
import type { Product, Variant } from '@/lib/types';
import { detalleDeVariante } from '@/lib/variantes';
import { imprimirEtiquetas, paginaDeEtiquetas, problemaDe, type Medida, type TipoCodigo } from '@/lib/etiquetas';
import { cuantos } from './ElegirDiseno';

export type PedidoEtiquetas = { producto: Product; filas: { variante: Variant; cantidad: number }[] };

const MEDIDAS: Medida[] = [{ ancho: 50, alto: 30 }, { ancho: 50, alto: 25 }, { ancho: 40, alto: 30 }, { ancho: 60, alto: 40 }, { ancho: 80, alto: 50 }];
const MAXIMO = 1000;
const GUARDADO = 'alcahuete_etiquetas';
const campo = 'h-11 border border-zinc-300 rounded-xl px-3 text-base bg-transparent';
const pastilla = (elegida: boolean) => `h-11 px-4 rounded-full border text-sm ${elegida ? 'bg-primary text-primary-foreground border-primary font-semibold' : 'border-zinc-300 text-zinc-600'}`;
const entre = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.floor(n) || min));

/** La impresora es de cada equipo, por eso el tipo y el tamaño se recuerdan aquí y no en el servidor. */
function leerPreferencia(): { tipo: TipoCodigo; medida: Medida } {
  try {
    const { tipo, medida } = JSON.parse(localStorage.getItem(GUARDADO) || '');
    if (medida.ancho > 0 && medida.alto > 0) return { tipo: tipo === 'barras' ? 'barras' : 'qr', medida };
  } catch { /* primera vez */ }
  return { tipo: 'qr', medida: MEDIDAS[0] };
}

/** Etiquetas para impresora térmica: una por unidad, con el SKU que ya reconoce Ventas al escanear. */
export default function Etiquetas({ pedido, onCerrar }: { pedido: PedidoEtiquetas; onCerrar: () => void }) {
  const [{ tipo, medida }, setPreferencia] = useState(leerPreferencia);
  const [otra, setOtra] = useState(() => !MEDIDAS.some((m) => m.ancho === medida.ancho && m.alto === medida.alto));
  const [cantidades, setCantidades] = useState(() => pedido.filas.map((f) => Math.max(0, f.cantidad)));
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => { panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, []);

  const elegir = (cambio: Partial<{ tipo: TipoCodigo; medida: Medida }>) => {
    const nueva = { tipo, medida, ...cambio };
    setPreferencia(nueva);
    localStorage.setItem(GUARDADO, JSON.stringify(nueva));
  };

  const filas = pedido.filas.map(({ variante }, i) => ({
    etiqueta: { nombre: pedido.producto.nombre, detalle: detalleDeVariante(variante), codigo: variante.sku },
    cantidad: cantidades[i],
  }));
  const total = cantidades.reduce((suma, n) => suma + n, 0);
  const problemas = filas.filter((f) => f.cantidad > 0).flatMap(({ etiqueta: { codigo } }) => {
    const problema = problemaDe(codigo, tipo, medida);
    return problema ? [`${codigo} ${problema}.`] : [];
  });
  const muestra = filas.find((f) => f.cantidad > 0) || filas[0];
  const escala = Math.min(1.5, 300 / (medida.ancho * 3.78));

  return (
    <div ref={panel} role="region" aria-label="Imprimir etiquetas" className="bg-white rounded-2xl border border-zinc-200 mb-8 scroll-mt-24">
      <div className="px-5 md:px-8 py-5 border-b border-zinc-200 flex items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-semibold">Imprimir etiquetas</h3>
          <p className="text-sm text-zinc-500">{pedido.producto.nombre}</p>
        </div>
        <button type="button" onClick={onCerrar} aria-label="Cerrar" className="w-11 h-11 flex items-center justify-center text-zinc-500"><X className="w-5 h-5" /></button>
      </div>

      <div className="p-5 md:p-8 grid gap-8 md:grid-cols-[1fr_320px]">
        <div className="space-y-6 min-w-0">
          <div>
            <h4 className="font-semibold mb-3">Código</h4>
            <div className="flex flex-wrap gap-2">
              <button type="button" aria-pressed={tipo === 'qr'} onClick={() => elegir({ tipo: 'qr' })} className={pastilla(tipo === 'qr')}>QR</button>
              <button type="button" aria-pressed={tipo === 'barras'} onClick={() => elegir({ tipo: 'barras' })} className={pastilla(tipo === 'barras')}>Código de barras</button>
            </div>
          </div>

          <div>
            <h4 className="font-semibold mb-3">Tamaño de la etiqueta</h4>
            <div className="flex flex-wrap gap-2">
              {MEDIDAS.map((m) => {
                const elegida = !otra && m.ancho === medida.ancho && m.alto === medida.alto;
                return <button key={`${m.ancho}x${m.alto}`} type="button" aria-pressed={elegida} onClick={() => { setOtra(false); elegir({ medida: m }); }} className={pastilla(elegida)}>{m.ancho} × {m.alto} mm</button>;
              })}
              <button type="button" aria-pressed={otra} onClick={() => setOtra(true)} className={pastilla(otra)}>Otro</button>
            </div>
            {otra && (
              <div className="flex gap-3 mt-3">
                {(['ancho', 'alto'] as const).map((lado) => (
                  <label key={lado} className="text-sm text-zinc-500">{lado === 'ancho' ? 'Ancho' : 'Alto'} en mm
                    <input key={medida[lado]} type="number" min={15} max={150} defaultValue={medida[lado]} onBlur={(e) => elegir({ medida: { ...medida, [lado]: entre(Number(e.target.value), 15, 150) } })} className={`${campo} block w-28 mt-1`} />
                  </label>
                ))}
              </div>
            )}
          </div>

          <div>
            <h4 className="font-semibold mb-1">Cuántas etiquetas</h4>
            <p className="text-sm text-zinc-500 mb-3">Una por unidad. Puedes cambiar el número.</p>
            <ul className="divide-y divide-zinc-200 border-y border-zinc-200">
              {pedido.filas.map(({ variante }, i) => (
                <li key={variante.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-medium">{detalleDeVariante(variante) || pedido.producto.nombre}</p>
                    <p className="text-sm text-zinc-500 break-all">{variante.sku}</p>
                    {!!variante.codigosFabrica?.length && <p className="text-sm text-zinc-500">Ya trae código de fábrica.</p>}
                  </div>
                  <input type="number" min={0} max={MAXIMO} aria-label={`Etiquetas de ${variante.sku}`} value={cantidades[i] || ''} placeholder="0"
                    onChange={(e) => setCantidades((antes) => antes.map((n, j) => (j === i ? entre(Number(e.target.value), 0, MAXIMO) : n)))}
                    className={`${campo} w-24 text-right shrink-0`} />
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-4">
          <h4 className="font-semibold">Así sale</h4>
          <div className="bg-zinc-100 rounded-2xl p-2.5 flex justify-center">
            <div className="bg-white overflow-hidden" style={{ width: `${medida.ancho * escala}mm`, height: `${medida.alto * escala}mm` }}>
              <iframe title="Muestra de la etiqueta" sandbox="" scrolling="no" srcDoc={paginaDeEtiquetas([{ ...muestra, cantidad: 1 }], tipo, medida)}
                style={{ width: `${medida.ancho}mm`, height: `${medida.alto}mm`, border: 0, transform: `scale(${escala})`, transformOrigin: '0 0' }} />
            </div>
          </div>
          {problemas.length > 0 && (
            <div role="alert" className="text-sm text-red-600 space-y-1">
              {problemas.slice(0, 3).map((p) => <p key={p} className="break-words">{p}</p>)}
              <p>Usa QR{tipo === 'barras' && ' o una etiqueta más ancha'}.</p>
            </div>
          )}
          {total > MAXIMO && <p role="alert" className="text-sm text-red-600">Imprime hasta {MAXIMO} etiquetas por vez.</p>}
          <button type="button" disabled={total === 0 || total > MAXIMO || problemas.length > 0} onClick={() => imprimirEtiquetas(paginaDeEtiquetas(filas, tipo, medida))}
            className="w-full h-12 rounded-full bg-primary text-primary-foreground font-semibold disabled:opacity-50">
            <span className="flex items-center justify-center gap-2"><Printer className="w-5 h-5" />Imprimir {cuantos(total, 'etiqueta', 'etiquetas')}</span>
          </button>
          <p className="text-sm text-zinc-500">En la ventana de impresión elige la impresora térmica, papel de {medida.ancho} × {medida.alto} mm, sin márgenes y escala 100 %.</p>
        </div>
      </div>
    </div>
  );
}
