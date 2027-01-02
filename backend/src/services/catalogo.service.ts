import { Prisma } from "@prisma/client";
import { prisma } from "../config/database";
import { negocioActual } from "../config/contexto";
import { AuthPayload } from "../middleware/auth";
import { mejoraFotosService } from "./mejoraFotos.service";
import { negocioService } from "./negocio.service";
import { borrarFotos, guardarFoto, RUTA_FOTOS } from "./publicacion.service";

/** Medidas en centímetros, una fila por talla. null: no se midió. */
interface Medidas { nombres: string[]; filas: { talla: string; valores: (number | null)[] }[] }

interface FotoDeColor { direccion: string; color: string }

const MAXIMO_FOTOS = 40;
const falla = (mensaje: string, status = 400) => Object.assign(new Error(mensaje), { status });
const texto = (valor: unknown, largo: number) => (typeof valor === "string" ? valor.trim().slice(0, largo) : "");
const lista = (valor: unknown): any[] => (Array.isArray(valor) ? valor : []);

/** Las fotos de una variante pueden venir como una dirección o como una lista escrita en texto. */
export function fotosDeVariante(imagenUrl: string | null): string[] {
  const valor = (imagenUrl ?? "").trim();
  if (!valor.startsWith("[")) return valor ? [valor] : [];
  try {
    return lista(JSON.parse(valor)).filter((f) => typeof f === "string" && f);
  } catch {
    return [];
  }
}

function leerMedidas(valor: any): Medidas {
  const nombres = lista(valor?.nombres).slice(0, 8).map((n) => texto(n, 30));
  if (nombres.some((n) => !n) || new Set(nombres).size < nombres.length) throw falla("Revisa los nombres de las medidas.");
  const filas = lista(valor?.filas).slice(0, 30).map((fila) => ({
    talla: texto(fila?.talla, 30),
    valores: nombres.map((nombre, i) => {
      const medida = lista(fila?.valores)[i];
      if (medida === null || medida === undefined || medida === "") return null;
      const numero = Number(medida);
      if (!(numero > 0 && numero <= 500)) throw falla(`Revisa la medida de ${nombre}: va en centímetros, de 1 a 500.`);
      return Math.round(numero * 10) / 10;
    }),
  }));
  return { nombres, filas };
}

export const normal = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
export const colorDe = ({ color, attributes }: { color: string | null; attributes: unknown }) =>
  texto(color, 40) || texto(Object.entries((attributes ?? {}) as Record<string, unknown>).find(([dato]) => normal(dato) === "color")?.[1], 40);

/** Los primeros catálogos guardaban solo la dirección. */
const leerFoto = (foto: any): FotoDeColor => (typeof foto === "string" ? { direccion: foto, color: "" } : { direccion: String(foto?.direccion ?? ""), color: texto(foto?.color, 40) });

/** Los nombres los define la pantalla (DisenoCatalogo.ts); si uno ya no existe, ella usa el inicial. */
const leerDiseno = (valor: any) => Object.fromEntries(
  ["estilo", "fondo", "trama", "modo"].map((clave) => [clave, valor?.[clave]]).filter(([, nombre]) => /^[a-z]{1,20}$/.test(String(nombre ?? "")))
);

const conFotos = {
  catalogo: true, publicacion: true, fotos: { select: { original: true, mejorada: true } }, variants: { select: { imagenUrl: true, color: true, attributes: true }, orderBy: { sku: "asc" } },
} satisfies Prisma.ProductInclude;

function fotosDe(producto: Prisma.ProductGetPayload<{ include: typeof conFotos }>) {
  const publicadas = lista(producto.publicacion?.fotos) as { direccion: string; original?: string }[];
  // Una foto repetida en varias tallas sale una vez. Si la comparten varios colores, no es de ninguno.
  const colores = new Map<string, Set<string>>();
  for (const v of producto.variants) {
    for (const foto of fotosDeVariante(v.imagenUrl)) colores.set(foto, (colores.get(foto) ?? new Set()).add(colorDe(v)));
  }
  // Las que publicó el administrador van al final: suelen ser las mismas, mejoradas con IA.
  for (const { direccion } of publicadas) if (!colores.has(direccion)) colores.set(direccion, new Set());
  const delProducto: FotoDeColor[] = [...colores].map(([direccion, suyos]) => {
    const nombres = [...suyos].filter(Boolean);
    return { direccion, color: new Set(nombres.map(normal)).size === 1 ? nombres[0] : "" };
  });
  const guardadas = lista(producto.catalogo?.fotos).map(leerFoto)
    .map((f) => ({ ...f, color: f.color || delProducto.find((d) => d.direccion === f.direccion)?.color || "" }));
  return { publicadas, delProducto, disponibles: [...colores.keys()], guardadas };
}

const buscar = async (productId: string) => {
  const producto = await prisma.product.findUnique({ where: { id: productId }, include: conFotos });
  if (!producto) throw falla("Producto no encontrado", 404);
  return { producto, ...fotosDe(producto) };
};

const delNegocio = async () => {
  const [negocio, ajustes] = await Promise.all([
    negocioService.exigir(negocioActual().negocioId),
    prisma.setting.findMany({ where: { key: { startsWith: "catalogo_" } } }),
  ]);
  return { negocio: negocio.nombre, datos: Object.fromEntries(ajustes.map((a) => [a.key.replace("catalogo_", ""), a.value.trim()])) };
};

export const catalogoService = {
  async ver(productId: string) {
    const [{ producto, delProducto, guardadas }, negocio, ia] = await Promise.all([
      buscar(productId),
      delNegocio(),
      mejoraFotosService.estado(),
    ]);
    return {
      ...negocio,
      ia,
      delProducto,
      guardado: !!producto.catalogo,
      descripcion: producto.catalogo?.descripcion ?? "",
      medidas: (producto.catalogo?.medidas ?? { nombres: [], filas: [] }) as unknown as Medidas,
      diseno: producto.catalogo?.diseno ?? {},
      fotos: guardadas,
    };
  },

  /** Todos los productos de una categoría. Solo lee: si un producto ya tiene su catálogo, usa las fotos elegidas ahí. */
  async verCategoria(categoria: string) {
    const [productos, negocio] = await Promise.all([
      prisma.product.findMany({ where: { categoria }, include: conFotos, orderBy: { nombre: "asc" } }),
      delNegocio(),
    ]);
    return {
      ...negocio,
      productos: productos.map((producto) => {
        const { guardadas, delProducto } = fotosDe(producto);
        return { id: producto.id, fotos: guardadas.length > 0 ? guardadas : delProducto };
      }),
    };
  },

  /** La IA del catálogo sirve con cualquier producto. Solo la limitan las fotos que autorizó el super administrador. */
  async exigirProducto(productId: string) {
    if (!(await prisma.product.findUnique({ where: { id: productId }, select: { id: true } }))) throw falla("Producto no encontrado", 404);
  },

  /** `fotos` lleva su color y direcciones que ya son de este producto, o "nueva:0" para la primera que llega en este envío. */
  async guardar(productId: string, cuerpo: string, nuevas: Buffer[], user: AuthPayload) {
    let datos: any;
    try { datos = JSON.parse(cuerpo); } catch { throw falla("No se pudieron leer los datos del catálogo."); }
    const medidas = leerMedidas(datos?.medidas);
    const descripcion = texto(datos?.descripcion, 200);
    const pedidas = lista(datos?.fotos).map(leerFoto);
    if (pedidas.length === 0) throw falla("Agrega al menos una foto.");
    if (pedidas.length > MAXIMO_FOTOS) throw falla(`El catálogo lleva hasta ${MAXIMO_FOTOS} fotos.`);

    const { producto, publicadas, disponibles, guardadas } = await buscar(productId);
    const permitidas = new Set([...disponibles, ...guardadas.map((f) => f.direccion)]);
    const esNueva = (foto: string) => /^nueva:\d{1,2}$/.test(foto) && !!nuevas[Number(foto.slice(6))];
    if (!pedidas.every(({ direccion }) => permitidas.has(direccion) || esNueva(direccion))) throw falla("Una de las fotos no es de este producto.");

    const escritas: string[] = [];
    try {
      const fotos: FotoDeColor[] = [];
      for (const foto of pedidas) {
        if (!esNueva(foto.direccion)) { fotos.push(foto); continue; }
        const direccion = await guardarFoto(nuevas[Number(foto.direccion.slice(6))]);
        escritas.push(direccion);
        fotos.push({ direccion, color: foto.color });
      }
      const cambios = { descripcion, medidas: medidas as any, diseno: leerDiseno(datos?.diseno), fotos: fotos as any, hechoPor: user.username };
      await prisma.$transaction([
        prisma.catalogo.upsert({ where: { productId }, create: { productId, ...cambios }, update: cambios }),
        prisma.auditLog.create({
          data: {
            usuario: user.username, accion: "Guardó un catálogo", entidad: `Producto ${producto.nombre}`,
            detalles: `Catálogo de ${producto.nombre} (${producto.codigoBase})`, tipo: "catalogo",
          },
        }),
      ]);
      // Las que ya no usa nadie se borran. Las publicadas en Sandav y las que subió Bodega se conservan.
      const enUso = new Set([...fotos.map((f) => f.direccion), ...disponibles, ...producto.fotos.flatMap((f) => [f.original, f.mejorada]), ...publicadas.flatMap((f) => (f.original ? [f.original] : []))]);
      await borrarFotos(guardadas.map((f) => f.direccion).filter((f) => f.startsWith(RUTA_FOTOS) && !enUso.has(f)));
    } catch (e) {
      await borrarFotos(escritas);
      throw e;
    }
    return this.ver(productId);
  },
};
