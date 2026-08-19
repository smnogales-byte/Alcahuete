import { Request, Response } from "express";
import { bankAccountService } from "../services/bankAccount.service";

export const bankAccountsController = {
  async list(_req: Request, res: Response) {
    try {
      res.json(await bankAccountService.list());
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const account = await bankAccountService.create(req.body);
      res.json(account);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },
};
