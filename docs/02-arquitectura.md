# 02 — Arquitectura del Sistema

## Visión General

Alcahuete V11 usa una **arquitectura en capas** con separación clara entre presentación, lógica de negocio y persistencia de datos.

```
┌──────────────────────────────────────────────────────────────────┐
│                         PRESENTACIÓN                            │
│                    React 19 + Tailwind 4                        │
│                                                                  │
│  ┌──────────┐ ┌────────────┐ ┌───────────┐ ┌──────────────────┐  │
│  │  Login   │ │  Sidebar   │ │  TopBar   │ │   Dashboards     │  │
│  │  Screen  │ │ (por rol)  │ │ (notifs)  │ │ (4 por rol)      │  │
│  └──────────┘ └────────────┘ └───────────┘ └──────────────────┘  │
├──────────────────────────────────────────────────────────────────┤
│                      LÓGICA DE NEGOCIO                          │
│                 Express 4 + TypeScript                           │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐    │
│  │  Routes → Controllers → Services → Prisma                │    │
│  │                                                          │    │
│  │  10 Controllers    │    10 Services                      │    │
│  │  (endpoints)       │    (lógica + BD)                    │    │
│  └──────────────────────────────────────────────────────────┘    │
├──────────────────────────────────────────────────────────────────┤
│                       PERSISTENCIA                              │
│              Prisma 6 ORM + PostgreSQL 16                       │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐    │
│  │  16 modelos  │  schema.prisma  │  Migrations             │    │
│  └──────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────┘
```

---

## Arquitectura del Backend

### Capas

```
HTTP Request
    │
    ▼
┌─────────────┐
│   Routes    │  ← Define qué URL ejecuta qué función
│ index.ts    │     GET /api/products → productsController.list
└──────┬──────┘
       │
       ▼
┌─────────────┐
│ Controllers │  ← Recibe request, valida, llama al service, retorna response
│ .controller │     Nota: Multer se configura aquí para uploads
│    .ts      │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  Services   │  ← Lógica de negocio pura. Transacciones, cálculos, reglas
│  .service   │     Ejemplo: crear venta = transacción atómica de 6 pasos
│    .ts      │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Prisma    │  ← ORM que genera SQL. Schema define 16 modelos
│   Client    │     Conexión singleton en config/database.ts
└──────┬──────┘
       │
       ▼
┌─────────────┐
│ PostgreSQL  │  ← Base de datos relacional, puerto 5433, BD "sandav"
│    16       │
└─────────────┘
```

### Patrón de Requests

```
Client (fetch) → Express Router → Controller (req, res) → Service (lógica) → Prisma → PostgreSQL
                                                  ↓
                                         Controller envía response JSON
                                                  ↓
Client (fetch) ← 200 { data } o 500 { error: "..." }
```

### Gestión de Archivos (Uploads)

El sistema usa **Multer** para subir comprobantes de pago:

```
POST /api/sales/payments (multipart/form-data)
    │
    ├── campo "comprobante" → Multer → /uploads/{timestamp}-{filename}
    │
    └── campos restantes → Controller → Service → BD
```

Directorio: `{backend_cwd}/uploads/` (creado automáticamente si no existe).

---

## Arquitectura del Frontend

### Componentes Principales

```
main.tsx
  └── BrowserRouter
        └── Providers (RoleProvider + AuditProvider)
              └── App.tsx
                    └── HomePage.tsx (router por rol)
                          │
                          ├── Si no autenticado → LoginScreen
                          │
                          └── Si autenticado → DashboardLayout
                                │
                                ├── Sidebar (navegación por rol)
                                ├── TopBar (notificaciones, logout)
                                └── Contenido principal (según tab activo)
                                      │
                                      ├── admin: AdminDashboard
                                      ├── bodega: BodegaDashboard
                                      ├── ventas: VentasDashboard
                                      └── contabilidad: ContabilidadDashboard
```

### Sistema de Navegación

El frontend usa **query params** (no rutas anidadas) para la navegación:

| URL | Tab Visible | Dashboard |
|---|---|---|
| `/?tab=dashboard` | Dashboard | AdminDashboard |
| `/?tab=solicitudes` | Solicitudes | AdminDashboard |
| `/?tab=ventas` | Ventas | AdminDashboard |
| `/?tab=contabilidad` | Contabilidad | ContabilidadDashboard |
| `/?tab=inventario` | Inventario | BodegaDashboard |
| `/?tab=pos` | POS | VentasDashboard |
| `/?tab=resumen` | Resumen | ContabilidadDashboard |

### Proxy de Desarrollo

Vite actúa como proxy inverso para evitar problemas de CORS:

```ts
// vite.config.ts
server: {
  port: 5174,
  host: true,          // Accesible desde otros equipos en LAN
  proxy: {
    '/api': 'http://localhost:4001',
    '/uploads': 'http://localhost:4001',
  }
}
```

Las llamadas `fetch('/api/products')` se redirigen automáticamente al backend.

---

## Datos que Viajan entre Capas

### Frontend → Backend

```json
// POST /api/sales (crear venta)
{
  "clientId": "cuid_del_cliente",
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

### Backend → Frontend

```json
// GET /api/finances (resumen financiero)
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

---

## Patrones de Diseño Utilizados

### 1. Singleton (Database)
```ts
// config/database.ts
const prisma = new PrismaClient();
export default prisma;
// Una sola instancia compartida por todo el backend
```

### 2. Repository Pattern (Services)
Cada service encapsula toda la lógica de acceso a una tabla:
- `product.service.ts` → tabla Product + Variant
- `sale.service.ts` → tabla Sale + SaleItem + BankMovement
- `finance.service.ts` → Budget + Expense + BankAccount + Debt + Sale + AccountsPayable

### 3. Transacciones Atómicas
Operaciones críticas usan `prisma.$transaction()` para garantizar consistencia:

```ts
// Ejemplo: Crear venta
await prisma.$transaction(async (tx) => {
  // 1. Crear factura
  // 2. Crear items
  // 3. Descontar stock
  // 4. Depositar en banco
  // 5. Registrar auditoría
  // Si algo falla, TODO se revierte
});
```

### 4. Motor de Aprobaciones
Operaciones críticas no se ejecutan directamente — crean una **Solicitud** pendiente:
- Pago de venta → Solicitud tipo `pago_venta`
- Gasto que excede presupuesto → Solicitud tipo `gasto_operativo`
- Ajuste de stock → Solicitud tipo `STOCK_UPDATE`
- Nota de crédito → Solicitud tipo `NOTA_CREDITO`

El admin aprueba/rechaza desde la bandeja de solicitudes.

---

## Flujo de Datos en una Venta Completa

```
1. Vendedor selecciona cliente → POST /api/sales
        │
2. Backend crea transacción atómica:
   ├── Crea Sale (facturaNo: "FAC-{timestamp}")
   ├── Crea SaleItems (con costo histórico)
   ├── Descuenta stock de cada Variant
   ├── Deposita en BankAccount (si no es crédito)
   └── Crea AuditLog
        │
3. Backend retorna Sale creada → Frontend muestra factura
        │
4. Si es crédito: estado = "PENDIENTE"
   └── Cliente paga después → POST /api/sales/payments
       ├── Si requiere aprobación → Solicitud → Admin aprueba
       └── Si no → Pago directo → BankMovement + posible cierre
```
