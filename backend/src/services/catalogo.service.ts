import { prisma } from "../config/database";
import { negocioActual } from "../config/contexto";
import { AuthPayload } from "../middleware/auth";
import { mejoraFotosService } from "./mejoraFotos.service";
import { negocioService } from "./negocio.service";
import { borrarFotos, guardarFoto, RUTA_FOTOS } from "./publicacion.service";

/** Medidas en centímetros, una fila por talla. null: no se midió. */
interface Medidas { nombres: string[]; filas: { talla: string; valores: (number | null)[] }[] }

const MAXIMO_FOTOS = 8;
const falla = (mensaje: string, status = 400) => Object.assign(new Error(mensaje), { status });
const texto = (valor: unknown, largo: number) => (typeof valor === "string" ? valor.trim().slice(0, largo) : "");
const lista = (valor: unknown): any[] => (Array.isArray(valor) ? valor : []);

/** Las fotos de una variante pueden venir como una dirección o como una lista escrita en texto. */
function fotosDeVariante(imagenUrl: string | null): string[] {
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

/** Los nombres los define la pantalla (DisenoCatalogo.ts); si uno ya no existe, ella usa el inicial. */
const leerDiseno = (valor: any) => Object.fromEntries(
  ["estilo", "fondo", "trama"].map((clave) => [clave, valor?.[clave]]).filter(([, nombre]) => /^[a-z]{1,20}$/.test(String(nombre ?? "")))
);

const buscar = async (productId: string) => {
  const producto = await prisma.product.findUnique({
    where: { id: productId },
    include: { catalogo: true, publicacion: true, variants: { select: { imagenUrl: true } } },
  });
  if (!producto) throw falla("Producto no encontrado", 404);
  const publicadas = lista(producto.publicacion?.fotos) as { direccion: string; original?: string }[];
  const deVariantes = producto.variants.flatMap((v) => fotosDeVariante(v.imagenUrl));
  // Primero las que publicó el administrador: pueden estar mejoradas con IA.
  const disponibles = [...new Set([...publicadas.map((f) => f.direccion), ...deVariantes])];
  return { producto, publicadas, disponibles, guardadas: lista(producto.catalogo?.fotos) as string[] };
};

export const catalogoService = {
  async ver(productId: string) {
    const [{ producto, disponibles, guardadas }, negocio, ajustes, ia] = await Promise.all([
      buscar(productId),
      negocioService.exigir(negocioActual().negocioId),
      prisma.setting.findMany({ where: { key: { startsWith: "catalogo_" } } }),
      mejoraFotosService.estado(),
    ]);
    return {
      negocio: negocio.nombre,
      datos: Object.fromEntries(ajustes.map((a) => [a.key.replace("catalogo_", ""), a.value.trim()])),
      ia,
      disponibles,
      guardado: !!producto.catalogo,
      descripcion: producto.catalogo?.descripcion ?? "",
      medidas: (producto.catalogo?.medidas ?? { nombres: [], filas: [] }) as unknown as Medidas,
      diseno: producto.catalogo?.diseno ?? {},
      fotos: guardadas,
    };
  },

  /** La IA del catálogo sirve con cualquier producto. Solo la limitan las fotos que autorizó el super administrador. */
  async exigirProducto(productId: string) {
    if (!(await prisma.product.findUnique({ where: { id: productId }, select: { id: true } }))) throw falla("Producto no encontrado", 404);
  },

  /** `fotos` lleva direcciones que ya son de este producto, o "nueva:0" para la primera que llega en este envío. */
  async guardar(productId: string, cuerpo: string, nuevas: Buffer[], user: AuthPayload) {
    let datos: any;
    try { datos = JSON.parse(cuerpo); } catch { throw falla("No se pudieron leer los datos del catálogo."); }
    const medidas = leerMedidas(datos?.medidas);
    const descripcion = texto(datos?.descripcion, 200);
    const pedidas = lista(datos?.fotos);
    if (pedidas.length === 0) throw falla("Agrega al menos una foto.");
    if (pedidas.length > MAXIMO_FOTOS) throw falla(`El catálogo lleva hasta ${MAXIMO_FOTOS} fotos.`);

    const { producto, publicadas, disponibles, guardadas } = await buscar(productId);
    const permitidas = new Set([...disponibles, ...guardadas]);
    const esNueva = (foto: unknown) => /^nueva:\d$/.test(String(foto)) && !!nuevas[Number(String(foto).slice(6))];
    if (!pedidas.every((foto) => permitidas.has(foto) || esNueva(foto))) throw falla("Una de las fotos no es de este producto.");

    const escritas: string[] = [];
    try {
      const fotos: string[] = [];
      for (const foto of pedidas) {
        if (!esNueva(foto)) { fotos.push(foto); continue; }
        const direccion = await guardarFoto(nuevas[Number(foto.slice(6))]);
        escritas.push(direccion);
        fotos.push(direccion);
      }
      const cambios = { descripcion, medidas: medidas as any, diseno: leerDiseno(datos?.diseno), fotos, hechoPor: user.username };
      await prisma.$transaction([
        prisma.catalogo.upsert({ where: { productId }, create: { productId, ...cambios }, update: cambios }),
        prisma.auditLog.create({
          data: {
            usuario: user.username, accion: "Guardó un catálogo", entidad: `Producto ${producto.nombre}`,
            detalles: `Catálogo de ${producto.nombre} (${producto.codigoBase})`, tipo: "catalogo",
          },
        }),
      ]);
      // Las que ya no usa nadie se borran. Las publicadas en Sandav se conservan.
      const enUso = new Set([...fotos, ...disponibles, ...publicadas.flatMap((f) => (f.original ? [f.original] : []))]);
      await borrarFotos(guardadas.filter((f) => f.startsWith(RUTA_FOTOS) && !enUso.has(f)));
    } catch (e) {
      await borrarFotos(escritas);
      throw e;
    }
    return this.ver(productId);
  },
};
