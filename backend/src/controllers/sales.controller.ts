import { Request, Response } from "express";
import { saleService } from "../services/sale.service";
import { userService } from "../services/user.service";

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
      // Quién vende y en qué bodega sale de su usuario, no de lo que envía la pantalla.
      const { userId, nombre } = (req as any).user;
      const asignadas = await userService.getMyBodegas(userId);
      if (asignadas.length === 0) {
        return res.status(403).json({ error: "Tu usuario no tiene una bodega asignada. Pide al administrador que te asigne una." });
      }
      const bodegaId = req.body.bodegaId || asignadas[0].id;
      if (!asignadas.some((b) => b.id === bodegaId)) {
        return res.status(403).json({ error: "No tienes asignada esa bodega. Cierra sesión y vuelve a entrar." });
      }
      const sale = await saleService.create({ ...req.body, bodegaId, vendedorId: userId, vendedorNombre: nombre });
      res.json(sale);
    } catch (e: any) {
      console.error("Error en venta:", e);
      res.status(500).json({ error: e.message });
    }
  },
};
