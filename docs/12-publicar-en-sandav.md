# Publicar productos en Sandav

El administrador de un negocio elige qué productos van a la página de Sandav. Alcahuete solo guarda esa
elección y las fotos: el asistente de Sandav la lee, escribe la ficha con IA y Sandav la aprueba.

## Cómo se usa

1. El administrador entra a **Bodega** (Ir a, Bodega) y pulsa **Publicar en Sandav** en un producto.
2. Sube tres fotos reales: frente, lateral y atrás. Las tres son obligatorias.
3. Si quiere, pulsa **Generar catálogo con IA**, compara cada foto con la original, elige cuál usar y abre **Ver catálogo**.
4. Revisa los datos y pulsa **Enviar a Sandav**.

Para cambiar las fotos o retirarlo, pulsa **Enviado a Sandav** en el mismo producto.

## Límite

Cada negocio puede elegir 3 productos a la vez. Solo con esos puede publicar y usar la IA: generar el catálogo
ocupa el lugar aunque todavía no se envíe, y **Quitar de elegidos** o **Retirar de Sandav** lo libera. El super administrador lo cambia en la página del negocio
(`negocios.limite_sandav`, de 0 a 1000). Si lo baja, no se quita nada: el negocio no puede elegir más
hasta quedar por debajo.

## Lo que lee el asistente

Tabla `"PublicacionSandav"`, en la base de cada negocio:

| Columna | Qué tiene |
|---|---|
| `productId` | El producto |
| `elegido` | `true` si ocupa uno de los lugares del negocio |
| `activo` | `true` si debe estar en Sandav. Es el que lee el asistente |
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

## Mejora de fotos con IA

Está lista la estructura, sin conectar y sin probar con el servicio real. Se conecta con `GEMINI_API_KEY` en
`backend/.env`, de una cuenta de Google con pago activado, y reiniciando el programa.

| | Sin clave | Con clave |
|---|---|---|
| Botón **Generar catálogo con IA** | Ejemplo hecho en el navegador, con el letrero EJEMPLO | Envía cada foto a Gemini |
| Qué se publica | Siempre las originales | La que elija el administrador |
| Costo | Ninguno | Por foto, también al repetir |

- `mejoraFotos.service.ts` tiene la instrucción y la llamada. Cambiar de servicio es cambiar `pedirMejora`.
- `MEJORAS_POR_DIA` (30) es el tope diario de fotos por negocio. Cada intento queda en la auditoría.
- Si se publica la mejorada, la real se guarda en `original`, dentro de `fotos`. El asistente usa `direccion`.

**Pendiente en Sandav:** su flujo trae todos los productos de cada tienda vinculada. Debe usar esta consulta
y estas fotos, y hay que vincular cada negocio en su panel.

## Archivos

- `backend/src/services/publicacion.service.ts`: límite, fotos y auditoría.
- `backend/uploads/publicaciones/`: las fotos. Se respaldan junto con las bases.
- `frontend/src/components/PublicarSandav.tsx`: el botón y su ventana.
