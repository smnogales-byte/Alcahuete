import { Request, Response } from "express";
import { saleService } from "../services/sale.service";

export const salesController = {
  async list(_req: Request, res: Response) {
    try {
      res.json(await saleService.list());
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const sale = await saleService.create(req.body);
      res.json(sale);
    } catch (e: any) {
      console.error("Error en venta:", e);
      res.status(500).json({ error: e.message });
    }
  },
};
