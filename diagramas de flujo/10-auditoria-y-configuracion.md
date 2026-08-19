# 10. Proceso: Auditoría y Configuración

**Archivos involucrados:**
- Frontend: `frontend/src/context/AuditContext.tsx` y `frontend/src/components/AdminDashboard.tsx`
- API: `GET/POST /api/audit`, `GET/POST /api/settings`
- Backend: `backend/src/services/audit.service.ts` y `backend/src/services/settings.service.ts`
- Base de datos: `AuditLog`, `Setting`

---

## 1. Diagrama de flujo — Auditoría

```mermaid
flowchart TD
    A([Cualquier operación importante<br/>venta, pago, ajuste, etc.]) --> B[se escribe AuditLog<br/>usuario, accion, entidad, detalles, tipo]
    B --> C[INSERT en AuditLog con fecha]
    C --> D([Admin abre el módulo de auditoría])
    D --> E[GET /api/audit]
    E --> F[Lee todos los logs<br/>ordenados por fecha desc]
    F --> G([Muestra el historial completo ✔])
```

### Misma secuencia en texto plano (auditoría)

```
INICIO
  1. Una operación genera un registro de auditoría (usuario, acción, entidad, detalles, tipo)
  2. Se inserta AuditLog con la fecha actual
  3. El Admin consulta GET /api/audit y ve el historial ordenado de más reciente a más antiguo
FIN
```

---

## 2. Diagrama de flujo — Configuración (Ajustes)

```mermaid
flowchart TD
    A([Admin guarda un ajuste<br/>key, value]) --> B[POST /api/settings]
    B --> C[settingsService.save<br/>upsert por key]
    C --> D{¿existe la key?}
    D -- Sí --> E[UPDATE: value = nuevo]
    D -- No --> F[INSERT: key, value]
    E --> G([GET /api/settings<br/>devuelve objeto clave→valor ✔])
    F --> G
```

### Misma secuencia en texto plano (configuración)

```
INICIO (guardar)
  1. Se recibe { key, value } (o un arreglo de varias claves)
  2. Por cada clave se hace un UPSERT:
       - si la clave ya existe → se actualiza el valor
       - si no existe → se crea
FIN

INICIO (leer)
  1. GET /api/settings lee todas las filas
  2. Las convierte a un objeto { clave: valor } para el frontend
FIN
```

---

## 3. ¿Dónde va cada variable?

**Auditoría (`AuditLog`):**
| Variable | Adónde va | Ejemplo real en el sistema |
|----------|-----------|----------------------------|
| `usuario` | `AuditLog.usuario` | `"Vendedor Web"` (en la venta), `"Bodega"`, `"Contabilidad"` |
| `accion` | `AuditLog.accion` | `"Venta Generada"` |
| `entidad` | `AuditLog.entidad` | `"Factura FAC-123456"` |
| `detalles` | `AuditLog.detalles` | `"Venta $45.00 (cash) → Depositado en banco"` |
| `tipo` | `AuditLog.tipo` | `"venta"`, `"pago"`, `"inventario"`, etc. |
| _auto_ | `AuditLog.fecha` | `@default(now())` |

**Configuración (`Setting`):**
| Variable | Adónde va | Notas |
|----------|-----------|-------|
| `key` | `Setting.key` (**único**) | Identificador del ajuste |
| `value` | `Setting.value` | Siempre string (se convierte con `.toString()`) |

---

## 4. Cómo se usa la configuración en la práctica

- **Lectura:** `GET /api/settings` reduce las filas a `{ key: value, ... }` para consumir fácilmente desde el frontend.
- **Escritura múltiple:** `POST /api/settings` acepta un arreglo `[{key, value}, ...]` y hace todos los upserts (usado al guardar varios ajustes de una vez).
- **Tema/colores por rol:** el frontend guarda colores personalizados en `localStorage` (`theme_colors`) y los aplica con `updateTheme()` en `RoleContext`, independiente de esta tabla.

---

## Índice de variables globales usadas en todo el sistema

| Concepto | Tabla(s) donde vive | Quién lo escribe |
|----------|---------------------|------------------|
| Costo real de inventario | `Variant.costo` → `SaleItem.costoHistorico` | Bodega (variante) / venta (copia) |
| Precio de venta | `Variant.precioVenta` → `SaleItem.precio` | Bodega (variante) / venta (copia) |
| Stock | `Variant.stock` | Ventas (−), Bodega (ajustes) |
| Saldo bancario | `BankAccount.balance` + `BankMovement` | Ventas/pagos (+), Gastos (−), Notas crédito (−) |
| Estado de factura | `Sale.estado` (`PAGADO`/`PENDIENTE`/`ANULADO`) | Venta (crea), Pago (cierra), Nota crédito (anula) |
| Aprobaciones | `Solicitud.estado` + `valorAfectado` | Ventas/Contabilidad/Bodega (crean), Admin (resuelve) |
| Trazabilidad | `AuditLog` | Todos los procesos |
