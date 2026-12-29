import { Request } from "express";
import { catalogoService } from "../services/catalogo.service";
import { responder } from "./publicaciones.controller";

export const catalogosController = {
  verCategoria: responder((req) => catalogoService.verCategoria(String(req.query.categoria ?? ""))),
  ver: responder((req) => catalogoService.ver(req.params.productId)),
  guardar: responder((req: Request) => {
    const nuevas = ((req.files ?? []) as Express.Multer.File[]).map((f) => f.buffer);
    return catalogoService.guardar(req.params.productId, String(req.body?.datos ?? ""), nuevas, (req as any).user);
  }),
};
