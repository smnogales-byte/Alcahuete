# Alcahuete V12 — Documentación del Sistema

## Visión General

**Alcahuete V12** es un sistema de gestión empresarial integral para una empresa de ropa/textiles. Integra punto de venta (POS), control de inventario, contabilidad y un motor de aprobaciones — todo en una aplicación web responsiva.

**Novedad V12:** Gestión de usuarios y roles dinámicos. El administrador puede crear, editar y eliminar usuarios con diferentes roles de acceso.

---

## Arquitectura Rápida

```
┌──────────────────────────────────────────────────────────┐
│                      FRONTEND                            │
│            React 19 + Vite 6 + Tailwind 4                │
│                   (Puerto 5174)                           │
├──────────────────────────────────────────────────────────┤
│                      BACKEND                             │
│     Express 4 + TypeScript + Prisma 6 + JWT Auth         │
│                   (Puerto 4001)                           │
├──────────────────────────────────────────────────────────┤
│                   BASE DE DATOS                           │
│            PostgreSQL 16 (Puerto 5433)                   │
│                   BD: sandav                              │
└──────────────────────────────────────────────────────────┘
```

## Índice de Documentación

| Archivo | Descripción |
|---|---|
| [01 - Guía de Instalación](./01-guia-instalacion.md) | Requisitos, instalación paso a paso, primeros pasos |
| [02 - Arquitectura del Sistema](./02-arquitectura.md) | Estructura en capas, diseño de componentes, diagrama general |
| [03 - Modelo de Datos](./03-modelo-datos.md) | Las 17 entidades de la BD (incluye User), relaciones, campos |
| [04 - API REST](./04-api-rest.md) | Todos los 28 endpoints (incluye auth + users), request/response |
| [05 - Frontend](./05-frontend.md) | Componentes React, roles dinámicos, dashboards, diseño |
| [06 - Seguridad y Roles](./06-seguridad-roles.md) | Auth JWT, gestión de usuarios, permisos por rol |
| [07 - Procesos de Negocio](./07-procesos-negocio.md) | POS, facturación, aprobaciones, flujo de caja |
| [08 - Scripts y Utilidades](./08-scripts-utilidades.md) | Seed, migración, smoke test, lanzador |
| [09 - Guía de Desarrollo](./09-guia-desarrollo.md) | Convenciones de código, cómo extender el sistema |
| [10 - Glossario y Referencias](./10-glossario.md) | Términos del dominio, tecnologías, recursos |

---

## Novedades de la V12

| Característica | V11 | V12 |
|---|---|---|
| **Autenticación** | Hardcodeada en frontend | JWT real contra backend |
| **Usuarios** | 4 fijos en código | Gestión dinámica desde admin |
| **Roles** | 4 predefinidos | Ilimitados (admin puede crear) |
| **Seguridad** | Contraseñas visibles en DevTools | Contraseñas hasheadas con bcrypt |
| **Sesión** | Solo localStorage | JWT + localStorage |
| **Protección API** | Sin protección | Middleware JWT en endpoints críticos |

## Credenciales por Defecto

| Usuario | Contraseña | Rol |
|---|---|---|
| `admin` | (privada) | Administrador (creado automáticamente) |

> **Nota:** En V12 el admin se crea automáticamente al iniciar el servidor. Los demás usuarios los crea el admin desde el panel de "Usuarios".

## Inicio Rápido

```bash
# 1. Iniciar todo (BD + backend + frontend)
cd "Programa V12"
./Iniciar_Programa.sh

# 2. Abrir navegador
# → http://localhost:5174

# 3. Login con: código del negocio (el primero es minegocio), admin y su contraseña
#    El panel de super administrador está en /panel (ver 11-varios-negocios.md)
# 4. Ir a "Usuarios" para crear más usuarios
```

## Características Principales

- **Gestión de usuarios** — Crear, editar, eliminar usuarios con roles dinámicos
- **Autenticación JWT** — Login real con tokens de 24 horas
- **Roles ilimitados** — Admin puede crear roles personalizados
- **Punto de Venta (POS)** con escaneo de código de barras por cámara
- **Control de inventario** con modelo Producto→Variant y alertas de stock
- **Contabilidad integrada** con utilidad bruta/neta, presupuestos y cuentas bancarias
- **Motor de aprobaciones** para pagos, gastos, notas de crédito y ajustes de stock
- **Auditoría completa** que registra cada operación importante
- **Layout responsivo** adaptable a móvil, tablet y desktop

---

*Documentación generada el 2026-08-25 — Versión V12. Actualizada para la 13.1.0 el 2026-12-25*
