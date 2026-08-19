# 08. Proceso: CUENTA BANCARIA

**Archivos involucrados:**
- Frontend: `frontend/src/components/ContabilidadDashboard.tsx`
- API: `GET /api/bank-accounts`, `POST /api/bank-accounts`
- Backend: `backend/src/services/bankAccount.service.ts`
- Base de datos: `BankAccount`, `BankMovement`

---

## 1. Diagrama de flujo

```mermaid
flowchart TD
    A([Contabilidad abre cuenta<br/>name, banco, type, lastDigits, balance]) --> B[POST /api/bank-accounts]
    B --> C[bankAccountService.create]
    C --> D[Crea BankAccount<br/>balance inicial, lastMove = "Apertura"]
    D --> E{¿balance > 0?}
    E -- No --> F([Cuenta creada sin movimientos ✔])
    E -- Sí --> G[Crea BankMovement INGRESO<br/>"Saldo inicial de apertura"<br/>saldoAnterior 0 → saldoNuevo balance]
    G --> H([Cuenta creada con saldo inicial ✔])
```

### Misma secuencia en texto plano

```
INICIO → Se registra una cuenta bancaria (nombre, banco, tipo, últimos dígitos, saldo inicial)
  1. Se crea BankAccount con el saldo inicial
  2. Si el saldo inicial es mayor que cero:
       - se registra un movimiento INGRESO "Saldo inicial de apertura"
       - saldoAnterior = 0 → saldoNuevo = balance
FIN
```

---

## 2. ¿Dónde va cada variable?

| Variable | Adónde va | Notas |
|----------|-----------|-------|
| `name` | `BankAccount.name` | "Cuenta corriente principal" |
| `banco` | `BankAccount.banco` | Defecto `"Efectivo"` (Banco Pichincha, Guayaquil...) |
| `type` | `BankAccount.type` | `Corriente`, `Ahorros`, `Efectivo`. **Clave:** los procesos de venta/pago buscan cuenta por tipo (`Efectivo` o `Corriente`) |
| `lastDigits` | `BankAccount.lastDigits` | Últimos 4 dígitos (defecto `""`) |
| `balance` | `BankAccount.balance` | Saldo inicial; si `> 0` genera el primer movimiento |
| _fijo_ | `BankAccount.lastMove` | `"Apertura de cuenta"` al crearse |
| _generado_ | `BankMovement.tipo`, `.monto`, `.concepto`, `.referencia`, `.saldoAnterior`, `.saldoNuevo` | `INGRESO` / balance / "Saldo inicial de apertura" / `APERTURA` / `0` / balance |

---

## 3. Cómo se conecta con el resto del sistema

| Proceso | Cómo usa las cuentas |
|---------|----------------------|
| Venta (02) | `metodo = cash` → busca cuenta tipo `Efectivo`; `transfer` → tipo `Corriente`; suma el total |
| Pago (03) | Igual que la venta según el `metodo` del pago |
| Gasto (04) | Resta el monto de la cuenta indicada en `bankAccountId` |
| Nota de crédito (05) | Devuelve dinero desde la cuenta según el método original de la factura |

> **Regla de negocio:** para que el flujo automático funcione, debe existir **al menos una cuenta de tipo `Efectivo`** (para ventas/pagos en efectivo) **y una de tipo `Corriente`** (para transferencias/tarjetas). Si no se encuentra la cuenta, la venta/pago se registra **sin movimiento bancario**.
