import { Request, Response } from "express";
import { auditService } from "../services/audit.service";

export const auditController = {
  async list(_req: Request, res: Response) {
    try {
      res.json(await auditService.list());
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const log = await auditService.create(req.body);
      res.json(log);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },
};
