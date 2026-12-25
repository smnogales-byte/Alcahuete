import { Request, Response } from "express";
import { notificationService } from "../services/notification.service";

export const notificationsController = {
  async list(req: Request, res: Response) {
    try {
      const { bodegaId } = req.params;
      if (!bodegaId) return res.status(400).json({ error: "bodegaId requerido" });
      res.json(await notificationService.listByBodega(bodegaId));
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async unreadCount(req: Request, res: Response) {
    try {
      const { bodegaId } = req.params;
      if (!bodegaId) return res.status(400).json({ error: "bodegaId requerido" });
      const count = await notificationService.countUnread(bodegaId);
      res.json({ count });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async markRead(req: Request, res: Response) {
    try {
      const { id } = req.body;
      if (!id) return res.status(400).json({ error: "ID requerido" });
      res.json(await notificationService.markAsRead(id));
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async markAllRead(req: Request, res: Response) {
    try {
      const { bodegaId } = req.body;
      if (!bodegaId) return res.status(400).json({ error: "bodegaId requerido" });
      res.json(await notificationService.markAllAsRead(bodegaId));
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },
};
