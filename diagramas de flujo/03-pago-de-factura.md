# 03. Proceso: PAGO de factura (con aprobación)

**Archivos involucrados:**
- Frontend: `frontend/src/components/VentasDashboard.tsx` (registra) / `AdminDashboard.tsx` (aprueba)
- API: `POST /api/sales/payments` (multipart, permite subir comprobante) → `backend/src/controllers/payments.controller.ts` → `backend/src/services/payment.service.ts`
- Base de datos: `SalePayment`, `Solicitud`, `Sale`, `BankAccount`, `BankMovement`

> Un pago **no aprobado** entra a la bandeja de solicitudes (`pago_venta`) y no toca el banco hasta que Contabilidad/Admin lo aprueba (ver [`05-aprobacion-de-solicitudes.md`](./05-aprobacion-de-solicitudes.md)).

---

## 1. Diagrama de flujo

```mermaid
flowchart TD
    A([Vendedor registra abono/pago<br/>saleId, monto, metodo, registradoPor]) --> B[¿Sube comprobante?<br/>solo transferencia/tarjeta]
    B -- Sí --> C[Guarda archivo en uploads/<br/>comprobanteUrl = /uploads/nombre]
    B -- No --> D
    C --> D{¿isApproved = true?<br/>¿viene del Admin?}
    D -- No (Vendedor) --> E[Crea Solicitud pago_venta<br/>valorAfectado = JSON del pago<br/>estado = pendiente]
    E --> F([Pago en bandeja de aprobación<br/>N0 toca banco ni factura])
    D -- Sí (Aprobado) --> G[Inicia TRANSACCIÓN]
    G --> H[Crea SalePayment<br/>saleId, monto, metodo,<br/>registradoPor, comprobanteUrl]
    H --> I[Lee la Sale con sus pagos]
    I --> J[totalPaid = suma de todos los pagos]
    J --> K[Busca cuenta<br/>efectivo→Efectivo<br/>otro→Corriente]
    K --> L[BankAccount.balance += monto]
    L --> M[Crea BankMovement INGRESO<br/>saldoAnterior → saldoNuevo]
    M --> N{¿totalPaid >= sale.total?}
    N -- Sí --> O[Sale.estado = PAGADO]
    N -- No --> P
    O --> P([Fin: pago registrado ✔])
    P --> Q{¿Falla algo?}
    Q -- Sí --> R[ROLLBACK]
```

### Misma secuencia en texto plano

```
INICIO → Vendedor registra el pago (factura, monto, método, quién lo registra)
  1. Si el método es transferencia o tarjeta y subió comprobante,
     el archivo se guarda en uploads/ y se genera comprobanteUrl
  2. ¿Viene aprobado (isApproved = true)?
       NO  → se crea una SOLICITUD tipo pago_venta (bandeja del Admin).
             El pago queda en "pendiente" y NO toca banco ni factura. FIN (por ahora)
       SÍ  → se ejecuta la transacción de pago:
  3. Se crea el registro SalePayment
  4. Se lee la factura con todos sus pagos acumulados
  5. totalPaid = suma de montos de todos los pagos de esa factura
  6. Se busca la cuenta bancaria (efectivo → "Efectivo", otro → "Corriente")
  7. Se suma el monto al saldo (BankAccount.balance)
  8. Se crea el movimiento bancario INGRESO (con saldo anterior/nuevo)
  9. Si totalPaid >= total de la factura → la factura pasa a PAGADO
 10. Si cualquier paso falla → ROLLBACK (no queda nada)
FIN
```

---

## 2. Qué hace cada paso (explicación del código)

| Paso | Qué hace | Código |
|------|----------|--------|
| 1. Validación | Controlador lee `saleId`, `monto`, `metodo`, `registradoPor`, `isApproved`; si `monto <= 0` → error 400 | `payments.controller.ts:14-31` |
| 1b. Comprobante | Si hay archivo y método es transferencia/tarjeta, multer lo guarda en `uploads/` y genera `comprobanteUrl` | `payments.controller.ts:22-28`, `routes/index.ts:57` |
| 2a. No aprobado | `paymentService.requestApproval` crea `Solicitud` tipo `pago_venta`, guarda todo el pago en `valorAfectado` (JSON) y `estado: pendiente` | `payment.service.ts:17-33` |
| 2b. Aprobado | `paymentService.execute` abre transacción | `payment.service.ts:39-40` |
| 3. SalePayment | `salePayment.create` con los datos del pago | `payment.service.ts:41-49` |
| 4-5. Acumulado | `sale.findUnique` con `include: {payments}` y suma `totalPaid` | `payment.service.ts:51-60` |
| 6-8. Banco | Cuenta destino según método; `balance += monto`, `lastMove`, `BankMovement` INGRESO | `payment.service.ts:62-92` |
| 9. Cierre | Si `totalPaid >= sale.total` y no estaba PAGADO, actualiza `estado: PAGADO` | `payment.service.ts:94-99` |

---

## 3. ¿Dónde va cada variable?

**Entrada** (form-data o JSON):

| Variable | Adónde va | Qué hace con ella |
|----------|-----------|-------------------|
| `saleId` | `SalePayment.saleId` (FK → `Sale.id`) | Factura a la que pertenece el pago |
| `monto` | `SalePayment.monto`, `BankAccount.balance` (+), `BankMovement.monto` | Valor del pago; suma al saldo y decide si la factura se cierra |
| `metodo` | `SalePayment.metodo` | `efectivo` → cuenta tipo `Efectivo`; otro → cuenta tipo `Corriente` |
| `registradoPor` | `SalePayment.registradoPor` y `Solicitud.usuario` | Quién registró el pago ("vendedor"/"contabilidad") |
| `isApproved` | No se guarda | Solo decide la rama: solicitud vs ejecución directa |
| `comprobanteUrl` | `SalePayment.comprobanteUrl` y `Solicitud.valorAfectado` | `/uploads/<archivo>` del comprobante subido |
| _archivo `comprobante`_ | Disco `uploads/` | Se sube solo para transferencia/tarjeta |

**Cuando va a la bandeja (solicitud pago_venta), el `valorAfectado` guarda en JSON:**
`saleId`, `monto`, `metodo`, `registradoPor`, `comprobanteUrl` — para que al aprobarse se pueda ejecutar el pago con los mismos datos.

**Efectos colaterales (rama aprobada):**

| Tabla | Efecto |
|-------|--------|
| `SalePayment` | +1 registro |
| `BankAccount` | balance +monto |
| `BankMovement` | +1 ingreso |
| `Sale` | estado → `PAGADO` si ya se cubrió el total |

> **Rama pendiente:** NO se crea `SalePayment` ni movimiento bancario; solo existe la `Solicitud`. Al aprobarla, se ejecuta el flujo "Aprobado" (ver proceso 05).
