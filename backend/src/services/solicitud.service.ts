import { prisma } from "../config/database";
import { productService } from "./product.service";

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

  async updateEstado(id: string, estado: string) {
    const solicitud = await prisma.solicitud.findUnique({ where: { id } });

    if (solicitud && solicitud.estado !== "pendiente") {
      throw Object.assign(new Error("La solicitud ya fue procesada anteriormente."), {
        status: 400,
      });
    }

    if (estado === "aprobada" && solicitud?.valorAfectado) {
      const payload = JSON.parse(solicitud.valorAfectado);

      if (solicitud.tipo === "CREACION_PRODUCTO_MASIVA") {
        await productService.createBulk(payload);
      }

      if (solicitud.tipo === "CREACION_PRODUCTO" && payload.productId) {
        // Product + variants already created in Step 2. Approval is informational.
      }

      if (solicitud.tipo === "DELETE_PRODUCT" && payload.productId) {
        await prisma.bodegaStock.deleteMany({ where: { variant: { productId: payload.productId } } });
        await prisma.variant.deleteMany({ where: { productId: payload.productId } });
        await prisma.product.delete({ where: { id: payload.productId } });
      }

      if (solicitud.tipo === "DELETE_VARIANT" && payload.variantId) {
        await prisma.bodegaStock.deleteMany({ where: { variantId: payload.variantId } });
        await prisma.variant.delete({ where: { id: payload.variantId } });
      }

      if (solicitud.tipo === "CODIGO_BASE_CHANGE" && payload.productId && payload.nuevoCodigo) {
        await prisma.product.update({
          where: { id: payload.productId },
          data: { codigoBase: payload.nuevoCodigo },
        });
      }

      if (
        solicitud.tipo === "STOCK_UPDATE" ||
        solicitud.tipo === "MODIFICACION_VARIANTE" ||
        solicitud.tipo === "Ajuste Sistémico (Inventario)" ||
        payload.variantId
      ) {
        if (payload.variantId) {
          if (payload.bodegaId) {
            await prisma.bodegaStock.upsert({
              where: {
                bodegaId_variantId: {
                  bodegaId: payload.bodegaId,
                  variantId: payload.variantId,
                },
              },
              update: {
                ...(payload.stockDiff !== undefined ? { stock: { increment: payload.stockDiff } } : {}),
                ...(payload.stockIncrement !== undefined ? { stock: { increment: payload.stockIncrement } } : {}),
              },
              create: {
                bodegaId: payload.bodegaId,
                variantId: payload.variantId,
                stock: payload.stockDiff || payload.stockIncrement || 0,
              },
            });
            const totalBodegaStock = await prisma.bodegaStock.aggregate({
              where: { variantId: payload.variantId },
              _sum: { stock: true },
            });
            const updateData: Record<string, unknown> = { stock: totalBodegaStock._sum.stock || 0 };
            if (payload.nuevoCosto !== undefined) updateData.costo = payload.nuevoCosto;
            if (payload.costo !== undefined) updateData.costo = payload.costo;
            if (payload.precioVenta !== undefined) updateData.precioVenta = payload.precioVenta;
            if (payload.imagenUrl !== undefined) updateData.imagenUrl = payload.imagenUrl;
            await prisma.variant.update({
              where: { id: payload.variantId },
              data: updateData,
            });
          } else {
            const updateData: Record<string, unknown> = {};
            if (payload.stockDiff !== undefined) updateData.stock = { increment: payload.stockDiff };
            if (payload.stockIncrement !== undefined) updateData.stock = { increment: payload.stockIncrement };
            if (payload.nuevoCosto !== undefined) updateData.costo = payload.nuevoCosto;
            if (payload.costo !== undefined) updateData.costo = payload.costo;
            if (payload.precioVenta !== undefined) updateData.precioVenta = payload.precioVenta;
            if (payload.imagenUrl !== undefined) updateData.imagenUrl = payload.imagenUrl;

            await prisma.variant.update({
              where: { id: payload.variantId },
              data: updateData,
            });
          }
        }
      }

      if (solicitud.tipo === "gasto_operativo") {
        await prisma.$transaction(async (tx) => {
          const expense = await tx.expense.create({
            data: {
              amount: payload.amount,
              details: payload.details,
              area: payload.area || "General",
              category: payload.category || "Variable",
              estado: "EJECUTADO",
              bankAccountId: payload.bankAccountId || null,
              date: payload.date ? new Date(payload.date) : new Date(),
            },
          });

          if (payload.area) {
            const budget = await tx.budget.findFirst({
              where: { area: payload.area, archived: false },
            });
            if (budget) {
              await tx.budget.update({
                where: { id: budget.id },
                data: { spent: { increment: payload.amount } },
              });
              await tx.expense.update({
                where: { id: expense.id },
                data: { budgetId: budget.id },
              });
            }
          }

          if (payload.bankAccountId) {
            const bank = await tx.bankAccount.findUnique({ where: { id: payload.bankAccountId } });
            if (bank) {
              await tx.bankAccount.update({
                where: { id: payload.bankAccountId },
                data: {
                  balance: { decrement: payload.amount },
                  lastMove: `Gasto aprobado: ${payload.details}`,
                },
              });
              await tx.bankMovement.create({
                data: {
                  bankAccountId: payload.bankAccountId,
                  tipo: "EGRESO",
                  monto: payload.amount,
                  concepto: `Gasto: ${payload.details} (${payload.area || "General"})`,
                  referencia: expense.id,
                  saldoAnterior: bank.balance,
                  saldoNuevo: bank.balance - payload.amount,
                },
              });
            }
          }
        });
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

      if (solicitud.tipo === "cuenta_por_pagar") {
        const proximaFecha = new Date();
        proximaFecha.setMonth(proximaFecha.getMonth() + 1);

        await prisma.accountsPayable.create({
          data: {
            proveedor: payload.proveedor,
            facturaNo: payload.facturaNo,
            monto: payload.monto,
            montoTotal: payload.montoTotal,
            cuotaMensual: payload.cuotaMensualCalculada || payload.cuotaMensual,
            meses: payload.meses,
            tasaInteres: payload.tasaInteres,
            saldoPendiente: payload.montoTotal,
            proximaFechaPago: proximaFecha,
            fechaVence: new Date(payload.fechaVence),
            area: payload.area || "Administración",
            descripcion: payload.descripcion,
            estado: "AUTORIZADA",
            autorizadoPor: solicitud.usuario,
            fechaAprobacion: new Date(),
          },
        });
      }
    }

    if (estado === "rechazada" && solicitud?.valorAfectado) {
      const payload = JSON.parse(solicitud.valorAfectado);

      if (solicitud.tipo === "CREACION_PRODUCTO" && payload.productId) {
        await prisma.bodegaStock.deleteMany({ where: { variant: { productId: payload.productId } } });
        await prisma.variant.deleteMany({ where: { productId: payload.productId } });
        await prisma.productAttribute.deleteMany({ where: { productId: payload.productId } });
        await prisma.product.delete({ where: { id: payload.productId } });
      }
    }

    return prisma.solicitud.update({
      where: { id },
      data: { estado },
    });
  },
};
