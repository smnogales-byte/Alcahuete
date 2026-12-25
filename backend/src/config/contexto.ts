import { AsyncLocalStorage } from "async_hooks";
import type { PrismaClient } from "@prisma/client";

export interface ContextoNegocio {
  negocioId: string;
  baseDatos: string;
  cliente: PrismaClient;
}

/** Negocio al que pertenece la petición en curso. Lo fija el inicio de sesión, nunca lo que envía la pantalla. */
export const contexto = new AsyncLocalStorage<ContextoNegocio>();

export function negocioActual(): ContextoNegocio {
  const actual = contexto.getStore();
  if (!actual) throw new Error("No hay un negocio seleccionado para esta operación");
  return actual;
}
