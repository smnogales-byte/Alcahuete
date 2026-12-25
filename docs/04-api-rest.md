# 04 — API REST

## Información General

| Propiedad | Valor |
|---|---|
| **Base URL** | `http://localhost:4001/api` |
| **Formato** | JSON (application/json) |
| **Autenticación** | Ninguna (el control de acceso es visual en el frontend) |
| **Health Check** | `GET http://localhost:4001/health` |

### Convenciones de Respuesta

- **Éxito:** `200` con JSON del objeto o array
- **Error:** `500` con `{ "error": "mensaje de error" }`
- **Validación:** `400` con `{ "error": "mensaje de validación" }`
- **No encontrado:** `404` con `{ "error": "Ruta no encontrada" }`

---

## Endpoints por Módulo

### 1. Auditoría

#### `GET /api/audit`

Lista todos los registros de auditoría ordenados por fecha descendente.

**Response:** `200`
```json
[
  {
    "id": "clx...",
    "usuario": "Vendedor Web",
    "accion": "Venta Generada",
    "entidad": "FAC-1692000000",
    "detalles": "Venta por $125.50 al cliente Juan Pérez",
    "fecha": "2026-08-25T10:30:00.000Z",
    "tipo": "venta"
  }
]
```

#### `POST /api/audit`

Crea un registro de auditoría.

**Request Body:**
```json
{
  "usuario": "admin",
  "accion": "Precio Actualizado",
  "entidad": "Variante CPV6-ROJ-M",
  "detalles": "Precio cambiado de $20.00 a $25.00",
  "tipo": "cambio_precio"
}
```

**Response:** `200` con el AuditLog creado.

---

### 2. Cuentas Bancarias

#### `GET /api/bank-accounts`

Lista todas las cuentas bancarias con sus últimos 10 movimientos.

**Response:** `200`
```json
[
  {
    "id": "clx...",
    "name": "Caja Principal",
    "banco": "Efectivo",
    "type": "Efectivo",
    "lastDigits": "",
    "balance": 5000.00,
    "lastMove": "Venta FAC-123",
    "createdAt": "2026-08-01T00:00:00.000Z",
    "movements": [
      {
        "id": "clx...",
        "tipo": "INGRESO",
        "monto": 125.50,
        "concepto": "Venta FAC-1692000000",
        "saldoAnterior": 4874.50,
        "saldoNuevo": 5000.00,
        "fecha": "2026-08-25T10:30:00.000Z"
      }
    ]
  }
]
```

#### `POST /api/bank-accounts`

Crea una cuenta bancaria. Si el balance inicial es > 0, crea automáticamente un movimiento de apertura.

**Request Body:**
```json
{
  "name": "Cuenta Corriente",
  "banco": "Banco Pichincha",
  "type": "Corriente",
  "lastDigits": "1234",
  "balance": 10000.00
}
```

**Response:** `200` con la BankAccount creada + BankMovement de apertura (si balance > 0).

---

### 3. Clientes

#### `GET /api/clients`

Lista todos los clientes ordenados por nombre ascendente.

**Response:** `200` — Array de objetos Client.

#### `POST /api/clients`

Crea un nuevo cliente.

**Request Body:**
```json
{
  "nombre": "Juan",
  "segundoNombre": "Carlos",
  "apellidos": "Pérez López",
  "cedula": "1712345678",
  "direccion": "Av. Principal 123",
  "correo": "juan@email.com",
  "telefono": "0991234567",
  "tipo": "retail",
  "creditoAprobado": false
}
```

**Response:** `200` con el Client creado (`descuentoExtra` siempre inicia en 0).

---

### 4. Finanzas

#### `GET /api/finances`

Obtiene el resumen financiero completo. Ejecuta 6 queries en paralelo.

**Response:** `200`
```json
{
  "metrics": {
    "ingresosCobrados": 15000.00,
    "costoVentas": 8500.00,
    "utilidadBruta": 6500.00,
    "totalEgresos": 2000.00,
    "cuotasBancarias": 500.00,
    "porCobrar": 3000.00,
    "porPagar": 1200.00,
    "utilidadNeta": 4000.00
  },
  "budgets": [...],
  "expenses": [...],
  "bankAccounts": [...],
  "debts": [...],
  "salesCount": 45,
  "incomes": [...],
  "accountsReceivable": [...],
  "accountsPayable": [...]
}
```

**Fórmulas de cálculo:**
- `utilidadBruta = ingresosCobrados - costoVentas`
- `utilidadNeta = utilidadBruta - totalEgresos - cuotasBancarias`
- `ingresosCobrados = suma(total) WHERE Sale.estado = "PAGADO"`
- `costoVentas = suma(costoHistorico × cantidad) WHERE SaleItem de ventas PAGADAS`

#### `POST /api/finances`

Crea un gasto operativo.

**Request Body:**
```json
{
  "amount": 250.00,
  "details": "Compra de papelería mensual",
  "area": "Administración",
  "category": "Variable",
  "bankAccountId": "clx..."
}
```

**Lógica especial:**
- Si `estado === "PENDIENTE_APROBACION"`: no crea gasto, crea una Solicitud tipo `gasto_operativo`
- Si `bankAccountId` se provee: descuenta del saldo y crea BankMovement tipo "EGRESO"
- Busca el Budget del área indicada y suma al `spent`

**Response:** `200` con el Expense o la Solicitud creada.

#### `POST /api/finances/manage`

Dispatcher de acciones financieras.

**Request Body:**
```json
{
  "action": "CREATE_BUDGET",
  "payload": {
    "area": "Ventas",
    "mes": "Agosto 2026",
    "limit": 5000.00
  }
}
```

**Acciones soportadas:**

| Action | Payload Requerido | Descripción |
|---|---|---|
| `CREATE_BUDGET` | `area, limit, mes?, startDate?, endDate?` | Crea un presupuesto mensual |
| `CREATE_DEBT` | `name, total, nextPayment, dueDate, type?, entidad?` | Registra un préstamo bancario |
| `CREATE_PAYABLE` | `proveedor, facturaNo, monto, fechaVence, area?` | Registra una cuenta por pagar |
| `UPDATE_PAYABLE_STATUS` | `id, estado` | Cambia estado de una cuenta por pagar |

**Response:** `200` con el objeto creado/actualizado.

---

### 5. Productos

#### `GET /api/products`

Lista todos los productos con sus variantes incluidas.

**Response:** `200`
```json
[
  {
    "id": "clx...",
    "nombre": "Camiseta Polo",
    "categoria": "Camisetas",
    "codigoBase": "CPV6",
    "tela": "Algodón",
    "genero": "Unisex",
    "createdAt": "2026-08-01T00:00:00.000Z",
    "variants": [
      {
        "id": "clx...",
        "sku": "CPV6-ROJ-M",
        "color": "Rojo",
        "talla": "M",
        "costo": 8.50,
        "margen": 4.00,
        "precioVenta": 12.50,
        "stock": 50,
        "stockMinimo": 10,
        "productId": "clx..."
      }
    ]
  }
]
```

#### `POST /api/products`

Crea un producto base (sin variantes — las variantes se crean aparte).

**Request Body:**
```json
{
  "nombre": "Camiseta Polo",
  "categoria": "Camisetas",
  "codigoBase": "CPV6",
  "tela": "Algodón",
  "genero": "Unisex"
}
```

**Response:** `200` con el Product creado.

#### `DELETE /api/products/:id`

Elimina un producto y TODAS sus variantes asociadas.

**Response:** `200`
```json
{
  "success": true,
  "deletedVariants": 5
}
```

---

### 6. Variantes

#### `POST /api/variants`

Crea una variante de producto.

**Request Body:**
```json
{
  "sku": "CPV6-ROJ-M",
  "color": "Rojo",
  "talla": "M",
  "costo": 8.50,
  "margen": 4.00,
  "precioVenta": 12.50,
  "stock": 50,
  "stockMinimo": 10,
  "productId": "clx..."
}
```

**Response:** `200` con la Variant creada.

#### `PATCH /api/variants`

Actualiza parcialmente una variante. Soporta incremento relativo de stock.

**Request Body:**
```json
{
  "id": "clx...",
  "stockIncrement": 10,
  "precioVenta": 15.00
}
```

**Campos soportados:** `id` (requerido), `stockIncrement`, `costo`, `imagenUrl`, `margen`, `precioVenta`, `stockMinimo`.

**Nota:** `stockIncrement` es relativo. Si la variante tiene stock 50 y envías `stockIncrement: 10`, queda en 60. Si envías `stockIncrement: -5`, queda en 45.

**Response:** `200` con la Variant actualizada.

#### `DELETE /api/variants/:id`

Elimina una variante por ID.

**Response:** `200` `{ "success": true }`

---

### 7. Ventas

#### `GET /api/sales`

Lista todas las ventas con cliente, items y pagos incluidos, ordenadas por fecha descendente.

**Response:** `200` — Array de objetos Sale con relaciones.

#### `POST /api/sales`

Crea una venta completa (transacción atómica).

**Request Body:**
```json
{
  "clientId": "clx...",
  "total": 125.50,
  "iva": 15.06,
  "metodo": "cash",
  "items": [
    {
      "sku": "CPV6-ROJ-M",
      "nombre": "Camiseta Polo",
      "variante": "Rojo / M",
      "precio": 25.10,
      "cantidad": 5
    }
  ]
}
```

**Lógica interna (transacción):**
1. Captura `costoHistorico` de cada variante por SKU
2. Genera número de factura: `"FAC-{Date.now()}"`
3. Estado: `"PAGADO"` si método es cash/transfer/card; `"PENDIENTE"` si es credit
4. Descuenta stock de cada variante
5. Si no es crédito: busca cuenta bancaria correspondiente y deposita
6. Registra en auditoría

**Response:** `200` con la Sale creada.

---

### 8. Pagos

#### `POST /api/sales/payments`

Registra un pago contra una factura. Acepta `multipart/form-data` (por el comprobante).

**Request Body (multipart):**

| Campo | Tipo | Requerido | Descripción |
|---|---|---|---|
| `saleId` | string | Sí | ID de la venta |
| `monto` | number | Sí | Monto del pago |
| `metodo` | string | Sí | cash, transfer, card |
| `registradoPor` | string | Sí | "vendedor" o "contabilidad" |
| `isApproved` | string | No | "true" para pago directo |
| `comprobante` | file | No | Imagen del comprobante |

**Lógica:**
- Si `isApproved !== "true"`: crea Solicitud tipo `pago_venta` (pendiente de aprobación)
- Si `isApproved === "true"`: ejecuta el pago directamente
- Si hay comprobante y método es transferencia/tarjeta: guarda en `/uploads/`

**Response (con aprobación):** `200` con SalePayment creado.
**Response (sin aprobación):** `200` `{ "message": "Pago enviado a revision", "pending": true, "solicitud": {...} }`

---

### 9. Solicitudes (Bandeja de Aprobaciones)

#### `GET /api/solicitudes`

Lista todas las solicitudes ordenadas por fecha descendente.

**Response:** `200` — Array de objetos Solicitud.

#### `POST /api/solicitudes`

Crea una solicitud pendiente.

**Request Body:**
```json
{
  "tipo": "STOCK_UPDATE",
  "usuario": "bodega",
  "detalles": "Ajuste de stock: +10 unidades de CPV6-ROJ-M",
  "valorAfectado": "{\"variantId\":\"clx...\",\"stockDiff\":10}"
}
```

**Response:** `200` con la Solicitud creada (estado siempre "pendiente").

#### `PATCH /api/solicitudes`

Aprueba o rechaza una solicitud. **Este es el endpoint más complejo del sistema.**

**Request Body:**
```json
{
  "id": "clx...",
  "estado": "aprobada"
}
```

**Lógica al aprobar (según tipo):**

| Tipo | Acción Automática |
|---|---|
| `STOCK_UPDATE` | Actualiza stock y/o costo de la variante |
| `NOTA_CREDITO` | Crea CreditNote + reversa bancaria + posible anulación de venta |
| `pago_venta` | Ejecuta el pago (SalePayment + depósito bancario) |
| `gasto_operativo` | Crea el gasto y descuenta del presupuesto |

**Error si ya fue procesada:** `400` `{ "error": "La solicitud ya fue procesada anteriormente." }`

---

### 10. Configuración (Settings)

#### `GET /api/settings`

Obtiene todas las configuraciones como objeto key-value.

**Response:** `200`
```json
{
  "descuento_final": "0",
  "descuento_retail": "5",
  "descuento_wholesale": "10",
  "descuento_distributor": "15",
  "iva_rate": "15"
}
```

#### `POST /api/settings`

Guarda configuraciones (acepta objeto individual o array).

**Request Body (objeto):**
```json
{ "key": "iva_rate", "value": "15" }
```

**Request Body (array):**
```json
[
  { "key": "descuento_retail", "value": "5" },
  { "key": "descuento_wholesale", "value": "10" }
]
```

**Lógica:** Usa `upsert` — crea si no existe, actualiza si existe.

**Response (array):** `200` `{ "success": true, "count": 2 }`
**Response (objeto):** `200` con el Setting guardado.

---

## Resumen de Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/audit` | Listar auditoría |
| `POST` | `/api/audit` | Crear registro de auditoría |
| `GET` | `/api/bank-accounts` | Listar cuentas bancarias |
| `POST` | `/api/bank-accounts` | Crear cuenta bancaria |
| `GET` | `/api/clients` | Listar clientes |
| `POST` | `/api/clients` | Crear cliente |
| `GET` | `/api/finances` | Resumen financiero completo |
| `POST` | `/api/finances` | Crear gasto operativo |
| `POST` | `/api/finances/manage` | Acciones: budgets, deudas, payables |
| `GET` | `/api/products` | Listar productos con variantes |
| `POST` | `/api/products` | Crear producto base |
| `DELETE` | `/api/products/:id` | Eliminar producto + variantes |
| `GET` | `/api/sales` | Listar ventas |
| `POST` | `/api/sales` | Crear venta (transacción atómica) |
| `POST` | `/api/sales/payments` | Registrar pago (con comprobante) |
| `GET` | `/api/settings` | Obtener configuraciones |
| `POST` | `/api/settings` | Guardar configuraciones |
| `GET` | `/api/solicitudes` | Listar solicitudes |
| `POST` | `/api/solicitudes` | Crear solicitud |
| `PATCH` | `/api/solicitudes` | Aprobar/rechazar solicitud |
| `POST` | `/api/variants` | Crear variante |
| `PATCH` | `/api/variants` | Actualizar variante |
| `DELETE` | `/api/variants/:id` | Eliminar variante |
| `GET` | `/health` | Health check |

**Total: 23 endpoints**
