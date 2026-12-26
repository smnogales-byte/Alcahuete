import { prisma } from "../config/database";

export interface SaleItemInput {
  sku: string;
  nombre: string;
  variante: string;
  precio: number;
  cantidad: number;
}

export interface CreateSaleInput {
  clientId: string;
  total: number;
  iva: number;
  metodo: string;
  items: SaleItemInput[];
  bodegaId?: string;
  vendedorId?: string;
  vendedorNombre?: string;
}

/** Añade a cada venta el nombre de quien la hizo. */
async function conVendedor<T extends { vendedorId: string | null }>(ventas: T[]) {
  const usuarios = await prisma.user.findMany({ select: { id: true, nombre: true } });
  const nombres = new Map(usuarios.map((u) => [u.id, u.nombre]));
  return ventas.map((v) => ({ ...v, vendedor: (v.vendedorId && nombres.get(v.vendedorId)) || null }));
}

export const saleService = {
  async list() {
    return conVendedor(await prisma.sale.findMany({
      include: {
        client: true,
        items: true,
        payments: true,
        bodega: { select: { id: true, nombre: true } },
      },
      orderBy: { fecha: "desc" },
    }));
  },

  async listByVendedor(vendedorId: string) {
    return conVendedor(await prisma.sale.findMany({
      where: { vendedorId },
      include: {
        client: true,
        items: true,
        payments: true,
        bodega: { select: { id: true, nombre: true } },
      },
      orderBy: { fecha: "desc" },
    }));
  },

  async create(data: CreateSaleInput) {
    return prisma.$transaction(async (tx) => {
      const itemsConCosto: {
        sku: string;
        nombre: string;
        variante: string;
        precio: number;
        cantidad: number;
        costoHistorico: number;
      }[] = [];

      for (const item of data.items) {
        const variante = await tx.variant.findFirst({
          where: { sku: item.sku },
        });
        itemsConCosto.push({
          sku: item.sku,
          nombre: item.nombre,
          variante: item.variante,
          precio: item.precio,
          cantidad: item.cantidad,
          costoHistorico: variante?.costo || 0,
        });
      }

      const sale = await tx.sale.create({
        data: {
          facturaNo: `FAC-${Date.now()}`,
          clientId: data.clientId,
          total: data.total,
          iva: data.iva,
          metodo: data.metodo,
          estado: data.metodo === "credit" ? "PENDIENTE" : "PAGADO",
          bodegaId: data.bodegaId || null,
          vendedorId: data.vendedorId || null,
          items: { create: itemsConCosto },
        },
      });

      for (const item of data.items) {
        // Una variante sin reparto por bodega lleva su stock en la propia variante.
        const repartida = await tx.bodegaStock.count({ where: { variant: { sku: item.sku } } }) > 0;
        if (data.bodegaId && repartida) {
          const variant = await tx.variant.findFirst({
            where: { sku: item.sku },
          });
          if (variant) {
            await tx.bodegaStock.upsert({
              where: {
                bodegaId_variantId: {
                  bodegaId: data.bodegaId,
                  variantId: variant.id,
                },
              },
              update: { stock: { decrement: item.cantidad } },
              create: {
                bodegaId: data.bodegaId,
                variantId: variant.id,
                stock: 0,
              },
            });
            const totalBodegaStock = await tx.bodegaStock.aggregate({
              where: { variantId: variant.id },
              _sum: { stock: true },
            });
            await tx.variant.update({
              where: { id: variant.id },
              data: { stock: totalBodegaStock._sum.stock || 0 },
            });
          }
        } else {
          await tx.variant.updateMany({
            where: { sku: item.sku },
            data: { stock: { decrement: item.cantidad } },
          });
        }
      }

      if (data.metodo !== "credit") {
        const tipoCuenta = data.metodo === "cash" ? "Efectivo" : "Corriente";
        const cuentaDestino = await tx.bankAccount.findFirst({
          where: { type: { contains: tipoCuenta, mode: "insensitive" } },
        });

        if (cuentaDestino) {
          const saldoAnterior = cuentaDestino.balance;
          const saldoNuevo = saldoAnterior + data.total;

          await tx.bankAccount.update({
            where: { id: cuentaDestino.id },
            data: {
              balance: saldoNuevo,
              lastMove: `Venta ${sale.facturaNo}: +$${data.total}`,
            },
          });

          await tx.bankMovement.create({
            data: {
              bankAccountId: cuentaDestino.id,
              tipo: "INGRESO",
              monto: data.total,
              concepto: `Venta ${sale.facturaNo}`,
              referencia: sale.facturaNo,
              saldoAnterior,
              saldoNuevo,
            },
          });
        }
      }

      await tx.auditLog.create({
        data: {
          usuario: data.vendedorNombre || "Vendedor",
          accion: "Venta Generada",
          entidad: `Factura ${sale.facturaNo}`,
          detalles: `Venta $${data.total} (${data.metodo}) → ${
            data.metodo !== "credit" ? "Depositado en banco" : "Crédito pendiente"
          }`,
          tipo: "venta",
        },
      });

      return sale;
    });
  },
};
