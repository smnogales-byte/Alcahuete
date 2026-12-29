import { createHash } from "crypto";
import { NextFunction, Request, Response } from "express";
import { GUION, paginaSinRecibo, reciboService } from "../services/recibo.service";

const guionPermitido = createHash("sha256").update(GUION).digest("base64");

export const recibosController = {
  async enlace(req: Request, res: Response) {
    try {
      res.json(await reciboService.enlace(req.params.id, (req as any).user));
    } catch (e: any) {
      res.status(e.status || 500).json({ error: e.message });
    }
  },

  /** Se abre sin sesión: quien tiene el enlace ve solo esa venta. */
  async ver(req: Request, res: Response, next: NextFunction) {
    try {
      const html = await reciboService.pagina(req.params.codigo);
      res.set({
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
        "X-Robots-Tag": "noindex, nofollow",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": `default-src 'none'; style-src 'unsafe-inline'; script-src 'sha256-${guionPermitido}'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
      });
      res.status(html ? 200 : 404).type("html").send(html || paginaSinRecibo());
    } catch (e) {
      next(e);
    }
  },
};
