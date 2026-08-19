# 04. Proceso: GASTO operativo (con presupuesto y banco)

**Archivos involucrados:**
- Frontend: `frontend/src/components/ContabilidadDashboard.tsx`
- API: `POST /api/finances` → `backend/src/controllers/finances.controller.ts` → `backend/src/services/finance.service.ts`
- Base de datos: `Expense`, `Budget`, `BankAccount`, `BankMovement`, `Solicitud`

---

## 1. Diagrama de flujo

```mermaid
flowchart TD
    A([Contabilidad registra gasto<br/>amount, details, area, category,<br/>bankAccountId?, date?, estado?]) --> B[POST /api/finances]
    B --> C[financeService.createExpense]
    C --> D[Busca Budget del área<br/>budget.findFirst area = General o el área]
    D --> E{¿estado = PENDIENTE_APROBACION?}
    E -- Sí --> F[Crea Solicitud gasto_operativo<br/>valorAfectado = JSON del gasto<br/>estado = pendiente]
    F --> G([Va a la bandeja del Admin.<br/>NO gasta ni toca banco todavía])
    E -- No (EJECUTADO) --> H[Inicia TRANSACCIÓN]
    H --> I[Crea Expense<br/>bankAccountId, budgetId según área]
    I --> J{¿Hay Budget del área?}
    J -- Sí --> K[Budget.spent += amount]
    J -- No --> L
    K --> L{¿Se indicó bankAccountId?}
    L -- Sí --> M[BankAccount.balance -= amount]
    M --> N[Crea BankMovement EGRESO<br/>saldoAnterior → saldoNuevo]
    L -- No --> O
    N --> O([Fin: gasto registrado ✔])
    O --> P{¿Falla algo?}
    P -- Sí --> Q[ROLLBACK]
```

### Misma secuencia en texto plano

```
INICIO → Contabilidad registra un gasto (monto, detalle, área, categoría, cuenta, fecha)
  1. El backend busca el PRESUPUESTO del área (o "General")
  2. ¿El gasto está marcado como PENDIENTE_APROBACION?
       SÍ → se crea una SOLICITUD tipo gasto_operativo (bandeja del Admin).
             El gasto queda guardado solo como solicitud; no se gasta ni toca banco. FIN (por ahora)
       NO → se ejecuta la transacción de gasto:
  3. Se crea el registro Expense (con bankAccountId y budgetId del área)
  4. Si existe presupuesto del área → Budget.spent += amount (avance del presupuesto)
  5. Si se indicó una cuenta bancaria:
       - BankAccount.balance -= amount
       - se crea BankMovement tipo EGRESO (saldo anterior → saldo nuevo)
  6. Si falla algo → ROLLBACK
FIN
```

---

## 2. Qué hace cada paso (explicación del código)

| Paso | Qué hace | Código |
|------|----------|--------|
| 1. Presupuesto | `budget.findFirst({where:{area}})` con área por defecto "General" | `finance.service.ts:100-102` |
| 2a. Pendiente | Si `estado === "PENDIENTE_APROBACION"` crea `Solicitud` tipo `gasto_operativo`; el gasto completo (incluyendo `estado: "EJECUTADO"` para cuando se apruebe) va en `valorAfectado` | `finance.service.ts:104-126` |
| 2b. Ejecutar | `createExpense` con `budgetId`, `bankAccountId`, `date` | `finance.service.ts:128-139` |
| 3. Presupuesto | `budget.update` con `spent: { increment: amount }` | `finance.service.ts:142-147` |
| 4. Banco | Si `bankId`: `balance -= amount`, `lastMove`, y `BankMovement` tipo `EGRESO` | `finance.service.ts:149-177` |

---

## 3. ¿Dónde va cada variable?

| Variable | Adónde va | Qué hace con ella |
|----------|-----------|-------------------|
| `amount` | `Expense.amount`, `Budget.spent` (+), `BankAccount.balance` (−), `BankMovement.monto` | Valor del gasto: se suma al avance del presupuesto y se resta del saldo bancario |
| `details` | `Expense.details` | Descripción; también se usa para `lastMove` y `concepto` del movimiento |
| `area` | `Expense.area` | Define qué presupuesto se afecta (`budget.findFirst area`) |
| `category` | `Expense.category` (defecto `"Variable"`) | Clasificación del gasto (Fijo/Variable/Extra) |
| `bankAccountId` | `Expense.bankAccountId` (FK) | De qué cuenta sale el dinero; si viene vacío no se toca banco |
| `date` | `Expense.date` | Fecha del gasto (si no viene, hoy) |
| `estado` | `Expense.estado` (defecto `"EJECUTADO"`) | `PENDIENTE_APROBACION` desvía el gasto a la bandeja de solicitudes |
| _(lectura)_ `Budget` del área | `Expense.budgetId` (FK) | Asocia el gasto al presupuesto; `budget.spent` acumula el avance |

**Efectos colaterales (rama ejecutada):**

| Tabla | Efecto |
|-------|--------|
| `Expense` | +1 registro |
| `Budget` | `spent` += amount (si hay presupuesto del área) |
| `BankAccount` | balance − amount (si hay cuenta) |
| `BankMovement` | +1 EGRESO (si hay cuenta) |

> **Importante:** si el gasto viene `PENDIENTE_APROBACION`, en `valorAfectado` se guarda `estado: "EJECUTADO"` para que al aprobarlo se cree como gasto real (ver proceso 05).
