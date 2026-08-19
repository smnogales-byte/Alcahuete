import { Request, Response } from "express";
import { financeService } from "../services/finance.service";

export const financesController = {
  async summary(_req: Request, res: Response) {
    try {
      res.json(await financeService.summary());
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async createExpense(req: Request, res: Response) {
    try {
      const result = await financeService.createExpense(req.body);
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },
};

export const financesManageController = {
  async manage(req: Request, res: Response) {
    try {
      const { action, payload } = req.body;
      res.json(await financeService.manage(action, payload));
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },
};
