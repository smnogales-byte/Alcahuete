import { createHmac, timingSafeEqual } from "crypto";
import { networkInterfaces } from "os";
import { enNegocio, prisma } from "../config/database";
import { negocioActual } from "../config/contexto";
import { claveDeSesiones } from "../middleware/auth";
import { negocioService } from "./negocio.service";

const falla = (mensaje: string, status: number) => Object.assign(new Error(mensaje), { status });

/** El enlace lleva el negocio y la venta firmados: sin la firma no se puede abrir, ni probar con otra venta. */
const firmar = (datos: string) => createHmac("sha256", claveDeSesiones()).update(`recibo:${datos}`).digest().subarray(0, 16);

function crearCodigo(negocioId: string, ventaId: string): string {
  const datos = Buffer.from(`${negocioId}/${ventaId}`).toString("base64url");
  return `${datos}.${firmar(datos).toString("base64url")}`;
}

function leerCodigo(codigo: string): { negocioId: string; ventaId: string } | null {
  const [datos, firma, ...sobra] = codigo.split(".");
  if (!datos || !firma || sobra.length > 0) return null;
  const recibida = Buffer.from(firma, "base64url");
  const esperada = firmar(datos);
  if (recibida.length !== esperada.length || !timingSafeEqual(recibida, esperada)) return null;
  const [negocioId, ventaId] = Buffer.from(datos, "base64url").toString().split("/");
  return negocioId && ventaId ? { negocioId, ventaId } : null;
}

/** Dirección de este equipo en la red del local. */
function direccionEnRed(): string | null {
  const todas = Object.entries(networkInterfaces())
    .filter(([nombre]) => /^(en|eth|wlan|wi-?fi|ethernet)/i.test(nombre))
    .flatMap(([, direcciones]) => direcciones || [])
    .filter((d) => d.family === "IPv4" && !d.internal && !d.address.startsWith("169.254."));
  return todas[0]?.address || null;
}

const escapar = (t: unknown) =>
  String(t ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const dinero = (n: number) => `$${n.toFixed(2)}`;
const fecha = (d: Date) => escapar(d.toLocaleString("es-EC", { dateStyle: "medium", timeStyle: "short" }));
const PAGOS: Record<string, string> = { cash: "Efectivo", transfer: "Transferencia", credit: "Crédito" };

const ESTILO = `*{box-sizing:border-box;margin:0}
body{background:#f4f4f5;color:#18181b;font:16px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;padding:16px}
main{max-width:440px;margin:0 auto;background:#fff;border-radius:16px;padding:24px 20px}
h1{font-size:22px;overflow-wrap:anywhere}
.gris{color:#52525b;font-size:14px}
.fila{display:flex;justify-content:space-between;gap:16px;padding:5px 0}
.fila>span{min-width:0;overflow-wrap:break-word}
.fila>span:last-child{text-align:right;flex-shrink:0;max-width:70%}
section{border-top:1px solid #e4e4e7;margin-top:14px;padding-top:12px}
.total{font-size:20px;font-weight:600}
.pagado{color:#15803d}.pendiente{color:#b45309}.anulado{color:#b91c1c}
button{width:100%;height:48px;margin-top:20px;border:0;border-radius:24px;background:#18181b;color:#fff;font:600 16px system-ui,sans-serif}
@media print{@page{margin:12mm}body{background:#fff;padding:0}main{padding:0}button{display:none}}`;

export const GUION = "document.getElementById('guardar').onclick=function(){window.print()}";

const pagina = (titulo: string, cuerpo: string) => `<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapar(titulo)}</title><style>${ESTILO}</style></head><body><main>${cuerpo}</main></body></html>`;

export const paginaSinRecibo = () =>
  pagina("Comprobante no disponible", `<h1>Comprobante no disponible</h1><p class="gris">Revisa que el código esté completo o pide uno nuevo en la tienda.</p>`);

export const reciboService = {
  /** Lo que la pantalla necesita para dibujar el QR. Un vendedor solo comparte sus propias ventas. */
  async enlace(ventaId: string, usuario: { userId: string; rol: string }) {
    const venta = await prisma.sale.findUnique({ where: { id: ventaId }, select: { vendedorId: true } });
    if (!venta || (usuario.rol === "ventas" && venta.vendedorId !== usuario.userId)) throw falla("Venta no encontrada", 404);
    return {
      ruta: `/api/recibos/${crearCodigo(negocioActual().negocioId, ventaId)}`,
      publica: process.env.COMPROBANTES_URL?.trim().replace(/\/+$/, "") || null,
      red: direccionEnRed(),
    };
  },

  /** Página que abre el cliente. No lleva teléfono, correo, dirección ni costos, y la cédula sale incompleta. */
  async pagina(codigo: string): Promise<string | null> {
    const leido = leerCodigo(codigo);
    const negocio = leido && (await negocioService.porId(leido.negocioId));
    if (!leido || !negocio?.activo) return null;

    const venta = await enNegocio(negocio, () =>
      prisma.sale.findUnique({
        where: { id: leido.ventaId },
        select: {
          facturaNo: true, fecha: true, total: true, iva: true, metodo: true, estado: true,
          client: { select: { nombre: true, apellidos: true, cedula: true } },
          items: { select: { nombre: true, variante: true, precio: true, cantidad: true } },
          payments: { select: { monto: true, fecha: true }, orderBy: { fecha: "asc" } },
          creditNotes: { select: { notaNo: true, monto: true }, where: { estado: "EMITIDA" } },
        },
      })
    );
    if (!venta) return null;

    const fila = (nombre: string, valor: string, clase = "") =>
      `<div class="fila ${clase}"><span>${nombre}</span><span>${valor}</span></div>`;
    const subtotal = venta.items.reduce((n, i) => n + i.precio * i.cantidad, 0);
    const descuento = subtotal - (venta.total - venta.iva);
    const pagado = venta.payments.reduce((n, p) => n + p.monto, 0);
    const estado = venta.estado === "PAGADO" ? ["Pagado", "pagado"]
      : venta.estado === "ANULADO" ? ["Anulado", "anulado"]
      : [`Por pagar: ${dinero(Math.max(0, venta.total - pagado))}`, "pendiente"];
    const { nombre, apellidos, cedula } = venta.client;
    // El consumidor final se guarda con el mismo texto en nombre y apellidos.
    const cliente = nombre === apellidos ? nombre : `${nombre} ${apellidos}`.trim();
    const conCedula = /^\d{6,}$/.test(cedula) && !/^9+$/.test(cedula);

    return pagina(`Comprobante ${venta.facturaNo}`, `
<p class="gris">Comprobante de venta</p><h1>${escapar(negocio.nombre)}</h1>
<section>${fila("Número", escapar(venta.facturaNo))}${fila("Fecha", fecha(venta.fecha))}
${fila("Cliente", escapar(cliente))}
${conCedula ? fila("Cédula o RUC", `•••• ${escapar(cedula.slice(-4))}`) : ""}</section>
<section>${venta.items.map((i) => fila(
      `${i.cantidad} × ${escapar(i.nombre)}${i.variante ? `<br><span class="gris">${escapar(i.variante)}</span>` : ""}`,
      dinero(i.precio * i.cantidad))).join("")}</section>
<section>${fila("Subtotal", dinero(subtotal))}${descuento >= 0.005 ? fila("Descuento", `−${dinero(descuento)}`) : ""}
${fila("IVA", dinero(venta.iva))}${fila("Total", dinero(venta.total), "total")}</section>
<section>${fila("Forma de pago", escapar(PAGOS[venta.metodo] || venta.metodo))}
${venta.payments.map((p) => fila(`Abono del ${escapar(p.fecha.toLocaleDateString("es-EC"))}`, dinero(p.monto))).join("")}
${venta.creditNotes.map((n) => fila(`Nota de crédito ${escapar(n.notaNo)}`, `−${dinero(n.monto)}`)).join("")}
${fila("Estado", estado[0], estado[1])}</section>
<button type="button" id="guardar">Guardar o imprimir</button><script>${GUION}</script>`);
  },
};
