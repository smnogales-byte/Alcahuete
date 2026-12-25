# 03 — Modelo de Datos

## Diagrama de Relaciones (ER)

```mermaid
erDiagram
    Product ||--o{ Variant : "tiene variantes"
    Client ||--o{ Sale : "realiza ventas"
    Sale ||--o{ SaleItem : "contiene items"
    Sale ||--o{ SalePayment : "recibe pagos"
    Sale ||--o{ CreditNote : "puede tener notas de crédito"
    Budget ||--o{ Expense : "controla gastos"
    BankAccount ||--o{ BankMovement : "registra movimientos"
    BankAccount ||--o{ Expense : "paga gastos"

    Product {
        string id PK
        string nombre
        string categoria
        string codigoBase
        string tela
        string genero
        DateTime createdAt
    }

    Variant {
        string id PK
        string sku UK
        string color
        string talla
        string tamano
        string imagenUrl
        float costo
        float margen
        float precioVenta
        int stock
        int stockMinimo
        string productId FK
    }

    Client {
        string id PK
        string nombre
        string segundoNombre
        string apellidos
        string cedula UK
        string direccion
        string correo
        string telefono
        string tipo
        float descuentoExtra
        boolean creditoAprobado
        float montoMaximo
        int plazoDias
    }

    Sale {
        string id PK
        string facturaNo UK
        string clientId FK
        float total
        float iva
        string metodo
        string estado
        DateTime fecha
    }

    SaleItem {
        string id PK
        string saleId FK
        string sku
        string nombre
        string variante
        float precio
        int cantidad
        float costoHistorico
    }

    SalePayment {
        string id PK
        string saleId FK
        float monto
        string metodo
        string comprobanteUrl
        DateTime fecha
        string registradoPor
    }

    CreditNote {
        string id PK
        string notaNo UK
        string saleId FK
        float monto
        string motivo
        DateTime fecha
        string estado
    }

    Budget {
        string id PK
        string area
        string mes
        float limit
        float spent
        DateTime startDate
        DateTime endDate
    }

    Expense {
        string id PK
        float amount
        string details
        string area
        string category
        string estado
        DateTime date
        string budgetId FK
        string bankAccountId FK
    }

    BankAccount {
        string id PK
        string name
        string banco
        string type
        string lastDigits
        float balance
        string lastMove
        DateTime createdAt
    }

    BankMovement {
        string id PK
        string bankAccountId FK
        string tipo
        float monto
        string concepto
        string referencia
        float saldoAnterior
        float saldoNuevo
        DateTime fecha
    }

    Debt {
        string id PK
        string name
        string type
        string entidad
        float total
        float paid
        float nextPayment
        DateTime dueDate
    }

    AccountsPayable {
        string id PK
        string proveedor
        string facturaNo
        float monto
        DateTime fechaVence
        string estado
        string area
    }

    Solicitud {
        string id PK
        string tipo
        string usuario
        DateTime fecha
        string estado
        string detalles
        string valorAfectado
    }

    AuditLog {
        string id PK
        string usuario
        string accion
        string entidad
        string detalles
        DateTime fecha
        string tipo
    }

    Setting {
        string id PK
        string key UK
        string value
    }
```

---

## Descripción de Cada Modelo

### Product (Producto Base)

El "molde" del producto. No tiene precio ni stock — eso está en las variantes.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | String (CUID) | Sí | Identificador único |
| `nombre` | String | Sí | Nombre del producto (ej: "Camiseta Polo") |
| `categoria` | String | Sí | Categoría (ej: "Camisetas", "Pantalones") |
| `codigoBase` | String | Sí | Código base (ej: "CPV6") |
| `tela` | String | No | Tipo de tela (ej: "Algodón", "Suplex") |
| `genero` | String | No | Género (ej: "Hombre", "Mujer", "Unisex") |
| `createdAt` | DateTime | Automático | Fecha de creación |

**Relación:** Un Product tiene muchas Variant (1:N).

---

### Variant (Variante de Producto)

La unidad vendible. Cada variante es una combinación específica de color/talla.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | String (CUID) | Sí | Identificador único |
| `sku` | String (unique) | Sí | Código único de barras (ej: "CPV6-ROJ-M") |
| `color` | String | Sí | Color de la variante |
| `talla` | String | Sí | Talla (S, M, L, XL, etc.) |
| `tamano` | String | No | Tamaño para productos a granel (ej: "500ml", "1Kg") |
| `imagenUrl` | String | No | URL de la imagen del producto |
| `costo` | Float | Sí | Costo de adquisición |
| `margen` | Float | Sí | Margen de ganancia (porcentaje o monto fijo) |
| `precioVenta` | Float | Sí | Precio final de venta al público |
| `stock` | Int | Sí | Cantidad disponible en inventario |
| `stockMinimo` | Int | Sí | Mínimo antes de alerta de stock bajo |
| `productId` | String (FK) | Sí | ID del Product padre |

**Relación:** Variante pertenece a un Product (N:1).

---

### Client (Cliente)

Cliente de la empresa con diferentes niveles de descuento.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | String (CUID) | Sí | Identificador único |
| `nombre` | String | Sí | Nombre principal |
| `segundoNombre` | String | No | Segundo nombre |
| `apellidos` | String | Sí | Apellidos completos |
| `cedula` | String (unique) | Sí | Número de cédula/RUC |
| `direccion` | String | No | Dirección física |
| `correo` | String | No | Correo electrónico |
| `telefono` | String | No | Número telefónico |
| `tipo` | String | Sí | `final`, `retail`, `wholesale`, `distributor` |
| `descuentoExtra` | Float | Default 0 | Descuento adicional personalizado (%) |
| `creditoAprobado` | Boolean | Default false | Si puede comprar a crédito |
| `montoMaximo` | Float | No | Monto máximo de crédito |
| `plazoDias` | Int | No | Días máximos de plazo |

**Tipos de cliente y descuentos:**

| Tipo | Descuento Base | Descripción |
|---|---|---|
| `final` | 0% | Consumidor final |
| `retail` | 5% | Minorista |
| `wholesale` | 10% | Mayorista |
| `distributor` | 15% | Distribuidor |

---

### Sale (Venta / Factura)

Registro de una transacción de venta.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | String (CUID) | Sí | Identificador único |
| `facturaNo` | String (unique) | Sí | Número de factura (ej: "FAC-1692000000") |
| `clientId` | String (FK) | Sí | ID del cliente |
| `total` | Float | Sí | Total de la venta |
| `iva` | Float | Sí | Monto de IVA cobrado |
| `metodo` | String | Sí | `cash`, `transfer`, `card`, `credit` |
| `estado` | String | Default "PAGADO" | `PAGADO`, `PENDIENTE`, `ANULADO` |
| `fecha` | DateTime | Automático | Fecha de la venta |

**Relaciones:** Sale → SaleItem (1:N), Sale → SalePayment (1:N), Sale → CreditNote (1:N).

---

### SaleItem (Línea de Factura)

Cada producto vendido dentro de una factura.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | String (CUID) | Sí | Identificador único |
| `saleId` | String (FK) | Sí | ID de la venta padre |
| `sku` | String | Sí | SKU de la variante vendida |
| `nombre` | String | Sí | Nombre del producto (capturado al momento de la venta) |
| `variante` | String | Sí | Descripción de la variante (ej: "Rojo / M") |
| `precio` | Float | Sí | Precio unitario al momento de la venta |
| `cantidad` | Int | Sí | Cantidad vendida |
| `costoHistorico` | Float | Default 0 | Costo de la variante al momento de la venta (para utilidad bruta) |

> **Importante:** `costoHistorico` se captura al momento de la venta porque el costo puede cambiar después. Esto permite calcular la utilidad bruta real.

---

### SalePayment (Pago de Factura)

Registro de un pago contra una factura.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | String (CUID) | Sí | Identificador único |
| `saleId` | String (FK) | Sí | ID de la venta |
| `monto` | Float | Sí | Monto pagado |
| `metodo` | String | Sí | `cash`, `transfer`, `card` |
| `comprobanteUrl` | String | No | URL del comprobante subido |
| `fecha` | DateTime | Automático | Fecha del pago |
| `registradoPor` | String | Sí | Quién registró ("vendedor" o "contabilidad") |

---

### CreditNote (Nota de Crédito)

Devolución parcial o total de una venta.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | String (CUID) | Sí | Identificador único |
| `notaNo` | String (unique) | Sí | Número de nota (ej: "NC-1692000000") |
| `saleId` | String (FK) | Sí | ID de la venta afectada |
| `monto` | Float | Sí | Monto de la devolución |
| `motivo` | String | Sí | Razón de la nota de crédito |
| `fecha` | DateTime | Automático | Fecha de emisión |
| `estado` | String | Default "EMITIDA" | `EMITIDA`, `ANULADA` |

---

### Budget (Presupuesto)

Control de gastos por área y período.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | String (CUID) | Sí | Identificador único |
| `area` | String | Sí | Área funcional (ej: "Administración", "Ventas") |
| `mes` | String | Default "" | Período (ej: "Marzo 2026") |
| `limit` | Float | Sí | Presupuesto máximo |
| `spent` | Float | Default 0 | Cuánto se ha gastado |
| `startDate` | DateTime | Automático | Fecha de inicio del período |
| `endDate` | DateTime | Automático | Fecha de fin del período |

**Restricción:** Unique constraint en `[area, mes]` — no puede haber dos presupuestos para la misma área en el mismo mes.

---

### Expense (Gasto Operativo)

Registro de un gasto del negocio.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | String (CUID) | Sí | Identificador único |
| `amount` | Float | Sí | Monto del gasto |
| `details` | String | Sí | Descripción del gasto |
| `area` | String | Sí | Área que genera el gasto |
| `category` | String | Default "Variable" | `Fijo`, `Variable`, `Extra` |
| `estado` | String | Default "EJECUTADO" | `EJECUTADO`, `PENDIENTE_APROBACION`, `RECHAZADO` |
| `date` | DateTime | Automático | Fecha del gasto |
| `budgetId` | String (FK) | No | Presupuesto asociado |
| `bankAccountId` | String (FK) | No | Cuenta bancaria de la que se paga |

---

### BankAccount (Cuenta Bancaria)

Cuenta bancaria o de efectivo del negocio.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | String (CUID) | Sí | Identificador único |
| `name` | String | Sí | Nombre descriptivo (ej: "Cuenta corriente principal") |
| `banco` | String | Default "Efectivo" | Institución financiera |
| `type` | String | Sí | `Corriente`, `Ahorros`, `Efectivo` |
| `lastDigits` | String | Default "" | Últimos 4 dígitos |
| `balance` | Float | Sí | Saldo actual |
| `lastMove` | String | No | Descripción del último movimiento |
| `createdAt` | DateTime | Automático | Fecha de apertura |

---

### BankMovement (Movimiento Bancario)

Cada transacción que entra o sale de una cuenta bancaria.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | String (CUID) | Sí | Identificador único |
| `bankAccountId` | String (FK) | Sí | Cuenta bancaria |
| `tipo` | String | Sí | `INGRESO` o `EGRESO` |
| `monto` | Float | Sí | Monto de la transacción |
| `concepto` | String | Sí | Descripción (ej: "Venta FAC-123") |
| `referencia` | String | No | Número de factura o ID relacionado |
| `saldoAnterior` | Float | Sí | Saldo antes del movimiento |
| `saldoNuevo` | Float | Sí | Saldo después del movimiento |
| `fecha` | DateTime | Automático | Fecha del movimiento |

---

### Debt (Préstamo / Deuda)

Préstamo bancario activo.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | String (CUID) | Sí | Identificador único |
| `name` | String | Sí | Nombre del préstamo |
| `type` | String | Default "Préstamo" | Tipo de deuda |
| `entidad` | String | Default "Banco" | Entidad financiera |
| `total` | Float | Sí | Monto total del préstamo |
| `paid` | Float | Sí | Cuánto se ha pagado |
| `nextPayment` | Float | Sí | Próximo cuota a pagar |
| `dueDate` | DateTime | Sí | Fecha de vencimiento |

---

### AccountsPayable (Cuenta por Pagar)

Factura pendiente de pago a proveedores.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | String (CUID) | Sí | Identificador único |
| `proveedor` | String | Sí | Nombre del proveedor |
| `facturaNo` | String | Sí | Número de factura del proveedor |
| `monto` | Float | Sí | Monto adeudado |
| `fechaVence` | DateTime | Sí | Fecha de vencimiento |
| `estado` | String | Default "PENDIENTE" | `PENDIENTE`, `PAGADO` |
| `area` | String | Default "Administración" | Área responsable |

---

### Solicitud (Bandeja de Aprobaciones)

Solicitud pendiente de aprobación por el administrador.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | String (CUID) | Sí | Identificador único |
| `tipo` | String | Sí | Tipo de solicitud (ver abajo) |
| `usuario` | String | Sí | Quién la creó |
| `fecha` | DateTime | Automático | Fecha de creación |
| `estado` | String | Default "pendiente" | `pendiente`, `aprobada`, `rechazada` |
| `detalles` | String | Sí | Descripción legible |
| `valorAfectado` | String | No | JSON con datos para automatización |

**Tipos de solicitudes:**

| Tipo | Descripción | Al aprobar... |
|---|---|---|
| `pago_venta` | Pago pendiente de aprobación | Ejecuta el pago y deposita en banco |
| `gasto_operativo` | Gasto que excede presupuesto | Crea el gasto y descuenta del presupuesto |
| `STOCK_UPDATE` | Ajuste de inventario solicitado por bodega | Actualiza stock/costo de la variante |
| `NOTA_CREDITO` | Devolución solicitada | Crea nota de crédito + reversa bancaria |

---

### AuditLog (Registro de Auditoría)

Log inmutable de cada operación importante del sistema.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | String (CUID) | Sí | Identificador único |
| `usuario` | String | Sí | Quién realizó la acción |
| `accion` | String | Sí | Qué se hizo (ej: "Venta Generada") |
| `entidad` | String | Sí | Qué se afectó (ej: "Variante SKU-001") |
| `detalles` | String | Sí | Detalles adicionales |
| `fecha` | DateTime | Automático | Cuándo ocurrió |
| `tipo` | String | Sí | Categoría (ej: "venta", "cambio_precio") |

---

### Setting (Configuración del Sistema)

Parámetros clave-valor del sistema.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | String (CUID) | Sí | Identificador único |
| `key` | String (unique) | Sí | Nombre del parámetro |
| `value` | String | Sí | Valor (siempre string, se parsea según necesidad) |

**Ejemplos de configuraciones:**
- `descuento_final` → "0"
- `descuento_retail` → "5"
- `descuento_wholesale` → "10"
- `descuento_distributor` → "15"
- `iva_rate` → "15"
