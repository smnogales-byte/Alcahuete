import { Request, Response } from "express";
import { solicitudService } from "../services/solicitud.service";

export const solicitudesController = {
  async list(_req: Request, res: Response) {
    try {
      res.json(await solicitudService.list());
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async create(req: Request, res: Response) {
    try {
      res.json(await solicitudService.create(req.body));
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async updateEstado(req: Request, res: Response) {
    try {
      const { id, estado } = req.body;
      const solicitud = await solicitudService.updateEstado(id, estado);
      res.json(solicitud);
    } catch (e: any) {
      if (e.status === 400) {
        res.status(400).json({ error: e.message });
      } else {
        res.status(500).json({ error: e.message });
      }
    }
  },
};
