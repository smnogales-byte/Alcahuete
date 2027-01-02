import { useCallback, useEffect, useState } from 'react';
import { pedirFotos, type FotoSubida } from '@/lib/fotos';
import { botonLinea, botonPrincipal } from './CrearClave';
import { cupoDeFotos, mensaje, type Ia } from './PublicarSandav';

type Foto = FotoSubida & { productId: string; aviso: string | null; product: { nombre: string; codigoBase: string } };
interface Estado { fotos: Foto[]; automatico: boolean; ia: Ia; pausa: string }
type Uso = 'original' | 'mejorada' | 'ninguna';

const cuantas = (n: number) => `${n} ${n === 1 ? 'foto' : 'fotos'}`;
const ESPERA: Partial<Record<Foto['estado'], string>> = { nueva: 'Sin mejorar', en_cola: 'En espera de la IA', mejorando: 'Mejorando ahora', fallo: 'No se pudo mejorar' };

/** El administrador decide qué fotos de Bodega se mejoran y cuáles usa cada producto. */
export default function FotosConIa() {
  const [estado, setEstado] = useState<Estado | null>(null);
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [elegidas, setElegidas] = useState<Record<string, Uso>>({});
  const [verAprobadas, setVerAprobadas] = useState(false);

  const cargar = useCallback(() => pedirFotos<Estado>().then(setEstado).catch((e) => setError(mensaje(e))), []);
  useEffect(() => { cargar(); }, [cargar]);
  // Mientras la IA trabaja se actualiza sola. Cerrar la página no la detiene.
  const trabajando = !!estado?.fotos.some((f) => f.estado === 'en_cola' || f.estado === 'mejorando');
  useEffect(() => {
    if (!trabajando || ocupado) return;
    let vigente = true;
    const reloj = setInterval(() => { pedirFotos<Estado>().then((e) => { if (vigente) setEstado(e); }).catch(() => {}); }, 5000);
    return () => { vigente = false; clearInterval(reloj); };
  }, [trabajando, ocupado]);

  const enviar = async (ruta: string, method: string, cuerpo: unknown, alTerminar?: () => void) => {
    setOcupado(true);
    setError('');
    try { setEstado(await pedirFotos<Estado>(ruta, { method, body: JSON.stringify(cuerpo) })); alTerminar?.(); } catch (e) { setError(mensaje(e)); }
    setOcupado(false);
  };

  if (!estado) return <p role={error ? 'alert' : undefined} className="text-zinc-600">{error || 'Cargando…'}</p>;
  const { fotos, automatico, ia, pausa } = estado;
  const usoDe = (f: Foto): Uso => elegidas[f.id] ?? f.usada ?? (f.mejorada ? 'mejorada' : 'original');
  const porProducto = (lista: Foto[]) => [...new Set(lista.map((f) => f.productId))].map((id) => lista.filter((f) => f.productId === id));
  const sinRevisar = porProducto(fotos.filter((f) => f.estado !== 'aprobada'));
  const aprobadas = porProducto(fotos.filter((f) => f.estado === 'aprobada')).reverse();

  const aprobar = (lista: Foto[]) => enviar('/aprobar', 'POST', { elecciones: lista.map((f) => ({ id: f.id, usar: usoDe(f) })) },
    () => setElegidas((e) => Object.fromEntries(Object.entries(e).filter(([id]) => !lista.some((f) => f.id === id)))));

  const tarjeta = (f: Foto) => (
    <fieldset key={f.id} disabled={ocupado} className="min-w-0">
      <legend className="font-medium mb-2">{f.color || f.product.nombre}</legend>
      <div className="grid grid-cols-2 gap-3">
        {(['original', 'mejorada'] as const).map((uso) => {
          const vista = f[uso];
          if (!vista) return (
            <div key={uso} className="rounded-2xl bg-zinc-100 flex items-center justify-center p-3 text-center text-sm text-zinc-600">{ESPERA[f.estado] ?? 'Sin mejorar'}</div>
          );
          return (
            <label key={uso} className="block cursor-pointer rounded-2xl border border-zinc-200 overflow-hidden has-[:checked]:outline-2 has-[:checked]:outline-zinc-900 has-[:focus-visible]:outline-4">
              <img src={vista} alt={`${f.product.nombre} ${f.color}, ${uso}`} loading="lazy" className="w-full aspect-square object-contain bg-white" />
              <span className="flex items-center gap-2 px-3 min-h-11 text-sm text-zinc-900">
                <input type="radio" name={`uso-${f.id}`} checked={usoDe(f) === uso} onChange={() => setElegidas((e) => ({ ...e, [f.id]: uso }))} className="w-4 h-4 accent-zinc-900" />
                {uso === 'original' ? 'Original' : 'Mejorada'}
              </span>
            </label>
          );
        })}
      </div>
      <label className="flex items-center gap-2 min-h-11 text-sm text-zinc-600 cursor-pointer">
        <input type="radio" name={`uso-${f.id}`} checked={usoDe(f) === 'ninguna'} onChange={() => setElegidas((e) => ({ ...e, [f.id]: 'ninguna' }))} className="w-4 h-4 accent-zinc-900" />No usar esta foto
      </label>
      {f.aviso && <p className="text-sm text-zinc-600">{f.aviso}</p>}
    </fieldset>
  );

  const grupo = (lista: Foto[], revisadas: boolean) => {
    const { productId, product } = lista[0];
    const faltan = lista.filter((f) => f.estado === 'nueva' || f.estado === 'fallo');
    const enIa = lista.filter((f) => f.estado === 'en_cola' || f.estado === 'mejorando').length;
    // Las que siguen en la IA no se aprueban con las demás, salvo que se elija su original.
    const listas = lista.filter((f) => revisadas ? elegidas[f.id] && elegidas[f.id] !== f.usada : (f.estado !== 'en_cola' && f.estado !== 'mejorando') || elegidas[f.id]);
    const usos = listas.map(usoDe);
    const igual = (uso: Uso) => usos.every((u) => u === uso);
    const rotulo = igual('mejorada') ? (usos.length === 1 ? 'Usar la mejorada' : `Usar las ${usos.length} mejoradas`)
      : igual('original') ? (usos.length === 1 ? 'Usar la original' : `Usar las ${usos.length} originales`)
        : igual('ninguna') ? 'No usar estas fotos' : 'Usar las que elegí';
    return (
      <section key={productId} aria-label={product.nombre} className="border border-zinc-200 rounded-2xl p-4 md:p-6 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="min-w-0">
            <h3 className="text-lg font-semibold">{product.nombre}</h3>
            <p className="text-sm text-zinc-600">{cuantas(lista.length)}{enIa > 0 && `. La IA está con ${enIa === lista.length ? (enIa === 1 ? 'ella' : 'ellas') : enIa}: unos 2 minutos por foto`}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {!revisadas && faltan.length > 0 && ia.conectada && (
              <button type="button" disabled={ocupado || ia.restantes === 0} onClick={() => enviar('/mejorar', 'POST', { ids: faltan.map((f) => f.id) })} className={`${botonLinea} !h-12`}>Mejorar {cuantas(faltan.length)}</button>
            )}
            {listas.length > 0 && <button type="button" disabled={ocupado} onClick={() => aprobar(listas)} className={botonPrincipal}>{revisadas ? 'Guardar el cambio' : rotulo}</button>}
          </div>
        </div>
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">{lista.map(tarjeta)}</div>
      </section>
    );
  };

  return (
    <div className="space-y-5">
      <section aria-label="Mejora automática" className="rounded-2xl bg-zinc-100 p-5 flex flex-wrap items-center justify-between gap-4">
        <label className="flex !flex-nowrap items-center gap-4 cursor-pointer min-w-0">
          <input type="checkbox" role="switch" checked={automatico} disabled={ocupado || (!automatico && !ia.conectada)}
            onChange={(e) => enviar('/automatico', 'PUT', { activo: e.target.checked })} className="peer sr-only" />
          <span aria-hidden="true" className={`flex shrink-0 w-14 h-8 p-1 rounded-full peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-zinc-900 ${automatico ? 'bg-emerald-700 justify-end' : 'bg-zinc-500 justify-start'}`}><span className="block w-6 h-6 rounded-full bg-white" /></span>
          <span className="min-w-0">
            <span className="block font-semibold text-zinc-900">Mejorar solas las fotos nuevas</span>
            <span className="block text-sm text-zinc-600">{automatico ? 'Encendido: cada foto que sube Bodega va a la IA sin que hagas nada.' : 'Apagado: tú decides qué fotos mejorar.'}</span>
          </span>
        </label>
        <p className="text-sm text-zinc-900">{ia.conectada ? cupoDeFotos(ia) : 'La IA todavía no está conectada.'}</p>
      </section>

      <p role="alert" className="text-sm text-rose-700 empty:hidden">{error}</p>
      {pausa && trabajando && <p role="status" className="text-sm text-zinc-900">La IA está en pausa. {pausa} Se intentará otra vez sola.</p>}

      {sinRevisar.length > 0 ? (
        <>
          <p className="text-zinc-600">Elige qué foto usar. Si la IA cambió algo del producto, deja la original. Las originales siempre quedan guardadas.</p>
          {sinRevisar.map((lista) => grupo(lista, false))}
        </>
      ) : <p className="text-zinc-600 py-6">No hay fotos por revisar. Bodega las sube con el botón Subir fotos de cada producto.</p>}

      {aprobadas.length > 0 && (
        <div className="space-y-5">
          <button type="button" aria-expanded={verAprobadas} onClick={() => setVerAprobadas((v) => !v)} className={botonLinea}>{verAprobadas ? 'Ocultar las ya revisadas' : 'Ver las ya revisadas'}</button>
          {verAprobadas && aprobadas.map((lista) => grupo(lista, true))}
        </div>
      )}
    </div>
  );
}
