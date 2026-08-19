import { prisma } from "../config/database";

export interface PaymentInput {
  saleId: string;
  monto: number;
  metodo: string;
  registradoPor: string;
  isApproved: boolean;
  comprobanteUrl?: string | null;
}

export const paymentService = {
  /**
   * Flujo PENDIENTE: el vendedor registra el pago pero queda
   * en bandeja de aprobación para Contabilidad/Administrador.
   */
  async requestApproval(data: PaymentInput) {
    return prisma.solicitud.create({
      data: {
        tipo: "pago_venta",
        usuario: data.registradoPor || "Vendedor",
        detalles: `Abono/Pago Factura ${data.saleId} por $${data.monto.toLocaleString()} vía ${data.metodo}`,
        valorAfectado: JSON.stringify({
          saleId: data.saleId,
          monto: data.monto,
          metodo: data.metodo,
          registradoPor: data.registradoPor,
          comprobanteUrl: data.comprobanteUrl,
        }),
        estado: "pendiente",
      },
    });
  },

  /**
   * Flujo APROBADO: registra el pago, deposita en el banco y
   * marca la factura PAGADO si ya cubre el total.
   */
  async execute(data: PaymentInput) {
    return prisma.$transaction(async (tx) => {
      const payment = await tx.salePayment.create({
        data: {
          saleId: data.saleId,
          monto: data.monto,
          metodo: data.metodo,
          registradoPor: data.registradoPor || "Contabilidad Admin",
          comprobanteUrl: data.comprobanteUrl,
        },
      });

      const sale = await tx.sale.findUnique({
        where: { id: data.saleId },
        include: { payments: true },
      });

      if (sale) {
        const totalPaid = sale.payments.reduce(
          (sum: number, p: { monto: number }) => sum + p.monto,
          0
        );

        const tipoCuenta = data.metodo.toLowerCase().includes("efectivo")
          ? "Efectivo"
          : "Corriente";
        const cuentaDestino = await tx.bankAccount.findFirst({
          where: { type: { contains: tipoCuenta, mode: "insensitive" } },
        });

        if (cuentaDestino) {
          const saldoAnterior = cuentaDestino.balance;
          const saldoNuevo = saldoAnterior + data.monto;

          await tx.bankAccount.update({
            where: { id: cuentaDestino.id },
            data: {
              balance: saldoNuevo,
              lastMove: `Abono Factura ${sale.facturaNo}: +$${data.monto}`,
            },
          });

          await tx.bankMovement.create({
            data: {
              bankAccountId: cuentaDestino.id,
              tipo: "INGRESO",
              monto: data.monto,
              concepto: `Abono Cliente: ${sale.facturaNo}`,
              referencia: sale.facturaNo,
              saldoAnterior,
              saldoNuevo,
            },
          });
        }

        if (totalPaid >= sale.total && sale.estado !== "PAGADO") {
          await tx.sale.update({
            where: { id: data.saleId },
            data: { estado: "PAGADO" },
          });
        }
      }

      return payment;
    });
  },
};
