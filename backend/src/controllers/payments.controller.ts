import { NextFunction, Request, Response } from "express";
import { paymentService } from "../services/payment.service";
import path from "path";
import { randomUUID } from "crypto";
import multer from "multer";
import { negocioActual } from "../config/contexto";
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
      // Solo el administrador puede registrar un pago ya aprobado; los demás lo solicitan.
      const isApproved = req.body.isApproved === "true" && (req as any).user.rol === "admin";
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

const UPLOADS = path.resolve(__dirname, "../../uploads");
const TIPOS: Record<string, string> = {
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp",
  ".gif": "image/gif", ".heic": "image/heic", ".pdf": "application/pdf",
};

/** Cada negocio guarda sus comprobantes en su propia carpeta. */
function carpetaDe(baseDatos: string) {
  return path.join(UPLOADS, baseDatos);
}

const upload = multer({
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (path.extname(file.originalname).toLowerCase() in TIPOS) return cb(null, true);
    cb(new Error("El comprobante debe ser una imagen o un PDF"));
  },
  storage: multer.diskStorage({
    destination: (req, _file, cb) => {
      const carpeta = carpetaDe((req as any).negocio.baseDatos);
      fs.mkdir(carpeta, { recursive: true }, (e) => cb(e, carpeta));
    },
    filename: (_req, file, cb) => cb(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  }),
}).single("comprobante");

export function recibirComprobante(req: Request, res: Response, next: NextFunction) {
  upload(req, res, (e: any) => {
    if (!e) return next();
    const mensaje = e.code === "LIMIT_FILE_SIZE" ? "El comprobante no puede pasar de 10 MB" : e.message;
    res.status(400).json({ error: mensaje });
  });
}

/** Entrega un comprobante solo a quien tiene sesión en el negocio que lo guardó. */
export function verComprobante(req: Request, res: Response) {
  const archivo = path.basename(req.params.archivo);
  const tipo = TIPOS[path.extname(archivo).toLowerCase()];
  const actual = negocioActual();
  const carpetas = [carpetaDe(actual.baseDatos)];
  // Los comprobantes anteriores a V13.1 estaban sueltos y son del primer negocio.
  if (actual.negocioId === "principal") carpetas.push(UPLOADS);
  const ruta = carpetas.map((c) => path.join(c, archivo)).find((r) => fs.existsSync(r));
  if (!tipo || !ruta) return res.status(404).json({ error: "Comprobante no encontrado" });
  res.set({ "Content-Type": tipo, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store" });
  fs.createReadStream(ruta).pipe(res);
}
