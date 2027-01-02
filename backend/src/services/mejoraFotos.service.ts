import { prisma } from "../config/database";
import { negocioActual } from "../config/contexto";
import { ACCION_MEJORA, fotosMejoradas, negocioService } from "./negocio.service";

/**
 * Mejora de fotos con IA, siempre por medio de una API. Qué IA se usa lo dice backend/.env:
 *   IA_FOTOS_FORMATO  "openai" (POST con image y prompt; lo usa ia-local) o "gemini"
 *   IA_FOTOS_URL      dirección de la API; con gemini se puede dejar vacía
 *   IA_FOTOS_CLAVE    clave de la API
 *   IA_FOTOS_MODELO   modelo que se pide
 *   IA_FOTOS_NOMBRE   nombre que ve el administrador
 * Sin configurar, la pantalla muestra un ejemplo hecho en el navegador y no se envía nada.
 * Una IA con otro formato solo necesita otra función en FORMATOS.
 */
const TIPO = "mejora_ia";
const ACCION_FALLO = "Falló la mejora de una foto con IA";
const falla = (mensaje: string, status = 400) => Object.assign(new Error(mensaje), { status });

// Sin nombrar logos, etiquetas ni defectos: al leerlos, los modelos pequeños los dibujan aunque no estén.
const INSTRUCCION = `Replace the background with a clean plain white studio background with a soft shadow.
Correct the lighting to bright neutral daylight. Keep the product exactly the same as in the photo:
same shape, same exact color, same material, same pattern, same details, same angle and same framing.`;

const ajuste = (nombre: string) => process.env[`IA_FOTOS_${nombre}`]?.trim() || "";

interface Formato {
  url: string;
  modelo: string;
  pedir(foto: Buffer, tipo: string, modelo: string): { headers?: Record<string, string>; body: string | FormData };
  leer(respuesta: any): Buffer | null;
}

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

const FORMATOS: Record<string, Formato> = {
  openai: {
    url: "",
    modelo: "",
    pedir(foto, tipo, modelo) {
      const body = new FormData();
      if (modelo) body.append("model", modelo);
      body.append("prompt", INSTRUCCION);
      body.append("image", new Blob([new Uint8Array(foto)], { type: tipo }), `foto.${tipo.split("/")[1]}`);
      return { headers: { Authorization: `Bearer ${ajuste("CLAVE")}` }, body };
    },
    leer: (r) => (typeof r?.data?.[0]?.b64_json === "string" ? Buffer.from(r.data[0].b64_json, "base64") : null),
  },
  gemini: {
    url: "https://generativelanguage.googleapis.com/v1beta/interactions",
    modelo: "gemini-nano-banana-3",
    pedir: (foto, tipo, modelo) => ({
      headers: { "x-goog-api-key": ajuste("CLAVE"), "Content-Type": "application/json", "Api-Revision": "2026-05-20" },
      body: JSON.stringify({
        model: modelo,
        store: false,
        input: [
          { type: "text", text: INSTRUCCION },
          { type: "image", mime_type: tipo, data: foto.toString("base64") },
        ],
        response_format: { type: "image", mime_type: "image/jpeg", image_size: "2K" },
      }),
    }),
    // Solo se mira lo que produjo el modelo, no la foto enviada.
    leer: ({ steps, output_image }) =>
      buscarImagen((Array.isArray(steps) ? steps : []).filter((s: any) => s?.type !== "user_input")) ??
      buscarImagen([{ type: "image", ...output_image }]),
  },
};

function conexion() {
  const formato = FORMATOS[ajuste("FORMATO")];
  const url = ajuste("URL") || formato?.url;
  if (!formato || !url || !ajuste("CLAVE")) return null;
  const enEsteEquipo = ["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname);
  return { formato, url, enEsteEquipo, nombre: ajuste("NOMBRE") || (enEsteEquipo ? "la IA de este equipo" : new URL(url).hostname) };
}

async function pedirMejora(foto: Buffer, tipo: string): Promise<Buffer> {
  const { formato, url, enEsteEquipo } = conexion()!;
  const res = await fetch(url, {
    method: "POST",
    ...formato.pedir(foto, tipo, ajuste("MODELO") || formato.modelo),
    // La IA de este equipo tarda más y atiende una foto a la vez.
    signal: AbortSignal.timeout(enEsteEquipo ? 290_000 : 120_000),
  });
  // El servicio de este equipo explica con 503 qué debe hacer la persona.
  if (enEsteEquipo && res.status === 503) {
    const motivo = ((await res.json().catch(() => null)) as any)?.error?.message;
    if (typeof motivo === "string") throw falla(motivo, 503);
  }
  if (!res.ok) throw new Error(`El servicio de IA respondió ${res.status}`);
  const imagen = formato.leer(await res.json());
  if (!imagen) throw new Error("El servicio de IA no devolvió una foto");
  return imagen;
}

/** Cuántas fotos autorizó el super administrador a este negocio, en total. */
const autorizadasAlNegocio = async () => (await negocioService.exigir(negocioActual().negocioId)).limiteFotosIa;

export const mejoraFotosService = {
  conectada: () => conexion() !== null,

  async estado() {
    const ia = conexion();
    if (!ia) return { conectada: false, autorizadas: 0, restantes: 0 };
    const autorizadas = await autorizadasAlNegocio();
    const restantes = Math.max(0, autorizadas - (await fotosMejoradas(prisma)));
    return { conectada: true, autorizadas, restantes, nombre: ia.nombre, enEsteEquipo: ia.enEsteEquipo };
  },

  /** Un intento que se cortó al apagar el programa no gasta de las fotos autorizadas. */
  async devolverIntento(entidad: string) {
    await prisma.auditLog.updateMany({ where: { tipo: TIPO, accion: ACCION_MEJORA, entidad }, data: { accion: ACCION_FALLO } });
  },

  async mejorar(foto: Buffer, tipo: string, usuario: string, entidad = "Foto para Sandav"): Promise<Buffer> {
    const ia = conexion();
    if (!ia) throw falla("La IA todavía no está conectada.", 409);
    const autorizadas = await autorizadasAlNegocio();
    // Se anota antes de pedirla, para que dos pedidos juntos no pasen de lo autorizado.
    const { id } = await prisma.$transaction(async (db) => {
      await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('mejoras_ia'))`;
      if ((await fotosMejoradas(db as any)) >= autorizadas) throw falla("No quedan fotos autorizadas para mejorar con IA. Pide más al super administrador.", 409);
      return db.auditLog.create({
        data: { usuario, accion: ACCION_MEJORA, entidad, detalles: `Foto enviada a ${ia.nombre} para mejorarla`, tipo: TIPO },
      });
    });
    try {
      return await pedirMejora(foto, tipo);
    } catch (e) {
      // Al cambiar la acción, este intento deja de gastar de las fotos autorizadas.
      console.error("Error al mejorar una foto:", e);
      const apagada = e instanceof TypeError;
      await prisma.auditLog.update({ where: { id }, data: { accion: ACCION_FALLO } }).catch(() => {});
      if ((e as any)?.status === 503) throw e;
      throw falla(apagada
        ? "La IA no responde. Puede estar apagada. Puedes enviar las fotos originales."
        : "No se pudo mejorar la foto. Puedes enviar la original o intentarlo otra vez.", apagada ? 503 : 502);
    }
  },
};
