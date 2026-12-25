import { Request, Response } from "express";
import { productService } from "../services/product.service";

export const productsController = {
  async list(_req: Request, res: Response) {
    try {
      res.json(await productService.list());
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const product = await productService.create(req.body);
      res.json(product);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async remove(req: Request, res: Response) {
    try {
      const result = await productService.remove(req.params.id);
      res.json(result);
    } catch (e: any) {
      res.status(500).json({
        error: "Error eliminando producto.",
        message: e.message,
      });
    }
  },

  async update(req: Request, res: Response) {
    try {
      const { id, ...data } = req.body;
      if (!id) return res.status(400).json({ error: "ID requerido" });
      const result = await productService.update(id, data);
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async createBulk(req: Request, res: Response) {
    try {
      const items = req.body.items || req.body;
      if (!Array.isArray(items)) return res.status(400).json({ error: "Se esperaba una lista de productos." });
      const result = await productService.createBulk(items) as any[];
      res.json({ success: true, count: result.length, items: result });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },
};
