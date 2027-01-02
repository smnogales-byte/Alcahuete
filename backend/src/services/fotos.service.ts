import type { FotoProducto, Prisma } from "@prisma/client";
import fs from "fs/promises";
import path from "path";
import { enNegocio, prisma } from "../config/database";
import { negocioActual } from "../config/contexto";
import { AuthPayload } from "../middleware/auth";
import { colorDe, fotosDeVariante, normal } from "./catalogo.service";
import { mejoraFotosService } from "./mejoraFotos.service";
import { negocioService } from "./negocio.service";
import { borrarFotos, CARPETA_FOTOS, guardarFoto, TIPOS } from "./publicacion.service";

const AUTOMATICO = "fotos_ia_automatico";
const MAXIMO_SIN_REVISAR = 40;
const SIN_REVISAR = ["nueva", "en_cola", "mejorando", "lista", "fallo"];
const MINUTO = 60_000;
const falla = (mensaje: string, status = 400) => Object.assign(new Error(mensaje), { status });
const entidadDe = (id: string) => `Foto de producto ${id}`;

const esAutomatico = async () => (await prisma.setting.findUnique({ where: { key: AUTOMATICO } }))?.value === "si";

// ── Fila de mejora ──────────────────────────────────────────
// Sigue aunque se cierre la página. Una foto a la vez y un negocio por turno, para que ninguno acapare la IA.
const pendientes = new Set<string>();
const pausas = new Map<string, string>();
let trabajando = false;
let reintento: NodeJS.Timeout | undefined;
let espera = 5 * MINUTO;

/** Mejora la foto más antigua en espera. Devuelve si conviene seguir con este negocio. */
async function siguiente(): Promise<boolean> {
  const foto = await prisma.fotoProducto.findFirst({ where: { estado: "en_cola" }, orderBy: [{ creadaEn: "asc" }, { id: "asc" }] });
  if (!foto) return false;
  const { count } = await prisma.fotoProducto.updateMany({ where: { id: foto.id, estado: "en_cola" }, data: { estado: "mejorando" } });
  if (count === 0) return true;
  /** Si mientras tanto el administrador ya eligió, su decisión no se toca. */
  const dejar = (estado: string, aviso: string | null = null) =>
    prisma.fotoProducto.updateMany({ where: { id: foto.id, estado: "mejorando" }, data: { estado, aviso } });
  let nueva = "";
  try {
    const datos = await fs.readFile(path.join(CARPETA_FOTOS, path.basename(foto.original)));
    nueva = await guardarFoto(await mejoraFotosService.mejorar(datos, TIPOS[path.extname(foto.original)], foto.subidaPor, entidadDe(foto.id)));
    const guardada = await prisma.fotoProducto.updateMany({ where: { id: foto.id }, data: { mejorada: nueva } });
    if (guardada.count === 0) await borrarFotos([nueva]);
    await dejar("lista");
    pausas.delete(negocioActual().negocioId);
    espera = 5 * MINUTO;
    return true;
  } catch (e: any) {
    if (nueva) await borrarFotos([nueva]);
    if (e.status === 503) {
      // La IA está apagada o sin batería: la foto conserva su lugar y se vuelve a intentar.
      await dejar("en_cola");
      pausas.set(negocioActual().negocioId, e.message);
      throw e;
    }
    if (e.status === 409) {
      await prisma.fotoProducto.updateMany({ where: { estado: { in: ["en_cola", "mejorando"] } }, data: { estado: "nueva", aviso: e.message } });
      return false;
    }
    if (!e.status) console.error("Error al mejorar una foto en fila:", e);
    await dejar("fallo", e.status ? e.message : "No se pudo mejorar esta foto.");
    return true;
  }
}

async function trabajar() {
  if (trabajando) return;
  trabajando = true;
  clearTimeout(reintento);
  try {
    while (pendientes.size > 0) {
      const id = pendientes.values().next().value as string;
      pendientes.delete(id);
      try {
        const negocio = await negocioService.porId(id);
        if (negocio?.activo && (await enNegocio(negocio, siguiente))) pendientes.add(id);
      } catch (e) {
        pendientes.add(id);
        throw e;
      }
    }
  } catch (e: any) {
    if (e.status !== 503) console.error("La fila de fotos se detuvo:", e);
    reintento = setTimeout(trabajar, espera);
    reintento.unref();
    espera = Math.min(espera * 2, 60 * MINUTO);
  } finally {
    trabajando = false;
  }
}

function avisarFila() {
  pendientes.add(negocioActual().negocioId);
  void trabajar();
}

// ── Lo que ven Bodega y el administrador ────────────────────
const buscarProducto = async (productId: string) => {
  const producto = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, nombre: true, codigoBase: true, variants: { select: { color: true, attributes: true } } },
  });
  if (!producto) throw falla("Producto no encontrado", 404);
  return producto;
};

const usadaPor = (foto: FotoProducto, usar: string) => (usar === "mejorada" ? foto.mejorada : foto.original);

export const fotosService = {
  /** Al encender el programa, sigue con lo que quedó a medias en cada negocio. */
  async retomar() {
    for (const negocio of await negocioService.activos()) {
      try {
        await enNegocio(negocio, async () => {
          const cortadas = await prisma.fotoProducto.findMany({ where: { estado: "mejorando" }, select: { id: true } });
          for (const { id } of cortadas) await mejoraFotosService.devolverIntento(entidadDe(id));
          await prisma.fotoProducto.updateMany({ where: { estado: "mejorando" }, data: { estado: "en_cola" } });
          if ((await prisma.fotoProducto.count({ where: { estado: "en_cola" } })) > 0) avisarFila();
        });
      } catch (e) {
        console.error(`No se pudo retomar las fotos de ${negocio.nombre}:`, e);
      }
    }
  },

  async list() {
    const [fotos, automatico, ia] = await Promise.all([
      prisma.fotoProducto.findMany({
        where: { OR: [{ estado: { in: SIN_REVISAR } }, { estado: "aprobada", creadaEn: { gte: new Date(Date.now() - 30 * 24 * 60 * MINUTO) } }] },
        include: { product: { select: { nombre: true, codigoBase: true } } },
        orderBy: [{ creadaEn: "asc" }, { id: "asc" }],
      }),
      esAutomatico(),
      mejoraFotosService.estado(),
    ]);
    return { fotos, automatico, ia, pausa: pausas.get(negocioActual().negocioId) ?? "" };
  },

  async deProducto(productId: string) {
    await buscarProducto(productId);
    return prisma.fotoProducto.findMany({
      where: { productId, estado: { not: "descartada" } }, orderBy: [{ creadaEn: "desc" }, { id: "desc" }], take: 100,
      select: { id: true, color: true, original: true, mejorada: true, estado: true, usada: true },
    });
  },

  async subir(productId: string, pedido: string, datos: Buffer | undefined, user: AuthPayload) {
    if (!datos) throw falla("Falta la foto.");
    const producto = await buscarProducto(productId);
    if (producto.variants.length === 0) throw falla("Primero agrega una variante a este producto.");
    const colores = producto.variants.map(colorDe);
    const color = colores.find((c) => normal(c) === normal(pedido));
    if (color === undefined) throw falla("Este producto no tiene ese color.");
    if ((await prisma.fotoProducto.count({ where: { productId, estado: { in: SIN_REVISAR } } })) >= MAXIMO_SIN_REVISAR) {
      throw falla(`Este producto ya tiene ${MAXIMO_SIN_REVISAR} fotos esperando al administrador.`, 409);
    }
    const enCola = mejoraFotosService.conectada() && (await esAutomatico());
    const original = await guardarFoto(datos);
    try {
      await prisma.fotoProducto.create({ data: { productId, color, original, estado: enCola ? "en_cola" : "nueva", subidaPor: user.username } });
    } catch (e) {
      await borrarFotos([original]);
      throw e;
    }
    if (enCola) avisarFila();
    return this.deProducto(productId);
  },

  /** Bodega puede quitar una foto equivocada mientras el administrador no la apruebe. */
  async quitar(id: string) {
    const foto = await prisma.fotoProducto.findUnique({ where: { id } });
    if (!foto) throw falla("Foto no encontrada", 404);
    const { count } = await prisma.fotoProducto.deleteMany({ where: { id, estado: { in: SIN_REVISAR } } });
    if (count === 0) throw falla("El administrador ya revisó esta foto.", 409);
    await borrarFotos([foto.original, ...(foto.mejorada ? [foto.mejorada] : [])]);
    return this.deProducto(foto.productId);
  },

  async automatico(activo: boolean, user: AuthPayload) {
    if (activo && !mejoraFotosService.conectada()) throw falla("La IA todavía no está conectada.", 409);
    const value = activo ? "si" : "no";
    await prisma.$transaction([
      prisma.setting.upsert({ where: { key: AUTOMATICO }, create: { key: AUTOMATICO, value }, update: { value } }),
      prisma.auditLog.create({
        data: { usuario: user.username, accion: `${activo ? "Encendió" : "Apagó"} la mejora automática de fotos`, entidad: "Fotos con IA", detalles: "Fotos que sube Bodega", tipo: "fotos" },
      }),
      // Al apagarla, las que todavía no empiezan vuelven a esperar al administrador.
      prisma.fotoProducto.updateMany({
        where: { estado: activo ? "nueva" : "en_cola" }, data: { estado: activo ? "en_cola" : "nueva", aviso: null },
      }),
    ]);
    if (activo) avisarFila();
    return this.list();
  },

  async mejorar(ids: unknown) {
    if (!Array.isArray(ids) || !ids.every((id) => typeof id === "string")) throw falla("Elige qué fotos mejorar.");
    if (!mejoraFotosService.conectada()) throw falla("La IA todavía no está conectada.", 409);
    await prisma.fotoProducto.updateMany({
      where: { id: { in: ids }, estado: { in: ["nueva", "fallo"] }, mejorada: null }, data: { estado: "en_cola", aviso: null },
    });
    avisarFila();
    return this.list();
  },

  /** Pone en el producto las fotos elegidas. Se puede repetir para cambiar la elección. */
  async aprobar(elecciones: unknown, user: AuthPayload) {
    const pedidas = Array.isArray(elecciones) ? elecciones : [];
    const validas = pedidas.every((e) => typeof e?.id === "string" && ["original", "mejorada", "ninguna"].includes(e.usar));
    const elegido = new Map<string, string>(pedidas.map((e) => [e?.id, e?.usar]));
    if (elegido.size === 0 || !validas) throw falla("Elige qué fotos usar.");

    await prisma.$transaction(async (db) => {
      const fotos = await db.fotoProducto.findMany({
        where: { id: { in: [...elegido.keys()] }, estado: { not: "descartada" } }, orderBy: [{ creadaEn: "asc" }, { id: "asc" }],
      });
      if (fotos.length !== elegido.size) throw falla("Una de las fotos ya no está. Actualiza la página.", 409);
      for (const productId of new Set(fotos.map((f) => f.productId))) {
        await ponerEnProducto(db, productId, fotos.filter((f) => f.productId === productId), elegido, user);
      }
    });
    return this.list();
  },
};

async function ponerEnProducto(db: Prisma.TransactionClient, productId: string, fotos: FotoProducto[], elegido: Map<string, string>, user: AuthPayload) {
  // Dos aprobaciones juntas del mismo producto no deben pisarse.
  await db.$queryRaw`SELECT id FROM "Product" WHERE id = ${productId} FOR UPDATE`;
  const producto = await db.product.findUniqueOrThrow({
    where: { id: productId }, select: { nombre: true, codigoBase: true, variants: { select: { id: true, color: true, attributes: true, imagenUrl: true } } },
  });
  for (const foto of fotos) {
    const usar = elegido.get(foto.id)!;
    if (usar === "mejorada" && !foto.mejorada) throw falla("Esa foto todavía no está mejorada.", 409);
    if (usar !== "ninguna" && !producto.variants.some((v) => normal(colorDe(v)) === normal(foto.color))) {
      throw falla(`${producto.nombre} ya no tiene el color ${foto.color || "de esa foto"}.`, 409);
    }
  }
  for (const variante of producto.variants) {
    const suyas = fotos.filter((f) => normal(f.color) === normal(colorDe(variante)));
    if (suyas.length === 0) continue;
    // Si la foto ya estaba en el producto, la elegida ocupa su mismo lugar. Las demás van primero.
    let lista = fotosDeVariante(variante.imagenUrl);
    const primeras: string[] = [];
    for (const foto of suyas) {
      const usar = elegido.get(foto.id)!;
      const direccion = usar === "ninguna" ? null : usadaPor(foto, usar)!;
      const esEsta = (d: string) => d === foto.original || d === foto.mejorada;
      if (lista.some(esEsta)) lista = lista.flatMap((d) => (esEsta(d) ? (direccion ? [direccion] : []) : [d]));
      else if (direccion) primeras.push(direccion);
    }
    await db.variant.update({ where: { id: variante.id }, data: { imagenUrl: JSON.stringify([...new Set([...primeras, ...lista])]) } });
  }
  for (const foto of fotos) {
    const usar = elegido.get(foto.id)!;
    await db.fotoProducto.update({
      where: { id: foto.id }, data: usar === "ninguna" ? { estado: "descartada", usada: null } : { estado: "aprobada", usada: usar, aviso: null },
    });
  }
  const cuantas = (usar: string) => fotos.filter((f) => elegido.get(f.id) === usar).length;
  await db.auditLog.create({
    data: {
      usuario: user.username, accion: "Revisó fotos de un producto", entidad: `Producto ${producto.nombre}`, tipo: "fotos",
      detalles: `${producto.nombre} (${producto.codigoBase}): ${cuantas("mejorada")} mejoradas, ${cuantas("original")} originales, ${cuantas("ninguna")} sin usar`,
    },
  });
}
