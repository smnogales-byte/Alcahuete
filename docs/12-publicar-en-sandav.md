# Publicar productos en Sandav

El administrador de un negocio elige qué productos van a la página de Sandav. Alcahuete solo guarda esa
elección y las fotos: el asistente de Sandav la lee, escribe la ficha con IA y Sandav la aprueba.

## Cómo se usa

1. El administrador entra a **Productos**. Arriba ve cuántas publicaciones le asignó el super administrador, cuántas usó
   y cuántas le quedan, y pulsa **Publicar en Sandav** en un producto. No aparece en Bodega ni para los demás usuarios.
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

Alcahuete pide cada foto a una API. Cuál se usa se decide en `backend/.env` y se aplica al reiniciar: la pantalla
y el resto del programa no cambian.

| | Sin configurar | IA gratuita del equipo | Gemini |
|---|---|---|---|
| `IA_FOTOS_FORMATO` | vacío | `openai` | `gemini` |
| `IA_FOTOS_URL` | vacío | `http://127.0.0.1:4300/v1/images/edits` | vacío |
| `IA_FOTOS_CLAVE` | vacío | La misma con que se enciende `ia-local` | La de Google, con pago activado |
| Qué se publica | Siempre las originales | La que elija el administrador | La que elija el administrador |
| Costo | Ninguno | Ninguno, unos 2 minutos por foto | Por foto, también al repetir |
| Probado | Sí | Sí | Solo con un servicio simulado |

Para otra IA: si acepta el formato de OpenAI para editar imágenes (`image` y `prompt`, responde `b64_json`), basta
con cambiar esos datos. Si usa otro, se agrega una función en `FORMATOS`, en `mejoraFotos.service.ts`.

La IA gratuita necesita Mac con chip de Apple y 16 GB de memoria. Con `IA_LOCAL_CARPETA` en `backend/.env`,
`Iniciar_Programa.sh` la enciende junto con el programa. También se puede encender aparte:

```bash
IA_LOCAL_CARPETA="/ruta/IA de fotos" IA_FOTOS_CLAVE="una-clave-larga" node ia-local/servidor.mjs
```

La carpeta tiene `entorno` (Python 3.12 con `mflux==0.25.0`) y `modelo` (`Runpod/FLUX.2-klein-4B-mflux-4bit`).

- El super administrador autoriza cuántas fotos en total puede mejorar cada negocio (`negocios.limite_fotos_ia`).
  Los negocios nuevos empiezan con 3. Cada intento queda en la auditoría; los que fallan no gastan.
- Si se publica la mejorada, la real se guarda en `original`, dentro de `fotos`. El asistente usa `direccion`.

**En Sandav:** el flujo `1. Traer productos` usa esta consulta y estas fotos cuando la base del negocio tiene la tabla.
Si no la tiene, trae todos, como antes de la versión 13.4.0. Cada negocio se vincula en el panel de Sandav.

## Archivos

- `backend/src/services/publicacion.service.ts`: límite, fotos y auditoría.
- `backend/uploads/publicaciones/`: las fotos. Se respaldan junto con las bases.
- `frontend/src/components/PublicarSandav.tsx`: el botón y su ventana.
