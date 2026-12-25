import { Request, Response } from "express";
import { categoryService } from "../services/category.service";

export const categoriesController = {
  async list(_req: Request, res: Response) {
    try {
      res.json(await categoryService.list());
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async listActivas(_req: Request, res: Response) {
    try {
      res.json(await categoryService.listActivas());
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const { nombre } = req.body;
      if (!nombre || !nombre.trim()) {
        return res.status(400).json({ error: "El nombre es requerido" });
      }
      res.json(await categoryService.create(nombre.trim()));
    } catch (e: any) {
      if (e.code === "P2002") {
        return res.status(400).json({ error: "Ya existe una categoría con ese nombre" });
      }
      res.status(500).json({ error: e.message });
    }
  },

  async update(req: Request, res: Response) {
    try {
      const { id, ...data } = req.body;
      if (!id) {
        return res.status(400).json({ error: "ID de categoría requerido" });
      }
      res.json(await categoryService.update(id, data));
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async remove(req: Request, res: Response) {
    try {
      const { id } = req.params;
      res.json(await categoryService.remove(id));
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },
};
