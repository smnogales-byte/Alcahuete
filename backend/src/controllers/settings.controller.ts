import { Request, Response } from "express";
import { settingsService } from "../services/settings.service";

export const settingsController = {
  async list(_req: Request, res: Response) {
    try {
      res.json(await settingsService.list());
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async save(req: Request, res: Response) {
    try {
      res.json(await settingsService.save(req.body));
    } catch (e: any) {
      console.error("Error updating settings:", e);
      res.status(500).json({ error: "Failed to update settings" });
    }
  },
};
