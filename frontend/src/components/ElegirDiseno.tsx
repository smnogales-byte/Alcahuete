import { ESTILOS, fondosDe, TRAMAS, type Diseno } from './DisenoCatalogo';
import { VerHoja, type Hoja } from './HojasCatalogo';

export const pastilla = (elegida: boolean) => `h-10 px-4 rounded-full border text-sm ${elegida ? 'border-foreground font-semibold' : 'border-zinc-300 text-zinc-600'}`;
export const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** El título de la página es el nombre que propone el equipo al guardar el PDF. */
export function imprimirComo(nombre: string) {
  const titulo = document.title;
  document.title = nombre;
  window.addEventListener('afterprint', () => { document.title = titulo; }, { once: true });
  window.print();
}

/** Cada estilo se muestra con la portada de este producto, tal como va a salir. */
export function ElegirDiseno({ portada, diseno, tono, onCambio }: { portada: Hoja; diseno: Diseno; tono?: string; onCambio: (d: Diseno) => void }) {
  const fondos = fondosDe(tono);
  const boton = (elegido: boolean) => `rounded-2xl border p-2 text-sm ${elegido ? 'border-foreground outline outline-1 outline-foreground font-semibold' : 'border-zinc-300 text-zinc-600'}`;
  return (
    <section aria-label="Diseño">
      <h3 className="font-semibold mb-3">Estilo</h3>
      <div className="grid grid-cols-4 gap-2">
        {Object.entries(ESTILOS).map(([estilo, nombre]) => (
          <button key={estilo} type="button" aria-label={`Estilo ${nombre}`} aria-pressed={diseno.estilo === estilo} onClick={() => onCambio({ ...diseno, estilo })} className={`${boton(diseno.estilo === estilo)} !px-1.5 !text-xs`}>
            <span aria-hidden="true" className="block border border-zinc-200 mb-1.5"><VerHoja hoja={portada} diseno={{ ...diseno, estilo }} tono={tono} /></span>{nombre}
          </button>
        ))}
      </div>
      <h3 className="font-semibold mt-5 mb-3">Fondo</h3>
      <div className="grid grid-cols-4 gap-2">
        {Object.entries(fondos).map(([fondo, { nombre, papel, banda, oscuro }]) => (
          <button key={fondo} type="button" aria-label={`Fondo ${nombre}`} aria-pressed={diseno.fondo === fondo} onClick={() => onCambio({ ...diseno, fondo })} className={`${boton(diseno.fondo === fondo)} !px-1.5 !text-xs`}>
            <span className="flex h-7 rounded-lg overflow-hidden border border-zinc-200 mb-1.5">{[oscuro, banda, papel].map((c) => <span key={c} className="flex-1" style={{ background: c }} />)}</span>{nombre}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 mt-3" role="group" aria-label="Dibujo del fondo">
        {Object.entries(TRAMAS).map(([trama, nombre]) => (
          <button key={trama} type="button" aria-pressed={diseno.trama === trama} onClick={() => onCambio({ ...diseno, trama })}
            className={pastilla(diseno.trama === trama)}>{nombre}</button>
        ))}
      </div>
    </section>
  );
}
