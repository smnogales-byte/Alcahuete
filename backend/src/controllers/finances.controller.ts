import { Request, Response } from "express";
import { SOLO_VER } from "../middleware/auth";
import { financeService } from "../services/finance.service";

export const financesController = {
  async summary(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const vendedorId = user.rol === "ventas" ? user.userId : undefined;
      res.json(await financeService.summary(vendedorId));
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async createExpense(req: Request, res: Response) {
    try {
      const result = await financeService.createExpense(
        // Contabilidad solicita el gasto; se ejecuta cuando el administrador lo aprueba.
        { ...req.body, estado: "PENDIENTE_APROBACION" }
      );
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
      const user = (req as any).user;

      const adminOnlyActions = ["CONFIRM_DELETE_BUDGET", "CONFIRM_DELETE_BANK_ACCOUNT"];
      if (adminOnlyActions.includes(action) && user?.rol !== "admin") {
        return res.status(403).json({ error: "Solo el administrador puede realizar esta acción." });
      }
      if (user?.rol === "admin" && !adminOnlyActions.includes(action)) {
        return res.status(403).json({ error: SOLO_VER });
      }

      res.json(await financeService.manage(action, payload));
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },
};
