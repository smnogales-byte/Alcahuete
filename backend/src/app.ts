import express, { Express, Request, Response, NextFunction } from "express";
import cors from "cors";
import path from "path";
import routes from "./routes";
import { uploadsDir } from "./controllers/payments.controller";

export function createApp(): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Comprobantes de pago subidos por el vendedor
  app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

  // API REST
  app.use("/api", routes);

  // Health check
  app.get("/health", (_req: Request, res: Response) => {
    res.json({ status: "ok", db: true });
  });

  // 404 para rutas desconocidas
  app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: "Ruta no encontrada" });
  });

  // Manejo central de errores
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error("Error no controlado:", err);
    res.status(500).json({ error: err.message || "Error interno del servidor" });
  });

  return app;
}

export { uploadsDir };
