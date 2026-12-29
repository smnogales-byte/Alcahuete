# 15 - Comprobante de la factura con código QR

## Cómo se usa

1. En Ventas, pulsa **Emitir factura**. Aparece el código QR del comprobante.
2. El cliente lo escanea con la cámara de su celular y se abre su comprobante.
3. En el comprobante, **Guardar o imprimir** lo guarda en PDF o lo imprime.

Para una venta anterior: Historial de Ventas, abre la factura y pulsa **Comprobante con QR**. El administrador y contabilidad también pueden abrirlo; un vendedor, solo el de sus ventas.

El comprobante se arma al abrirlo. Si después se registra un abono o se anula la factura, el mismo QR ya muestra ese cambio.

Es un comprobante de venta del programa. No es la factura electrónica autorizada por el SRI: el programa no está conectado con el SRI.

## Desde dónde se abre

| `COMPROBANTES_URL` en `backend/.env` | Qué lleva el QR | Quién puede abrirlo |
|---|---|---|
| Vacía (inicial) | La dirección de este equipo en la red | Celulares conectados al mismo Wi-Fi, con el programa encendido |
| `https://…` | Esa dirección | Cualquier celular con internet |

Sin dirección pública, el QR deja de servir si cambia la dirección del equipo en la red. Se vuelve a mostrar desde el Historial y sale con la nueva.

Al publicarlo en internet, deja pasar **solo** `/api/recibos/`. No publiques el puerto 5174 ni el 4001 completos: dejarían el inicio de sesión y todo el programa abiertos a internet.

## Seguridad

- El enlace lleva el negocio y la venta, firmados con una clave derivada de `JWT_SECRET`. Si esa clave cambia, los QR anteriores dejan de abrir.
- Quien tenga el enlace puede ver ese comprobante, como quien tiene el papel. No sirve para entrar al programa ni para ver otra venta.
- No lleva teléfono, correo, dirección ni costos, y de la cédula solo salen cuatro números.
- Si el negocio está suspendido, sus comprobantes no abren.
