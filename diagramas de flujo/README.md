# Diagramas de Flujo — Alcahuete V11

Documentación visual de **cada proceso** del sistema. Cada archivo explica:
- El **flujo paso a paso** (diagrama Mermaid + versión en texto).
- **Qué hace cada paso** concreto en el código.
- **Dónde va cada variable** (entrada → API → servicio → tabla/campo de la base de datos).

> Los diagramas Mermaid se renderizan automáticamente en GitHub, GitLab,
> VS Code (extensión "Mermaid") y Obsidian. Debajo de cada diagrama hay
> la misma secuencia en texto plano para cualquier visor.

---

## Índice de procesos

| # | Proceso | Archivo | ¿Quién lo usa? |
|---|---------|---------|----------------|
| 01 | Inicio de sesión y roles | [`01-inicio-de-sesion.md`](./01-inicio-de-sesion.md) | Todos (LoginScreen) |
| 02 | **Registrar una VENTA** | [`02-venta.md`](./02-venta.md) | Ventas (POS) |
| 03 | **PAGO de factura** (con aprobación) | [`03-pago-de-factura.md`](./03-pago-de-factura.md) | Ventas + Contabilidad/Admin |
| 04 | **GASTO operativo** y presupuesto | [`04-gasto-operativo.md`](./04-gasto-operativo.md) | Contabilidad |
| 05 | **Aprobación de SOLICITUDES** | [`05-aprobacion-de-solicitudes.md`](./05-aprobacion-de-solicitudes.md) | Admin (bandeja) |
| 06 | **PRODUCTO y VARIANTE** | [`06-producto-y-variante.md`](./06-producto-y-variante.md) | Bodega/Admin |
| 07 | **CLIENTE** | [`07-cliente.md`](./07-cliente.md) | Ventas/Admin |
| 08 | **CUENTA BANCARIA** | [`08-cuenta-bancaria.md`](./08-cuenta-bancaria.md) | Contabilidad |
| 09 | **Resumen FINANCIERO** | [`09-resumen-financiero.md`](./09-resumen-financiero.md) | Contabilidad/Admin |
| 10 | Auditoría y Configuración | [`10-auditoria-y-configuracion.md`](./10-auditoria-y-configuracion.md) | Admin |

---

## Mapa general del sistema

```mermaid
flowchart LR
    subgraph Frontend["Frontend (React + Vite, :5173)"]
        A[LoginScreen] --> B[DashboardLayout]
        B --> D1[AdminDashboard]
        B --> D2[BodegaDashboard]
        B --> D3[VentasDashboard]
        B --> D4[ContabilidadDashboard]
    end

    subgraph API["Backend (Express, :4000)"]
        R[Routes /api/*]
        C[Controllers]
        S[Services - lógica de negocio]
    end

    subgraph DB["Base de datos local (PostgreSQL :5433 / sandav)"]
        T[(18 modelos Prisma)]
    end

    D1 --> R
    D2 --> R
    D3 --> R
    D4 --> R
    R --> C --> S --> T
```

### ¿Cómo viaja un dato de punta a punta?

1. El **frontend** (React) muestra el formulario y dispara `fetch()` con la ruta relativa (`/api/ventas`, `/api/products`, etc.).
2. **Vite** proxya la petición al backend: `/api` y `/uploads` → `http://localhost:4000`.
3. **Express** (`routes/index.ts`) enruta al controlador correcto.
4. El **controlador** valida/extrae los datos y llama al **servicio**.
5. El **servicio** contiene la lógica (transacciones, cálculos, auditoría) y usa **Prisma**.
6. **Prisma** escribe/lee en la base **PostgreSQL local** (modelos de `prisma/schema.prisma`).

### Reglas transversales que se repiten en todos los procesos

- **Transacciones atómicas**: las operaciones que tocan varias tablas (ventas, pagos, gastos, notas de crédito) usan `prisma.$transaction` → si un paso falla, **todo se revierte** (rollback).
- **Auditoría**: la mayoría de procesos escribe un `AuditLog` al final para rastrear quién hizo qué.
- **Solicitudes (bandeja)**: operaciones que necesitan visto bueno (pago no aprobado, gasto pendiente, nota de crédito, ajuste de stock) **no tocan la BD final** hasta que el Admin las aprueba; se guardan en `Solicitud` con el detalle en `valorAfectado` (JSON).
- **Movimientos bancarios**: cualquier cambio de saldo genera un `BankMovement` con `saldoAnterior` y `saldoNuevo` (trazabilidad de caja).
