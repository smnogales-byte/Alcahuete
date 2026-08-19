# Registro de Cambios — Alcahuete V11

> Carpeta donde se registran **todos los cambios** que se aplican al proyecto.
> Cada cambio nuevo se agrega al inicio de la tabla con: fecha, quién lo pidió,
> qué se hizo, archivos tocados y estado.

## Último cambio: V11 — Escáner de cámara en POS, panel lateral en Bodega y Consumidor Final sin descuento

| Campo | Detalle |
|-------|---------|
| **Fecha** | 2026-08-07 |
| **Solicitado por** | Usuario |
| **Descripción** | 1) El POS de facturación ahora permite escanear códigos de barras con la cámara del dispositivo. 2) En Bodega, "Nuevo Producto Base" dejó de ser una ventana flotante centrada y ahora es un panel lateral izquierdo (como si fuera otra página). 3) "Consumidor Final" ya no aplica ningún tipo de descuento (ni de tipología ni extra de cliente), pero sigue registrando la venta y permite pago en efectivo o transferencia. |
| **Estado** | ✅ Aplicado |

**Cambios aplicados:**
- **Escáner con cámara (POS)**: botón "Escanear con Cámara" junto al buscador de SKU. Abre un modal con video en vivo (librería `@zxing/library`), retícula de apuntado y detección automática de códigos de barras (Code128/EAN-13/etc.). Al leer un SKU válido agrega el producto al carrito y cierra el modal; si no existe, muestra error. Protección anti-doble-lectura (3s por código).
  - ⚠️ **Nota**: la cámara requiere contexto seguro. Funciona en `http://localhost:5174` y con HTTPS. En LAN (`http://192.168.100.5:5174`) los navegadores (Chrome/Safari) pueden bloquear la cámara.
- **Panel lateral Bodega**: el formulario "Nuevo Producto Base" se renderiza como panel fijo en el lado izquierdo (ancho `max-w-md`/`lg`, alto completo, scroll propio, deslizamiento desde la izquierda). En móvil ocupa toda la pantalla con overlay.
- **Consumidor Final sin descuento**: en el cálculo de totales del POS, cuando la tipología es `final` se fuerza 0 % de descuento (ignora `discount` de tipología y `descuentoExtra` del cliente). La fila "Descuento" se oculta del resumen cuando el % es 0. El pago en efectivo/transferencia funciona igual que siempre.

**Archivos tocados:**
- `frontend/src/components/VentasDashboard.tsx` — escáner de cámara (botón + modal + lógica zxing), cero descuento para Consumidor Final, fila de descuento condicional, función `findVariantBySku` reutilizada.
- `frontend/src/components/BodegaDashboard.tsx` — "Nuevo Producto Base" como panel lateral izquierdo en vez de modal centrado.
- `frontend/package.json` / `package-lock.json` — dependencia `@zxing/library`.

**Pruebas:**
- `npx tsc --noEmit` ✅ sin errores.
- `npm run build` ✅ build de producción exitoso.
- Servidores V11 en línea: frontend `5174` ✅, backend `4001` ✅.

---

## Cambio anterior: V11 — Layout responsivo y cohesión visual del POS

| Campo | Detalle |
|-------|---------|
| **Fecha** | 2026-08-07 |
| **Solicitado por** | Usuario |
| **Descripción** | Se creó el proyecto **Programa V11** (copia de V10) y se rediseñó el layout del POS para ser totalmente responsivo y visualmente cohesivo. Cambios 100 % de CSS/estructura: no se tocó lógica de negocio, estado, cálculos ni llamadas API. |
| **Estado** | ✅ Aplicado |

**Cambios aplicados:**
- **Grid fluido**: el POS pasa de columnas fijas a `grid-cols-1 md:grid-cols-3` con fracciones y `gap` unificado (6/8/10). En móvil 1 columna, en tablet/desktop 3 zonas visibles.
- **Resumen sin "isla flotante"**: se quitó el `rounded-[2.5rem]` + `shadow-xl`; en desktop queda como columna continua con `border-l` sutil de 1px, padding unificado (`p-6 md:p-8`) con el resto de paneles.
- **Barra inferior móvil**: en pantallas `sm` el Resumen se convierte en una barra fija inferior con el total, expandible con "Ver resumen" (elemento nativo `<details>`, sin estado React).
- **Sticky inteligente**: el Resumen es `md:sticky md:top-24` en tablet/desktop; siempre visible mientras se agregan productos.
- **Matriz Tipología**: de `flex` a `grid-cols-2 lg:grid-cols-4`.
- **Tarjetas de clientes**: de 1 columna a `grid-cols-2 md:grid-cols-3 lg:grid-cols-4`.
- **Puertos V11**: backend **4001**, frontend **5174** (para no chocar con V10). Vite en `host: true` (accesible desde la red).
- **Textos V10 → V11** en logo, login, POS, calculadora, contabilidad y lanzador.

**Archivos tocados:**
- `frontend/src/components/VentasDashboard.tsx` — rediseño del layout POS (grid, resumen, tipología, clientes, barra móvil).
- `frontend/vite.config.ts` — puerto 5174, proxy → 4001.
- `backend/.env`, `backend/src/server.ts` — puerto 4001.
- `frontend/src/components/Sidebar.tsx`, `LoginScreen.tsx`, `ContabilidadDashboard.tsx` — textos V11.
- `Iniciar_Programa.sh` — puertos 4001/5174 y textos V11.
- `frontend/src/services/api.ts` — comentario de proxy.
- `diagramas de flujo/README.md` — título V11.

**Pruebas (3 anchos con Chrome headless):**

| Ancho | Resultado |
|-------|-----------|
| 375px (móvil) | ✅ Sin desborde horizontal (0px). Barra inferior fija con total + "Ver resumen" expandible. |
| 768px (tablet) | ✅ Sin desborde. Sidebar tras hamburguesa, resumen como columna sticky más angosta. |
| 1440px (desktop) | ✅ Sin desborde. 3 columnas (sidebar + contenido + resumen sticky con border-l). |

Capturas en `capturas/v11_{375,768,1440}.png` y `v11_375_abierto.png`.

---

## Historial de cambios anteriores (heredado de V10)

| Fecha | Cambio | Estado |
|-------|--------|--------|
| 2026-08-07 | **Acceso desde la red**: `host: true` en Vite para conectarse desde otra computadora (`http://192.168.100.5:5173`). | ✅ Aplicado (V10) |
| 2026-08-07 | **Tema con colores del logotipo**: fondo beige `#EDEBEC`, texto carbón `#161211`, acentos terracota/cobre por rol. | ✅ Aplicado |
| 2026-08-07 | **Renombrado a Alcahuete**: se reemplazaron todas las referencias "Sandav" por "Alcahuete". | ✅ Aplicado |
| 2026-08-07 | **Base de datos local**: migración de Supabase a PostgreSQL local (puerto 5433, base `sandav`). | ✅ Aplicado |
| 2026-08-07 | **Interfaz tema claro**: eliminado el modo oscuro, paneles rediseñados, animaciones en `globals.css`. | ✅ Aplicado |
| 2026-08-07 | **Nueva arquitectura V10**: backend Express + Prisma (4000), frontend Vite + React (5173), lanzador `Iniciar_Programa.sh`. | ✅ Aplicado |
