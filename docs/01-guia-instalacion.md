# 01 — Guía de Instalación

## Requisitos Previos

| Componente | Versión Mínima | Instalación |
|---|---|---|
| **Node.js** | 18+ | `brew install node` |
| **npm** | 9+ (viene con Node) | — |
| **PostgreSQL** | 16 | `brew install postgresql@16` |
| **Homebrew** | latest | `/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"` |

### Verificar requisitos

```bash
node --version    # Debe mostrar v18+
npm --version     # Debe mostrar 9+
psql --version    # Debe mostrar 16.x
```

---

## Instalación Paso a Paso

### 1. Clonar o copiar el proyecto

```bash
cd /Users/santiago/Documents/Sandavb/Proyecto
# El proyecto ya está en "Programa V11/"
```

### 2. Instalar dependencias del Backend

```bash
cd "Programa V11/backend"
npm install
```

Esto instala: Express, Prisma, TypeScript, Multer, dotenv, cors, tsx.

### 3. Instalar dependencias del Frontend

```bash
cd "../frontend"
npm install
```

Esto instala: React, Vite, Tailwind CSS, React Router, lucide-react, @zxing/library.

### 4. Configurar Base de Datos

El archivo `backend/.env` ya está configurado para PostgreSQL local:

```env
DATABASE_URL="postgresql://santiago@localhost:5433/sandav"
PORT=4001
NODE_ENV=development
```

**Si PostgreSQL no está corriendo en el puerto 5433:**

```bash
# Iniciar PostgreSQL con Homebrew
brew services start postgresql@16

# Crear la base de datos (si no existe)
psql -U santiago -p 5433 -c "CREATE DATABASE sandav;"
```

### 5. Generar el cliente de Prisma

```bash
cd backend
npx prisma generate
```

Esto genera el cliente Prisma en `node_modules/.prisma/client/` basado en el schema.

### 6. Crear las tablas en la BD

```bash
npx prisma db push
```

Esto sincroniza el schema.prisma con la base de datos, creando/modificando tablas.

### 7. (Opcional) Cargar datos de prueba

```bash
npx prisma db seed
```

Esto ejecuta `src/database/seeders/seed.ts` que puebla la BD con productos, variantes, clientes, cuentas bancarias, presupuestos, gastos, deudas y ventas de ejemplo.

---

## Inicio del Sistema

### Opción A: Script automático (recomendado)

```bash
cd "Programa V11"
chmod +x Iniciar_Programa.sh
./Iniciar_Programa.sh
```

El script hace todo automáticamente:
1. Verifica/Inicia PostgreSQL en puerto 5433
2. Ejecuta `prisma generate`
3. Levanta backend en puerto 4001
4. Levanta frontend en puerto 5174
5. Abre el navegador automáticamente

### Opción B: Inicio manual (dos terminales)

**Terminal 1 — Backend:**
```bash
cd "Programa V11/backend"
npm run dev
# → "API Alcahuete escuchando en http://localhost:4001"
```

**Terminal 2 — Frontend:**
```bash
cd "Programa V11/frontend"
npm run dev
# → Vite dev server en http://localhost:5174
```

---

## Verificar que Funciona

1. Abrir `http://localhost:5174` en el navegador
2. Ver la pantalla de login de Alcahuete
3. Login con: `admin` y la contraseña inicial definida en `ADMIN_INITIAL_PASSWORD` (`backend/.env`)
4. Ver el dashboard de administración

### Health Check del Backend

```bash
curl http://localhost:4001/health
# → {"status":"ok","db":true}
```

---

## Puertos del Sistema

| Servicio | Puerto | Descripción |
|---|---|---|
| PostgreSQL | 5433 | Base de datos |
| Backend | 4001 | API REST |
| Frontend | 5174 | Aplicación web |

> **Nota:** El frontend usa un proxy de Vite que redirige `/api` y `/uploads` al backend en puerto 4001.

---

## Estructura de Archivos Clave

```
Programa V11/
├── Iniciar_Programa.sh          # Lanzador automático
├── backend/
│   ├── .env                     # Variables de entorno (NO compartir)
│   ├── prisma/schema.prisma     # Modelo de datos
│   └── src/                     # Código del servidor
├── frontend/
│   ├── vite.config.ts           # Configuración Vite + proxy
│   └── src/                     # Código React
├── docs/                        # Esta documentación
├── diagramas de flujo/          # Diagramas Mermaid de procesos
├── Cambios/                     # Changelog del proyecto
└── capturas/                    # Screenshots responsivos
```

---

## Solución de Problemas

### "Cannot find module @prisma/client"
```bash
cd backend && npx prisma generate
```

### "Port 5433 already in use"
```bash
lsof -ti:5433 | xargs kill -9
```

### "Error: listen EADDRINUSE: port 4001"
```bash
lsof -ti:4001 | xargs kill -9
```

### PostgreSQL no inicia
```bash
brew services restart postgresql@16
```

### Frontend no conecta al backend
Verificar que `vite.config.ts` tenga el proxy configurado:
```ts
server: {
  proxy: {
    '/api': 'http://localhost:4001',
    '/uploads': 'http://localhost:4001',
  }
}
```
