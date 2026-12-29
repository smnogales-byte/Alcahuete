import { prisma } from "../config/database";
import { auditService } from "./audit.service";

/** Un mismo código UPC llega con 12 cifras de unos lectores y con un 0 delante de otros. Se guarda sin ese 0. */
export function normalizarCodigo(codigo: unknown): string {
  const limpio = String(codigo ?? "").trim();
  return /^0\d{12}$/.test(limpio) ? limpio.slice(1) : limpio;
}

const describir = (v: { sku: string; product: { nombre: string } }) => `${v.product.nombre} (${v.sku})`;

export const codigoFabricaService = {
  /** Devuelve el código listo para guardar, o falla con el motivo. Un código que sirve para dos productos vendería el equivocado. */
  async exigirLibre(valor: unknown): Promise<string> {
    const codigo = normalizarCodigo(valor);
    if (!codigo) throw new Error("Escanea o escribe el código");
    if (codigo.length > 100) throw new Error("El código es demasiado largo");
    const usado = await prisma.codigoFabrica.findFirst({
      where: { codigo: { equals: codigo, mode: "insensitive" } },
      include: { variant: { include: { product: true } } },
    });
    const dueno = usado?.variant ?? await prisma.variant.findFirst({
      where: { sku: { equals: codigo, mode: "insensitive" } },
      include: { product: true },
    });
    if (dueno) throw new Error(`El código ${codigo} ya es de ${describir(dueno)}`);
    return codigo;
  },

  async agregar(variantId: string, valor: unknown, usuario: string) {
    const variant = await prisma.variant.findUnique({ where: { id: variantId }, include: { product: true } });
    if (!variant) throw new Error("Producto no encontrado");
    const codigo = await this.exigirLibre(valor);
    await prisma.codigoFabrica.create({ data: { codigo, variantId } });
    await auditService.create({
      usuario, accion: "CÓDIGO DE FÁBRICA", entidad: `Variante ${variant.sku}`, tipo: "inventario",
      detalles: `Se registró el código ${codigo} para ${describir(variant)}`,
    });
    return this.de(variantId);
  },

  async quitar(variantId: string, codigo: string, usuario: string) {
    const { count } = await prisma.codigoFabrica.deleteMany({ where: { variantId, codigo } });
    if (count > 0) {
      await auditService.create({
        usuario, accion: "CÓDIGO DE FÁBRICA", entidad: `Variante ${variantId}`, tipo: "inventario",
        detalles: `Se quitó el código ${codigo}`,
      });
    }
    return this.de(variantId);
  },

  de(variantId: string) {
    return prisma.codigoFabrica.findMany({ where: { variantId }, select: { codigo: true }, orderBy: { createdAt: "asc" } });
  },
};
