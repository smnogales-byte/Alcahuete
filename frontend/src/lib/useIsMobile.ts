import { useSyncExternalStore } from 'react';

const query = window.matchMedia('(max-width: 767px)');
const subscribe = (onChange: () => void) => {
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/** true en pantallas de celular (mismo corte que `md:` de Tailwind). */
export function useIsMobile(): boolean {
  return useSyncExternalStore(subscribe, () => query.matches);
}
