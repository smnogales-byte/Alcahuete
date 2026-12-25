import { PrismaClient } from "@prisma/client";
import { contexto, negocioActual } from "./contexto";

const MINUTOS_SIN_USO = 10;
const log: ("error" | "warn")[] = process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"];

/** Dirección de otra base en el mismo servidor de PostgreSQL. */
export function urlDeBase(baseDatos: string): string {
  const url = new URL(process.env.DATABASE_URL || "");
  url.pathname = `/${baseDatos}`;
  url.searchParams.set("connection_limit", "3");
  return url.toString();
}

/** Base indicada en DATABASE_URL: la del primer negocio. */
export function baseInicial(): string {
  return decodeURIComponent(new URL(process.env.DATABASE_URL || "").pathname.slice(1));
}

const clientes = new Map<string, { cliente: PrismaClient; uso: number }>();

export function clienteDe(baseDatos: string): PrismaClient {
  let item = clientes.get(baseDatos);
  if (!item) {
    item = { cliente: new PrismaClient({ log, datasources: { db: { url: urlDeBase(baseDatos) } } }), uso: 0 };
    clientes.set(baseDatos, item);
  }
  item.uso = Date.now();
  return item.cliente;
}

export async function cerrarCliente(baseDatos: string) {
  const item = clientes.get(baseDatos);
  clientes.delete(baseDatos);
  await item?.cliente.$disconnect();
}

// Los negocios sin actividad sueltan sus conexiones; Prisma vuelve a conectar solo.
setInterval(() => {
  const limite = Date.now() - MINUTOS_SIN_USO * 60_000;
  for (const item of clientes.values()) {
    if (item.uso < limite) item.cliente.$disconnect().catch(() => {});
  }
}, 60_000).unref();

export function enNegocio<T>(negocio: { id: string; baseDatos: string }, tarea: () => T): T {
  return contexto.run(
    { negocioId: negocio.id, baseDatos: negocio.baseDatos, cliente: clienteDe(negocio.baseDatos) },
    tarea
  );
}

/**
 * Los servicios usan `prisma` como siempre, pero cada operación va a la base
 * del negocio de la petición. Fuera de un negocio falla, en vez de usar otra base.
 */
export const prisma = new Proxy({} as PrismaClient, {
  get(_destino, propiedad) {
    const cliente = negocioActual().cliente as any;
    const valor = cliente[propiedad];
    return typeof valor === "function" ? valor.bind(cliente) : valor;
  },
});
