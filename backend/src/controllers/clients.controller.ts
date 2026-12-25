import { Request, Response } from "express";
import { clientService } from "../services/client.service";

export const clientsController = {
  async list(_req: Request, res: Response) {
    try {
      res.json(await clientService.list());
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async getConsumidorFinal(_req: Request, res: Response) {
    try {
      const client = await clientService.findOrCreateConsumidorFinal();
      res.json(client);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const client = await clientService.create(req.body);
      res.json(client);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },
};
