# Etiquetas con código QR o de barras

Las imprime Bodega, una por unidad, en una impresora térmica instalada en el equipo.

## Cuándo se abren

| Acción | Etiquetas propuestas |
|---|---|
| Crear un producto o añadir una variante con stock | Una por unidad |
| **Ingresar lote**: varias tallas o colores del producto a la vez | Las unidades que entran de cada uno, cada cual con su código |
| Ingresar mercancía de una variante | Solo las unidades que entran, aunque el administrador todavía no apruebe el ingreso |
| Botón **Etiquetas** del producto o la impresora de una variante | El stock actual de esa bodega |

El número se puede cambiar antes de imprimir (hasta 1000 por vez).

## Impresión

Cada etiqueta es una página del tamaño elegido. En la ventana de impresión: la impresora térmica, papel del mismo tamaño, sin márgenes y escala 100 %.
Los códigos se dibujan en puntos enteros de una impresora de 203 ppp (8 por milímetro). El código de barras es Code 128 y se bloquea si la barra
más fina quedaría de un solo punto o si el SKU tiene tildes o ñ; en esos casos se usa QR.

El código es el SKU de la variante: las unidades iguales comparten código.

## Código de fábrica

Si el producto ya trae código de barras, se escanea al crearlo o con el botón **Código de fábrica** de la variante. Una variante puede tener varios.
Un código no puede repetirse ni coincidir con un SKU. Los UPC de 12 cifras se guardan sin el 0 que algunos lectores ponen delante.
Lo que tiene código de fábrica no propone etiquetas.

| Ruta | Rol |
|---|---|
| `POST /api/codigos-fabrica/revisar` | Bodega |
| `POST /api/variants/:id/codigos-fabrica` | Bodega |
| `POST /api/variants/:id/codigos-fabrica/quitar` | Bodega |

`GET /api/bodegas/:id/products?agotados=1` incluye lo que se agotó en esa bodega. Ventas lo pide sin ese dato y sigue recibiendo solo lo disponible.
