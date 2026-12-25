import { useEffect, useRef } from 'react';

/** En el celular cada fila de una tabla se ve como ficha: anota en cada celda el nombre de su columna para que el CSS lo muestre. */
export function useNombresDeColumna<T extends HTMLElement>(activo: boolean) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const caja = ref.current;
    if (!caja || !activo) return;
    const anotar = () => caja.querySelectorAll('table').forEach((tabla) => {
      const nombres = [...(tabla.tHead?.rows[0]?.cells ?? [])].map((c) => c.textContent?.trim() ?? '');
      for (const cuerpo of tabla.tBodies) for (const fila of cuerpo.rows) {
        if (fila.cells.length !== nombres.length) continue;
        [...fila.cells].forEach((celda, i) => { if (nombres[i] && celda.dataset.columna !== nombres[i]) celda.dataset.columna = nombres[i]; });
      }
    });
    anotar();
    const vigia = new MutationObserver(anotar);
    vigia.observe(caja, { childList: true, subtree: true });
    return () => vigia.disconnect();
  }, [activo]);
  return ref;
}
