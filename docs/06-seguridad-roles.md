# 06 — Seguridad y Roles

## Quién cambia qué (13.3.0)

El servidor revisa el rol en cada acción (`requireRole` y `alAprobar` en `backend/src/middleware/auth.ts`).

| Acción | Quién la hace |
|---|---|
| Vender, registrar clientes, pedir notas de crédito | `ventas`, solo en sus bodegas asignadas |
| Crear productos y variantes, transferir, pedir ajustes de existencias | `bodega` |
| Gastos, presupuestos, cuentas, préstamos y bancos | `contabilidad` |
| Registrar abonos | `ventas` y `contabilidad`; los aprueba `admin` |
| Elegir productos para Sandav, publicarlos y generar su catálogo con IA | `admin`, hasta el límite que pone el super administrador |
| Hacer el catálogo de un producto | `ventas`. `admin` solo lo ve |
| Mejorar fotos con IA | `ventas`, en Catálogos, con cualquier producto. `admin`, en Publicar en Sandav, con los elegidos |
| Usuarios, bodegas, categorías, precios, ajustes y aprobaciones | `admin` |

El administrador ve ventas, bodega y contabilidad sin poder cambiarlas. Lo que se guarda allí al aprobar una
solicitud exige que la solicitud exista y esté pendiente. El vendedor de cada venta sale de su sesión, y un
usuario con ventas no se elimina, se desactiva.

> Lo que sigue describe la V11 y se conserva como historia.

## Visión General

Alcahuete V11 usa un sistema de **autenticación local hardcodeada**. No hay JWT, sesiones HTTP ni middleware de autenticación en el backend. El control de acceso es **visual** — cada rol ve solo los componentes y datos que le corresponden.

> **Advertencia:** Este enfoque es adecuado para uso interno en red local, pero NO es seguro para exposición en internet. El backend no valida quién hace cada request.

---

## Credenciales por Defecto

| Usuario | Contraseña | Rol | Color |
|---|---|---|---|
| `admin` | (privada) | `admin` | Azul (#1A5FB4) |
| `bodega` | (privada) | `bodega` | Verde (#2D6A2D) |
| `ventas` | (privada) | `ventas` | Morado (#6B2060) |
| `conta` | (privada) | `contabilidad` | Marrón (#8B4A00) |

**Ubicación del código:** `frontend/src/context/RoleContext.tsx`

---

## Flujo de Autenticación

```
1. Usuario ingresa usuario + contraseña en LoginScreen
        │
2. RoleContext.login(user, pass) compara con credenciales hardcodeadas
        │
        ├── Si coincide: guarda rol en localStorage → renderiza dashboard
        │
        └── Si no coincide: muestra error "Usuario o contraseñas incorrectos"
        │
3. Al recargar la página: lee localStorage → mantiene sesión
        │
4. Logout: elimina localStorage → vuelve al login
```

### Persistencia

```ts
// Guardar sesión
localStorage.setItem('sandav_auth_role', role);

// Leer sesión al cargar
const savedRole = localStorage.getItem('sandav_auth_role');

// Eliminar sesión (logout)
localStorage.removeItem('sandav_auth_role');
```

---

## Los 4 Roles y sus Permisos

### `admin` — Administrador

**Acceso:** Control total del sistema.

| Módulo | Acciones |
|---|---|
| Dashboard | Ver métricas generales |
| Solicitudes | Aprobar/rechazar TODAS las solicitudes |
| Productos | Crear, editar, eliminar productos y variantes |
| Ventas | Ver historial de ventas |
| Contabilidad | Ver resumen financiero |
| Auditoría | Ver todos los logs de auditoría |
| Ajustes | Modificar configuración del sistema (descuentos, IVA) |

### `bodega` — Bodeguero

**Acceso:** Gestión de inventario y productos.

| Módulo | Acciones |
|---|---|
| Inventario | Ver productos, crear variantes, ajustar stock |
| Alertas | Ver productos con stock bajo |
| Solicitudes | Crear solicitudes de ajuste de stock (van a bandera del admin) |

**No puede:** Ver ventas, ver finanzas, aprobar solicitudes, modificar precios sin aprobación.

### `ventas` — Vendedor

**Acceso:** Terminal de punto de venta.

| Módulo | Acciones |
|---|---|
| POS | Crear ventas, escanear código de barras, cobrar |
| Historial | Ver facturas emitidas |
| Stock | Consultar disponibilidad de productos |

**No puede:** Ver inventario completo, ver finanzas, aprobar solicitudes, crear productos.

### `contabilidad` — Contador

**Acceso:** Panel financiero y gestión bancaria.

| Módulo | Acciones |
|---|---|
| Resumen | Ver métricas financieras (utilidad bruta/neta) |
| Ingresos | Ver detalle de ingresos por venta |
| Gastos | Registrar gastos operativos |
| Presupuestos | Crear y controlar presupuestos por área |
| Cuentas x Cobrar | Gestionar ventas a crédito |
| Cuentas x Pagar | Gestionar facturas pendientes a proveedores |
| Bancos | Gestionar cuentas bancarias, movimientos, préstamos |

**No puede:** Crear ventas, modificar inventario, aprobar solicitudes.

---

## Temas por Rol

Cada rol tiene un color primario que se aplica visualmente a toda la interfaz:

```ts
const ROLE_COLORS: Record<UserRole, string> = {
  admin: '#1A5FB4',
  bodega: '#2D6A2D',
  contabilidad: '#8B4A00',
  ventas: '#6B2060',
};
```

**Personalización:** Los colores se pueden modificar desde el panel de Ajustes del admin. Se guardan en `localStorage` con key `theme_colors` y se aplican como CSS variables:

```css
--primary: #1A5FB4;
--primary-rgb: 26, 95, 180;
```

---

## Modelo de Seguridad Actual

### Lo que SÍ hace

1. **Separación visual:** Cada rol solo ve los componentes de su dashboard
2. **Persistencia de sesión:** El rol se guarda en localStorage
3. **Credenciales:** Cada usuario tiene una contraseña (aunque hardcodeada)
4. **Auditoría:** Todas las operaciones importantes se registran con el usuario

### Lo que NO hace

1. **No hay autenticación HTTP:** El backend no valida tokens ni sesiones
2. **No hay autorización en endpoints:** Cualquiera puede llamar a cualquier endpoint
3. **No hay rate limiting:** No hay protección contra abuso de API
4. **No hay encriptación de contraseñas:** Las credenciales están en texto plano en el código
5. **No hay CSRF protection:** No se usa token CSRF
6. **No hay validación de origen:** El CORS está habilitado para todos los orígenes

### Implicaciones

- Un usuario técnico podría abrir las DevTools del navegador y llamar directamente a la API
- Si alguien accede al código fuente, vería todas las credenciales
- El sistema depende de la honestidad y confianza de los usuarios

---

## Recomendaciones de Seguridad para Producción

Si el sistema se fuera a exponer en internet o en una red con usuarios no confiables:

1. **Autenticación JWT:** Implementar login real en el backend con tokens
2. **Middleware de autorización:** Validar el rol en cada endpoint
3. **Rate limiting:** Limitar requests por IP
4. **Encriptación de contraseñas:** Usar bcrypt para hashear passwords
5. **CORS restrictivo:** Limitar orígenes permitidos
6. **Validación de entrada:** Sanitizar todos los inputs del frontend
7. **HTTPS:** Forzar conexiones seguras
8. **Helmet.js:** Agregar headers de seguridad HTTP
