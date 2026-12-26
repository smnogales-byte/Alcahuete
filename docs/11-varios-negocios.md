# Varios negocios y panel de super administrador

Alcahuete es la plataforma. Cada negocio tiene su dueño, sus empleados y una **base de datos propia**.

## Cómo se entra

Todos entran por la misma pantalla, con usuario y contraseña. El sistema reconoce si es el super
administrador o a qué negocio pertenece la persona. Por eso un usuario no se puede repetir en la plataforma.

- El administrador de un negocio entra con **el nombre del negocio**. Si el negocio cambia de nombre, su
  usuario también. El primer negocio conserva su usuario `admin`.
- Los empleados entran con el usuario que les crea su administrador.
- Mayúsculas, tildes y espacios del usuario no cuentan: `Medias Andinas` y `mediasandinas` son el mismo.

- La primera vez, el super administrador es `superadmin` y su clave temporal queda en
  `backend/clave-inicial-super-administrador.txt`, solo en el computador del programa. Al entrar se
  crea la definitiva y el archivo se borra.
- Si se olvida: `cd backend && npm run panel:recuperar` deja una clave temporal nueva en ese archivo.

## Qué hace el super administrador

Crea negocios con un nombre y una contraseña (que el dueño cambia al entrar), edita sus datos, los suspende o activa y cambia
contraseñas. No ve ventas, clientes ni dinero. Si cambia una contraseña, el dueño recibe un aviso.

## Qué hace el dueño

Su negocio empieza vacío. Es administrador: crea bodegas y empleados, fija precios y aprueba solicitudes.
Desde el menú de su usuario, en **Ir a**, puede ver ventas, bodega y contabilidad, sin cambiar nada en ellas.
Cada cambio lo hace el usuario de esa área.

Orden para empezar:

1. El administrador crea las bodegas y los usuarios, y asigna una bodega a cada vendedor y a cada bodeguero.
2. Bodega crea los productos. Contabilidad registra las cuentas bancarias.
3. El administrador pone los precios en Productos.
4. El vendedor entra con su usuario y factura en su bodega. La venta queda a su nombre.

## Cómo está hecho

- `sandav_v13` es la base del primer negocio (`DATABASE_URL`). El panel usa `sandav_v13_panel` y cada
  negocio nuevo una base `sandav_v13_neg_…`.
- El negocio sale siempre de la sesión. `config/contexto.ts` lo guarda durante la petición y `prisma`
  (`config/database.ts`) usa su base; sin negocio, falla.
- La tabla `usuarios` del panel dice a qué negocio pertenece cada usuario (`directorio.service.ts`).
- Después de recibir archivos con multer hay que usar `volverAlNegocio`.
- `npm run db:actualizar` pone al día todas las bases. Respalda antes de cambiar y se detiene si algo
  se borraría. **No uses `prisma db push` directamente**: solo cambiaría una base.
- Respaldar el programa es respaldar todas las bases `sandav_v13*` y la carpeta `backend/uploads`.
