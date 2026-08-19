import { prisma } from "../config/database";

export const bankAccountService = {
  list() {
    return prisma.bankAccount.findMany({
      include: {
        movements: { orderBy: { fecha: "desc" }, take: 10 },
      },
      orderBy: { createdAt: "desc" },
    });
  },

  async create(data: {
    name: string;
    banco?: string;
    type: string;
    lastDigits?: string;
    balance: number;
  }) {
    const account = await prisma.bankAccount.create({
      data: {
        name: data.name,
        banco: data.banco || "Efectivo",
        type: data.type,
        lastDigits: data.lastDigits || "",
        balance: Number(data.balance) || 0,
        lastMove: "Apertura de cuenta",
      },
    });

    if (Number(data.balance) > 0) {
      await prisma.bankMovement.create({
        data: {
          bankAccountId: account.id,
          tipo: "INGRESO",
          monto: Number(data.balance),
          concepto: "Saldo inicial de apertura",
          referencia: "APERTURA",
          saldoAnterior: 0,
          saldoNuevo: Number(data.balance),
        },
      });
    }

    return account;
  },
};
