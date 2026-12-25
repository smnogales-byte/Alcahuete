import { Request, Response } from "express";
import { saleService } from "../services/sale.service";

export const salesController = {
  async list(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      if (user.rol === 'ventas') {
        res.json(await saleService.listByVendedor(user.userId));
      } else {
        const vendedorId = req.query.vendedorId as string | undefined;
        if (vendedorId) {
          res.json(await saleService.listByVendedor(vendedorId));
        } else {
          res.json(await saleService.list());
        }
      }
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const sale = await saleService.create({
        ...req.body,
        vendedorId: req.body.vendedorId || (req as any).user?.userId,
      });
      res.json(sale);
    } catch (e: any) {
      console.error("Error en venta:", e);
      res.status(500).json({ error: e.message });
    }
  },
};
