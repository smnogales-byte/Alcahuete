import { prisma } from "../config/database";

export interface RegisterDebtPaymentInput {
  debtId: string;
  monto: number;
  metodo: string; // "Transferencia - Nombre Cuenta" o "Efectivo"
  comprobanteUrl?: string;
  registradoPor: string;
  nota?: string;
}

export const debtPaymentsService = {
  async getByDebtId(debtId: string) {
    return prisma.debtPayment.findMany({
      where: { debtId },
      orderBy: { fecha: "desc" },
    });
  },

  async registerPayment(data: RegisterDebtPaymentInput) {
    const debt = await prisma.debt.findUnique({ where: { id: data.debtId } });
    if (!debt) throw new Error("Préstamo no encontrado");

    const saldoPendiente = debt.saldoPendiente > 0 ? debt.saldoPendiente : debt.total - debt.paid;
    if (saldoPendiente <= 0) throw new Error("Este préstamo ya está completamente pagado");
    if (data.monto <= 0) throw new Error("El monto debe ser mayor a 0");
    if (data.monto > saldoPendiente)
      throw new Error(`El monto ($${data.monto}) excede el saldo pendiente ($${saldoPendiente})`);

    const cuotaNumber = debt.cuotasPagadas + 1;

    // Extraer bankAccountId del método si es transferencia
    let bankAccountId: string | null = null;
    if (data.metodo.startsWith("Transferencia - ")) {
      // Buscar la cuenta bancaria por nombre
      const bankName = data.metodo.replace("Transferencia - ", "");
      const bankAccount = await prisma.bankAccount.findFirst({
        where: { name: bankName },
      });
      if (bankAccount) {
        bankAccountId = bankAccount.id;
        // Verificar saldo suficiente
        if (bankAccount.balance < data.monto) {
          throw new Error(`Saldo insuficiente en la cuenta "${bankName}". Saldo disponible: $${bankAccount.balance.toLocaleString()}`);
        }
      }
    }

    const pago = await prisma.debtPayment.create({
      data: {
        debtId: data.debtId,
        monto: data.monto,
        metodo: data.metodo,
        comprobanteUrl: data.comprobanteUrl,
        registradoPor: data.registradoPor,
        cuotaNumber,
        nota: data.nota,
      },
    });

    const nuevoSaldo = saldoPendiente - data.monto;
    const nuevasCuotasPagadas = debt.cuotasPagadas + 1;
    const nuevoPaid = debt.paid + data.monto;

    // Calcular próxima fecha de pago
    const nuevaProximaFecha = new Date();
    nuevaProximaFecha.setMonth(nuevaProximaFecha.getMonth() + 1);

    await prisma.debt.update({
      where: { id: data.debtId },
      data: {
        saldoPendiente: nuevoSaldo,
        cuotasPagadas: nuevasCuotasPagadas,
        paid: nuevoPaid,
        proximaFechaPago: nuevoSaldo > 0 ? nuevaProximaFecha : null,
      },
    });

    // Si es transferencia, descontar de la cuenta bancaria
    if (bankAccountId) {
      const bankAccount = await prisma.bankAccount.findUnique({
        where: { id: bankAccountId },
      });
      if (bankAccount) {
        const saldoAnterior = bankAccount.balance;
        const saldoNuevo = saldoAnterior - data.monto;

        await prisma.bankAccount.update({
          where: { id: bankAccountId },
          data: {
            balance: saldoNuevo,
            lastMove: `Pago préstamo: ${debt.name}`,
          },
        });

        await prisma.bankMovement.create({
          data: {
            bankAccountId,
            tipo: "EGRESO",
            monto: data.monto,
            concepto: `Pago préstamo: ${debt.name} (Cuota #${cuotaNumber})`,
            referencia: pago.id,
            saldoAnterior,
            saldoNuevo,
          },
        });
      }
    }

    return pago;
  },

  async cancelPayment(paymentId: string, usuario: string) {
    const pago = await prisma.debtPayment.findUnique({
      where: { id: paymentId },
      include: { debt: true },
    });

    if (!pago) throw new Error("Pago no encontrado");

    const debt = pago.debt;

    // Revertir el pago
    const nuevoPaid = debt.paid - pago.monto;
    const nuevoSaldo = debt.saldoPendiente + pago.monto;
    const nuevasCuotasPagadas = debt.cuotasPagadas - 1;

    await prisma.debt.update({
      where: { id: debt.id },
      data: {
        paid: Math.max(0, nuevoPaid),
        saldoPendiente: nuevoSaldo,
        cuotasPagadas: Math.max(0, nuevasCuotasPagadas),
        proximaFechaPago: new Date(),
      },
    });

    // Si fue transferencia, devolver el dinero a la cuenta bancaria
    if (pago.metodo.startsWith("Transferencia - ")) {
      const bankName = pago.metodo.replace("Transferencia - ", "");
      const bankAccount = await prisma.bankAccount.findFirst({
        where: { name: bankName },
      });
      if (bankAccount) {
        const saldoAnterior = bankAccount.balance;
        const saldoNuevo = saldoAnterior + pago.monto;

        await prisma.bankAccount.update({
          where: { id: bankAccount.id },
          data: {
            balance: saldoNuevo,
            lastMove: `Reversión pago préstamo: ${debt.name}`,
          },
        });

        await prisma.bankMovement.create({
          data: {
            bankAccountId: bankAccount.id,
            tipo: "INGRESO",
            monto: pago.monto,
            concepto: `Reversión pago préstamo: ${debt.name} (Cuota #${pago.cuotaNumber})`,
            referencia: pago.id,
            saldoAnterior,
            saldoNuevo,
          },
        });
      }
    }

    // Eliminar el pago
    await prisma.debtPayment.delete({ where: { id: paymentId } });

    return {
      message: `Pago de $${pago.monto.toLocaleString()} cancelado exitosamente`,
      pagoCancelado: {
        monto: pago.monto,
        metodo: pago.metodo,
        fecha: pago.fecha,
        cuotaNumber: pago.cuotaNumber,
        registradoPor: pago.registradoPor,
      },
    };
  },

  async getAll() {
    return prisma.debt.findMany({
      include: { pagos: true },
      orderBy: { dueDate: "asc" },
    });
  },
};
