# 02. Proceso: Registrar una VENTA

**Archivos involucrados:**
- Frontend: `frontend/src/components/VentasDashboard.tsx` (Pantalla de Punto de Venta - POS)
- API: `POST /api/sales` → `backend/src/controllers/sales.controller.ts` → `backend/src/services/sale.service.ts`
- Base de datos: tablas `Sale`, `SaleItem`, `Variant`, `BankAccount`, `BankMovement`, `AuditLog`

---

## 1. Diagrama de flujo

```mermaid
flowchart TD
    A([Vendedor llena el POS<br/>cliente + productos + método]) --> B{Pulsa "Registrar Venta"}
    B --> C[POST /api/sales<br/>envía clientId, total, iva,<br/>metodo, items[]]
    C --> D[salesController.create]
    D --> E[Inicia TRANSACCIÓN<br/>prisma.$transaction]
    E --> F[Por CADA item:<br/>busca Variant por sku]
    F --> G[Guarda costo actual de la<br/>variante como costoHistorico]
    G --> H[Crea Sale factura<br/>FAC-<timestamp>]
    H --> I{Crea SaleItem[]<br/>con cada item}
    I --> J[Por CADA item:<br/>descuenta stock<br/>Variant.stock -= cantidad]
    J --> K{¿metodo = credit?}
    K -- No --> L[Busca cuenta bancaria<br/>cash→Efectivo<br/>transfer→Corriente]
    L --> M[BankAccount.balance += total]
    M --> N[Crea BankMovement INGRESO<br/>con saldoAnterior y saldoNuevo]
    K -- Sí --> O[Factura queda<br/>estado = PENDIENTE]
    N --> P[Crea AuditLog<br/>"Venta Generada"]
    O --> P
    P --> Q([Devuelve la venta creada])
    Q --> R{¿Algún paso falló?}
    R -- Sí --> S[ROLLBACK: no queda nada]
    R -- No --> T([Fin: venta registrada ✔])
    S --> T
```

### Misma secuencia en texto plano

```
INICIO → El vendedor llena el POS (cliente, productos con cantidad, método de pago)
  1. Frontend hace POST /api/sales
  2. Express enruta al controlador de ventas
  3. Se abre una transacción de base de datos
  4. Por cada producto: se busca la variante por su SKU y se captura su COSTO actual
  5. Se crea la FACTURA (Sale) con número FAC-<fecha>
  6. Se crean los items de la factura (SaleItem) con el costo histórico capturado
  7. Por cada producto: se descuenta la cantidad del STOCK
  8. Si NO es crédito:
       - busca cuenta bancaria (efectivo → cuenta tipo "Efectivo"; transferencia → "Corriente")
       - suma el total al saldo (BankAccount.balance)
       - registra movimiento INGRESO (BankMovement)
  9. Si ES crédito: la factura queda con estado PENDIENTE
 10. Se escribe el log de auditoría
 11. Se devuelve la venta → si algo falló, TODO se revierte (rollback)
FIN
```

---

## 2. Qué hace cada paso (explicación del código)

| Paso | Qué hace | Código |
|------|----------|--------|
| 1. Envío | El POS envía el cuerpo JSON al backend | `POST /api/sales` |
| 2. Enrutado | Express llama al controlador | `sales.controller.ts` |
| 3. Transacción | Se abre `prisma.$transaction(tx)`; todo lo de adentro es atómico | `sale.service.ts:36` |
| 4. Capturar costo | Por cada item busca `variant.findFirst({where:{sku}})` y guarda `costoHistorico = variante.costo` (si no existe la variante, usa 0) | `sale.service.ts:46-58` |
| 5. Factura | `sale.create` con `facturaNo = FAC-${Date.now()}`, estado `PENDIENTE` si método es crédito, si no `PAGADO` | `sale.service.ts:60-70` |
| 6. Items | Crea los `SaleItem` de la factura en la misma operación (`items: { create }`) | `sale.service.ts:68` |
| 7. Stock | `variant.updateMany` con `stock: { decrement: cantidad }` por cada item | `sale.service.ts:72-77` |
| 8. Banco | Si no es crédito: actualiza `balance += total`, `lastMove`, y crea `BankMovement` tipo `INGRESO` con saldo anterior/nuevo | `sale.service.ts:79-109` |
| 9. Crédito | Si el método es `credit`, no toca banco; la factura queda `PENDIENTE` | `sale.service.ts:67` |
| 10. Auditoría | Crea `AuditLog` (accion: "Venta Generada", tipo: "venta") | `sale.service.ts:111-121` |
| 11. Retorno/Rollback | Devuelve la venta; si cualquier paso lanza error, la transacción revierte **todo** | `prisma.$transaction` |

---

## 3. ¿Dónde va cada variable? (recorrido de una venta)

**Entrada** (JSON que envía el POS):

```json
{
  "clientId": "cmn4z...",
  "total": 45.00,
  "iva": 5.37,
  "metodo": "cash",
  "items": [
    { "sku": "CPV6-AZ-M", "nombre": "Camiseta Polo V6", "variante": "Azul / M", "precio": 45.00, "cantidad": 1 }
  ]
}
```

| Variable de entrada | Adónde va (tabla → campo) | Qué hace con ella |
|---------------------|---------------------------|-------------------|
| `clientId` | `Sale.clientId` (FK → `Client.id`) | Identifica a qué cliente pertenece la factura |
| `total` | `Sale.total` | Total de la venta; en efectivo/transferencia **también** se suma a `BankAccount.balance` y a `BankMovement.monto` |
| `iva` | `Sale.iva` | IVA calculado en el frontend; solo se guarda en la factura |
| `metodo` | `Sale.metodo` | Decide: `credit` → estado `PENDIENTE`; `cash` → busca cuenta tipo `Efectivo`; otro → busca cuenta tipo `Corriente` |
| `items[].sku` | `Variant.sku` (lectura) y `SaleItem.sku` | Con el SKU se localiza la variante para leer su costo y descontar stock |
| `items[].nombre` | `SaleItem.nombre` | Texto visible de la línea |
| `items[].variante` | `SaleItem.variante` | Descripción de la variante (color/talla) |
| `items[].precio` | `SaleItem.precio` | Precio unitario de la línea |
| `items[].cantidad` | `SaleItem.cantidad` y descuenta `Variant.stock` | Cantidad vendida; se resta del inventario |
| _(lectura)_ `Variant.costo` | `SaleItem.costoHistorico` | Costo real de la variante **en el momento de la venta** (para utilidad bruta exacta) |

**Valores que el sistema genera por su cuenta:**

| Variable generada | Adónde va | Valor |
|-------------------|-----------|-------|
| `facturaNo` | `Sale.facturaNo` | `FAC-<timestamp>` (único) |
| `estado` | `Sale.estado` | `PAGADO` o `PENDIENTE` según `metodo` |
| `saldoAnterior` / `saldoNuevo` | `BankMovement.saldoAnterior`, `BankMovement.saldoNuevo` | Saldo antes y después del ingreso |
| `concepto` / `referencia` | `BankMovement.concepto`, `BankMovement.referencia` | `Venta FAC-...` |
| `lastMove` | `BankAccount.lastMove` | `Venta FAC-...: +$total` |
| Log de auditoría | `AuditLog` | `usuario: "Vendedor Web"`, `accion: "Venta Generada"`, `tipo: "venta"` |

---

## 4. Efectos colaterales (lo que "toca" cada venta)

| Tabla | Efecto | Tipo de cambio |
|-------|--------|----------------|
| `Sale` | +1 factura | INSERT |
| `SaleItem` | +N líneas (una por producto) | INSERT |
| `Variant` | stock reducido por cada item | UPDATE |
| `BankAccount` | balance +total (si no es crédito) | UPDATE |
| `BankMovement` | +1 ingreso (si no es crédito) | INSERT |
| `AuditLog` | +1 registro | INSERT |

> **Importante:** el `total` que cobra el POS se usa como **saldo del banco**, pero el IVA solo es informativo de la factura. El costo de inventario no se descuenta de caja: solo se guarda como `costoHistorico` para el cálculo de utilidad del resumen financiero.
