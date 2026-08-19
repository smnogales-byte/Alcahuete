# 09. Proceso: Resumen FINANCIERO

**Archivos involucrados:**
- Frontend: `frontend/src/components/ContabilidadDashboard.tsx`
- API: `GET /api/finances` → `backend/src/controllers/finances.controller.ts` → `backend/src/services/finance.service.ts`
- Base de datos (solo LECTURA): `Budget`, `Expense`, `BankAccount`, `Debt`, `Sale`, `AccountsPayable`

> Este proceso **no escribe nada**: lee 6 tablas en paralelo y calcula las métricas del tablero financiero.

---

## 1. Diagrama de flujo

```mermaid
flowchart TD
    A([Contabilidad/Admin abre el módulo<br/>GET /api/finances]) --> B[financeService.summary]
    B --> C[6 consultas EN PARALELO<br/>budgets, expenses, bankAccounts,<br/>debts, sales, accountsPayable]
    C --> D[Separa ventas<br/>PAGADO vs PENDIENTE]
    D --> E[ingresosCobrados = Σ total ventas PAGADO]
    E --> F[costoVentas = Σ costoHistorico × cantidad<br/>de las ventas pagadas]
    F --> G[utilidadBruta = ingresosCobrados − costoVentas]
    G --> H[totalEgresos = Σ amount de expenses]
    H --> I[cuotasBancarias = Σ nextPayment de debts]
    I --> J[porCobrar = Σ total ventas PENDIENTE]
    J --> K[porPagar = Σ monto cuentas por pagar PENDIENTE]
    K --> L[utilidadNeta = utilidadBruta − totalEgresos − cuotasBancarias]
    L --> M([Devuelve metrics + datos de soporte ✔])
```

### Misma secuencia en texto plano

```
INICIO → Se pide el resumen financiero
  1. Se leen 6 conjuntos de datos en paralelo:
       presupuestos (con sus gastos), gastos, cuentas bancarias (con últimos 5 movimientos),
       deudas, ventas (con items y pagos) y cuentas por pagar
  2. Ventas pagadas y pendientes se separan
  3. Ingresos cobrados = suma del total de ventas PAGADO
  4. Costo de ventas = suma de (costoHistorico × cantidad) de las ventas pagadas
  5. Utilidad bruta = ingresos − costo de ventas
  6. Total egresos = suma de todos los gastos
  7. Cuotas bancarias = suma de próximas cuotas de deudas
  8. Por cobrar = suma de ventas PENDIENTE (crédito)
  9. Por pagar = suma de cuentas por pagar en PENDIENTE
 10. Utilidad neta = utilidad bruta − egresos − cuotas bancarias
FIN
```

---

## 2. ¿Dónde va cada variable?

**Métricas calculadas:**

| Métrica | Fórmula (código) | Fuente de datos |
|---------|------------------|-----------------|
| `ingresosCobrados` | `Σ sale.total` donde `estado === "PAGADO"` | `Sale` |
| `costoVentas` | `Σ (item.costoHistorico × item.cantidad)` en ventas pagadas | `SaleItem` (via `Sale`) |
| `utilidadBruta` | `ingresosCobrados − costoVentas` | cálculo |
| `totalEgresos` | `Σ expense.amount` | `Expense` |
| `cuotasBancarias` | `Σ debt.nextPayment` | `Debt` |
| `porCobrar` | `Σ sale.total` donde `estado === "PENDIENTE"` | `Sale` |
| `porPagar` | `Σ payable.monto` donde `estado === "PENDIENTE"` | `AccountsPayable` |
| `utilidadNeta` | `utilidadBruta − totalEgresos − cuotasBancarias` | cálculo |

**Datos de soporte devueltos al frontend:**

| Campo | Contenido |
|-------|-----------|
| `budgets` | Presupuestos con sus gastos |
| `expenses` | Últimos 50 gastos (con cuenta bancaria) |
| `bankAccounts` | Cuentas con últimos 5 movimientos |
| `debts` | Deudas ordenadas por vencimiento |
| `salesCount` | Total de ventas |
| `incomes` | Ventas pagadas (con items, cliente, pagos) |
| `accountsReceivable` | Ventas pendientes (crédito por cobrar) |
| `accountsPayable` | Cuentas por pagar |

> **Nota:** la utilidad se calcula sobre **costo histórico** (`costoHistorico` guardado al vender),
> por lo que refleja el costo real de la mercadería en el momento de la venta, no el costo actual
> de la variante.
