import type { Prisma } from "@prisma/client";
import { randomUUID } from "crypto";
import fs from "fs/promises";
import path from "path";
import { prisma } from "../config/database";
import { AuthPayload } from "../middleware/auth";
import { negocioActual } from "../config/contexto";
import { mejoraFotosService } from "./mejoraFotos.service";
import { negocioService } from "./negocio.service";

/** Las tres fotos del catálogo, en el orden en que se muestran. Sandav usa estos mismos nombres. */
export const VISTAS = { frente: "Frente", lateral: "Lateral", atras: "Atrás" } as const;
export type Vista = keyof typeof VISTAS;
/** `direccion` es la que se publica. Si es la mejorada con IA, `original` guarda la foto real. */
interface Foto { vista: string; direccion: string; original?: string }

export const CARPETA_FOTOS = path.resolve(__dirname, "../../uploads/publicaciones");
export const RUTA_FOTOS = "/api/publicaciones/fotos/";
const falla = (mensaje: string, status = 400) => Object.assign(new Error(mensaje), { status });

export const TIPOS: Record<string, string> = { ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

/** El tipo sale de los primeros bytes: el nombre del archivo puede mentir. */
export function extensionDe(datos: Buffer): string | null {
  if (datos.subarray(0, 3).toString("hex") === "ffd8ff") return ".jpg";
  if (datos.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return ".png";
  const webp = datos.subarray(0, 4).toString("latin1") === "RIFF" && datos.subarray(8, 12).toString("latin1") === "WEBP";
  return webp ? ".webp" : null;
}

const archivosDe = (fotos: Foto[]) => fotos.flatMap((f) => (f.original ? [f.direccion, f.original] : [f.direccion]));
export const borrarFotos = (direcciones: string[]) =>
  Promise.all(direcciones.map((d) => fs.rm(path.join(CARPETA_FOTOS, path.basename(d)), { force: true }).catch(() => {})));

const anotar = (user: AuthPayload, accion: string, producto: string) =>
  prisma.auditLog.create({
    data: { usuario: user.username, accion, entidad: `Producto ${producto}`, detalles: `${accion}: ${producto}`, tipo: "sandav" },
  });

/** Guarda la foto con un nombre imposible de adivinar y devuelve su dirección. */
export async function guardarFoto(datos: Buffer): Promise<string> {
  const extension = extensionDe(datos);
  if (!extension) throw falla("Esa foto no se puede usar. Sube una en JPG, PNG o WebP.");
  const archivo = `${randomUUID()}${extension}`;
  await fs.mkdir(CARPETA_FOTOS, { recursive: true });
  await fs.writeFile(path.join(CARPETA_FOTOS, archivo), datos);
  return RUTA_FOTOS + archivo;
}

/** El producto ocupa un lugar del negocio. Uno a la vez: dos pedidos juntos no pueden pasar del límite. */
async function ocuparLugar(db: Prisma.TransactionClient, productId: string, limite: number) {
  await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('publicaciones_sandav'))`;
  const producto = await db.product.findUnique({
    where: { id: productId },
    include: { publicacion: true, variants: { select: { precioVenta: true } } },
  });
  if (!producto) throw falla("Producto no encontrado", 404);
  if (!producto.publicacion?.elegido && (await db.publicacionSandav.count({ where: { elegido: true } })) >= limite) {
    throw falla(`Ya elegiste tus ${limite} productos. Quita uno o pide más al administrador del sistema.`, 409);
  }
  return producto;
}

export const publicacionService = {
  async list() {
    const negocio = await negocioService.exigir(negocioActual().negocioId);
    const publicaciones = await prisma.publicacionSandav.findMany({
      select: { productId: true, elegido: true, activo: true, fotos: true, actualizadoEn: true },
    });
    return {
      negocio: negocio.nombre,
      limite: negocio.limiteSandav,
      usados: publicaciones.filter((p) => p.elegido).length,
      publicaciones,
      ia: await mejoraFotosService.estado(),
    };
  },

  /** Elegir un producto permite usar la IA con sus fotos antes de publicarlo. */
  async elegir(productId: string, user: AuthPayload) {
    const { limiteSandav } = await negocioService.exigir(negocioActual().negocioId);
    await prisma.$transaction(async (db) => {
      const producto = await ocuparLugar(db, productId, limiteSandav);
      if (producto.publicacion?.elegido) return;
      const datos = { elegido: true, enviadoPor: user.username };
      await db.publicacionSandav.upsert({ where: { productId }, create: { productId, ...datos }, update: datos });
    });
    return this.list();
  },

  async exigirElegido(productId: string) {
    const publicacion = await prisma.publicacionSandav.findUnique({ where: { productId } });
    if (!publicacion?.elegido) throw falla("Primero elige este producto entre los tuyos.", 409);
  },

  /** Envía el producto con sus tres fotos reales, o cambia algunas si ya estaba. La que no llega se conserva. */
  async enviar(productId: string, archivos: Partial<Record<Vista, Buffer>>, mejoradas: Partial<Record<Vista, Buffer>>, user: AuthPayload) {
    const { limiteSandav } = await negocioService.exigir(negocioActual().negocioId);
    const nuevas: Partial<Record<Vista, Foto>> = {};
    const escritas: string[] = [];
    let sobran: string[] = [];
    const guardar = async (datos: Buffer) => {
      const direccion = await guardarFoto(datos);
      escritas.push(direccion);
      return direccion;
    };
    try {
      for (const vista of Object.keys(VISTAS) as Vista[]) {
        const real = archivos[vista];
        const mejorada = mejoradas[vista];
        if (mejorada && !real) throw falla("Falta la foto original.");
        if (mejorada && !mejoraFotosService.conectada()) throw falla("La IA todavía no está conectada.", 409);
        if (!real) continue;
        const original = await guardar(real);
        nuevas[vista] = mejorada
          ? { vista: VISTAS[vista], direccion: await guardar(mejorada), original }
          : { vista: VISTAS[vista], direccion: original };
      }

      await prisma.$transaction(async (db) => {
        const producto = await ocuparLugar(db, productId, limiteSandav);
        if (!producto.variants.some((v) => v.precioVenta > 0)) {
          throw falla("Este producto todavía no tiene precio. Ponlo en Productos y vuelve a intentarlo.");
        }

        const anteriores = (producto.publicacion?.fotos ?? []) as unknown as Foto[];
        const fotos = (Object.keys(VISTAS) as Vista[]).flatMap((vista) => {
          return nuevas[vista] ?? anteriores.find((f) => f.vista === VISTAS[vista]) ?? [];
        });
        const faltan = Object.values(VISTAS).filter((vista) => !fotos.some((f) => f.vista === vista));
        if (faltan.length > 0) throw falla(`Faltan fotos: ${faltan.join(", ")}.`);

        const datos = { elegido: true, activo: true, fotos: fotos as any, enviadoPor: user.username };
        await db.publicacionSandav.upsert({ where: { productId }, create: { productId, ...datos }, update: datos });
        // Las que usa el catálogo de Ventas se conservan.
        const catalogo = await db.catalogo.findUnique({ where: { productId }, select: { fotos: true } });
        const enUso = [...archivosDe(fotos), ...((catalogo?.fotos ?? []) as string[])];
        sobran = archivosDe(anteriores).filter((d) => !enUso.includes(d));
        await db.auditLog.create({
          data: {
            usuario: user.username,
            accion: producto.publicacion?.activo ? "Cambió las fotos en Sandav" : "Envió a Sandav",
            entidad: `Producto ${producto.nombre}`,
            detalles: `${producto.nombre} (${producto.codigoBase})`,
            tipo: "sandav",
          },
        });
      });
    } catch (e) {
      await borrarFotos(escritas);
      throw e;
    }
    await borrarFotos(sobran);
    return this.list();
  },

  /** Libera su lugar. Las fotos se conservan por si se vuelve a enviar. */
  async retirar(productId: string, user: AuthPayload) {
    const publicacion = await prisma.publicacionSandav.findUnique({ where: { productId }, include: { product: true } });
    if (!publicacion) throw falla("Ese producto no está entre los elegidos", 404);
    await prisma.publicacionSandav.update({ where: { productId }, data: { elegido: false, activo: false } });
    if (publicacion.activo) {
      await anotar(user, "Retiró de Sandav", publicacion.product.nombre);
    }
    return this.list();
  },
};
