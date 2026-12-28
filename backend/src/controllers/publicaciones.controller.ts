import { NextFunction, Request, Response } from "express";
import multer from "multer";
import path from "path";
import { CARPETA_FOTOS, publicacionService, Vista, VISTAS } from "../services/publicacion.service";

const responder = (tarea: (req: Request) => Promise<unknown>) => async (req: Request, res: Response) => {
  try {
    res.json(await tarea(req));
  } catch (e: any) {
    if (!e.status) console.error("Error al publicar en Sandav:", e);
    res.status(e.status || 500).json({ error: e.status ? e.message : "No se pudo completar. Vuelve a intentarlo." });
  }
};

export const publicacionesController = {
  list: responder(() => publicacionService.list()),
  enviar: responder((req) => {
    const recibidos = (req.files ?? {}) as Record<string, Express.Multer.File[]>;
    const archivos = Object.fromEntries(Object.entries(recibidos).map(([vista, [f]]) => [vista, f.buffer]));
    const quitar = String(req.body?.quitar ?? "").split(",");
    return publicacionService.enviar(req.params.productId, archivos, quitar, (req as any).user);
  }),
  retirar: responder((req) => publicacionService.retirar(req.params.productId, (req as any).user)),
};

const subida = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } })
  .fields((Object.keys(VISTAS) as Vista[]).map((name) => ({ name, maxCount: 1 })));

export function recibirFotos(req: Request, res: Response, next: NextFunction) {
  subida(req, res, (e: any) => {
    if (!e) return next();
    res.status(400).json({ error: e.code === "LIMIT_FILE_SIZE" ? "Cada foto puede pesar hasta 8 MB" : "No se pudieron recibir las fotos" });
  });
}

const TIPOS: Record<string, string> = { ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

export function verFoto(req: Request, res: Response) {
  const archivo = path.basename(req.params.archivo);
  const tipo = TIPOS[path.extname(archivo)];
  if (!tipo || !/^[0-9a-f-]{36}\.\w+$/.test(archivo)) return res.status(404).json({ error: "Foto no encontrada" });
  res.set({ "Content-Type": tipo, "X-Content-Type-Options": "nosniff" });
  res.sendFile(archivo, { root: CARPETA_FOTOS, maxAge: "1y", immutable: true }, (e) => {
    if (e && !res.headersSent) res.status(404).json({ error: "Foto no encontrada" });
  });
}
