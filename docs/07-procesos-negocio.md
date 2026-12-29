# 07 — Procesos de Negocio

## Visión General

Este documento describe los flujos de negocio clave de Alcahuete V11: desde una venta en el POS hasta el control financiero completo.

---

## 1. Punto de Venta (POS)

### Flujo Completo de una Venta

```
1. SELECCIÓN DE CLIENTE
   │  El vendedor busca al cliente por cédula o nombre
   │  El sistema muestra el tipo de cliente y su descuento
   │
   │  Tipos de cliente y descuentos:
   │  ├── Consumidor Final → 0% descuento
   │  ├── Retail (Minorista) → 5% descuento
   │  ├── Wholesale (Mayorista) → 10% descuento
   │  └── Distribuidor → 15% descuento
   │
   │  Descuento Extra: se suma al descuento base del tipo
   │
2. AGREGAR PRODUCTOS AL CARRITO
   │  Opción A: Buscar por nombre/código
   │  Opción B: Escanear código de barras con cámara
   │
   │  Para cada producto:
   │  ├── Seleccionar variante (color/talla)
   │  ├── Indicar cantidad
   │  └── El sistema muestra precio unitario y subtotal
   │
   │  Escáner de cámara:
   │  ├── Usa @zxing/library para decodificar
   │  ├── Queda abierto; el mismo código no se repite solo (botón "Agregar otra igual")
   │  └── Busca variante por SKU en la BD
   │
3. CÁLCULO DE TOTALES
   │
   │  Subtotal = suma(precio × cantidad) de todos los items
   │  Descuento = Subtotal × (descuentoTipo + descuentoExtra) / 100
   │  Base Imponible = Subtotal - Descuento
   │  IVA = Base Imponible × tasaIVA / 100
   │  Total = Base Imponible + IVA
   │
   │  Ejemplo:
   │  ├── 5 camisetas a $25.10 c/u = $125.50
   │  ├── Cliente tipo wholesale (10% descuento) = -$12.55
   │  ├── Base imponible = $112.95
   │  ├── IVA 15% = $16.94
   │  └── Total = $129.89
   │
4. SELECCIÓN DE MÉTODO DE PAGO
   │
   │  ├── Efectivo (cash)
   │  │   └── Se deposita en cuenta "Efectivo"
   │  │
   │  ├── Transferencia (transfer)
   │  │   └── Se deposita en cuenta "Corriente"
   │  │   └── Opcionalmente se sube comprobante
   │  │
   │  ├── Tarjeta (card)
   │  │   └── Se deposita en cuenta "Corriente"
   │  │   └── Opcionalmente se sube comprobante
   │  │
   │  └── Crédito (credit)
   │      └── La venta queda en estado "PENDIENTE"
   │      └── No se deposita nada aún
   │      └── El cliente paga después
   │
5. EMISIÓN DE FACTURA
   │
   │  Backend ejecuta transacción atómica:
   │  ├── Genera número: "FAC-{timestamp}"
   │  ├── Captura costo histórico de cada variante
   │  ├── Crea registro Sale con items
   │  ├── Descuenta stock de cada variante
   │  ├── Si no es crédito: deposita en banco + BankMovement
   │  └── Registra en auditoría
   │
   │  Todo o nada: si algo falla, se revierte todo
   │
6. IMPRESIÓN / ENVÍO DE FACTURA
   │  La factura se muestra en pantalla
   │  (No hay módulo de impresión física en esta versión)
```

### Diagrama de Flujo

```mermaid
flowchart TD
    A[Seleccionar Cliente] --> B[Agregar Productos]
    B --> C[Calcular Totales]
    C --> D{Método de Pago}
    D -->|Efectivo| E[Depositar en Efectivo]
    D -->|Transferencia| F[Depositar en Corriente]
    D -->|Tarjeta| G[Depositar en Corriente]
    D -->|Crédito| H[Estado PENDIENTE]
    E --> I[Crear Factura]
    F --> I
    G --> I
    H --> I
    I --> J[Descuentar Stock]
    J --> K[Registrar Auditoría]
```

---

## 2. Pago de Factura (Crédito)

Cuando un cliente compró a crédito y desea pagar:

### Flujo Simple (sin aprobación)

```
1. Vendedor o contador ingresa el pago
   │  POST /api/sales/payments
   │  ├── saleId: ID de la factura
   │  ├── monto: cantidad a pagar
   │  ├── metodo: efectivo, transferencia, tarjeta
   │  └── comprobante: archivo opcional
   │
2. Si isApproved = "true":
   │  ├── Se crea SalePayment
   │  ├── Se deposita en la cuenta bancaria correspondiente
   │  ├── Se crea BankMovement tipo INGRESO
   │  └── Si total pagado ≥ total factura → estado = "PAGADO"
```

### Flujo con Aprobación

```
1. Si isApproved ≠ "true":
   │  ├── Se crea Solicitud tipo "pago_venta"
   │  ├── Queda pendiente en la bandeja del admin
   │  └── El pago NO se ejecuta aún
   │
2. Admin revisa en bandeja de solicitudes
   │  ├── APRUEBA → Se ejecuta el pago (mismo que flujo simple)
   │  └── RECHAZA → El pago se descarta
```

---

## 3. Gasto Operativo

### Flujo

```
1. Contador registra un gasto
   │  POST /api/finances
   │  ├── amount: monto
   │  ├── details: descripción
   │  ├── area: área que genera el gasto
   │  ├── category: Fijo, Variable, Extra
   │  └── bankAccountId: cuenta de la que se paga
   │
2. El sistema verifica el presupuesto del área
   │
   ├── Si hay presupuesto y el gasto NO lo excede:
   │   ├── Se crea el Expense
   │   ├── Se incrementa Budget.spent
   │   ├── Se descuenta del BankAccount.balance
   │   └── Se crea BankMovement tipo EGRESO
   │
   ├── Si NO hay presupuesto o excede el límite:
   │   └── Se crea Solicitud tipo "gasto_operativo"
   │       └── Admin debe aprobar antes de ejecutarse
   │
   └── Si estado = "PENDIENTE_APROBACION":
       └── Se crea Solicitud (independientemente del presupuesto)
```

---

## 4. Motor de Aprobaciones

El motor de aprobaciones es el **corazón del control interno** del sistema. Opera bajo el principio de "separación de funciones" — quien inicia una operación crítica no puede ejecutarla directamente.

### Tipos de Solicitudes

| Tipo | Quién la crea | Al aprobar... |
|---|---|---|
| `pago_venta` | Vendedor o contador | Ejecuta el pago: SalePayment + depósito bancario |
| `gasto_operativo` | Contador | Crea el gasto + descuenta del presupuesto + descuenta del banco |
| `STOCK_UPDATE` | Bodeguero | Actualiza stock y/o costo de la variante |
| `NOTA_CREDITO` | Admin o contador | Crea CreditNote + reversa bancaria + posible anulación de factura |

### Flujo General

```
1. Alguien crea una Solicitud
   │  POST /api/solicitudes
   │  ├── tipo: tipo de solicitud
   │  ├── usuario: quién la crea
   │  ├── detalles: descripción legible
   │  └── valorAfectado: JSON con datos para automatización
   │
2. Solicitud queda en estado "pendiente"
   │  Aparece en la bandeja del admin con badge de notificación
   │
3. Admin revisa
   │  ├── APRUEBA (PATCH con estado "aprobada")
   │  │   └── Se ejecuta la automatización correspondiente al tipo
   │  │
   │   └── RECHAZA (PATCH con estado "rechazada")
   │       └── No se ejecuta nada, queda registro
   │
4. La solicitud queda procesada (ya no se puede modificar)
```

### Diagrama de Flujo

```mermaid
flowchart TD
    A[Operación Crítica] --> B[Crear Solicitud]
    B --> C[Estado: pendiente]
    C --> D{Admin Revisa}
    D -->|Aprueba| E[Ejecutar Automatización]
    D -->|Rechaza| F[No se ejecuta nada]
    E --> G[Operación completada]
    F --> G
```

---

## 5. Nota de Crédito (Devolución)

### Flujo

```
1. Se detecta una devolución
   │  Se crea Solicitud tipo "NOTA_CREDITO"
   │  ├── valorAfectado contiene:
   │  │   ├── saleId: venta original
   │  │   ├── monto: monto a devolver
   │  │   └── motivo: razón de la devolución
   │
2. Admin aprueba la solicitud
   │
3. Automatización:
   │  ├── Se crea CreditNote con notaNo "NC-{timestamp}"
   │  │
   │  ├── Si la venta era PAGADO:
   │  │   ├── Se busca la cuenta bancaria correspondiente
   │  │   ├── Se RESTA el monto de la nota de crédito
   │  │   └── Se crea BankMovement tipo EGRESO
   │  │
   │  └── Si monto de NC ≥ total de la venta:
   │      └── La venta se marca como ANULADO
```

---

## 6. Ajuste de Inventario

### Flujo

```
1. Bodeguero detecta diferencia de stock
   │  Desde BodegaDashboard, crea solicitud de ajuste
   │  POST /api/solicitudes
   │  ├── tipo: "STOCK_UPDATE"
   │  ├── valorAfectado: { variantId, stockDiff, nuevoCosto? }
   │  └── detalles: "Ajuste: +10 unidades de CPV6-ROJ-M"
   │
2. Admin aprueba
   │
3. Automatización:
   │  ├── Se busca la variante por variantId
   │  ├── Se aplica stockDiff (positivo o negativo)
   │  └── Si se provee nuevoCosto: se actualiza el costo
```

---

## 7. Resumen Financiero

### Cálculo de Utilidad Bruta y Neta

El sistema calcula automáticamente las métricas financieras cada vez que se carga el panel de contabilidad:

```
DATOS DE ENTRADA (6 queries en paralelo):
├── Budgets (presupuestos)
├── Expenses (gastos)
├── BankAccounts (cuentas bancarias + movimientos)
├── Debts (préstamos)
├── Sales (ventas con items y pagos)
└── AccountsPayable (cuentas por pagar)

CÁLCULOS:
├── ingresosCobrados = Σ Sale.total WHERE estado = "PAGADO"
├── porCobrar = Σ Sale.total WHERE estado = "PENDIENTE"
├── costoVentas = Σ (SaleItem.costoHistorico × SaleItem.cantidad) WHERE Sale.estado = "PAGADO"
├── utilidadBruta = ingresosCobrados - costoVentas
├── totalEgresos = Σ Expense.amount
├── cuotasBancarias = Σ Debt.nextPayment
├── porPagar = Σ AccountsPayable.monto WHERE estado = "PENDIENTE"
└── utilidadNeta = utilidadBruta - totalEgresos - cuotasBancarias
```

### Diferencia entre Utilidad Bruta y Neta

- **Utilidad Bruta:** Lo que se ganó considerando solo el costo de los productos vendidos
  - `Ingresos - Costo de mercadería vendida`
- **Utilidad Neta:** Lo que realmente se ganó después de todos los gastos
  - `Utilidad Bruta - Gastos operativos - Cuotas bancarias`

---

## 8. Flujo de Caja (Bank Movements)

Cada movimiento financiero crea un registro de trazabilidad en la tabla `BankMovement`:

| Operación | Tipo | Concepto Ejemplo |
|---|---|---|
| Venta de contado | INGRESO | "Venta FAC-123" |
| Pago de factura (crédito) | INGRESO | "Pago FAC-123" |
| Apertura de cuenta | INGRESO | "Saldo inicial de apertura" |
| Gasto operativo | EGRESO | "Gasto: Alquiler oficina" |
| Nota de crédito | EGRESO | "NC-456: Devolución" |

Cada movimiento registra:
- `saldoAnterior`: saldo antes del movimiento
- `saldoNuevo`: saldo después del movimiento
- `referencia`: ID o número de factura relacionado

Esto permite una **auditoría financiera completa** — cada dólar se puede rastrear desde su origen.
