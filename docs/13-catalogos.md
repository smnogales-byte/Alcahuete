# Catálogo de un producto

Ventas elige un producto y arma un catálogo de varias páginas en tamaño A4.

## Cómo se usa

1. El administrador escribe una vez, en **Ajustes**, los datos de pago, envío, RUC y redes sociales del negocio.
2. Ventas entra a **Catálogos**, busca el producto y pulsa **Catálogo**.
3. Las fotos del producto ya salen, agrupadas por color. Con la estrella elige las tres principales, y en cada color puede subir más.
   Escribe una descripción corta y las medidas en centímetros. Las páginas se ven al lado.
   - **Todas las fotos**: hasta 12 por página, cada una con su color.
   - **Tres principales y los colores**: una foto de cada color, con sus tallas.
4. Elige el **estilo** (Clásico, Moderno, Elegante o Impacto), el **fondo** y su dibujo. Todas las páginas cambian al momento.
5. Pulsa **Guardar catálogo**, y **Descargar PDF o imprimir** para obtener el archivo ("Guardar como PDF").

## Catálogo de una categoría

En **Catálogos**, al elegir una categoría aparece **Catálogo de toda la categoría**. Junta sus productos en un solo PDF: una página por producto
o seis por página (con más de 12 productos empieza así). Se puede quitar productos, elegir el de la portada, el estilo y el fondo.

Solo lee: `GET /api/catalogos?categoria=…` no guarda nada, así que el diseño se elige cada vez. Si un producto tiene su propio catálogo guardado,
salen esas fotos, también las mejoradas con IA. Los que no tienen fotos no salen y la pantalla los nombra.

## De dónde sale cada página

| Página | Datos | Si faltan |
|---|---|---|
| Portada, título y detalles | Fotos, nombre, categoría, material, género y tallas del producto | Sin fotos no hay catálogo |
| Medidas | Las que escribe Ventas | No sale |
| Todas las fotos | Las guardadas en las variantes y las que agrega Ventas | No sale |
| Colores | Los colores registrados, con su foto. Sin foto sale un tono aproximado, según el nombre | No sale |
| Evita estafas | Ajustes: `catalogo_transporte`, `catalogo_pago`, `catalogo_ruc`, `catalogo_consejos` | No sale |
| Redes sociales | Ajustes: `catalogo_facebook`, `catalogo_instagram`, `catalogo_tiktok`, `catalogo_whatsapp` | No sale |

Nada se inventa ni se copia de otro negocio. La IA solo mejora fotos, y una persona compara antes de usarlas.

El fondo **Producto** sale del primer color registrado. Si el nombre no dice un color conocido, esa opción no aparece.

## Límites

- El catálogo no ocupa publicaciones de Sandav. Mejorar fotos con IA sirve con cualquier producto, hasta las fotos que autorizó el super administrador.
- Hasta 40 fotos por catálogo. Solo se aceptan las del producto o las que se suben.
- El color de una foto sale de su variante. Si varios colores comparten la misma foto, queda sin color y Ventas lo elige.
- Mejorar todas a la vez solo toma las que salen en el catálogo.
- `PUT /api/catalogos/:productId` es solo de `ventas`. `GET` es de `ventas` y `admin`.

## Archivos

- `frontend/src/components/DisenoCatalogo.ts`: los estilos, fondos y dibujos. Se guardan en `Catalogo.diseno`.
- `backend/src/services/catalogo.service.ts`: datos, medidas y fotos. Tabla `"Catalogo"`.
- `frontend/src/components/Catalogos.tsx`: la lista y la pantalla para armarlo.
- `frontend/src/components/CatalogoCategoria.tsx`: el de una categoría.
- `frontend/src/components/HojasCatalogo.tsx` y `frontend/src/catalogo.css`: las páginas.
