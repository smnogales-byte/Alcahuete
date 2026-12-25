# 08 — Scripts y Utilidades

## Visión General

El proyecto incluye varios scripts de utilidad para administración de la base de datos, pruebas y lanzamiento del sistema.

---

## 1. Iniciar_Programa.sh — Lanzador del Sistema

**Ubicación:** `/Programa V11/Iniciar_Programa.sh`

Script Bash que levanta todo el sistema de forma automática.

### Qué hace (paso a paso)

```
1. Detecta la ubicación del proyecto automáticamente
   ROOT="$(cd "$(dirname "$0")" && pwd)"
   │
2. Verifica si PostgreSQL está corriendo en puerto 5433
   │  Si no está corriendo: lo inicia con Homebrew
   │  brew services start postgresql@16
   │
3. Ejecuta prisma generate en el backend
   │  npx prisma generate
   │  (Genera el cliente de Prisma actualizado)
   │
4. Inicia el backend en modo watch
   │  cd backend && npm run dev
   │  (tsx watch src/server.ts — hot reload)
   │
5. Inicia el frontend
   │  cd frontend && npm run dev
   │  (Vite dev server en puerto 5174)
   │
6. Espera a que el frontend responda (hasta 120 segundos)
   │  curl http://localhost:5174
   │
7. Abre el navegador automáticamente
   │  open http://localhost:5174
   │
8. Trap de Ctrl+C: mata ambos procesos limpiamente
   │  kill -TERM -- -PGID (grupos de procesos)
```

### Uso

```bash
cd "Programa V11"
chmod +x Iniciar_Programa.sh  # Solo la primera vez
./Iniciar_Programa.sh
```

### Combinaciones de Teclas

| Tecla | Acción |
|---|---|
| `Ctrl+C` | Detiene backend y frontend, cierra el script |

---

## 2. seed.ts — Carga de Datos de Prueba

**Ubicación:** `backend/src/database/seeders/seed.ts`

### Qué hace

Puebla la base de datos con datos de ejemplo para testing y desarrollo.

### Datos que crea

| Entidad | Cantidad | Descripción |
|---|---|---|
| Products | ~5-10 | Diferentes categorías (camisetas, pantalones, etc.) |
| Variants | ~20-30 | Diferentes colores y tallas por producto |
| Clients | ~5 | Un cliente de cada tipo (final, retail, wholesale, distributor) |
| BankAccounts | 2-3 | Efectivo + cuentas bancarias |
| Budgets | 3-4 | Presupuestos para diferentes áreas |
| Expenses | ~5 | Gastos de ejemplo |
| Debts | 1-2 | Préstamos bancarios de ejemplo |
| Sales | ~3-5 | Ventas pagadas y pendientes |

### Uso

```bash
cd backend
npx prisma db seed
```

### Configuración

El seed se ejecuta automáticamente cuando se ejecuta `prisma db push --seed` o `prisma db seed`. La configuración está en `package.json`:

```json
{
  "prisma": {
    "seed": "tsx src/database/seeders/seed.ts"
  }
}
```

---

## 3. migrate-supabase.ts — Migración desde Supabase

**Ubicación:** `backend/src/database/seeders/migrate-supabase.ts`

### Qué hace

Migra todos los datos desde una instancia de Supabase (nube) a la base de datos local.

### Orden de Migración (respetando dependencias FK)

```
1. Products (sin dependencias)
2. Variants (depende de Products)
3. Clients (sin dependencias)
4. BankAccounts (sin dependencias)
5. Budgets (sin dependencias)
6. Sales (depende de Clients)
7. SaleItems (depende de Sales)
8. SalePayments (depende de Sales)
9. CreditNotes (depende de Sales)
10. Expenses (depende de Budgets y BankAccounts)
11. BankMovements (depende de BankAccounts)
12. Debts (sin dependencias)
13. AccountsPayable (sin dependencias)
14. Solicitudes (sin dependencias)
15. AuditLogs (sin dependencias)
16. Settings (sin dependencias)
```

### Características

- **Preserva IDs:** Mantiene los IDs originales de Supabase
- **Preserva fechas:** No cambia las fechas de creación
- **Preserva relaciones:** El orden de inserción garantiza que las foreign keys sean válidas
- **Modo verbose:** Muestra el progreso de cada tabla migrada

### Uso

```bash
cd backend
npm run db:migrate:data
# o directamente:
tsx src/database/seeders/migrate-supabase.ts
```

### Requisitos

- Variable `SUPABASE_DATABASE_URL` en `.env` con la URL de conexión a Supabase
- La base de datos local debe estar creada y sincronizada con `prisma db push`

---

## 4. smoke.ts — Prueba de Humo

**Ubicación:** `backend/src/tests/smoke.ts`

### Qué hace

Verifica que la base de datos esté funcionando correctamente contando registros en las tablas principales.

### Tablas que verifica

| Tabla | Qué valida |
|---|---|
| Product | Que existan productos |
| Variant | Que existan variantes |
| Client | Que existan clientes |
| Sale | Que existan ventas |
| BankAccount | Que existan cuentas bancarias |
| AuditLog | Que existan registros de auditoría |

### Uso

```bash
cd backend
npx tsx src/tests/smoke.ts
```

### Salida esperada

```
✓ Product: 8 registros
✓ Variant: 24 registros
✓ Client: 5 registros
✓ Sale: 3 registros
✓ BankAccount: 2 registros
✓ AuditLog: 15 registros

Todas las tablas verificadas correctamente.
```

---

## 5. Scripts npm del Backend

Definidos en `backend/package.json`:

| Script | Comando | Descripción |
|---|---|---|
| `dev` | `tsx watch src/server.ts` | Inicia el backend en modo watch (hot reload) |
| `db:push` | `prisma db push` | Sincroniza schema.prisma con la BD |
| `db:seed` | `prisma db seed` | Ejecuta el seed de datos de prueba |
| `db:migrate:data` | `tsx src/database/seeders/migrate-supabase.ts` | Migra datos desde Supabase |

### Uso típico

```bash
# Desarrollo (con hot reload)
npm run dev

# Después de cambiar schema.prisma
npm run db:push

# Cargar datos de prueba
npm run db:seed

# Migrar desde Supabase
npm run db:migrate:data
```

---

## 6. Scripts npm del Frontend

Definidos en `frontend/package.json`:

| Script | Comando | Descripción |
|---|---|---|
| `dev` | `vite` | Inicia el dev server de Vite |
| `build` | `tsc -b && vite build` | Compila TypeScript + genera build de producción |
| `preview` | `vite preview` | Previsualiza el build de producción |

### Uso típico

```bash
# Desarrollo
npm run dev

# Build de producción
npm run build

# Previsualizar build
npm run preview
```

---

## 7. Comandos Útiles de Prisma

```bash
# Ver la interfaz de Prisma Studio (GUI para ver/editar datos)
npx prisma studio

# Regenerar el cliente Prisma (después de cambios en schema)
npx prisma generate

# Sincronizar schema con la BD (crea/modifica tablas)
npx prisma db push

# Resetear la BD (ELIMINA todos los datos)
npx prisma db push --force-reset

# Ver el SQL que Prisma generaría
npx prisma generate --no-engine
```

---

## 8. Variables de Entorno

### Backend (`.env`)

```env
# Base de datos principal (PostgreSQL local)
DATABASE_URL="postgresql://santiago@localhost:5433/sandav"

# Base de datos remota (Supabase — solo para migración)
SUPABASE_DATABASE_URL="postgresql://...supabase.co:5432/postgres"

# Puerto del servidor
PORT=4001

# Modo de ejecución
NODE_ENV=development
```

### Frontend

No usa variables de entorno — la configuración está en `vite.config.ts`:

```ts
server: {
  port: 5174,
  host: true,
  proxy: {
    '/api': 'http://localhost:4001',
    '/uploads': 'http://localhost:4001',
  }
}
```
