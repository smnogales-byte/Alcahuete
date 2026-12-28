import { prisma } from "../config/database";

/**
 * Mejora de fotos con IA. Sin GEMINI_API_KEY en backend/.env no hay conexión: la pantalla
 * muestra un ejemplo hecho en el navegador y no se envía ni se cobra nada.
 * Para usar otro servicio basta con cambiar `pedirMejora`.
 */
const DIRECCION = "https://generativelanguage.googleapis.com/v1beta/interactions";
const ESPERA = 90_000;
const TIPO = "mejora_ia";
const falla = (mensaje: string, status = 400) => Object.assign(new Error(mensaje), { status });

const INSTRUCCION = `Edit this real product photo for an online store catalog.
Only improve lighting, white balance and sharpness, and replace the background with a clean plain white one.
Keep the product exactly as it is: same shape, color, pattern, stitching, logos, text, labels, wear and defects.
Do not add, remove, straighten, restyle or invent anything on the product. Keep the same angle and framing.`;

const clave = () => process.env.GEMINI_API_KEY?.trim() || "";
/** Cada mejora se cobra: este tope diario por negocio evita sorpresas. */
const porDia = () => {
  const n = Number(process.env.MEJORAS_POR_DIA || 30);
  return Number.isInteger(n) && n >= 0 ? n : 30;
};

/** Última imagen que venga en la respuesta, que es la definitiva. */
function buscarImagen(valor: unknown): Buffer | null {
  let ultima: Buffer | null = null;
  const recorrer = (v: any) => {
    if (!v || typeof v !== "object") return;
    if (v.type === "image" && typeof v.data === "string") ultima = Buffer.from(v.data, "base64");
    Object.values(v).forEach(recorrer);
  };
  recorrer(valor);
  return ultima;
}

async function pedirMejora(foto: Buffer, tipo: string): Promise<Buffer> {
  const res = await fetch(process.env.GEMINI_URL || DIRECCION, {
    method: "POST",
    headers: { "x-goog-api-key": clave(), "Content-Type": "application/json", "Api-Revision": "2026-05-20" },
    body: JSON.stringify({
      model: process.env.GEMINI_MODELO_FOTOS || "gemini-nano-banana-3",
      store: false,
      input: [
        { type: "text", text: INSTRUCCION },
        { type: "image", mime_type: tipo, data: foto.toString("base64") },
      ],
      response_format: { type: "image", mime_type: "image/jpeg", image_size: "2K" },
    }),
    signal: AbortSignal.timeout(ESPERA),
  });
  if (!res.ok) throw new Error(`El servicio de IA respondió ${res.status}`);
  // Solo se mira lo que produjo el modelo, no la foto enviada.
  const { steps, output_image } = (await res.json()) as any;
  const salida = (Array.isArray(steps) ? steps : []).filter((s: any) => s?.type !== "user_input");
  const imagen = buscarImagen(salida) ?? buscarImagen([{ type: "image", ...output_image }]);
  if (!imagen) throw new Error("El servicio de IA no devolvió una foto");
  return imagen;
}

const usadasHoy = (db: Pick<typeof prisma, "auditLog">) => {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  return db.auditLog.count({ where: { tipo: TIPO, fecha: { gte: hoy } } });
};

export const mejoraFotosService = {
  conectada: () => clave() !== "",

  async estado() {
    if (!this.conectada()) return { conectada: false, restantes: 0 };
    return { conectada: true, restantes: Math.max(0, porDia() - (await usadasHoy(prisma))) };
  },

  async mejorar(foto: Buffer, tipo: string, usuario: string): Promise<Buffer> {
    if (!this.conectada()) throw falla("La IA todavía no está conectada.", 409);
    // Se anota antes de pedirla, para que dos pedidos juntos no pasen del tope.
    const { id } = await prisma.$transaction(async (db) => {
      await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('mejoras_ia'))`;
      if ((await usadasHoy(db as any)) >= porDia()) throw falla("Ya se usaron las mejoras de hoy. Vuelve a intentarlo mañana.", 429);
      return db.auditLog.create({
        data: { usuario, accion: "Mejoró una foto con IA", entidad: "Foto para Sandav", detalles: "Foto enviada a Google para mejorarla", tipo: TIPO },
      });
    });
    try {
      return await pedirMejora(foto, tipo);
    } catch (e) {
      // Se conserva la cuenta: un intento fallido también pudo cobrarse.
      console.error("Error al mejorar una foto:", e);
      await prisma.auditLog.update({ where: { id }, data: { accion: "Falló la mejora de una foto con IA" } }).catch(() => {});
      throw falla("No se pudo mejorar la foto. Puedes enviar la original o intentarlo otra vez.", 502);
    }
  },
};
