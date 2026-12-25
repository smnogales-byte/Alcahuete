// Frena a quien prueba contraseñas: 10 fallos seguidos en la misma cuenta la bloquean 5 minutos.
const MAXIMO = 10;
const ESPERA = 5 * 60_000;
const fallos = new Map<string, { cuantos: number; hasta: number }>();

export function revisarIntentos(cuenta: string) {
  const f = fallos.get(cuenta);
  if (f && f.hasta < Date.now()) fallos.delete(cuenta);
  else if (f && f.cuantos >= MAXIMO) {
    throw Object.assign(new Error("Demasiados intentos. Espera 5 minutos y vuelve a probar."), { status: 429 });
  }
}

export function anotarFallo(cuenta: string) {
  if (fallos.size > 5000) fallos.clear();
  const f = fallos.get(cuenta);
  fallos.set(cuenta, { cuantos: (f?.cuantos || 0) + 1, hasta: Date.now() + ESPERA });
}

export const olvidarFallos = (cuenta: string) => fallos.delete(cuenta);
