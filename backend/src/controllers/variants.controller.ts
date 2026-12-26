import { Request, Response } from "express";
import { SOLO_VER } from "../middleware/auth";
import { variantService } from "../services/variant.service";

export const variantsController = {
  async create(req: Request, res: Response) {
    try {
      res.json(await variantService.create(req.body));
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async update(req: Request, res: Response) {
    try {
      // El administrador fija precios y mínimos; existencias y fotos las cambia bodega con una solicitud.
      const { stockIncrement, bodegaId, imagenUrl } = req.body;
      if ([stockIncrement, bodegaId, imagenUrl].some((v) => v !== undefined)) {
        return res.status(403).json({ error: SOLO_VER });
      }
      res.json(await variantService.update(req.body));
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async remove(req: Request, res: Response) {
    try {
      await variantService.remove(req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: "Error eliminando variante" });
    }
  },
};
