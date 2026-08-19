import { Router } from "express";
import multer from "multer";
import { auditController } from "../controllers/audit.controller";
import { bankAccountsController } from "../controllers/bankAccounts.controller";
import { clientsController } from "../controllers/clients.controller";
import {
  financesController,
  financesManageController,
} from "../controllers/finances.controller";
import { productsController } from "../controllers/products.controller";
import { salesController } from "../controllers/sales.controller";
import {
  paymentsController,
  ensureUploadsDir,
  uploadsDir,
} from "../controllers/payments.controller";
import { settingsController } from "../controllers/settings.controller";
import { solicitudesController } from "../controllers/solicitudes.controller";
import { variantsController } from "../controllers/variants.controller";

const router = Router();

// ── Auditoría ───────────────────────────────────────────────
router.get("/audit", auditController.list);
router.post("/audit", auditController.create);

// ── Cuentas bancarias ───────────────────────────────────────
router.get("/bank-accounts", bankAccountsController.list);
router.post("/bank-accounts", bankAccountsController.create);

// ── Clientes ────────────────────────────────────────────────
router.get("/clients", clientsController.list);
router.post("/clients", clientsController.create);

// ── Finanzas ────────────────────────────────────────────────
router.get("/finances", financesController.summary);
router.post("/finances", financesController.createExpense);
router.post("/finances/manage", financesManageController.manage);

// ── Productos ───────────────────────────────────────────────
router.get("/products", productsController.list);
router.post("/products", productsController.create);
router.delete("/products/:id", productsController.remove);

// ── Ventas ──────────────────────────────────────────────────
router.get("/sales", salesController.list);
router.post("/sales", salesController.create);

// ── Pagos (con subida de comprobante) ───────────────────────
ensureUploadsDir(uploadsDir());
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir()),
  filename: (_req, file, cb) =>
    cb(null, `${Date.now()}-${file.originalname.replace(/\s+/g, "_")}`),
});
const upload = multer({ storage });
router.post(
  "/sales/payments",
  upload.single("comprobante"),
  paymentsController.record
);

// ── Ajustes ─────────────────────────────────────────────────
router.get("/settings", settingsController.list);
router.post("/settings", settingsController.save);

// ── Solicitudes (bandeja de aprobaciones) ───────────────────
router.get("/solicitudes", solicitudesController.list);
router.post("/solicitudes", solicitudesController.create);
router.patch("/solicitudes", solicitudesController.updateEstado);

// ── Variantes ───────────────────────────────────────────────
router.post("/variants", variantsController.create);
router.patch("/variants", variantsController.update);
router.delete("/variants/:id", variantsController.remove);

export default router;
