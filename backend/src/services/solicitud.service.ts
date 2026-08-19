import { prisma } from "../config/database";

export const solicitudService = {
  list() {
    return prisma.solicitud.findMany({ orderBy: { fecha: "desc" } });
  },

  create(data: {
    tipo: string;
    usuario: string;
    detalles: string;
    valorAfectado?: string;
  }) {
    return prisma.solicitud.create({
      data: {
        tipo: data.tipo,
        usuario: data.usuario,
        estado: "pendiente",
        detalles: data.detalles,
        valorAfectado: data.valorAfectado,
      },
    });
  },

  /**
   * Aprueba/rechaza una solicitud.
   * No permite reprocesar solicitudes ya resueltas.
   * Si es aprobada con valorAfectado, ejecuta las automatizaciones:
   *  - STOCK_UPDATE / payload con variantId → ajuste de stock y costo
   *  - NOTA_CREDITO → nota de crédito + devolución bancaria + anulación
   */
  async updateEstado(id: string, estado: string) {
    const solicitud = await prisma.solicitud.findUnique({ where: { id } });

    if (solicitud && solicitud.estado !== "pendiente") {
      throw Object.assign(new Error("La solicitud ya fue procesada anteriormente."), {
        status: 400,
      });
    }

    if (estado === "aprobada" && solicitud?.valorAfectado) {
      try {
        const payload = JSON.parse(solicitud.valorAfectado);

        if (solicitud.tipo === "STOCK_UPDATE" || payload.variantId) {
          if (payload.variantId) {
            const updateData: Record<string, unknown> = {};
            if (payload.stockDiff !== undefined)
              updateData.stock = { increment: payload.stockDiff };
            if (payload.nuevoCosto !== undefined)
              updateData.costo = payload.nuevoCosto;

            await prisma.variant.update({
              where: { id: payload.variantId },
              data: updateData,
            });
          }
        }

        if (solicitud.tipo === "NOTA_CREDITO") {
          await prisma.$transaction(async (tx) => {
            const creditNote = await tx.creditNote.create({
              data: {
                notaNo: `NC-${Date.now()}`,
                saleId: payload.saleId,
                monto: payload.monto,
                motivo: payload.motivo,
                estado: "EMITIDA",
              },
            });

            const sale = await tx.sale.findUnique({
              where: { id: payload.saleId },
            });

            if (sale) {
              if (sale.estado === "PAGADO") {
                const tipoCuenta = sale.metodo.toLowerCase().includes("efectivo")
                  ? "Efectivo"
                  : "Corriente";
                const cuentaOrigen = await tx.bankAccount.findFirst({
                  where: { type: { contains: tipoCuenta, mode: "insensitive" } },
                });

                if (cuentaOrigen) {
                  const saldoAnterior = cuentaOrigen.balance;
                  const saldoNuevo = saldoAnterior - payload.monto;

                  await tx.bankAccount.update({
                    where: { id: cuentaOrigen.id },
                    data: {
                      balance: saldoNuevo,
                      lastMove: `Nota de Crédito ${creditNote.notaNo}: -$${payload.monto}`,
                    },
                  });

                  await tx.bankMovement.create({
                    data: {
                      bankAccountId: cuentaOrigen.id,
                      tipo: "EGRESO",
                      monto: payload.monto,
                      concepto: `Devolución NC ${creditNote.notaNo} (Fac: ${sale.facturaNo})`,
                      referencia: sale.facturaNo,
                      saldoAnterior,
                      saldoNuevo,
                    },
                  });
                }
              }

              if (payload.monto >= sale.total) {
                await tx.sale.update({
                  where: { id: sale.id },
                  data: { estado: "ANULADO" },
                });
              }
            }
          });
        }
      } catch (e) {
        console.error("Error al procesar aprobación automatizada:", e);
      }
    }

    return prisma.solicitud.update({
      where: { id },
      data: { estado },
    });
  },
};
