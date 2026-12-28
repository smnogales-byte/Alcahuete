# Publicar productos en Sandav

El administrador de un negocio elige qué productos van a la página de Sandav. Alcahuete solo guarda esa
elección y las fotos: el asistente de Sandav la lee, escribe la ficha con IA y Sandav la aprueba.

## Cómo se usa

1. El administrador entra a **Bodega** (Ir a, Bodega) y pulsa **Publicar en Sandav** en un producto.
2. Sube tres fotos reales: frente, lateral y atrás. Las tres son obligatorias.
3. Revisa los datos y pulsa **Enviar a Sandav**.

Para cambiar las fotos o retirarlo, pulsa **Enviado a Sandav** en el mismo producto.

## Límite

Cada negocio puede tener 3 productos a la vez. El super administrador lo cambia en la página del negocio
(`negocios.limite_sandav`, de 0 a 1000). Si lo baja, no se retira nada: el negocio no puede enviar más
hasta quedar por debajo.

## Lo que lee el asistente

Tabla `"PublicacionSandav"`, en la base de cada negocio:

| Columna | Qué tiene |
|---|---|
| `productId` | El producto |
| `activo` | `true` si debe estar en Sandav |
| `fotos` | Lista ordenada: `{ "vista": "Frente", "direccion": "/api/publicaciones/fotos/….jpg" }`. También `Lateral` y `Atrás` |

- Las fotos se piden a Alcahuete sin sesión. Si una cambia, su dirección también.
- El nombre del negocio está en `negocios.nombre`, en la base del panel.

Consulta de los productos elegidos:

```sql
SELECT p.id, p.nombre, p.categoria, p."codigoBase", p.tela, p.genero, s.fotos
FROM "Product" p
JOIN "PublicacionSandav" s ON s."productId" = p.id AND s.activo
ORDER BY p."createdAt", p.id;
```

**Pendiente:** que la IA mejore las tres fotos reales. No debe inventar fotos ni cambiar el producto.

**Pendiente en Sandav:** su flujo trae todos los productos de cada tienda vinculada. Debe usar esta consulta
y estas fotos, y hay que vincular cada negocio en su panel.

## Archivos

- `backend/src/services/publicacion.service.ts`: límite, fotos y auditoría.
- `backend/uploads/publicaciones/`: las fotos. Se respaldan junto con las bases.
- `frontend/src/components/PublicarSandav.tsx`: el botón y su ventana.
