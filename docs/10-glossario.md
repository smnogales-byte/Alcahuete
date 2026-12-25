# 10 — Glossario y Referencias

## Glosario del Dominio

### Términos de Inventario

| Término | Definición |
|---|---|
| **Product (Producto Base)** | El "molde" de un producto. No tiene precio ni stock, solo define nombre, categoría, tela y género. |
| **Variant (Variante)** | La unidad vendible. Combinación específica de color, talla y tamaño. Tiene SKU, precio, costo y stock. |
| **SKU** | Stock Keeping Unit. Código único de identificación de una variante (ej: "CPV6-ROJ-M"). Se usa como código de barras. |
| **Código Base** | Código del producto base sin variante (ej: "CPV6"). Las variantes se generan como `{códigoBase}-{color}-{talla}`. |
| **Stock** | Cantidad disponible de una variante en inventario. |
| **Stock Mínimo** | Cantidad mínima antes de que el sistema genere una alerta de stock bajo. |
| **Costo** | Precio de adquisición del producto (cuánto le costó a la empresa). |
| **Margen** | Ganancia por unidad. Diferencia entre precio de venta y costo. |
| **Precio de Venta** | Precio final al que se vende al cliente. |

### Términos de Ventas

| Término | Definición |
|---|---|
| **Factura** | Registro de una venta. Número único "FAC-{timestamp}". |
| **SaleItem (Línea de Factura)** | Cada producto vendido dentro de una factura. Incluye cantidad, precio y costo histórico. |
| **Costo Histórico** | Costo de la variante al momento de la venta. Se guarda porque el costo puede cambiar después. Permite calcular utilidad bruta real. |
| **Método de Pago** | Cómo paga el cliente: `cash` (efectivo), `transfer` (transferencia), `card` (tarjeta), `credit` (crédito). |
| **Estado de Venta** | `PAGADO` (pagado completo), `PENDIENTE` (crédito, falta pagar), `ANULADO` (devuelto/anulado). |
| **Consumidor Final** | Cliente tipo `final`. No recibe ningún descuento. |

### Términos de Pagos

| Término | Definición |
|---|---|
| **SalePayment (Pago)** | Registro de un pago contra una factura. Un cliente puede hacer múltiples pagos parciales. |
| **Comprobante** | Archivo (imagen) que prueba el pago. Se sube para transferencias y tarjetas. |
| **Aprobación de Pago** | Algunos pagos requieren visto bueno del admin antes de ejecutarse. |

### Términos de Devoluciones

| Término | Definición |
|---|---|
| **Nota de Crédito (CreditNote)** | Documento que registra una devolución parcial o total. Genera movimiento bancario de egreso. |
| **Anulación** | Cuando una nota de crédito cubre el total de la venta, la venta se marca como "ANULADO". |

### Términos Financieros

| Término | Definición |
|---|---|
| **Utilidad Bruta** | Ganancia antes de gastos operativos. `Ingresos - Costo de Mercadería Vendida`. |
| **Utilidad Neta** | Ganancia real después de todos los gastos. `Utilidad Bruta - Gastos Operativos - Cuotas Bancarias`. |
| **Ingresos Cobrados** | Total de ventas con estado "PAGADO" (dinero que realmente se recibió). |
| **Por Cobrar** | Total de ventas con estado "PENDIENTE" (créditos pendientes de cobro). |
| **Por Pagar** | Total de cuentas por pagar a proveedores con estado "PENDIENTE". |
| **Gasto Operativo** | Dinero que sale del negocio para funcionar (alquiler, servicios, suministros, etc.). |
| **Gasto Fijo** | Gasto que se paga siempre igual cada mes (ej: alquiler). |
| **Gasto Variable** | Gasto que cambia según la actividad del negocio (ej: suministros). |
| **Gasto Extra** | Gasto inesperado o no recurrente. |
| **Presupuesto** | Límite de gasto asignado a un área por período. Si un gasto lo excede, requiere aprobación. |
| **Presupuesto gastado (`spent`)** | Cuánto del presupuesto se ha utilizado. |

### Términos Bancarios

| Término | Definición |
|---|---|
| **Cuenta Bancaria** | Registro de una cuenta: puede ser Corriente, Ahorros o Efectivo (caja física). |
| **Movimiento Bancario (BankMovement)** | Cada transacción que entra (INGRESO) o sale (EGRESO) de una cuenta. |
| **Saldo Anterior / Nuevo** | Registro de trazabilidad: cuánto había antes y después del movimiento. |
| **Préstamo (Debt)** | Deuda bancaria activa con cuotas periódicas. |
| **Cuenta por Pagar (AccountsPayable)** | Factura de un proveedor que la empresa debe pagar. |

### Términos de Aprobaciones

| Término | Definición |
|---|---|
| **Solicitud** | Registro pendiente de aprobación por el administrador. |
| **Bandeja de Aprobaciones** | Vista donde el admin ve todas las solicitudes pendientes. |
| **Automatización** | Acción que se ejecuta automáticamente cuando se aprueba una solicitud (ej: actualizar stock, ejecutar pago). |
| **`valorAfectado`** | Campo JSON string en la solicitud que contiene los datos necesarios para ejecutar la automatización. |

### Términos de Auditoría

| Término | Definición |
|---|---|
| **AuditLog** | Registro inmutable de cada operación importante. Incluye usuario, acción, entidad, detalles y fecha. |
| **Trazabilidad** | Capacidad de rastrear cada operación desde su origen hasta su efecto. |

---

## Tecnologías Utilizadas

### Backend

| Tecnología | Versión | Propósito | Documentación |
|---|---|---|---|
| **Node.js** | 18+ | Runtime de JavaScript | https://nodejs.org |
| **TypeScript** | ^5 | Tipado estático | https://www.typescriptlang.org |
| **Express** | ^4.21 | Framework web REST | https://expressjs.com |
| **Prisma** | 6.4.1 | ORM (Object-Relational Mapping) | https://www.prisma.io/docs |
| **PostgreSQL** | 16 | Base de datos relacional | https://www.postgresql.org/docs |
| **Multer** | ^1.4.5 | Subida de archivos | https://github.com/expressjs/multer |
| **dotenv** | ^16.4.5 | Variables de entorno | https://github.com/motdotla/dotenv |
| **cors** | ^2.8.5 | Habilitar CORS | https://github.com/expressjs/cors |
| **tsx** | ^4.21 | Ejecución de TypeScript | https://github.com/privatenumber/tsx |

### Frontend

| Tecnología | Versión | Propósito | Documentación |
|---|---|---|---|
| **React** | 19.2.4 | Biblioteca UI | https://react.dev |
| **Vite** | ^6.0.0 | Bundler + dev server | https://vitejs.dev |
| **Tailwind CSS** | ^4.1.0 | Framework CSS utility-first | https://tailwindcss.com |
| **React Router DOM** | 7.6.0 | Navegación SPA | https://reactrouter.com |
| **lucide-react** | ^0.577.0 | Iconos SVG | https://lucide.dev |
| **@zxing/library** | ^0.23.0 | Lectura de código de barras/QR | https://github.com/nicolo-ribaudo/nicolo-nicolo |

### Herramientas

| Herramienta | Propósito |
|---|---|
| **Homebrew** | Gestor de paquetes para macOS |
| **Prisma Studio** | GUI para ver/editar datos de la BD |
| **Vite Proxy** | Proxy inverso para desarrollo (evita CORS) |

---

## Estructura del Proyecto

```
Programa V11/
│
├── Iniciar_Programa.sh          # Lanzador automático del sistema
│
├── Alcahuete/                   # Repositorio Git placeholder
│   ├── README.md
│   └── .gitattributes
│
├── backend/                     # API REST (Express + Prisma)
│   ├── .env                     # Variables de entorno (NO compartir)
│   ├── .env.example             # Template de .env
│   ├── package.json             # Dependencias y scripts
│   ├── tsconfig.json            # Configuración TypeScript
│   ├── prisma/
│   │   └── schema.prisma        # Modelo de datos (16 entidades)
│   └── src/
│       ├── server.ts            # Entry point del servidor
│       ├── app.ts               # Configuración Express
│       ├── config/
│       │   └── database.ts      # Singleton de Prisma
│       ├── models/
│       │   └── index.ts         # Re-exporta tipos Prisma
│       ├── routes/
│       │   └── index.ts         # Enrutador central
│       ├── controllers/         # 10 controllers
│       ├── services/            # 10 services
│       ├── database/
│       │   ├── seeders/         # seed.ts + migrate-supabase.ts
│       │   └── migrations/
│       └── tests/
│           └── smoke.ts         # Prueba de humo
│
├── frontend/                    # SPA (React + Vite + Tailwind)
│   ├── package.json
│   ├── vite.config.ts           # Config Vite + proxy
│   ├── index.html
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── globals.css
│       ├── lib/                 # types.ts + useSearchParams.ts
│       ├── context/             # RoleContext + AuditContext
│       ├── services/
│       │   └── api.ts           # Capa de API
│       ├── components/          # 8 componentes principales
│       └── pages/
│           └── HomePage.tsx
│
├── docs/                        # Esta documentación
│
├── diagramas de flujo/          # 10 diagramas Mermaid
│   ├── README.md
│   ├── 01-inicio-de-sesion.md
│   ├── 02-venta.md
│   ├── 03-pago-de-factura.md
│   ├── 04-gasto-operativo.md
│   ├── 05-aprobacion-de-solicitudes.md
│   ├── 06-producto-y-variante.md
│   ├── 07-cliente.md
│   ├── 08-cuenta-bancaria.md
│   ├── 09-resumen-financiero.md
│   └── 10-auditoria-y-configuracion.md
│
├── Cambios/
│   └── REGISTRO_DE_CAMBIOS.md   # Changelog del proyecto
│
└── capturas/                    # Screenshots responsivos
    ├── v11_375.png              # Móvil
    ├── v11_375_abierto.png      # Móvil expandido
    ├── v11_768.png              # Tablet
    └── v11_1440.png             # Desktop
```

---

## Recursos Útiles

| Recurso | URL |
|---|---|
| Documentación de Prisma | https://www.prisma.io/docs |
| API Reference de Express | https://expressjs.com/en/4x/api.html |
| Guía de React | https://react.dev/learn |
| Documentación de Vite | https://vitejs.dev/guide |
| Tailwind CSS Docs | https://tailwindcss.com/docs |
| PostgreSQL Tutorial | https://www.postgresqltutorial.com |

---

*Documentación generada el 2026-08-25 — Versión V11*
