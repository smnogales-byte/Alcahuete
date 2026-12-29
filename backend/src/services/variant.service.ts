import { prisma } from "../config/database";
import { codigoFabricaService } from "./codigoFabrica.service";

export const variantService = {
  async create(data: {
    sku: string;
    color?: string;
    talla?: string;
    tamano?: string;
    imagenUrl?: string;
    attributes?: Record<string, unknown>;
    costo: number;
    margen: number;
    precioVenta: number;
    stock: number;
    stockMinimo: number;
    productId: string;
    bodegaId?: string;
    codigoFabrica?: string;
  }) {
    const codigo = data.codigoFabrica?.trim() ? await codigoFabricaService.exigirLibre(data.codigoFabrica) : null;
    return prisma.variant.create({
      data: {
        sku: data.sku,
        color: data.color || null,
        talla: data.talla || null,
        tamano: data.tamano || null,
        imagenUrl: data.imagenUrl || null,
        ...(data.attributes ? { attributes: data.attributes as any } : {}),
        costo: data.costo,
        margen: data.margen,
        precioVenta: data.precioVenta,
        stock: data.stock,
        stockMinimo: data.stockMinimo,
        productId: data.productId,
        ...(data.bodegaId ? {
          bodegaStocks: {
            create: {
              bodegaId: data.bodegaId,
              stock: data.stock,
            },
          },
        } : {}),
        ...(codigo ? { codigosFabrica: { create: { codigo } } } : {}),
      },
      include: { bodegaStocks: true, codigosFabrica: { select: { codigo: true } } },
    });
  },

  async update(data: {
    id: string;
    stockIncrement?: number;
    costo?: number;
    imagenUrl?: string;
    margen?: number;
    precioVenta?: number;
    stockMinimo?: number;
    bodegaId?: string;
    attributes?: Record<string, unknown>;
    color?: string;
    talla?: string;
    tamano?: string;
  }) {
    const updatePayload: Record<string, unknown> = {};

    if (data.stockIncrement !== undefined) {
      if (data.bodegaId) {
        await prisma.bodegaStock.upsert({
          where: {
            bodegaId_variantId: {
              bodegaId: data.bodegaId,
              variantId: data.id,
            },
          },
          update: { stock: { increment: data.stockIncrement } },
          create: {
            bodegaId: data.bodegaId,
            variantId: data.id,
            stock: data.stockIncrement,
          },
        });
        const variant = await prisma.variant.findUnique({ where: { id: data.id } });
        const totalBodegaStock = await prisma.bodegaStock.aggregate({
          where: { variantId: data.id },
          _sum: { stock: true },
        });
        updatePayload.stock = totalBodegaStock._sum.stock || 0;
      } else {
        updatePayload.stock = { increment: data.stockIncrement };
      }
    }
    if (data.costo !== undefined) updatePayload.costo = data.costo;
    if (data.imagenUrl !== undefined) updatePayload.imagenUrl = data.imagenUrl;
    if (data.margen !== undefined) updatePayload.margen = data.margen;
    if (data.precioVenta !== undefined) updatePayload.precioVenta = data.precioVenta;
    if (data.stockMinimo !== undefined) updatePayload.stockMinimo = data.stockMinimo;
    if (data.attributes !== undefined) updatePayload.attributes = data.attributes;
    if (data.color !== undefined) updatePayload.color = data.color || null;
    if (data.talla !== undefined) updatePayload.talla = data.talla || null;
    if (data.tamano !== undefined) updatePayload.tamano = data.tamano || null;

    return prisma.variant.update({
      where: { id: data.id },
      data: updatePayload,
      include: { bodegaStocks: true },
    });
  },

  remove(id: string) {
    return prisma.variant.delete({ where: { id } });
  },
};
