import { Request, Response } from "express";
import { authService } from "../services/auth.service";

export const authController = {
  async login(req: Request, res: Response) {
    try {
      const { negocio, username, password } = req.body;

      if (![negocio, username, password].every((v) => typeof v === "string" && v)) {
        return res.status(400).json({ error: "Escribe el código del negocio, tu usuario y tu contraseña" });
      }

      const result = await authService.login({ negocio, username, password });
      res.json(result);
    } catch (e: any) {
      res.status(e.status || 401).json({ error: e.message });
    }
  },

  async changePassword(req: Request, res: Response) {
    try {
      const { currentPassword, newPassword } = req.body;

      if (
        typeof newPassword !== "string" || !newPassword ||
        (!(req as any).user.debeCambiarClave && (typeof currentPassword !== "string" || !currentPassword))
      ) {
        return res.status(400).json({ error: "La contraseña actual y la nueva son requeridas" });
      }

      if ((req as any).user.debeCambiarClave && newPassword.length < 8) {
        return res.status(400).json({ error: "La contraseña lleva al menos 8 caracteres" });
      }

      const token = await authService.changePassword(
        (req as any).negocio.id, (req as any).user.userId, currentPassword, newPassword
      );
      res.json({ success: true, token });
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
