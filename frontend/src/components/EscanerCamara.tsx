import { useEffect, useRef, useState } from 'react';
import { Camera, Check, Trash2, X } from 'lucide-react';
import { leerFoto, leerLienzo } from '@/lib/leerCodigo';
import { money, primaryButton, Stepper } from './VentasMovil';

export type ResultadoLectura = { ok: boolean; mensaje: string; detalle?: string };
type EnFactura = { variantId: string; nombre: string; variante: string; precio: number; cantidad: number; maxStock: number };

const FALLAS: Record<string, string> = {
  NotAllowedError: 'No hay permiso para usar la cámara. Permítelo en el navegador y vuelve a abrir el escáner.',
  NotFoundError: 'Este equipo no tiene una cámara disponible.',
  NotReadableError: 'Otra aplicación está usando la cámara. Ciérrala y vuelve a abrir el escáner.',
};

let audio: AudioContext | undefined;
function sonar(bien: boolean) {
  try {
    audio ??= new AudioContext();
    audio.resume();
    const tono = audio.createOscillator();
    const volumen = audio.createGain();
    tono.frequency.value = bien ? 1200 : 300;
    volumen.gain.value = 0.15;
    tono.connect(volumen).connect(audio.destination);
    tono.start();
    tono.stop(audio.currentTime + (bien ? 0.12 : 0.35));
  } catch { /* sin sonido queda el aviso en pantalla */ }
}

/** Casi todo negro: el lente está tapado o el equipo dejó de enviar imagen. */
function esOscuro(lienzo: HTMLCanvasElement): boolean {
  const { data } = lienzo.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, lienzo.width, lienzo.height);
  for (let i = 0; i < data.length; i += 4 * 997) if (data[i] + data[i + 1] + data[i + 2] > 60) return false;
  return true;
}

/** Lee QR y códigos de barras con la cámara de este equipo y sigue abierto para agregar varios productos seguidos. */
export default function EscanerCamara({ alLeer, onClose, lista, changeQty, removeItem }: {
  alLeer: (codigo: string) => ResultadoLectura;
  onClose: () => void;
  lista: EnFactura[];
  changeQty: (variantId: string, delta: number) => void;
  removeItem: (variantId: string) => void;
}) {
  // Los navegadores solo dan video en localhost o https. Sin él, se toma una foto del código.
  const conVideo = !!navigator.mediaDevices?.getUserMedia;
  const video = useRef<HTMLVideoElement>(null);
  const marco = useRef<HTMLDivElement>(null);
  const [falla, setFalla] = useState('');
  const [lectura, setLectura] = useState<ResultadoLectura & { codigo: string } | null>(null);
  const [repetido, setRepetido] = useState(false);
  const [leyendo, setLeyendo] = useState(false);
  const [aviso, setAviso] = useState(0); // número de la lectura que se está avisando; 0 si ninguna
  const [sinImagen, setSinImagen] = useState(false);
  const [intento, setIntento] = useState(0);
  const ultimo = useRef({ codigo: '', visto: 0 });

  const agregar = (codigo: string) => {
    ultimo.current = { codigo, visto: Date.now() };
    const resultado = alLeer(codigo);
    navigator.vibrate?.(resultado.ok ? 80 : [80, 80, 80]);
    sonar(resultado.ok);
    setAviso((n) => n + 1);
    setRepetido(false);
    setLectura({ ...resultado, codigo });
  };
  const agregarActual = useRef(agregar);
  agregarActual.current = agregar;

  useEffect(() => {
    if (!aviso) return;
    const reloj = setTimeout(() => setAviso(0), 2000);
    return () => clearTimeout(reloj);
  }, [aviso]);

  useEffect(() => {
    if (!conVideo) return;
    let cerrado = false;
    let flujo: MediaStream | undefined;
    let reloj = 0;
    let candidato = '';
    let oscuroDesde = 0;
    setSinImagen(false);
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
        if (!esOscuro(lienzo)) oscuroDesde = 0;
        else oscuroDesde ||= Date.now();
        setSinImagen(oscuroDesde > 0 && Date.now() - oscuroDesde > 2000);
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
        // Al bloquear el celular o abrir la cámara en otra aplicación, la imagen se corta y no vuelve sola.
        f.getVideoTracks()[0].onended = () => { if (!cerrado) { clearTimeout(reloj); setSinImagen(true); } };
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
  }, [conVideo, intento]);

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
          <video ref={video} playsInline muted autoPlay className="w-full h-full object-cover" />
          <div ref={marco} className={`absolute inset-x-[10%] inset-y-[16%] rounded-2xl border-white ${aviso && lectura?.ok ? 'border-4 !border-green-500' : 'border-2'}`} />
          {sinImagen && !aviso && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center text-white">
              <p>No llega imagen. Aleja el producto del lente o vuelve a abrir la cámara.</p>
              <button type="button" onClick={() => setIntento((n) => n + 1)} className="h-12 px-6 rounded-full bg-white text-zinc-900">Reabrir la cámara</button>
            </div>
          )}
          {aviso > 0 && lectura && (
            <div key={aviso} aria-hidden="true" className={`absolute inset-x-3 top-3 flex items-center gap-3 rounded-xl p-3 text-white animate-in fade-in slide-in-from-top-2 duration-200 ${lectura.ok ? 'bg-green-700' : 'bg-rose-700'}`}>
              {lectura.ok ? <Check className="w-7 h-7 flex-shrink-0" /> : <X className="w-7 h-7 flex-shrink-0" />}
              <p className="min-w-0"><span className="block font-semibold">{lectura.ok ? 'Producto agregado' : 'No se agregó'}</span><span className="block truncate text-sm">{lectura.mensaje}</span></p>
            </div>
          )}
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
            {conVideo && !falla && <p className="text-sm text-zinc-500">Ya puedes escanear el siguiente.</p>}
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

      {lista.length > 0 && (
        <section aria-label="Productos en la factura" className="mt-6">
          <h3 className="font-semibold">En la factura ({lista.reduce((n, i) => n + i.cantidad, 0)})</h3>
          <ul className="divide-y divide-zinc-200">
            {[...lista].reverse().map((i) => (
              <li key={i.variantId} className="py-3 flex items-center gap-3">
                <p className="flex-1 min-w-0">
                  <span className="block truncate">{i.nombre}</span>
                  <span className="block truncate text-sm text-zinc-500">{[i.variante, i.precio > 0 ? money(i.precio) : ''].filter(Boolean).join(' · ')}</span>
                  {!(i.precio > 0) && <span className="block text-sm text-amber-700">Sin precio de venta</span>}
                </p>
                <Stepper value={i.cantidad} onMinus={() => changeQty(i.variantId, -1)} onPlus={() => changeQty(i.variantId, 1)} minusDisabled={i.cantidad <= 1} plusDisabled={i.cantidad >= i.maxStock} />
                <button type="button" onClick={() => removeItem(i.variantId)} aria-label={`Quitar ${i.nombre}`} className="w-11 h-11 flex items-center justify-center text-zinc-600"><Trash2 className="w-5 h-5" /></button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div></div>
  );
}
