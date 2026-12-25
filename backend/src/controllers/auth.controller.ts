import { Request, Response } from "express";
import { authService } from "../services/auth.service";

export const authController = {
  async login(req: Request, res: Response) {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({ error: "Usuario y contraseña son requeridos" });
      }

      const result = await authService.login({ username, password });
      res.json(result);
    } catch (e: any) {
      res.status(401).json({ error: e.message });
    }
  },

  async changePassword(req: Request, res: Response) {
    try {
      const { currentPassword, newPassword } = req.body;

      if (
        typeof currentPassword !== "string" || !currentPassword ||
        typeof newPassword !== "string" || !newPassword
      ) {
        return res.status(400).json({ error: "La contraseña actual y la nueva son requeridas" });
      }

      await authService.changePassword((req as any).user.userId, currentPassword, newPassword);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  },

  async verify(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      res.json({ user });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },
};
