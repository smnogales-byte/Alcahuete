# Fotos del celular mejoradas con IA

Bodega sube fotos normales. El administrador de la tienda las mejora y decide cuáles usa el producto.

## Quién hace qué

| Rol | Puede |
|-----|-------|
| Bodega | Subir fotos por color y quitar las que el administrador todavía no revisó |
| Administrador | Encender la mejora automática, mejorar, comparar, aprobar y cambiar la elección |
| Ventas | Usar las fotos aprobadas en Inventario y Catálogos |

## Estados de una foto (`FotoProducto.estado`)

`nueva` → `en_cola` → `mejorando` → `lista` → `aprobada`

- `fallo`: la IA no pudo. No gasta de las autorizadas y se puede repetir.
- `descartada`: el administrador eligió no usarla. El archivo se conserva.
- Con la mejora automática apagada, las fotos esperan en `nueva`. Se pueden aprobar sin mejorar.

## La fila (`fotos.service.ts`)

- Está en el servidor: atiende una foto a la vez y alterna entre negocios.
- Si la IA está apagada o el equipo sin batería, la foto conserva su lugar y se reintenta a los 5 minutos, luego cada vez más espaciado, hasta una hora.
- Si se acaban las fotos autorizadas, las que faltan vuelven a `nueva` con un aviso.
- Al reiniciar el programa se retoma lo que quedó a medias, sin gastar dos veces.

## Al aprobar

La foto elegida entra primero en `imagenUrl` de todas las variantes de ese color. Las fotos que ya tenía se conservan.
Al cambiar la elección, la nueva ocupa el lugar de la anterior.

## Rutas

| Ruta | Rol |
|------|-----|
| `GET /api/fotos-producto` | admin |
| `PUT /api/fotos-producto/automatico` | admin |
| `POST /api/fotos-producto/mejorar` | admin |
| `POST /api/fotos-producto/aprobar` | admin |
| `GET` y `POST /api/fotos-producto/:productId` | bodega |
| `DELETE /api/fotos-producto/:id` | bodega |
