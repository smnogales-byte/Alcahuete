# 06. Proceso: PRODUCTO y VARIANTE

**Archivos involucrados:**
- Frontend: `frontend/src/components/BodegaDashboard.tsx` / `AdminDashboard.tsx`
- API: `POST /api/products`, `DELETE /api/products/:id`, `POST /api/variants`, `PATCH /api/variants`, `DELETE /api/variants/:id`
- Backend: `backend/src/services/product.service.ts` y `backend/src/services/variant.service.ts`
- Base de datos: `Product`, `Variant`

> **Estructura:** un `Product` es el "molde" (Camiseta Polo V6) y tiene muchas `Variant`
> (CPV6-AZ-M: Azul/Talla M; CPV6-NG-L: Negro/Talla L). Cada variante lleva el **costo**,
> el **margen**, el **precio de venta** y el **stock**.

---

## 1. Diagrama de flujo — Crear producto + variantes

```mermaid
flowchart TD
    A([Bodega/Admin crea producto<br/>nombre, categoria, codigoBase, tela?, genero?]) --> B[POST /api/products]
    B --> C[productService.create]
    C --> D[Crea Product<br/>con los datos del molde]
    D --> E([Producto creado con id])
    E --> F[Ahora crea VARIANTES del producto<br/>sku, color, talla, tamano?, imagenUrl?,<br/>costo, margen, precioVenta, stock, stockMinimo]
    F --> G[POST /api/variants<br/>con productId]
    G --> H[variantService.create]
    H --> I[Crea Variant<br/>ligada a Product.id]
    I --> J([Fin: producto listo para vender ✔])
```

### Misma secuencia en texto plano (crear)

```
INICIO
  1. Se crea el PRODUCTO (molde): nombre, categoría, código base, tela, género
  2. Se crea cada VARIANTE ligada al producto (SKU, color, talla, costo, margen,
     precio de venta, stock inicial y stock mínimo)
FIN
```

---

## 2. Diagrama de flujo — Editar / Ajustar stock / Eliminar

```mermaid
flowchart TD
    A([Bodega/Admin quiere ajustar una variante]) --> B{PATCH /api/variants}
    B --> C{variantService.update}
    C --> D[stockIncrement? → Variant.stock += valor]
    D --> E[costo? → Variant.costo = nuevo]
    E --> F[imagenUrl? / margen? / precioVenta? / stockMinimo?]
    F --> G([Variante actualizada ✔])
    C --> H[DELETE /api/products/:id<br/>o DELETE /api/variants/:id]
    H --> I[Borra variants del producto<br/>product.deleteMany productId]
    I --> J[Borra el Product]
    J --> K([Eliminado ✔])
```

### Misma secuencia en texto plano (actualizar / eliminar)

```
INICIO (actualizar)
  1. Se recibe el id de la variante y SOLO los campos a cambiar
  2. stockIncrement → suma/resta al stock existente
  3. costo / imagenUrl / margen / precioVenta / stockMinimo → se reemplazan
FIN

INICIO (eliminar producto)
  1. Se borran primero todas las variantes de ese producto (deleteMany por productId)
  2. Se borra el producto
FIN
```

---

## 3. ¿Dónde va cada variable?

**Producto (molde):**
| Variable | Adónde va | Notas |
|----------|-----------|-------|
| `nombre` | `Product.nombre` | Ej: "Camiseta Polo V6" |
| `categoria` | `Product.categoria` | Ej: "Camisetas" |
| `codigoBase` | `Product.codigoBase` | Base del código, ej: "CPV6" |
| `tela` | `Product.tela` | Opcional (Algodón, Suplex...) |
| `genero` | `Product.genero` | Opcional (Hombre/Mujer/Unisex) |

**Variante:**
| Variable | Adónde va | Qué hace con ella |
|----------|-----------|-------------------|
| `sku` | `Variant.sku` (**único**) | Identificador con el que el POS localiza la variante al vender |
| `color` | `Variant.color` | Ej: "Azul" |
| `talla` | `Variant.talla` | Ej: "M" |
| `tamano` | `Variant.tamano` | Opcional (500ml, 1Kg) |
| `imagenUrl` | `Variant.imagenUrl` | URL de la foto |
| `costo` | `Variant.costo` | Costo real → se copia a `SaleItem.costoHistorico` en cada venta |
| `margen` | `Variant.margen` | Margen % usado en el frontend para calcular precio |
| `precioVenta` | `Variant.precioVenta` | Precio de venta (se copia a `SaleItem.precio`) |
| `stock` | `Variant.stock` | Existencias; se descuenta en cada venta |
| `stockMinimo` | `Variant.stockMinimo` | Alerta de reposición |
| `productId` | `Variant.productId` (FK → `Product.id`) | Une la variante a su producto |

**Actualización (PATCH /api/variants):**
| Variable | Efecto |
|----------|--------|
| `id` | `Variant.id` (WHERE) |
| `stockIncrement` | `stock: { increment: valor }` — **relativo**, suma o resta |
| `costo` / `imagenUrl` / `margen` / `precioVenta` / `stockMinimo` | Reemplazan el valor actual |

**Eliminación:**
| Variable | Efecto |
|----------|--------|
| `DELETE /api/products/:id` | Borra todas sus `Variant` y luego el `Product` |
| `DELETE /api/variants/:id` | Borra solo esa variante |
