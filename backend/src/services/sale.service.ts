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
}

export const saleService = {
  list() {
    return prisma.sale.findMany({
      include: { client: true, items: true, payments: true },
      orderBy: { fecha: "desc" },
    });
  },

  /**
   * Registra la venta de forma atómica:
   * 1. Captura el costo real de cada variante (costo histórico)
   * 2. Crea la factura con sus items
   * 3. Descuenta stock
   * 4. Si está pagada, deposita en cuenta bancaria + movimiento
   * 5. Registra log de auditoría
   */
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
          items: { create: itemsConCosto },
        },
      });

      for (const item of data.items) {
        await tx.variant.updateMany({
          where: { sku: item.sku },
          data: { stock: { decrement: item.cantidad } },
        });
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
          usuario: "Vendedor Web",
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
