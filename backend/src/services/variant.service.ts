import { prisma } from "../config/database";

export const variantService = {
  create(data: {
    sku: string;
    color: string;
    talla: string;
    tamano?: string;
    imagenUrl?: string;
    costo: number;
    margen: number;
    precioVenta: number;
    stock: number;
    stockMinimo: number;
    productId: string;
  }) {
    return prisma.variant.create({ data });
  },

  async update(data: {
    id: string;
    stockIncrement?: number;
    costo?: number;
    imagenUrl?: string;
    margen?: number;
    precioVenta?: number;
    stockMinimo?: number;
  }) {
    const updatePayload: Record<string, unknown> = {};
    if (data.stockIncrement !== undefined) {
      updatePayload.stock = { increment: data.stockIncrement };
    }
    if (data.costo !== undefined) updatePayload.costo = data.costo;
    if (data.imagenUrl !== undefined) updatePayload.imagenUrl = data.imagenUrl;
    if (data.margen !== undefined) updatePayload.margen = data.margen;
    if (data.precioVenta !== undefined) updatePayload.precioVenta = data.precioVenta;
    if (data.stockMinimo !== undefined) updatePayload.stockMinimo = data.stockMinimo;

    return prisma.variant.update({ where: { id: data.id }, data: updatePayload });
  },

  remove(id: string) {
    return prisma.variant.delete({ where: { id } });
  },
};
