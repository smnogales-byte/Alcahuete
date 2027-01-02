# Registro de Cambios — Alcahuete

> Carpeta donde se registran **todos los cambios** que se aplican al proyecto.
> Cada cambio nuevo se agrega al inicio de la tabla con: fecha, quién lo pidió,
> qué se hizo, archivos tocados y estado.

## Último cambio: 13.9.0 — Fotos del celular mejoradas con IA

| Campo | Detalle |
|-------|---------|
| **Fecha** | 2027-01-02 |
| **Solicitado por** | ALEJANDRO |
| **Descripción** | Bodega sube fotos normales del celular. El administrador de la tienda las mejora con IA y elige cuáles usa el producto. |

- Bodega: botón **Subir fotos** en cada producto, por color. El producto no cambia hasta que el administrador aprueba.
- Administrador: sección nueva **Fotos con IA**. Puede encender **Mejorar solas las fotos nuevas** o mejorarlas cuando quiera, comparar cada original con la mejorada y aprobar todas juntas. La elección se puede cambiar después.
- Las fotos hacen fila y la IA sigue aunque se cierre la página o se reinicie el programa.
- La original siempre se conserva. Cada foto mejorada gasta una de las autorizadas por el super administrador; las que fallan no gastan.
- Base de datos: una tabla nueva, `FotoProducto`. No cambia las que ya existían. Ver `docs/16-fotos-con-ia.md`.

---

## 13.8.0 — Escanear productos con la cámara al facturar

| Campo | Detalle |
|-------|---------|
| **Fecha** | 2026-12-30 |
| **Solicitado por** | ALEJANDRO |
| **Descripción** | En Ventas, la cámara lee códigos QR y de barras y agrega cada producto a la factura. |

- Al leer un código sale un aviso con el producto, y debajo de la cámara está la lista con cantidades para sumar, restar o quitar.
- Todo se lee en el propio equipo, sin servicios externos.
- El celular solo da video en direcciones https: `Iniciar_Programa.sh` también abre el programa en el puerto 5175 con un certificado creado en este equipo (`frontend/vite.celular.config.ts`). La primera vez el celular muestra un aviso de seguridad.
- El total de la factura se calcula en centavos exactos.
- No cambia la base de datos.

---

## 13.7.0 — Comprobante de la factura con código QR

| Campo | Detalle |
|-------|---------|
| **Fecha** | 2026-12-29 |
| **Solicitado por** | ALEJANDRO |
| **Descripción** | Al emitir una factura aparece un código QR. El cliente lo escanea y ve su comprobante en el celular. |

- Reemplaza el aviso que salía al terminar la venta. También está en Historial de Ventas, en cada factura: **Comprobante con QR**.
- El comprobante muestra negocio, número, fecha, cliente, productos, descuento, IVA, total, pagos y estado. Se puede guardar en PDF o imprimir.
- No muestra teléfono, correo, dirección ni costos. De la cédula solo salen los últimos cuatro números.
- Cada QR abre una sola venta. Si se cambia una letra del enlace, no abre nada.
- Mientras el programa esté solo en este equipo, el celular del cliente debe estar en el mismo Wi-Fi. Ver `docs/15-comprobante-qr.md`.
- No cambia la base de datos.

---

## 13.5.0 — Catálogo de un producto

| Campo | Detalle |
|-------|---------|
| **Fecha** | 2026-12-28 |
| **Solicitado por** | ALEJANDRO |
| **Descripción** | Ventas elige un producto y arma un catálogo de varias páginas, listo para guardar en PDF o imprimir. |

- Sección nueva **Catálogos** en Ventas. El administrador la ve sin cambiar nada.
- Páginas: portada, título, detalles, medidas, colores, evita estafas y redes sociales.
- Todo sale de lo que registró el negocio. Si falta un dato, su página no sale y se avisa cuál es.
- Los datos de pago, envío y redes los escribe el administrador de cada negocio en Ajustes.
- Se puede hacer con cualquier producto y no ocupa publicaciones de Sandav. "Mejorar fotos con IA" también sirve con cualquier producto.
- El super administrador autoriza cuántas fotos con IA puede mejorar cada negocio, en total y no por día. Los negocios que ya existían empiezan con 30 y los nuevos, con 3.
- Catálogo de una categoría completa en Catálogos: una página por producto o seis por página. Solo lee lo guardado.
- El catálogo trae solo todas las fotos del producto, agrupadas por color. Ventas elige entre todas las fotos o tres principales y los colores.
- Lista de Catálogos con filtro por categoría, colores y fotos de cada producto.
- Ventas elige el estilo del catálogo (cuatro), el fondo (seis y el color del producto) y su dibujo (liso, líneas o puntos).
- El asistente de Sandav ya recibe solo los productos elegidos, con sus tres fotos. Se cambió en su propio proyecto.
- `Iniciar_Programa.sh` enciende también la IA gratuita de fotos, si está configurada.
- Tabla nueva `Catalogo`. Ver `docs/13-catalogos.md`.

---

## 13.4.0 — Publicar productos en Sandav

| Campo | Detalle |
|-------|---------|
| **Fecha** | 2026-12-28 |
| **Solicitado por** | ALEJANDRO |
| **Descripción** | El administrador de cada negocio elige, desde Productos, qué productos van a la página de Sandav. |

- Solo está en Productos del administrador, con las publicaciones asignadas, usadas y las que quedan.
- Cada producto tiene el botón "Publicar en Sandav", con tres fotos reales obligatorias: frente, lateral y atrás.
- "Generar catálogo con IA" permite comparar cada foto con la original, elegir y ver el catálogo armado. La IA se conecta por API y se cambia en la configuración. Funciona con una gratuita instalada en la Mac; sin configurar, muestra un ejemplo.
- Antes de enviar se ven los datos que van y el nombre del negocio. No van costos, clientes ni ventas.
- Cada negocio elige 3 productos a la vez, y solo con esos puede publicar y usar la IA. El super administrador cambia ese número en la página del negocio.
- Retirar un producto libera su lugar. Sus fotos se guardan por si se vuelve a enviar.
- Cada envío, cambio y retiro queda en la auditoría con el nombre de quien lo hizo.
- Ver `docs/12-publicar-en-sandav.md`.

---

## 13.3.0 — Cada rol trabaja en su área

| Campo | Detalle |
|-------|---------|
| **Fecha** | 2026-12-26 |
| **Solicitado por** | ALEJANDRO |
| **Descripción** | El administrador puede ver ventas, bodega y contabilidad, pero no editarlas. Cada cambio lo hace el usuario de esa área. |

- Solo los vendedores facturan, en la bodega que tienen asignada, y la venta queda a su nombre.
- El administrador ve quién vendió en el Libro Diario de Ventas y en el detalle de cada factura.
- El administrador conserva usuarios, bodegas, categorías, precios, ajustes y aprobaciones, y ahora ve contabilidad completa.
- Al crear un vendedor o un usuario de bodega hay que elegir su bodega. Antes parecía elegida y quedaba vacía.
- Un vendedor con bodega solo en "Bodegas Adicionales" ahora vende en ella.
- Un usuario con ventas se desactiva, no se elimina, para conservar quién vendió.

---

## 13.2.0 — Cada negocio entra con su nombre

| Campo | Detalle |
|-------|---------|
| **Fecha** | 2026-12-25 |
| **Solicitado por** | ALEJANDRO |
| **Descripción** | El nombre del negocio es el usuario de su administrador. |

- Para crear un negocio bastan su nombre y una contraseña; los datos del dueño son opcionales.
- Si se cambia el nombre del negocio, su administrador entra con el nuevo.
- Mayúsculas, tildes y espacios del usuario no cuentan al entrar.
- El panel muestra con qué usuario entra cada quien.
- En celular y tableta, el nombre del negocio se ve siempre arriba.

---

## 13.1.0 — Varios negocios y super administrador

| Campo | Detalle |
|-------|---------|
| **Fecha** | 2026-12-25 |
| **Solicitado por** | ALEJANDRO |
| **Descripción** | Un solo programa para negocios de distintos dueños, con un panel que crea cada negocio y administra sus contraseñas. |

- Panel de super administrador: crear, editar, suspender y activar negocios, cambiar contraseñas y ver la actividad.
- Cada negocio tiene su propia base de datos y todos entran por la misma pantalla, con usuario y contraseña.
- El dueño trabaja en todas las áreas de su negocio: administración, ventas, bodega y contabilidad.
- Productos de cualquier tipo: las pantallas muestran los datos que define cada negocio.
- Aviso al dueño cuando se cambia una contraseña desde el panel.
- Los comprobantes de pago se abren solo con sesión en su negocio.
- El historial de ventas se actualiza al facturar, y se puede escribir la dirección de la foto de una variante nueva.
- Vender un producto sin bodega asignada descuenta bien sus existencias.

Detalles en `docs/11-varios-negocios.md`.

---

## V12 — Gestión de Usuarios y Roles Dinámicos

| Campo | Detalle |
|-------|---------|
| **Fecha** | 2026-08-25 |
| **Solicitado por** | Usuario |
| **Descripción** | Implementación de autenticación real con JWT, gestión de usuarios desde el panel de administración, y roles dinámicos. El admin puede crear vendedores adicionales, bodegas separadas, personal de logística, y cualquier rol personalizado. |
| **Estado** | ✅ Aplicado |

**Cambios aplicados:**

**Backend:**
- Nuevo modelo `User` en Prisma (id, username, password hash, nombre, rol, activo, createdAt)
- Nuevo middleware `auth.ts` con JWT (generateToken, verifyToken, authMiddleware, requireRole)
- Nuevo servicio `auth.service.ts` — login con bcrypt + generación JWT + seed de admin
- Nuevo servicio `user.service.ts` — CRUD completo de usuarios con hash de contraseñas
- Nuevo controller `auth.controller.ts` — endpoints POST /api/auth/login, GET /api/auth/verify
- Nuevo controller `users.controller.ts` — endpoints GET/POST/PATCH/DELETE /api/users
- Rutas protegidas con middleware JWT y requireRole("admin") para gestión de usuarios
- Seed automático del usuario admin al iniciar el servidor
- Instalación de bcryptjs y jsonwebtoken

**Frontend:**
- `RoleContext.tsx` — Reescrito completamente: auth real contra backend, JWT en localStorage, usuario dinámico
- `LoginScreen.tsx` — Login asíncrono contra backend, spinner de carga, sin pistas hardcodeadas
- `Sidebar.tsx` — Roles dinámicos (soporta admin, ventas, bodega, contabilidad, logistica, cajero), tab "Usuarios" para admin
- `TopBar.tsx` — Muestra nombre real del usuario desde el token JWT
- `AdminDashboard.tsx` — Nuevo tab "Usuarios" con CRUD completo (crear, editar, activar/desactivar, eliminar)
- `api.ts` — Funciones de auth y users con headers JWT automáticos

**Archivos nuevos:**
- `backend/src/middleware/auth.ts`
- `backend/src/services/auth.service.ts`
- `backend/src/services/user.service.ts`
- `backend/src/controllers/auth.controller.ts`
- `backend/src/controllers/users.controller.ts`

**Roles soportados:**
- `admin` — Control total + gestión de usuarios
- `ventas` — POS y facturación
- `bodega` — Inventario y productos
- `contabilidad` — Finanzas y reportes
- `logistica` — Inventario (variante de bodega)
- `cajero` — POS (variante de ventas)
- Personalizados — El admin puede crear cualquier rol

**Pruebas:**
- Prisma generate ✅
- Prisma db push ✅ (tabla User creada)
- npm install backend ✅
- npm install frontend ✅

---

## Cambio anterior: V11 — Escáner de cámara en POS, panel lateral en Bodega y Consumidor Final sin descuento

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
