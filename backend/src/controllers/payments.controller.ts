import { Request, Response } from "express";
import { paymentService } from "../services/payment.service";
import path from "path";
import fs from "fs";

export const paymentsController = {
  /**
   * Registra un pago de factura.
   * - isApproved !== "true" → se crea una solicitud pago_venta (aprobación admin).
   * - isApproved === "true" → ejecuta el pago directamente.
   * Acepta multipart/form-data y x-www-form-urlencoded.
   */
  async record(req: Request, res: Response) {
    try {
      const saleId = (req.body.saleId as string) ?? "";
      const monto = Number(req.body.monto);
      const metodo = (req.body.metodo as string) ?? "";
      const registradoPor = (req.body.registradoPor as string) ?? "";
      const isApproved = req.body.isApproved === "true";
      let comprobanteUrl: string | null = null;

      if (
        req.file &&
        (metodo.toLowerCase().includes("transferencia") ||
          metodo.toLowerCase().includes("tarjeta"))
      ) {
        comprobanteUrl = `/uploads/${req.file.filename}`;
      }

      if (!saleId || isNaN(monto) || monto <= 0) {
        return res.status(400).json({ error: "Datos inválidos" });
      }

      const input = {
        saleId,
        monto,
        metodo,
        registradoPor,
        isApproved,
        comprobanteUrl,
      };

      if (!isApproved) {
        const solicitud = await paymentService.requestApproval(input);
        return res
          .status(200)
          .json({ message: "Pago enviado a revisión", pending: true, solicitud });
      }

      const payment = await paymentService.execute(input);
      res.json(payment);
    } catch (e: any) {
      console.error("Payment API Error:", e);
      res.status(500).json({ error: e.message || "Error procesando el pago" });
    }
  },
};

/** Configura el directorio de subida de comprobantes. */
export function ensureUploadsDir(uploadsDir: string) {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
}

export function uploadsDir() {
  return path.join(process.cwd(), "uploads");
}
