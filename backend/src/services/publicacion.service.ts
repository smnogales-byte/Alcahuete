import { randomUUID } from "crypto";
import fs from "fs/promises";
import path from "path";
import { prisma } from "../config/database";
import { AuthPayload } from "../middleware/auth";
import { negocioActual } from "../config/contexto";
import { negocioService } from "./negocio.service";

/** Las tres fotos del catálogo, en el orden en que se muestran. Sandav usa estos mismos nombres. */
export const VISTAS = { frente: "Frente", lateral: "Lateral", atras: "Atrás" } as const;
export type Vista = keyof typeof VISTAS;
interface Foto { vista: string; direccion: string }

export const CARPETA_FOTOS = path.resolve(__dirname, "../../uploads/publicaciones");
const RUTA_FOTOS = "/api/publicaciones/fotos/";
const falla = (mensaje: string, status = 400) => Object.assign(new Error(mensaje), { status });

/** El tipo sale de los primeros bytes: el nombre del archivo puede mentir. */
function extensionDe(datos: Buffer): string | null {
  if (datos.subarray(0, 3).toString("hex") === "ffd8ff") return ".jpg";
  if (datos.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return ".png";
  const webp = datos.subarray(0, 4).toString("latin1") === "RIFF" && datos.subarray(8, 12).toString("latin1") === "WEBP";
  return webp ? ".webp" : null;
}

const borrarFotos = (fotos: Foto[]) =>
  Promise.all(fotos.map((f) => fs.rm(path.join(CARPETA_FOTOS, path.basename(f.direccion)), { force: true }).catch(() => {})));

const anotar = (user: AuthPayload, accion: string, producto: string) =>
  prisma.auditLog.create({
    data: { usuario: user.username, accion, entidad: `Producto ${producto}`, detalles: `${accion}: ${producto}`, tipo: "sandav" },
  });

export const publicacionService = {
  async list() {
    const negocio = await negocioService.exigir(negocioActual().negocioId);
    const publicaciones = await prisma.publicacionSandav.findMany({
      select: { productId: true, activo: true, fotos: true, actualizadoEn: true },
    });
    return {
      negocio: negocio.nombre,
      limite: negocio.limiteSandav,
      usados: publicaciones.filter((p) => p.activo).length,
      publicaciones,
    };
  },

  /** Envía el producto, o cambia sus fotos si ya estaba. Lo que no llega se conserva. */
  async enviar(productId: string, archivos: Partial<Record<Vista, Buffer>>, quitar: string[], user: AuthPayload) {
    const { limiteSandav } = await negocioService.exigir(negocioActual().negocioId);
    const nuevas: Partial<Record<Vista, Foto>> = {};
    const escritas: Foto[] = [];
    let sobran: Foto[] = [];
    try {
      await fs.mkdir(CARPETA_FOTOS, { recursive: true });
      for (const vista of Object.keys(VISTAS) as Vista[]) {
        const datos = archivos[vista];
        if (!datos) continue;
        const extension = extensionDe(datos);
        if (!extension) throw falla("Esa foto no se puede usar. Sube una en JPG, PNG o WebP.");
        const archivo = `${randomUUID()}${extension}`;
        const foto = { vista: VISTAS[vista], direccion: RUTA_FOTOS + archivo };
        escritas.push(foto);
        await fs.writeFile(path.join(CARPETA_FOTOS, archivo), datos);
        nuevas[vista] = foto;
      }

      await prisma.$transaction(async (db) => {
        // Uno a la vez por negocio: dos envíos juntos no pueden pasar del límite.
        await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('publicaciones_sandav'))`;
        const producto = await db.product.findUnique({
          where: { id: productId },
          include: { publicacion: true, variants: { select: { precioVenta: true } } },
        });
        if (!producto) throw falla("Producto no encontrado", 404);
        if (!producto.variants.some((v) => v.precioVenta > 0)) {
          throw falla("Este producto todavía no tiene precio. Ponlo en Productos y vuelve a intentarlo.");
        }

        const anteriores = (producto.publicacion?.fotos ?? []) as unknown as Foto[];
        const fotos = (Object.keys(VISTAS) as Vista[]).flatMap((vista) => {
          const anterior = quitar.includes(vista) ? undefined : anteriores.find((f) => f.vista === VISTAS[vista]);
          return nuevas[vista] ?? anterior ?? [];
        });
        if (!fotos.some((f) => f.vista === VISTAS.frente)) throw falla("Falta la foto del frente.");

        if (!producto.publicacion?.activo) {
          const usados = await db.publicacionSandav.count({ where: { activo: true } });
          if (usados >= limiteSandav) {
            throw falla(`Ya usas tus ${limiteSandav} productos en Sandav. Retira uno o pide más al administrador del sistema.`, 409);
          }
        }
        const datos = { activo: true, fotos: fotos as any, enviadoPor: user.username };
        await db.publicacionSandav.upsert({ where: { productId }, create: { productId, ...datos }, update: datos });
        sobran = anteriores.filter((f) => !fotos.some((n) => n.direccion === f.direccion));
        await db.auditLog.create({
          data: {
            usuario: user.username,
            accion: producto.publicacion?.activo ? "Cambió las fotos en Sandav" : "Envió a Sandav",
            entidad: `Producto ${producto.nombre}`,
            detalles: `${producto.nombre} (${producto.codigoBase}), con ${fotos.length} ${fotos.length === 1 ? "foto" : "fotos"}`,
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

  /** Las fotos se conservan por si se vuelve a enviar. */
  async retirar(productId: string, user: AuthPayload) {
    const publicacion = await prisma.publicacionSandav.findUnique({ where: { productId }, include: { product: true } });
    if (!publicacion) throw falla("Ese producto no está en Sandav", 404);
    if (publicacion.activo) {
      await prisma.publicacionSandav.update({ where: { productId }, data: { activo: false } });
      await anotar(user, "Retiró de Sandav", publicacion.product.nombre);
    }
    return this.list();
  },
};
