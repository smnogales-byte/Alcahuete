# 01. Proceso: Inicio de sesión y roles

**Archivos involucrados:**
- Frontend: `frontend/src/components/LoginScreen.tsx` y `frontend/src/context/RoleContext.tsx`
- Base de datos: ninguna (la autenticación es local en el navegador)

> La autenticación actual es **local** (hardcodeada en `RoleContext`), sin backend.
> Sirve para la fase actual de implementación; el rol decide qué dashboard y qué permisos
> ve cada usuario.

---

## 1. Credenciales y roles

| Usuario | Contraseña | Rol | Dashboard que ve | Color tema |
|---------|------------|-----|------------------|------------|
| `admin` | `admin123` | admin | AdminDashboard | Azul |
| `bodega` | `bodega123` | bodega | BodegaDashboard | Verde |
| `ventas` | `ventas123` | ventas | VentasDashboard | Morado |
| `conta` | `conta123` | contabilidad | ContabilidadDashboard | Naranja |

---

## 2. Diagrama de flujo

```mermaid
flowchart TD
    A([Usuario escribe usuario y contraseña]) --> B{LoginScreen.validar}
    B --> C[login usuario + contraseña<br/>comparación con credenciales]
    C --> D{¿Coinciden?}
    D -- No --> E([Mensaje de error<br/>no hay sesión])
    D -- Sí --> F[setRole + setAuthenticated]
    F --> G[Guarda rol en localStorage<br/>sandav_auth_role]
    G --> H[Body recibe clase role-<rol><br/>define color del tema]
    H --> I([Redirige al dashboard del rol ✔])

    A2([Recarga la página]) --> J[useEffect lee localStorage<br/>sandav_auth_role]
    J --> K{¿existe?}
    K -- Sí --> L[Restaura sesión: role + authenticated]
    L --> I
    K -- No --> M([Vuelve al LoginScreen])

    A3([Usuario pulsa "Cerrar sesión"]) --> N[logout]
    N --> O[Borra sandav_auth_role<br/>isAuthenticated = false]
    O --> M
```

### Misma secuencia en texto plano

```
INICIO → El usuario escribe usuario y contraseña
  1. Se comparan con las credenciales configuradas
  2. ¿Coinciden?
       NO → error, no hay sesión
       SÍ → se guarda el rol activo y se marca como autenticado
  3. El rol se guarda en localStorage (sandav_auth_role) para recordar la sesión
  4. El <body> recibe la clase role-<rol> que aplica el color del tema
  5. Se muestra el dashboard según el rol

RECARGA DE PÁGINA
  1. Al cargar, se lee localStorage
  2. Si hay rol guardado → se restaura la sesión directamente al dashboard
  3. Si no → se muestra el login

CERRAR SESIÓN
  1. Se borra el rol de localStorage
  2. isAuthenticated = false
  3. Vuelve al login
FIN
```

---

## 3. ¿Dónde va cada variable?

| Variable | Dónde vive | Qué hace |
|----------|------------|----------|
| `username` / `password` | Solo en memoria (`login()`) | Se comparan; **no se guardan** |
| `role` | `RoleContext` (estado React) + `localStorage.sandav_auth_role` | Decide el dashboard y los permisos de la barra lateral |
| `isAuthenticated` | `RoleContext` (estado React) | `false` → muestra `LoginScreen`; `true` → muestra `DashboardLayout` con el dashboard |
| `roleColor` | `RoleContext` | Color del tema según rol (`#1A5FB4`, `#2D6A2D`, `#8B4A00`, `#6B2060`) |
| `theme_colors` | `localStorage` | Colores personalizados por rol que sobrescriben `--primary` |
| `--primary` / `--primary-rgb` | CSS variables en `:root` | Tema global del sistema (cambian con `updateTheme`) |
| `themeUpdateCounter` | `RoleContext` | Contador para forzar re-render al cambiar tema |

**Relación con los procesos siguientes:** al entrar con un rol, el `DashboardLayout` (con
`Sidebar` y `TopBar`) carga el dashboard del rol, que a su vez llama a los endpoints del API
(ventas, productos, finanzas, solicitudes...) documentados en los procesos 02 a 10.
