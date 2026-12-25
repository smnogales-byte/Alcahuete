import { Request, Response } from "express";
import { cuentasPagarService } from "../services/cuentasPagar.service";

export const cuentasPagarController = {
  async getAll(req: Request, res: Response) {
    try {
      const cuentas = await cuentasPagarService.getAll();
      res.json(cuentas);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  async getById(req: Request, res: Response) {
    try {
      const cuenta = await cuentasPagarService.getById(req.params.id);
      if (!cuenta) {
        return res.status(404).json({ error: "Cuenta no encontrada" });
      }
      res.json(cuenta);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const { proveedor, facturaNo, monto, meses, tasaInteres, fechaVence, area, descripcion } = req.body;

      if (!proveedor || !facturaNo || !monto || !meses || !tasaInteres || !fechaVence) {
        return res.status(400).json({ error: "Faltan campos obligatorios" });
      }

      if (Number(monto) <= 0) {
        return res.status(400).json({ error: "El monto debe ser mayor a 0" });
      }

      if (Number(meses) <= 0) {
        return res.status(400).json({ error: "Los meses deben ser mayores a 0" });
      }

      if (Number(tasaInteres) < 0) {
        return res.status(400).json({ error: "La tasa de interés no puede ser negativa" });
      }

      const usuario = (req as any).user?.username || "Contabilidad";
      const cuenta = await cuentasPagarService.createWithAuth(
        {
          proveedor,
          facturaNo,
          monto: Number(monto),
          meses: Number(meses),
          tasaInteres: Number(tasaInteres),
          fechaVence,
          area,
          descripcion,
        },
        usuario
      );

      res.status(201).json(cuenta);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  async approve(req: Request, res: Response) {
    try {
      const adminUser = (req as any).user?.username || "Admin";
      const cuenta = await cuentasPagarService.approve(req.params.id, adminUser);
      res.json(cuenta);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  },

  async reject(req: Request, res: Response) {
    try {
      const adminUser = (req as any).user?.username || "Admin";
      const result = await cuentasPagarService.reject(req.params.id, adminUser);
      res.json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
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

      const pago = await cuentasPagarService.registerPayment({
        cuentaPagarId: req.params.id,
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

  async markAsPaid(req: Request, res: Response) {
    try {
      const cuenta = await cuentasPagarService.markAsPaid(req.params.id);
      res.json(cuenta);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  },

  async delete(req: Request, res: Response) {
    try {
      await cuentasPagarService.delete(req.params.id);
      res.json({ message: "Cuenta eliminada" });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  },

  async getSolicitudesPendientes(req: Request, res: Response) {
    try {
      const solicitudes = await cuentasPagarService.getSolicitudesPendientes();
      res.json(solicitudes);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },
};
