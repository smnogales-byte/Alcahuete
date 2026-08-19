# 05. Proceso: Aprobación de SOLICITUDES (bandeja del Admin)

**Archivos involucrados:**
- Frontend: `frontend/src/components/AdminDashboard.tsx` (bandeja de aprobaciones)
- API: `PATCH /api/solicitudes` → `backend/src/controllers/solicitudes.controller.ts` → `backend/src/services/solicitud.service.ts`
- Base de datos: `Solicitud`, y según el tipo: `Variant`, `CreditNote`, `Sale`, `BankAccount`, `BankMovement`, `Expense`, `Budget`

> Esta es la "caja de flujo" del sistema. Varios procesos (pago no aprobado, gasto pendiente,
> nota de crédito, ajuste de stock) crean una `Solicitud` y **el Admin decide** aquí.

---

## 1. Tipos de solicitudes y qué hacen al aprobarse

| tipo | ¿Quién la crea? | ¿Qué ocurre si el Admin aprueba? |
|------|-----------------|----------------------------------|
| `pago_venta` | Vendedor (pago sin aprobación previa, proceso 03) | Ejecuta el pago (SalePayment + banco + factura PAGADO) |
| `gasto_operativo` | Contabilidad (gasto pendiente, proceso 04) | Crea el Expense + presupuesto + egreso bancario |
| `STOCK_UPDATE` / con `variantId` | Bodega (ajuste de stock/costo) | Ajusta stock y/o costo de la variante |
| `NOTA_CREDITO` | Ventas/Contabilidad | Emite nota de crédito + devolución bancaria + posible anulación |

---

## 2. Diagrama de flujo general

```mermaid
flowchart TD
    A([Admin abre la bandeja<br/>GET /api/solicitudes]) --> B[Ve lista: tipo, usuario,<br/>detalles, valorAfectado, estado]
    B --> C[Aprueba o rechaza<br/>PATCH /api/solicitudes {id, estado}]
    C --> D[Busca la solicitud en BD]
    D --> E{¿estado actual ≠ pendiente?}
    E -- Sí --> F([ERROR 400:<br/>"ya fue procesada anteriormente"])
    E -- No --> G{¿estado = aprobada y hay valorAfectado?}
    G -- No --> H[Actualiza solicitud → rechazada<br/>FIN]
    G -- Sí --> I[Parsear valorAfectado JSON]
    I --> J{¿tipo del payload?}
    J -- STOCK_UPDATE / variantId --> K[Ajusta Variant<br/>stock += stockDiff<br/>costo = nuevoCosto]
    J -- NOTA_CREDITO --> L[Inicia TRANSACCIÓN]
    L --> M[Crea CreditNote NC-<timestamp><br/>saleId, monto, motivo, EMITIDA]
    M --> N{¿Sale está PAGADO?}
    N -- Sí --> O[Devuelve dinero:<br/>cuenta según metodo → balance −= monto<br/>BankMovement EGRESO]
    N -- No --> P
    O --> P{¿monto >= sale.total?}
    P -- Sí --> Q[Sale.estado = ANULADO]
    P -- No --> R
    Q --> R([Actualiza solicitud → aprobada ✔])
    J -- pago_venta / gasto_operativo --> S([Requiere lógica de pago/gasto<br/>ver procesos 03 y 04])
```

### Misma secuencia en texto plano

```
INICIO → El Admin ve la bandeja y decide sobre una solicitud (aprobada / rechazada)
  1. Se busca la solicitud en la base de datos
  2. ¿Ya fue procesada (no está en pendiente)?
       SÍ → error 400 "La solicitud ya fue procesada" (no se puede reprocesar)
       NO → continuar
  3. ¿Es RECHAZADA? → solo se cambia el estado de la solicitud. FIN
  4. ¿Es APROBADA y trae valorAfectado (JSON)?
       a. STOCK_UPDATE o con variantId → se ajusta la VARIANTE:
            stock += stockDiff y/o costo = nuevoCosto
       b. NOTA_CREDITO → transacción:
            - se crea la nota de crédito (NC-<timestamp>)
            - si la factura estaba PAGADA → devolución bancaria (EGRESO según método)
            - si monto >= total de la factura → la factura se ANULA
       c. pago_venta / gasto_operativo → se procesa la acción asociada
  5. Se actualiza el estado de la solicitud a "aprobada"
FIN
```

> **Nota de implementación:** hoy, las solicitudes `pago_venta` y `gasto_operativo` guardan
> el payload completo en `valorAfectado`, pero la automatización al aprobar está implementada
> para `STOCK_UPDATE` y `NOTA_CREDITO`. Al aprobar un pago/gasto, la solicitud cambia de estado
> y la ejecución final se hace desde el módulo correspondiente (el payload tiene todos los datos).

---

## 3. ¿Dónde va cada variable?

**Entrada de la decisión:**
| Variable | Adónde va | Qué hace |
|----------|-----------|----------|
| `id` | `Solicitud.id` (WHERE) | Localiza la solicitud a procesar |
| `estado` | `Solicitud.estado` | `aprobada` dispara las automatizaciones; `rechazada` solo cambia estado |

**Payload que viaja en `Solicitud.valorAfectado` (JSON):**

| Caso | Variables del payload | Adónde van al aprobar |
|------|----------------------|-----------------------|
| STOCK_UPDATE | `variantId` | `Variant.id` (WHERE) |
| | `stockDiff` | `Variant.stock` (incrementa/ decrementa) |
| | `nuevoCosto` | `Variant.costo` |
| NOTA_CREDITO | `saleId` | `CreditNote.saleId` y `Sale.id` |
| | `monto` | `CreditNote.monto`, `BankAccount.balance` (−), `BankMovement.monto` |
| | `motivo` | `CreditNote.motivo` |
| | _(deriva de `Sale.metodo`)_ | tipo de cuenta para la devolución (`efectivo`→Efectivo, otro→Corriente) |
| pago_venta | `saleId`, `monto`, `metodo`, `registradoPor`, `comprobanteUrl` | Ejecución del pago (ver proceso 03) |
| gasto_operativo | `amount`, `details`, `area`, `category`, `bankAccountId`, `date`, `estado` | Creación del gasto (ver proceso 04) |

**Valores que el sistema genera:**
| Variable | Adónde va | Valor |
|----------|-----------|-------|
| `notaNo` | `CreditNote.notaNo` | `NC-<timestamp>` (único) |
| `estado` (nota) | `CreditNote.estado` | `EMITIDA` |
| `saldoAnterior`/`saldoNuevo` | `BankMovement` | Saldo antes/después de la devolución |
| `estado` (factura) | `Sale.estado` | `ANULADO` si el monto cubre el total |

**Efectos colaterales de NOTA_CREDITO:**
| Tabla | Efecto |
|-------|--------|
| `CreditNote` | +1 nota EMITIDA |
| `BankAccount` | balance − monto (si factura PAGADA) |
| `BankMovement` | +1 EGRESO "Devolución NC" (si factura PAGADA) |
| `Sale` | estado `ANULADO` (si monto >= total) |

---

## 4. Reglas de seguridad del flujo

- **Idempotencia:** una solicitud procesada (`aprobada`/`rechazada`) **no se puede volver a procesar** → evita dobles descuentos, dobles notas de crédito, etc.
- **Aprobación atómica:** la nota de crédito se ejecuta en `$transaction` (nota + banco + factura = todo o nada).
- Si el JSON de `valorAfectado` falla al parsearse o la automatización da error, se registra en consola pero **la solicitud igualmente se marca** como aprobada (no bloquea la bandeja).
