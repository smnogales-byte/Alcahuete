# 07. Proceso: CLIENTE

**Archivos involucrados:**
- Frontend: `frontend/src/components/VentasDashboard.tsx` / `AdminDashboard.tsx`
- API: `GET /api/clients`, `POST /api/clients`
- Backend: `backend/src/services/client.service.ts`
- Base de datos: `Client` (y referencia desde `Sale.clientId`)

---

## 1. Diagrama de flujo

```mermaid
flowchart TD
    A([Ventas/Admin registra cliente<br/>nombre, apellidos, cedula, tipo,<br/>segundoNombre?, direccion?, correo?,<br/>telefono?, creditoAprobado?, montoMaximo?, plazoDias?]) --> B[POST /api/clients]
    B --> C[clientService.create]
    C --> D{¿cedula repetida?}
    D -- Sí --> E([Error: cedula debe ser única])
    D -- No --> F[Crea Client<br/>descuentoExtra = 0<br/>creditoAprobado = false (defecto)]
    F --> G([Cliente registrado ✔])
    G --> H[Puede ser usado en ventas<br/>como clientId de la factura]
```

### Misma secuencia en texto plano

```
INICIO → Se registra el cliente (nombres, cédula, tipo, datos de contacto)
  1. Se valida la cédula (campo único en la BD)
  2. Se crea el registro Client
  3. Valores por defecto: descuentoExtra = 0, creditoAprobado = false
FIN
```

---

## 2. ¿Dónde va cada variable?

| Variable | Adónde va | Notas |
|----------|-----------|-------|
| `nombre` | `Client.nombre` | Primer nombre |
| `segundoNombre` | `Client.segundoNombre` | Opcional |
| `apellidos` | `Client.apellidos` | Apellidos |
| `cedula` | `Client.cedula` (**único**) | Documento; no puede repetirse |
| `direccion` | `Client.direccion` | Opcional |
| `correo` | `Client.correo` | Opcional |
| `telefono` | `Client.telefono` | Opcional |
| `tipo` | `Client.tipo` | `final`, `retail`, `wholesale`, `distributor` |
| `creditoAprobado` | `Client.creditoAprobado` | ¿Puede comprar a crédito? (defecto `false`) |
| `montoMaximo` | `Client.montoMaximo` | Tope de crédito |
| `plazoDias` | `Client.plazoDias` | Plazo de pago del crédito |
| _fijo_ | `Client.descuentoExtra` | Siempre `0` al crear (se ajusta después) |

**Relaciones:**
- Cuando una venta registra un `clientId`, esa factura (`Sale.clientId`) apunta a este cliente.
- Una venta a crédito (`metodo: "credit"`) queda `PENDIENTE` y el cliente aparece en "cuentas por cobrar" del resumen financiero (proceso 09).
