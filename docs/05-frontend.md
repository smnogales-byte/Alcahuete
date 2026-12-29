# 05 — Frontend

## Visión General

El frontend es una **aplicación de una sola página (SPA)** construida con React 19, Vite 6 y Tailwind CSS 4. Cada rol tiene su propio dashboard con funcionalidades específicas.

---

## Stack Tecnológico

| Tecnología | Versión | Función |
|---|---|---|
| React | 19.2.4 | Biblioteca UI |
| React DOM | 19.2.4 | Renderizado en navegador |
| React Router DOM | 7.6.0 | Navegación SPA (query params) |
| Vite | 6.0.0 | Bundler + dev server + proxy |
| TypeScript | ^5 | Tipado estático |
| Tailwind CSS | 4.1.0 | Framework CSS utility-first |
| lucide-react | 0.577.0 | Iconos |
| @zxing/library | 0.23.0 | Escaneo de código de barras por cámara |

---

## Estructura de Carpetas

```
frontend/src/
├── main.tsx                  # Entry point (BrowserRouter + Providers)
├── App.tsx                   # Renderiza HomePage
├── globals.css               # Estilos globales + tema + animaciones
│
├── lib/
│   ├── types.ts              # Interfaces TypeScript (Product, Client, etc.)
│   └── useSearchParams.ts    # Wrapper para react-router-dom
│
├── context/
│   ├── Providers.tsx          # Envuelve RoleProvider + AuditProvider
│   ├── RoleContext.tsx         # Auth local + roles + temas por rol
│   └── AuditContext.tsx        # Estado global de logs de auditoría
│
├── services/
│   └── api.ts                # Capa de llamadas fetch() al backend
│
├── components/
│   ├── LoginScreen.tsx        # Pantalla de login
│   ├── Sidebar.tsx            # Barra lateral de navegación
│   ├── DashboardLayout.tsx    # Layout maestro (sidebar + topbar + contenido)
│   ├── TopBar.tsx             # Barra superior (notifs, logout, usuario)
│   ├── AdminDashboard.tsx     # Panel de administración
│   ├── BodegaDashboard.tsx    # Gestión de inventario
│   ├── VentasDashboard.tsx    # Terminal POS
│   └── ContabilidadDashboard.tsx  # Panel financiero
│
└── pages/
    └── HomePage.tsx           # Router por rol
```

---

## Componentes Principales

### `main.tsx` — Entry Point

```
BrowserRouter
  └── Providers
        └── App
              └── HomePage
```

Carga el provider de roles (autenticación) y el provider de auditoría antes de renderizar la app.

### `HomePage.tsx` — Router por Rol

Decide qué mostrar según el estado de autenticación:

```
¿Está autenticado?
  ├── NO → LoginScreen
  └── SÍ → DashboardLayout
              ├── Sidebar (navegación)
              ├── TopBar (header)
              └── Contenido (según tab activo)
                    ├── admin → AdminDashboard
                    ├── bodega → BodegaDashboard
                    ├── ventas → VentasDashboard
                    └── contabilidad → ContabilidadDashboard
```

### `DashboardLayout.tsx` — Layout Maestro

Layout responsivo con sidebar fijo en desktop y drawer overlay en móvil:

- **Desktop (>768px):** Sidebar fijo a la izquierda + main content con padding
- **Móvil (≤768px):** Sidebar oculto, se abre como overlay oscuro al tocar el botón de menú
- El contenido principal scrollea independientemente del sidebar

### `Sidebar.tsx` — Navegación por Rol

Cada rol ve diferentes items de navegación. La navegación se hace por query params (`?tab=xxx`).

| Rol | Items Visibles |
|---|---|
| `admin` | Dashboard, Solicitudes, Productos, Ventas, Contabilidad, Auditoría, Ajustes |
| `bodega` | Inventario General, Alertas de Stock |
| `contabilidad` | Resumen General, Ingresos, Gastos/Egresos, Presupuestos, Cuentas x Cobrar, Cuentas x Pagar, Bancos y Pasivos |
| `ventas` | POS/Nueva Venta, Historial de Ventas, Consultar Stock |

**Diseño:** 
- Fondo con color primario del rol
- Items con iconos de lucide-react
- Tab activo resaltado con `sidebar-item-active`
- Botón de cerrar en móvil (X)

### `TopBar.tsx` — Barra Superior

- Botón de menú hamburguesa (móvil)
- Badge de notificaciones (solicitudes pendientes con polling cada 15 segundos)
- Indicador del rol actual
- Botón de logout

### `LoginScreen.tsx` — Pantalla de Login

- Formulario con usuario + contraseña
- Diseño glassmorphism con elementos decorativos (blur, gradientes)
- Muestra hint de los 4 roles disponibles
- Si falla: mensaje de error "Usuario o contraseñas incorrectos"

---

## Dashboards Detallados

### AdminDashboard (`admin`)

Panel de control maestro con múltiples secciones:

| Tab | Contenido |
|---|---|
| `dashboard` | Vista general: métricas, actividad reciente |
| `solicitudes` | Bandeja de aprobaciones (pendientes/aprobadas/rechazadas) |
| `productos` | CRUD de productos y variantes |
| `ventas` | Historial de ventas y facturas |
| `contabilidad` | Reenvío a ContabilidadDashboard |
| `auditoria` | Logs de auditoría del sistema |
| `ajustes` | Configuración del sistema (descuentos, IVA) |

### BodegaDashboard (`bodega`)

Gestión de inventario con foco en operaciones diarias:

| Tab | Contenido |
|---|---|
| `inventario` | Lista de productos con variantes, búsqueda, edición |
| `alertas` | Productos con stock por debajo del mínimo |

**Funcionalidades destacadas:**
- **Panel lateral izquierdo** para crear productos base (formulario colapsable)
- **Paleta de colores visual** para seleccionar colores de variantes
- **Galería fotográfica** para gestionar imágenes de productos
- **Exportación CSV** del inventario
- **Ajuste de stock** con flujo de aprobación (crea Solicitud tipo `STOCK_UPDATE`)

### VentasDashboard (`ventas`)

Terminal POS completa para facturación:

| Tab | Contenido |
|---|---|
| `pos` | Terminal de venta: carrito, selección de cliente, pago |
| `historial` | Facturas emitidas con filtros |
| `stock` | Consulta de disponibilidad |

**Funcionalidades destacadas:**
- **Selección de tipología de cliente** con descuentos dinámicos (0%, 5%, 10%, 15%)
- **Consumidor Final** no recibe descuento
- **Búsqueda de productos** por nombre o código
- **Escáner de QR y código de barras** (`EscanerCamara`) con la cámara del dispositivo usando @zxing/library
  - Queda abierto para agregar varios productos; repetir el mismo pide tocar "Agregar otra igual"
  - Sin https (celular por la red local) el navegador no da video: se toma una foto del código
- **Cálculo de IVA** configurable (0%, 12%, 15%)
- **Métodos de pago:** efectivo, transferencia, crédito
- **Resumen sticky** en desktop, barra inferior expandible en móvil
- **Factura Tipo C** con datos del cliente
- **Notas de crédito** para devoluciones

### ContabilidadDashboard (`contabilidad`)

Panel financiero con métricas en tiempo real:

| Tab | Contenido |
|---|---|
| `resumen` | Métricas: utilidad bruta, neta, por cobrar, por pagar |
| `ingresos` | Detalle de ingresos por venta |
| `gastos` | Registro y consulta de gastos operativos |
| `presupuestos` | Control de presupuestos por área y período |
| `cxc` | Cuentas por cobrar (ventas a crédito) |
| `cxp` | Cuentas por pagar a proveedores |
| `bancos` | Gestión de cuentas bancarias con movimientos, préstamos |

---

## Capa de API (`services/api.ts`)

Wrapper de fetch con manejo de errores:

```ts
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  if (!res.ok) throw new Error(`Error ${res.status}`);
  return res.json();
}
```

**Funciones disponibles:**

| Función | Método HTTP | Endpoint |
|---|---|---|
| `api.getProducts()` | GET | `/api/products` |
| `api.getClients()` | GET | `/api/clients` |
| `api.getSales()` | GET | `/api/sales` |
| `api.createSale(payload)` | POST | `/api/sales` |
| `api.getFinances()` | GET | `/api/finances` |
| `api.createExpense(payload)` | POST | `/api/finances` |
| `api.manageFinances(action, payload)` | POST | `/api/finances/manage` |
| `api.getSolicitudes()` | GET | `/api/solicitudes` |
| `api.createSolicitud(payload)` | POST | `/api/solicitudes` |
| `api.updateSolicitud(id, estado)` | PATCH | `/api/solicitudes` |
| `api.getAuditLogs()` | GET | `/api/audit` |
| `api.createAuditLog(payload)` | POST | `/api/audit` |

> **Nota:** Para bank-accounts, settings, pagos y variantes, las llamadas se hacen con `fetch()` directo en los componentes.

---

## Contexto de Roles (`RoleContext.tsx`)

El contexto de roles maneja la autenticación y el estado visual:

```ts
interface RoleContextType {
  role: UserRole | null;          // 'admin' | 'bodega' | 'ventas' | 'contabilidad'
  setRole: (role: UserRole) => void;
  roleColor: string;              // Color hex del rol
  isAuthenticated: boolean;
  login: (user: string, pass: string) => boolean;
  logout: () => void;
  updateTheme: (colors: ThemeColors) => void;
  themeUpdateCounter: number;
}
```

**Persistencia:** Guarda el rol en `localStorage` con key `sandav_auth_role`.

**Credenciales hardcodeadas** (ver [06-seguridad-roles.md](./06-seguridad-roles.md) para detalles).

---

## Diseño Responsivo

El sistema se adapta a 4 tamaños de pantalla:

| Breakpoint | Comportamiento |
|---|---|
| **375px** (móvil) | Sidebar oculto, resumen en barra inferior expandible, grid de 1 columna |
| **768px** (tablet) | Sidebar colapsado, resumen sticky angosto, grid de 2 columnas |
| **1024px** (laptop) | Sidebar visible, layout de 2 columnas |
| **1440px** (desktop) | Sidebar fijo, 3 columnas: sidebar + contenido + resumen sticky |

### Paleta de Colores por Rol

| Rol | Color Primario | Color RGB |
|---|---|---|
| admin | `#1A5FB4` (azul) | `26, 95, 180` |
| bodega | `#2D6A2D` (verde) | `45, 106, 45` |
| contabilidad | `#8B4A00` (marrón) | `139, 74, 0` |
| ventas | `#6B2060` (morado) | `107, 32, 96` |

Los colores se aplican como CSS variables (`--primary`, `--primary-rgb`) y se pueden personalizar desde el panel de ajustes.

---

## Animaciones y Efectos

El archivo `globals.css` define:
- **Glass-morphism:** Efecto de vidrio esmerilado en cards y paneles
- **Transiciones suaves:** Para apertura/cierre de sidebar y paneles
- **Gradientes:** Fondos degradados por rol
- **Sombras:** Efectos de elevación en elementos interactivos
