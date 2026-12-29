import { PrismaClient } from "@prisma/client";
import { baseInicial, clienteDe, urlDeBase } from "./database";

export interface Negocio {
  id: string;
  nombre: string;
  vende: string;
  dueno: string;
  duenoUsuario: string;
  telefono: string;
  baseDatos: string;
  activo: boolean;
  creadoEn: Date;
  ultimoUso: Date | null;
  limiteSandav: number;
  limiteFotosIa: number;
}

export const basePanel = () => process.env.PANEL_DATABASE || `${baseInicial()}_panel`;

let cliente: PrismaClient | undefined;
export function panelDb(): PrismaClient {
  cliente ??= new PrismaClient({ datasources: { db: { url: urlDeBase(basePanel()) } } });
  return cliente;
}

export function validarNombreDeBase(nombre: string): string {
  if (!/^[a-z0-9_]{1,63}$/i.test(nombre)) throw new Error("Nombre de base de datos inválido");
  return nombre;
}

/** Crea la base del panel y sus tablas si no existen, y registra la base actual como primer negocio. */
export async function prepararPanel() {
  const inicial = clienteDe(baseInicial());
  const nombre = validarNombreDeBase(basePanel());
  const existe = await inicial.$queryRaw<unknown[]>`SELECT 1 FROM pg_database WHERE datname = ${nombre}`;
  if (existe.length === 0) await inicial.$executeRawUnsafe(`CREATE DATABASE "${nombre}"`);

  const db = panelDb();
  for (const sql of [
    `CREATE TABLE IF NOT EXISTS negocios (
      id text PRIMARY KEY, nombre text NOT NULL, vende text NOT NULL DEFAULT '',
      dueno text NOT NULL DEFAULT '', dueno_usuario text NOT NULL DEFAULT '', telefono text NOT NULL DEFAULT '',
      base_datos text NOT NULL UNIQUE, activo boolean NOT NULL DEFAULT true, listo boolean NOT NULL DEFAULT true,
      creado_en timestamptz NOT NULL DEFAULT now(), ultimo_uso timestamptz)`,
    // Directorio de la plataforma: cada usuario es único y dice a qué negocio pertenece.
    `CREATE TABLE IF NOT EXISTS usuarios (usuario text PRIMARY KEY, negocio_id text NOT NULL REFERENCES negocios(id) ON DELETE CASCADE)`,
    `ALTER TABLE negocios DROP COLUMN IF EXISTS codigo`,
    // Cuántos productos puede tener a la vez en la página de Sandav. Tres es la versión gratuita.
    `ALTER TABLE negocios ADD COLUMN IF NOT EXISTS limite_sandav integer NOT NULL DEFAULT 3`,
    // Cuántas fotos en total puede mejorar con IA. Los negocios que ya existían empiezan con 30 y los nuevos,
    // con 3, igual que en Sandav.
    `ALTER TABLE negocios ADD COLUMN IF NOT EXISTS limite_fotos_ia integer NOT NULL DEFAULT 30`,
    `ALTER TABLE negocios ALTER COLUMN limite_fotos_ia SET DEFAULT 3`,
    `CREATE TABLE IF NOT EXISTS super_admins (
      id text PRIMARY KEY, username text NOT NULL UNIQUE, nombre text NOT NULL, password text NOT NULL,
      debe_cambiar_clave boolean NOT NULL DEFAULT true, sesion_version integer NOT NULL DEFAULT 0)`,
    `CREATE TABLE IF NOT EXISTS actividad (
      id bigserial PRIMARY KEY, quien text NOT NULL, detalle text NOT NULL, negocio_id text,
      fecha timestamptz NOT NULL DEFAULT now())`,
  ]) await db.$executeRawUnsafe(sql);

  const hay = await db.$queryRaw<unknown[]>`SELECT 1 FROM negocios LIMIT 1`;
  if (hay.length === 0) {
    // Solo columnas que existen desde V13.0: la base puede no estar actualizada todavía.
    const admins = await inicial
      .$queryRaw<{ username: string; nombre: string }[]>`SELECT username, nombre FROM "User" WHERE rol = 'admin' ORDER BY "createdAt" LIMIT 1`
      .catch(() => []);
    await db.$executeRaw`INSERT INTO negocios (id, nombre, dueno, dueno_usuario, base_datos)
      VALUES ('principal', 'Mi negocio', ${admins[0]?.nombre || "Administrador"}, ${admins[0]?.username || "admin"}, ${baseInicial()})
      ON CONFLICT DO NOTHING`;
  }
}
