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
  async summary(vendedorId?: string) {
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
          where: vendedorId ? { vendedorId } : undefined,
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
      (acc, p) =>
        p.estado !== "PAGADA" ? acc + (p.montoTotal || p.monto) : acc,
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
      where: { area: data.area || "General", archived: false },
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
      case "CREATE_BUDGET": {
        const area = (payload.area || "").trim();
        const limit = Number(payload.limit);
        if (!area) throw new Error("El área es obligatoria.");
        if (isNaN(limit) || limit <= 0) throw new Error("El límite debe ser un número mayor a 0.");
        const existing = await prisma.budget.findFirst({ where: { area, mes: payload.mes || "" } });
        if (existing) throw new Error(`Ya existe un presupuesto para "${area}" en ${payload.mes || "Sin período"}.`);
        return prisma.budget.create({
          data: {
            area,
            mes: payload.mes || "",
            limit,
            spent: 0,
            startDate: payload.startDate ? new Date(payload.startDate) : new Date(),
            endDate: payload.endDate ? new Date(payload.endDate) : new Date(),
          },
        });
      }

      case "DELETE_BUDGET": {
        const budget = await prisma.budget.findUnique({ where: { id: payload.budgetId } });
        if (!budget) throw new Error("Presupuesto no encontrado");
        return prisma.solicitud.create({
          data: {
            tipo: "eliminacion_presupuesto",
            usuario: payload.usuario || "Contabilidad",
            detalles: `Solicitud de eliminación del presupuesto "${budget.area}" (${budget.mes || "Sin período"}) — Límite: $${budget.limit.toLocaleString()}, Gastado: $${budget.spent.toLocaleString()}`,
            valorAfectado: JSON.stringify({ budgetId: budget.id }),
            estado: "pendiente",
          },
        });
      }

      case "CONFIRM_DELETE_BUDGET": {
        const bDel = await prisma.budget.findUnique({ where: { id: payload.budgetId } });
        if (!bDel) throw new Error("Presupuesto no encontrado o ya fue eliminado.");
        await prisma.expense.updateMany({ where: { budgetId: payload.budgetId }, data: { budgetId: null } });
        return prisma.budget.delete({ where: { id: payload.budgetId } });
      }

      case "ARCHIVE_BUDGET": {
        const bArc = await prisma.budget.findUnique({ where: { id: payload.budgetId } });
        if (!bArc) throw new Error("Presupuesto no encontrado.");
        return prisma.budget.update({
          where: { id: payload.budgetId },
          data: { archived: payload.archived ?? true },
        });
      }

      case "CREATE_DEBT": {
        // Calcular intereses si se provee tasa
        const capital = Number(payload.total);
        const meses = Number(payload.meses) || 1;
        const tasaInteres = Number(payload.tasaInteres) || 0;
        const interesTotal = capital * (tasaInteres / 100) * meses;
        const montoTotal = capital + interesTotal;
        const cuotaMensual = payload.nextPayment || (montoTotal / meses);

        return prisma.debt.create({
          data: {
            name: payload.name,
            type: payload.type || "Préstamo",
            entidad: payload.entidad || "Banco",
            total: capital,
            montoTotal,
            cuotaMensual,
            nextPayment: cuotaMensual,
            meses,
            tasaInteres,
            paid: 0,
            saldoPendiente: montoTotal,
            cuotasPagadas: 0,
            dueDate: new Date(payload.dueDate),
            descripcion: payload.descripcion,
          },
        });
      }

      case "CREATE_PAYABLE": {
        // Calcular intereses
        const monto = Number(payload.monto);
        const meses = Number(payload.meses) || 1;
        const tasaInteres = Number(payload.tasaInteres) || 0;
        const interesTotal = monto * (tasaInteres / 100) * meses;
        const montoTotal = monto + interesTotal;
        const cuotaMensual = montoTotal / meses;

        // Crear solicitud de autorización
        return prisma.solicitud.create({
          data: {
            tipo: "cuenta_por_pagar",
            usuario: "Contabilidad",
            detalles: `Nueva Cuenta por Pagar: ${payload.proveedor} - Capital: $${monto.toLocaleString()}, Interés: $${interesTotal.toLocaleString()}, Total: $${montoTotal.toLocaleString()}, Cuota: $${cuotaMensual.toLocaleString()}/mes`,
            valorAfectado: JSON.stringify({
              ...payload,
              montoTotal,
              cuotaMensualCalculada: cuotaMensual,
              interesTotal,
            }),
            estado: "pendiente",
          },
        });
      }

      case "UPDATE_PAYABLE_STATUS":
        return prisma.accountsPayable.update({
          where: { id: payload.id },
          data: { estado: payload.estado },
        });

      case "DELETE_BANK_ACCOUNT": {
        const bank = await prisma.bankAccount.findUnique({ where: { id: payload.bankId } });
        if (!bank) throw new Error("Cuenta bancaria no encontrada");
        return prisma.solicitud.create({
          data: {
            tipo: "eliminacion_banco",
            usuario: payload.usuario || "Contabilidad",
            detalles: `Solicitud de eliminación de la cuenta bancaria "${bank.name}" (${bank.banco || "-"}) — Saldo: $${bank.balance.toLocaleString()}`,
            valorAfectado: JSON.stringify({ bankId: bank.id }),
            estado: "pendiente",
          },
        });
      }

      case "CONFIRM_DELETE_BANK_ACCOUNT":
        await prisma.bankMovement.deleteMany({ where: { bankAccountId: payload.bankId } });
        await prisma.expense.updateMany({ where: { bankAccountId: payload.bankId }, data: { bankAccountId: null } });
        return prisma.bankAccount.delete({ where: { id: payload.bankId } });

      default:
        throw new Error("Acción no reconocida");
    }
  },
};
