import { Request, Response } from "express";
import { userService } from "../services/user.service";

export const usersController = {
  async list(_req: Request, res: Response) {
    try {
      const users = await userService.list();
      res.json(users);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const { username, password, nombre, rol, bodegaId, bodegaIds } = req.body;

      if (!username || !password || !nombre || !rol) {
        return res.status(400).json({ error: "Todos los campos son requeridos" });
      }

      const user = await userService.create({ username, password, nombre, rol, bodegaId, bodegaIds });
      res.json(user);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async update(req: Request, res: Response) {
    try {
      const { id, ...data } = req.body;

      if (!id) {
        return res.status(400).json({ error: "ID del usuario requerido" });
      }

      const user = await userService.update(id, data);
      res.json(user);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async remove(req: Request, res: Response) {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({ error: "ID del usuario requerido" });
      }

      const result = await userService.remove(id);
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async getRoles(_req: Request, res: Response) {
    try {
      const roles = await userService.getRoles();
      res.json(roles);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async myBodegas(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.userId;
      if (!userId) return res.status(401).json({ error: "No autenticado" });
      const bodegas = await userService.getMyBodegas(userId);
      res.json(bodegas);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },
};
