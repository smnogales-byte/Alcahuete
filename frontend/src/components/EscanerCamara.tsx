import { useEffect, useRef, useState } from 'react';
import { Camera, X } from 'lucide-react';
import { leerFoto, leerLienzo } from '@/lib/leerCodigo';
import { primaryButton } from './VentasMovil';

export type ResultadoLectura = { ok: boolean; mensaje: string; detalle?: string };

const FALLAS: Record<string, string> = {
  NotAllowedError: 'No hay permiso para usar la cámara. Permítelo en el navegador y vuelve a abrir el escáner.',
  NotFoundError: 'Este equipo no tiene una cámara disponible.',
  NotReadableError: 'Otra aplicación está usando la cámara. Ciérrala y vuelve a abrir el escáner.',
};

/** Lee QR y códigos de barras con la cámara de este equipo y sigue abierto para agregar varios productos seguidos. */
export default function EscanerCamara({ alLeer, onClose }: { alLeer: (codigo: string) => ResultadoLectura; onClose: () => void }) {
  // Los navegadores solo dan video en localhost o https. Sin él, se toma una foto del código.
  const conVideo = !!navigator.mediaDevices?.getUserMedia;
  const video = useRef<HTMLVideoElement>(null);
  const marco = useRef<HTMLDivElement>(null);
  const [falla, setFalla] = useState('');
  const [lectura, setLectura] = useState<ResultadoLectura & { codigo: string } | null>(null);
  const [repetido, setRepetido] = useState(false);
  const [leyendo, setLeyendo] = useState(false);
  const ultimo = useRef({ codigo: '', visto: 0 });

  const agregar = (codigo: string) => {
    ultimo.current = { codigo, visto: Date.now() };
    const resultado = alLeer(codigo);
    navigator.vibrate?.(resultado.ok ? 80 : [80, 80, 80]);
    setRepetido(false);
    setLectura({ ...resultado, codigo });
  };
  const agregarActual = useRef(agregar);
  agregarActual.current = agregar;

  useEffect(() => {
    if (!conVideo) return;
    let cerrado = false;
    let flujo: MediaStream | undefined;
    let reloj = 0;
    let candidato = '';
    const lienzo = document.createElement('canvas');

    const leer = () => {
      const v = video.current;
      if (cerrado || !v || !marco.current) return;
      if (v.videoWidth) {
        // Solo cuenta lo que está dentro del marco, para no tomar la etiqueta de al lado.
        const caja = v.getBoundingClientRect();
        const m = marco.current.getBoundingClientRect();
        const escala = Math.max(caja.width / v.videoWidth, caja.height / v.videoHeight);
        const ancho = Math.min(v.videoWidth, m.width / escala);
        const alto = Math.min(v.videoHeight, m.height / escala);
        lienzo.width = ancho;
        lienzo.height = alto;
        lienzo.getContext('2d', { willReadFrequently: true })!
          .drawImage(v, (v.videoWidth - ancho) / 2, (v.videoHeight - alto) / 2, ancho, alto, 0, 0, lienzo.width, lienzo.height);
        const codigo = leerLienzo(lienzo);
        if (codigo && codigo !== candidato) {
          candidato = codigo; // dos lecturas iguales seguidas, para descartar errores
        } else if (codigo && codigo !== ultimo.current.codigo) {
          agregarActual.current(codigo);
        } else if (codigo) {
          // Con la cámara quieta, el mismo producto se agregaría sin parar: repetirlo pide un toque.
          if (Date.now() - ultimo.current.visto > 1500) setRepetido(true);
          ultimo.current.visto = Date.now();
        }
      }
      reloj = window.setTimeout(leer, 120);
    };

    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } })
      .then(async (f) => {
        flujo = f;
        if (cerrado || !video.current) { f.getTracks().forEach((t) => t.stop()); return; }
        video.current.srcObject = f;
        await video.current.play();
        leer();
      })
      .catch((e) => { if (!cerrado) setFalla(FALLAS[e?.name] || 'No se pudo abrir la cámara. Cierra el escáner y vuelve a intentar.'); });

    return () => {
      cerrado = true;
      clearTimeout(reloj);
      flujo?.getTracks().forEach((t) => t.stop());
    };
  }, [conVideo]);

  const alTomarFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const foto = e.target.files?.[0];
    e.target.value = '';
    if (!foto) return;
    setLeyendo(true);
    const codigo = await leerFoto(foto).catch(() => '');
    setLeyendo(false);
    if (codigo) agregar(codigo);
    else setLectura({ ok: false, codigo: '', mensaje: 'No se distingue el código', detalle: 'Acércate, evita los reflejos y toma otra foto.' });
  };

  return (
    // Dos niveles: .panel-simple pone el relleno en el hijo del primero, como en los demás formularios.
    <div><div>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Escanear productos</h2>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="w-12 h-12 flex items-center justify-center"><X className="w-6 h-6" /></button>
      </div>

      {conVideo && !falla && (
        <div className="relative mt-2 aspect-[4/3] md:aspect-video rounded-xl overflow-hidden bg-black">
          <video ref={video} playsInline muted className="w-full h-full object-cover" />
          <div ref={marco} className="absolute inset-x-[10%] inset-y-[16%] rounded-2xl border-2 border-white" />
        </div>
      )}
      {falla && <p role="alert" className="mt-4 text-rose-600">{falla}</p>}
      {(!conVideo || falla) && (
        <label className={`${primaryButton} h-12 mt-4 cursor-pointer !text-white`}>
          <Camera className="w-5 h-5" /> {leyendo ? 'Leyendo…' : 'Tomar foto del código'}
          <input type="file" accept="image/*" capture="environment" disabled={leyendo} onChange={alTomarFoto} className="sr-only" />
        </label>
      )}

      <div role="status" className="mt-4 min-h-[3.5rem]">
        {lectura ? (
          <>
            <p className={`font-semibold break-words ${lectura.ok ? 'text-green-700' : 'text-rose-600'}`}>{lectura.mensaje}</p>
            <p className="text-sm text-zinc-500 break-words">
              {repetido && lectura.ok ? 'Es el mismo producto. Si llevas más, toca Agregar otra igual.' : lectura.detalle}
            </p>
          </>
        ) : !falla && <p className="text-zinc-500">{conVideo ? 'Pon el QR o el código de barras frente a la cámara.' : 'Toma una foto de cerca al QR o al código de barras.'}</p>}
      </div>

      <div className="mt-4 flex gap-3">
        {lectura?.codigo && (
          <button type="button" onClick={() => agregar(lectura.codigo)} className="flex-1 h-12 rounded-full border border-zinc-300">
            {lectura.ok ? 'Agregar otra igual' : 'Intentar otra vez'}
          </button>
        )}
        <button type="button" onClick={onClose} className="flex-1 h-12 rounded-full bg-zinc-100">Terminar</button>
      </div>
    </div></div>
  );
}
