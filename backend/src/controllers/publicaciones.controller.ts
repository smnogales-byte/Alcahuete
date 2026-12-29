import { Request, RequestHandler, Response } from "express";
import multer from "multer";
import path from "path";
import { mejoraFotosService } from "../services/mejoraFotos.service";
import { CARPETA_FOTOS, extensionDe, guardarFoto, publicacionService, Vista, VISTAS } from "../services/publicacion.service";

export const responder = (tarea: (req: Request) => Promise<unknown>) => async (req: Request, res: Response) => {
  try {
    res.json(await tarea(req));
  } catch (e: any) {
    if (!e.status) console.error(`Error en ${req.method} ${req.path}:`, e);
    res.status(e.status || 500).json({ error: e.status ? e.message : "No se pudo completar. Vuelve a intentarlo." });
  }
};

export const publicacionesController = {
  list: responder(() => publicacionService.list()),
  elegir: responder((req) => publicacionService.elegir(req.params.productId, (req as any).user)),
  enviar: responder((req) => {
    const recibidos = (req.files ?? {}) as Record<string, Express.Multer.File[]>;
    const grupo = (final: string) =>
      Object.fromEntries((Object.keys(VISTAS) as Vista[]).flatMap((v) => (recibidos[v + final] ? [[v, recibidos[v + final][0].buffer]] : [])));
    return publicacionService.enviar(req.params.productId, grupo(""), grupo("_mejorada"), (req as any).user);
  }),
  retirar: responder((req) => publicacionService.retirar(req.params.productId, (req as any).user)),
};

const TIPOS: Record<string, string> = { ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

/** Devuelve la foto mejorada sin guardarla: una persona la compara y decide si la usa. `exigir` falla si el producto no puede usarla. */
export const mejorarFotoCon = (exigir: (productId: string) => Promise<void>) => async (req: Request, res: Response) => {
  try {
    const foto = req.file?.buffer;
    const tipo = foto && TIPOS[extensionDe(foto) ?? ""];
    if (!foto || !tipo) return res.status(400).json({ error: "Esa foto no se puede usar. Sube una en JPG, PNG o WebP." });
    await exigir(req.params.productId);
    const mejorada = await mejoraFotosService.mejorar(foto, tipo, (req as any).user.username);
    const tipoNuevo = TIPOS[extensionDe(mejorada) ?? ""];
    if (!tipoNuevo) return res.status(502).json({ error: "No se pudo mejorar la foto. Puedes enviar la original o intentarlo otra vez." });
    res.set({ "Content-Type": tipoNuevo, "Cache-Control": "no-store" }).send(mejorada);
  } catch (e: any) {
    if (!e.status) console.error("Error al mejorar una foto:", e);
    res.status(e.status || 500).json({ error: e.status ? e.message : "No se pudo completar. Vuelve a intentarlo." });
  }
};

const subida = multer({ storage: multer.memoryStorage(), limits: { fileSize: 12 * 1024 * 1024 } });

const recibir = (leer: RequestHandler): RequestHandler => (req, res, next) =>
  leer(req, res, (e: any) => {
    if (!e) return next();
    res.status(400).json({ error: e.code === "LIMIT_FILE_SIZE" ? "Cada foto puede pesar hasta 12 MB" : "No se pudieron recibir las fotos" });
  });

export const recibirFotos = recibir(subida.fields(Object.keys(VISTAS).flatMap((v) => [v, `${v}_mejorada`]).map((name) => ({ name, maxCount: 1 }))));
export const recibirFotosCatalogo = recibir(subida.array("nuevas", 40));
export const recibirUnaFoto = recibir(subida.single("foto"));

/** Bodega sube las fotos de una variante y recibe sus direcciones para guardarlas en ella. */
export const recibirFotosVariante = recibir(subida.array("fotos", 8));
export const subirFotosVariante = responder(async (req) => {
  const fotos = ((req.files ?? []) as Express.Multer.File[]).map((f) => f.buffer);
  if (fotos.length === 0 || !fotos.every(extensionDe)) throw Object.assign(new Error("Sube las fotos en JPG, PNG o WebP."), { status: 400 });
  return { direcciones: await Promise.all(fotos.map(guardarFoto)) };
});

export function verFoto(req: Request, res: Response) {
  const archivo = path.basename(req.params.archivo);
  const tipo = TIPOS[path.extname(archivo)];
  if (!tipo || !/^[0-9a-f-]{36}\.\w+$/.test(archivo)) return res.status(404).json({ error: "Foto no encontrada" });
  res.set({ "Content-Type": tipo, "X-Content-Type-Options": "nosniff" });
  res.sendFile(archivo, { root: CARPETA_FOTOS, maxAge: "1y", immutable: true }, (e) => {
    if (e && !res.headersSent) res.status(404).json({ error: "Foto no encontrada" });
  });
}
