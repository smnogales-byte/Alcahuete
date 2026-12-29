import { Request, Response } from "express";
import { bodegaService } from "../services/bodega.service";

export const bodegasController = {
  async list(_req: Request, res: Response) {
    try {
      res.json(await bodegaService.list());
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async listAll(_req: Request, res: Response) {
    try {
      res.json(await bodegaService.listAll());
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const { nombre, direccion, telefono } = req.body;
      if (!nombre) {
        return res.status(400).json({ error: "El nombre es requerido" });
      }
      res.json(await bodegaService.create({ nombre, direccion, telefono }));
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async update(req: Request, res: Response) {
    try {
      const { id, ...data } = req.body;
      if (!id) {
        return res.status(400).json({ error: "ID de bodega requerido" });
      }
      res.json(await bodegaService.update(id, data));
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async remove(req: Request, res: Response) {
    try {
      const { id } = req.params;
      res.json(await bodegaService.remove(id));
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async listByBodega(req: Request, res: Response) {
    try {
      const { bodegaId } = req.params;
      if (!bodegaId) {
        return res.status(400).json({ error: "bodegaId requerido" });
      }
      res.json(await bodegaService.listByBodega(bodegaId, req.query.agotados === "1"));
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async getStock(req: Request, res: Response) {
    try {
      const { bodegaId } = req.params;
      if (!bodegaId) {
        return res.status(400).json({ error: "bodegaId requerido" });
      }
      res.json(await bodegaService.getStock(bodegaId));
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async transferir(req: Request, res: Response) {
    try {
      const { bodegaOrigenId, bodegaDestinoId, variantId, cantidad } = req.body;
      const usuario = (req as any).user?.username || "bodega";
      if (!bodegaOrigenId || !bodegaDestinoId || !variantId || !cantidad) {
        return res.status(400).json({ error: "Todos los campos son requeridos" });
      }
      res.json(
        await bodegaService.transferir({
          bodegaOrigenId,
          bodegaDestinoId,
          variantId,
          cantidad: Number(cantidad),
          usuario,
        })
      );
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async aceptarTransferencia(req: Request, res: Response) {
    try {
      const { solicitudId } = req.body;
      const usuario = (req as any).user?.username || "bodega";
      if (!solicitudId) return res.status(400).json({ error: "solicitudId requerido" });
      res.json(await bodegaService.aceptarTransferencia(solicitudId, usuario));
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },

  async rechazarTransferencia(req: Request, res: Response) {
    try {
      const { solicitudId } = req.body;
      const usuario = (req as any).user?.username || "bodega";
      if (!solicitudId) return res.status(400).json({ error: "solicitudId requerido" });
      res.json(await bodegaService.rechazarTransferencia(solicitudId, usuario));
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  },
};
