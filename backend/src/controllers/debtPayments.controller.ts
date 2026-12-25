import { Request, Response } from "express";
import { debtPaymentsService } from "../services/debtPayments.service";

export const debtPaymentsController = {
  async getByDebtId(req: Request, res: Response) {
    try {
      const pagos = await debtPaymentsService.getByDebtId(req.params.debtId);
      res.json(pagos);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  async registerPayment(req: Request, res: Response) {
    try {
      const { monto, metodo, comprobanteUrl, nota } = req.body;
      const registradoPor = (req as any).user?.username || "Contabilidad";

      if (!monto || !metodo) {
        return res.status(400).json({ error: "Faltan campos obligatorios (monto, método)" });
      }

      if (Number(monto) <= 0) {
        return res.status(400).json({ error: "El monto debe ser mayor a 0" });
      }

      const pago = await debtPaymentsService.registerPayment({
        debtId: req.params.debtId,
        monto: Number(monto),
        metodo,
        comprobanteUrl,
        registradoPor,
        nota,
      });

      res.status(201).json(pago);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  },

  async cancelPayment(req: Request, res: Response) {
    try {
      const usuario = (req as any).user?.username || "Admin";
      const result = await debtPaymentsService.cancelPayment(req.params.paymentId, usuario);
      res.json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  },

  async getAll(_req: Request, res: Response) {
    try {
      const debts = await debtPaymentsService.getAll();
      res.json(debts);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },
};
