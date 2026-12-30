'use client';

import { useEffect, useState } from 'react';
import { trazoQr } from '@/lib/qr';
import { money, primaryButton, Sheet } from '@/components/VentasMovil';

export interface VentaCompartida { id: string; facturaNo: string; total: number; recienHecha?: boolean }
interface Enlace { ruta: string; publica: string | null; red: string | null }

const EN_ESTE_EQUIPO = ['localhost', '127.0.0.1', '[::1]'];

/** "localhost" solo existe en este equipo: el celular del cliente necesita la dirección de la red. */
function direccionDe({ ruta, publica, red }: Enlace): string | null {
  if (publica) return publica + ruta;
  // Con certificado propio de este equipo, al cliente le saldría un aviso de seguridad: su enlace va por la dirección sin certificado.
  const puerto = (import.meta as any).env.VITE_PUERTO_COMPROBANTES;
  if (puerto && red && window.location.protocol === 'https:') return `http://${red}:${puerto}${ruta}`;
  const { hostname, protocol, port, origin } = window.location;
  if (!EN_ESTE_EQUIPO.includes(hostname)) return origin + ruta;
  return red && `${protocol}//${red}${port && `:${port}`}${ruta}`;
}

export default function ComprobanteQr({ venta, onClose }: { venta: VentaCompartida; onClose: () => void }) {
  const [enlace, setEnlace] = useState<Enlace | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let vigente = true;
    setEnlace(null);
    setError('');
    fetch(`/api/sales/${venta.id}/recibo`, { headers: { Authorization: `Bearer ${localStorage.getItem('sandav_token')}` } })
      .then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(d.error); return d; })
      .then((d) => { if (vigente) setEnlace(d); })
      .catch((e) => { if (vigente) setError(e.message || 'No se pudo crear el código QR.'); });
    return () => { vigente = false; };
  }, [venta.id]);

  const direccion = enlace && direccionDe(enlace);
  const qr = direccion ? trazoQr(direccion) : null;

  return (
    <Sheet
      title={venta.recienHecha ? 'Factura generada' : 'Comprobante'}
      onBack={onClose}
      footer={
        <div className="flex gap-3">
          {enlace && <a href={direccion || enlace.ruta} target="_blank" rel="noopener noreferrer" className="flex-1 h-12 rounded-full border border-zinc-300 flex items-center justify-center">Ver comprobante</a>}
          <button type="button" onClick={onClose} className={`${primaryButton} flex-1 h-12`}>{venta.recienHecha ? 'Nueva venta' : 'Cerrar'}</button>
        </div>
      }
    >
      <div className="text-center pt-2">
        <p className="text-3xl font-semibold">{money(venta.total)}</p>
        <p className="text-sm text-zinc-500 mt-1 break-all">{venta.facturaNo}</p>
        {qr && (
          <>
            <svg viewBox={`-4 -4 ${qr.lado + 8} ${qr.lado + 8}`} role="img" aria-label="Código QR del comprobante" shapeRendering="crispEdges" className="w-full max-w-[320px] mx-auto mt-4 bg-white">
              <path d={qr.trazo} fill="#000" />
            </svg>
            <p className="mt-2">El cliente lo escanea con la cámara de su celular para ver y guardar su comprobante.</p>
            {!enlace!.publica && <p className="text-sm text-zinc-500 mt-2">Su celular debe estar conectado al Wi-Fi del local.</p>}
          </>
        )}
        {enlace && !direccion && <p className="mt-6 text-amber-700">Este equipo no está conectado a una red. Conéctalo al Wi-Fi del local para mostrar el código QR.</p>}
        {error && <p role="alert" className="mt-6 text-rose-600">{error}</p>}
        {!enlace && !error && <p className="mt-6 text-zinc-500">Creando código QR…</p>}
      </div>
    </Sheet>
  );
}
