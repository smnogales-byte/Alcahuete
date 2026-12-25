# 09 — Guía de Desarrollo

## Visión General

Este documento explica cómo extender y mantener el sistema Alcahuete V11, incluyendo convenciones de código, estructura y patrones a seguir.

---

## Convenciones de Código

### Backend (TypeScript)

| Convención | Ejemplo |
|---|---|
| **Archivos** | `nombre-descriptivo.service.ts` (kebab-case) |
| **Interfaces** | `CreateSaleInput`, `PaymentInput` (PascalCase + prefijo) |
| **Funciones** | `camelCase` — `list()`, `create()`, `remove()` |
| **Variables** | `camelCase` — `facturaNo`, `costoHistorico` |
| **Constantes** | `UPPER_SNAKE_CASE` — `UPLOADS_DIR` |
| **Exports** | Objeto con métodos — `export const productsController = { list, create, remove }` |
| **Respuestas** | Siempre `res.status(200).json(data)` o `res.status(500).json({ error: ... })` |

### Frontend (TypeScript + React)

| Convención | Ejemplo |
|---|---|
| **Componentes** | `PascalCase.tsx` — `LoginScreen.tsx`, `BodegaDashboard.tsx` |
| **Hooks** | `useRole()`, `useSearchParams()` (prefijo `use`) |
| **Interfaces** | `PascalCase` en `types.ts` — `Product`, `Variant`, `Client` |
| **Estilos** | Tailwind CSS utility-first (no CSS modules) |
| **Imports** | Alias `@/` apunta a `src/` |

---

## Cómo Agregar un Nuevo Endpoint

### Paso 1: Crear el Service

```typescript
// backend/src/services/mi-nuevo.service.ts
import prisma from "../config/database";

export const miNuevoService = {
  async list() {
    return prisma.miModelo.findMany({
      orderBy: { fecha: "desc" },
    });
  },

  async create(data: CreateMiModeloInput) {
    return prisma.miModelo.create({ data });
  },
};
```

### Paso 2: Crear el Controller

```typescript
// backend/src/controllers/mi-nuevo.controller.ts
import { miNuevoService } from "../services/mi-nuevo.service";

export const miNuevoController = {
  async list(_req: any, res: any) {
    try {
      const data = await miNuevoService.list();
      res.json(data);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async create(req: any, res: any) {
    try {
      const data = await miNuevoService.create(req.body);
      res.json(data);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },
};
```

### Paso 3: Agregar la Ruta

```typescript
// backend/src/routes/index.ts
import { miNuevoController } from "../controllers/mi-nuevo.controller";

// Agregar las rutas:
router.get("/mi-nuevo", miNuevoController.list);
router.post("/mi-nuevo", miNuevoController.create);
```

### Paso 4: Agregar la Interfaz en Frontend

```typescript
// frontend/src/lib/types.ts
export interface MiModelo {
  id: string;
  nombre: string;
  // ... demás campos
}
```

### Paso 5: Agregar la Función API

```typescript
// frontend/src/services/api.ts
getMiModelo: () => request<MiModelo[]>("/api/mi-nuevo"),
createMiModelo: (payload: any) => request<MiModelo>("/api/mi-nuevo", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(payload),
}),
```

---

## Cómo Agregar un Nuevo Modelo en Prisma

### Paso 1: Definir en schema.prisma

```prisma
// backend/prisma/schema.prisma
model MiModelo {
  id        String   @id @default(cuid())
  nombre    String
  createdAt DateTime @default(now())
}
```

### Paso 2: Sincronizar con la BD

```bash
cd backend
npx prisma db push
```

### Paso 3: Regenerar el Cliente

```bash
npx prisma generate
```

### Paso 4: Importar el Tipo

```typescript
// backend/src/models/index.ts
// Agregar: export type { MiModelo } from "@prisma/client";
```

---

## Cómo Agregar un Nuevo Dashboard

### Paso 1: Crear el Componente

```tsx
// frontend/src/components/MiDashboard.tsx
import { useState, useEffect } from "react";
import { api } from "@/services/api";

export default function MiDashboard() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getMisDatos().then(setData).finally(() => setLoading(false));
  }, []);

  if (loading) return <div>Cargando...</div>;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">Mi Dashboard</h1>
      {/* contenido */}
    </div>
  );
}
```

### Paso 2: Agregar al Router

```tsx
// frontend/src/pages/HomePage.tsx
import MiDashboard from "@/components/MiDashboard";

// Dentro del switch del rol:
case "mi-rol":
  return <MiDashboard />;
```

### Paso 3: Agregar al Sidebar

```tsx
// frontend/src/components/Sidebar.tsx
// Agregar item al array de items del rol correspondiente:
{ id: "mi-tab", label: "Mi Módulo", icon: <MiIcon /> }
```

---

## Estructura de una Transacción Atómica

Cuando una operación toca múltiples tablas, siempre usar `prisma.$transaction()`:

```typescript
async createVenta(data: CreateSaleInput) {
  return prisma.$transaction(async (tx) => {
    // 1. Crear la venta
    const sale = await tx.sale.create({
      data: {
        facturaNo: `FAC-${Date.now()}`,
        clientId: data.clientId,
        total: data.total,
        iva: data.iva,
        metodo: data.metodo,
        estado: data.metodo === "credit" ? "PENDIENTE" : "PAGADO",
      },
    });

    // 2. Crear items y descontar stock
    for (const item of data.items) {
      await tx.saleItem.create({
        data: { saleId: sale.id, ...item, costoHistorico: costo },
      });
      await tx.variant.update({
        where: { sku: item.sku },
        data: { stock: { decrement: item.cantidad } },
      });
    }

    // 3. Depositar en banco (si no es crédito)
    if (data.metodo !== "credit") {
      await tx.bankAccount.update({
        where: { id: bankAccountId },
        data: { balance: { increment: data.total } },
      });
      await tx.bankMovement.create({
        data: { tipo: "INGRESO", monto: data.total, ... },
      });
    }

    return sale;
    // Si algo falla en cualquier paso, TODO se revierte
  });
}
```

---

## Patrones de Respuesta del Backend

### Éxito con array
```json
// GET /api/products
[
  { "id": "...", "nombre": "...", ... },
  { "id": "...", "nombre": "...", ... }
]
```

### Éxito con objeto
```json
// POST /api/products
{ "id": "...", "nombre": "...", ... }
```

### Éxito con mensaje
```json
// DELETE /api/variants/:id
{ "success": true }
```

### Error
```json
// Cualquier endpoint
{ "error": "Mensaje de error descriptivo" }
```

### Error de validación
```json
// POST /api/sales/payments
{ "error": "Datos invalidos" }
```

---

## Directrices Generales

### Sí hacer

- **Siempre usar transacciones** cuando una operación toca múltiples tablas
- **Capturar costoHistorico** al momento de la venta (no al consultar)
- **Usar CUIDs** como IDs (no auto-incrementales)
- **Manejar errores** con try/catch en controllers
- **Registrar auditoría** para operaciones importantes
- **Validar que la solicitud esté pendiente** antes de procesarla

### No hacer

- **No crear endpoints sin auth** sin pensar en seguridad
- **No hardcodear IDs** en el frontend
- **No hacer queries N+1** (usar `include` de Prisma)
- **No modificar `costoHistorico`** después de creado
- **No saltar el flujo de aprobaciones** para operaciones críticas
- **No hacer commit sin probar** los cambios

---

## debugging Tips

### Backend

```bash
# Ver logs de Prisma en consola
DATABASE_URL="...&logging=true" npm run dev

# Inspeccionar la BD directamente
npx prisma studio

# Ver queries SQL generadas
LOG=query npm run dev
```

### Frontend

```bash
# Ver proxy requests en la consola de Vite
# Las llamadas a /api aparecen en el terminal de Vite

# Verificar que el proxy funciona
curl http://localhost:5174/api/products
# Debe retornar los mismos datos que http://localhost:4001/api/products
```

### Base de Datos

```bash
# Conectar directamente a PostgreSQL
psql -U santiago -p 5433 -d sandav

# Ver tablas
\dt

# Ver estructura de una tabla
\d Product

# Contar registros
SELECT COUNT(*) FROM "Variant";
```
