import { prisma } from "../config/database";

export interface CreateExpenseInput {
  amount: number;
  details: string;
  area?: string;
  category?: string;
  bankAccountId?: string | null;
  date?: string;
  estado?: string;
}

export const financeService = {
  /** Métricas financieras completas + datos de soporte. */
  async summary() {
    const [budgets, expenses, bankAccounts, debts, sales, accountsPayable] =
      await Promise.all([
        prisma.budget.findMany({
          include: { expenses: true },
          orderBy: { area: "asc" },
        }),
        prisma.expense.findMany({
          include: { bankAccount: true },
          orderBy: { date: "desc" },
          take: 50,
        }),
        prisma.bankAccount.findMany({
          include: {
            movements: { orderBy: { fecha: "desc" }, take: 5 },
          },
          orderBy: { balance: "desc" },
        }),
        prisma.debt.findMany({ orderBy: { dueDate: "asc" } }),
        prisma.sale.findMany({
          include: { items: true, client: true, payments: true },
          orderBy: { fecha: "desc" },
        }),
        prisma.accountsPayable.findMany({ orderBy: { fechaVence: "asc" } }),
      ]);

    const salesPagadas = sales.filter((s) => s.estado === "PAGADO");
    const salesPendientes = sales.filter((s) => s.estado === "PENDIENTE");

    const ingresosCobrados = salesPagadas.reduce(
      (acc, s) => acc + s.total,
      0
    );
    const porCobrar = salesPendientes.reduce((acc, s) => acc + s.total, 0);
    const porPagar = accountsPayable.reduce(
      (acc, p) => (p.estado === "PENDIENTE" ? acc + p.monto : acc),
      0
    );

    const costoVentas = salesPagadas.reduce((acc, s) => {
      const costItems = s.items.reduce(
        (sum, item) => sum + item.costoHistorico * item.cantidad,
        0
      );
      return acc + costItems;
    }, 0);

    const totalEgresos = expenses.reduce((acc, exp) => acc + exp.amount, 0);
    const utilidadBruta = ingresosCobrados - costoVentas;
    const cuotasBancarias = debts.reduce(
      (acc, d) => acc + d.nextPayment,
      0
    );
    const utilidadNeta = utilidadBruta - totalEgresos - cuotasBancarias;

    return {
      metrics: {
        ingresosCobrados,
        costoVentas,
        utilidadBruta,
        totalEgresos,
        cuotasBancarias,
        porCobrar,
        porPagar,
        utilidadNeta,
      },
      budgets,
      expenses,
      bankAccounts,
      debts,
      salesCount: sales.length,
      incomes: salesPagadas,
      accountsReceivable: salesPendientes,
      accountsPayable,
    };
  },

  /**
   * Registra un gasto. Si viene PENDIENTE_APROBACION se desvía a la
   * bandeja de solicitudes para que el administrador decida.
   */
  async createExpense(data: CreateExpenseInput) {
    const numAmount = Number(data.amount);
    const bankId = data.bankAccountId ? String(data.bankAccountId) : null;

    const budget = await prisma.budget.findFirst({
      where: { area: data.area || "General" },
    });

    if (data.estado === "PENDIENTE_APROBACION") {
      const expenseDate =
        data.date || new Date().toISOString().split("T")[0];
      return prisma.solicitud.create({
        data: {
          tipo: "gasto_operativo",
          usuario: "Contabilidad",
          detalles: `Solicitud de Gasto: ${data.details} por $${numAmount.toLocaleString()} para el área ${
            data.area || "General"
          }`,
          valorAfectado: JSON.stringify({
            amount: numAmount,
            details: data.details,
            area: data.area,
            category: data.category,
            bankAccountId: bankId,
            date: expenseDate,
            estado: "EJECUTADO",
          }),
          estado: "pendiente",
        },
      });
    }

    return prisma.$transaction(async (tx) => {
      const expense = await tx.expense.create({
        data: {
          amount: numAmount,
          details: data.details,
          area: data.area || "General",
          category: data.category || "Variable",
          estado: data.estado || "EJECUTADO",
          bankAccountId: bankId,
          budgetId: budget?.id || null,
          date: data.date ? new Date(data.date) : new Date(),
        },
      });

      if (budget) {
        await tx.budget.update({
          where: { id: budget.id },
          data: { spent: { increment: numAmount } },
        });
      }

      if (bankId) {
        const cuenta = await tx.bankAccount.findUnique({
          where: { id: bankId },
        });
        if (cuenta) {
          const saldoAnterior = cuenta.balance;
          const saldoNuevo = saldoAnterior - numAmount;

          await tx.bankAccount.update({
            where: { id: bankId },
            data: {
              balance: saldoNuevo,
              lastMove: `Gasto: ${data.details.slice(0, 30)}...`,
            },
          });

          await tx.bankMovement.create({
            data: {
              bankAccountId: bankId,
              tipo: "EGRESO",
              monto: numAmount,
              concepto: `Gasto: ${data.details.slice(0, 50)}`,
              referencia: expense.id,
              saldoAnterior,
              saldoNuevo,
            },
          });
        }
      }

      return expense;
    });
  },

  /** Acciones de gestión financiera (presupuestos, deudas, cuentas por pagar). */
  async manage(action: string, payload: Record<string, any>) {
    switch (action) {
      case "CREATE_BUDGET":
        return prisma.budget.create({
          data: {
            area: payload.area,
            mes: payload.mes || "",
            limit: Number(payload.limit),
            spent: 0,
            startDate: payload.startDate
              ? new Date(payload.startDate)
              : new Date(),
            endDate: payload.endDate ? new Date(payload.endDate) : new Date(),
          },
        });

      case "CREATE_DEBT":
        return prisma.debt.create({
          data: {
            name: payload.name,
            type: payload.type || "Préstamo",
            entidad: payload.entidad || "Banco",
            total: payload.total,
            paid: 0,
            nextPayment: payload.nextPayment,
            dueDate: new Date(payload.dueDate),
          },
        });

      case "CREATE_PAYABLE":
        return prisma.accountsPayable.create({
          data: {
            proveedor: payload.proveedor,
            facturaNo: payload.facturaNo,
            monto: payload.monto,
            fechaVence: new Date(payload.fechaVence),
            area: payload.area || "Administración",
            estado: "PENDIENTE",
          },
        });

      case "UPDATE_PAYABLE_STATUS":
        return prisma.accountsPayable.update({
          where: { id: payload.id },
          data: { estado: payload.estado },
        });

      default:
        throw new Error("Acción no reconocida");
    }
  },
};
