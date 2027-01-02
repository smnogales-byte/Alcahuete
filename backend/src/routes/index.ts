import { Router } from "express";
import { auditController } from "../controllers/audit.controller";
import { authController } from "../controllers/auth.controller";
import { bankAccountsController } from "../controllers/bankAccounts.controller";
import { categoriesController } from "../controllers/categories.controller";
import { bodegasController } from "../controllers/bodegas.controller";
import { clientsController } from "../controllers/clients.controller";
import {
  financesController,
  financesManageController,
} from "../controllers/finances.controller";
import { productsController } from "../controllers/products.controller";
import { salesController } from "../controllers/sales.controller";
import {
  paymentsController,
  recibirComprobante,
  verComprobante,
} from "../controllers/payments.controller";
import { catalogoService } from "../services/catalogo.service";
import { publicacionService } from "../services/publicacion.service";
import { mejorarFotoCon, publicacionesController, recibirFotos, recibirFotosCatalogo, recibirUnaFoto, verFoto } from "../controllers/publicaciones.controller";
import { fotosController } from "../controllers/fotos.controller";
import { catalogosController } from "../controllers/catalogos.controller";
import { recibosController } from "../controllers/recibos.controller";
import { settingsController } from "../controllers/settings.controller";
import { solicitudesController } from "../controllers/solicitudes.controller";
import { usersController } from "../controllers/users.controller";
import { variantsController } from "../controllers/variants.controller";
import { codigosFabricaController } from "../controllers/codigosFabrica.controller";
import { alAprobar, authMiddleware, requireRole, volverAlNegocio } from "../middleware/auth";

import { notificationsController } from "../controllers/notifications.controller";
import { cuentasPagarController } from "../controllers/cuentasPagar.controller";
import { debtPaymentsController } from "../controllers/debtPayments.controller";

import panelRoutes from "./panel";
import { auditService } from "../services/audit.service";

const router = Router();

// ── Panel de super administrador (sesión propia) ───────────
router.use("/panel", panelRoutes);

// ── Auth (público) ──────────────────────────────────────────
router.post("/auth/login", authController.login);

// ── Auth (requiere token) ───────────────────────────────────
router.get("/auth/verify", authMiddleware, authController.verify);
router.post("/auth/change-password", authMiddleware, authController.changePassword);

// ── Usuarios (solo admin) ───────────────────────────────────
router.get("/users", authMiddleware, requireRole("admin"), usersController.list);
router.post("/users", authMiddleware, requireRole("admin"), usersController.create);
router.patch("/users", authMiddleware, requireRole("admin"), usersController.update);
router.delete("/users/:id", authMiddleware, requireRole("admin"), usersController.remove);
router.get("/users/roles", authMiddleware, requireRole("admin"), usersController.getRoles);
router.get("/users/my-bodegas", authMiddleware, usersController.myBodegas);

// ── Auditoría ───────────────────────────────────────────────
router.get("/audit", authMiddleware, auditController.list);
router.post("/audit", authMiddleware, auditController.create);
router.get("/avisos", authMiddleware, requireRole("admin"), async (_req, res) => {
  try {
    res.json(await auditService.avisos());
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── Bodegas (solo admin) ──────────────────────────────────
router.get("/bodegas", authMiddleware, requireRole("admin"), bodegasController.list);
router.post("/bodegas", authMiddleware, requireRole("admin"), bodegasController.create);
router.patch("/bodegas", authMiddleware, requireRole("admin"), bodegasController.update);
router.delete("/bodegas/:id", authMiddleware, requireRole("admin"), bodegasController.remove);

// ── Bodegas (requiere auth) ───────────────────────────────
router.get("/bodegas/all", authMiddleware, bodegasController.listAll);
router.get("/bodegas/:bodegaId/products", authMiddleware, bodegasController.listByBodega);
router.get("/bodegas/:bodegaId/stock", authMiddleware, bodegasController.getStock);
router.post("/bodegas/transferir", authMiddleware, requireRole("bodega"), bodegasController.transferir);
router.post("/bodegas/aceptar-transferencia", authMiddleware, requireRole("bodega"), bodegasController.aceptarTransferencia);
router.post("/bodegas/rechazar-transferencia", authMiddleware, requireRole("bodega"), bodegasController.rechazarTransferencia);

// ── Categorías ────────────────────────────────────────────
router.get("/categories", authMiddleware, categoriesController.list);
router.get("/categories/activas", authMiddleware, categoriesController.listActivas);
router.post("/categories", authMiddleware, requireRole("admin"), categoriesController.create);
router.patch("/categories", authMiddleware, requireRole("admin"), categoriesController.update);
router.delete("/categories/:id", authMiddleware, requireRole("admin"), categoriesController.remove);

// ── Cuentas bancarias ───────────────────────────────────────
router.get("/bank-accounts", authMiddleware, bankAccountsController.list);
router.post("/bank-accounts", authMiddleware, requireRole("contabilidad"), bankAccountsController.create);

// ── Clientes ────────────────────────────────────────────────
router.get("/clients/consumidor-final", authMiddleware, clientsController.getConsumidorFinal);
router.get("/clients", authMiddleware, clientsController.list);
router.post("/clients", authMiddleware, requireRole("ventas", "admin"), alAprobar("registro_cliente"), clientsController.create);

// ── Finanzas ────────────────────────────────────────────────
router.get("/finances", authMiddleware, requireRole("contabilidad", "admin"), financesController.summary);
router.post("/finances", authMiddleware, requireRole("contabilidad"), financesController.createExpense);
router.post("/finances/manage", authMiddleware, requireRole("contabilidad", "admin"), financesManageController.manage);

// ── Productos ───────────────────────────────────────────────
router.get("/products", authMiddleware, productsController.list);
router.post("/products", authMiddleware, requireRole("bodega"), productsController.create);
router.post("/products/bulk", authMiddleware, requireRole("bodega"), productsController.createBulk);
router.patch("/products", authMiddleware, requireRole("admin"), productsController.update);
router.delete("/products/:id", authMiddleware, requireRole("admin"), productsController.remove);

// ── Publicar en Sandav (solo admin) ─────────────────────────
// Las fotos son para una página pública: se ven sin sesión, con un nombre imposible de adivinar.
router.get("/publicaciones/fotos/:archivo", verFoto);
router.get("/publicaciones", authMiddleware, requireRole("admin"), publicacionesController.list);
router.post("/publicaciones/:productId/elegir", authMiddleware, requireRole("admin"), publicacionesController.elegir);
router.post("/publicaciones/:productId/mejorar", authMiddleware, requireRole("admin"), recibirUnaFoto, volverAlNegocio, mejorarFotoCon((id) => publicacionService.exigirElegido(id)));
router.put("/publicaciones/:productId", authMiddleware, requireRole("admin"), recibirFotos, volverAlNegocio, publicacionesController.enviar);
router.delete("/publicaciones/:productId", authMiddleware, requireRole("admin"), publicacionesController.retirar);

// ── Catálogo de un producto (lo hace Ventas, el administrador lo ve) ──
router.get("/catalogos", authMiddleware, requireRole("admin", "ventas"), catalogosController.verCategoria);
router.get("/catalogos/:productId", authMiddleware, requireRole("admin", "ventas"), catalogosController.ver);
router.put("/catalogos/:productId", authMiddleware, requireRole("ventas"), recibirFotosCatalogo, volverAlNegocio, catalogosController.guardar);
router.post("/catalogos/:productId/mejorar", authMiddleware, requireRole("ventas"), recibirUnaFoto, volverAlNegocio, mejorarFotoCon((id) => catalogoService.exigirProducto(id)));

// ── Fotos del celular: Bodega las sube; el administrador las mejora con IA y las aprueba ──
router.get("/fotos-producto", authMiddleware, requireRole("admin"), fotosController.list);
router.put("/fotos-producto/automatico", authMiddleware, requireRole("admin"), fotosController.automatico);
router.post("/fotos-producto/mejorar", authMiddleware, requireRole("admin"), fotosController.mejorar);
router.post("/fotos-producto/aprobar", authMiddleware, requireRole("admin"), fotosController.aprobar);
router.get("/fotos-producto/:productId", authMiddleware, requireRole("bodega"), fotosController.deProducto);
router.post("/fotos-producto/:productId", authMiddleware, requireRole("bodega"), recibirUnaFoto, volverAlNegocio, fotosController.subir);
router.delete("/fotos-producto/:id", authMiddleware, requireRole("bodega"), fotosController.quitar);

// ── Ventas ──────────────────────────────────────────────────
router.get("/sales", authMiddleware, salesController.list);
router.post("/sales", authMiddleware, requireRole("ventas"), salesController.create);
// El QR del comprobante. El cliente lo abre sin sesión, con un enlace firmado que solo sirve para esa venta.
router.get("/sales/:id/recibo", authMiddleware, requireRole("ventas", "admin", "contabilidad"), recibosController.enlace);
router.get("/recibos/:codigo", recibosController.ver);

// ── Pagos (con subida de comprobante) ───────────────────────
router.post(
  "/sales/payments",
  authMiddleware,
  requireRole("ventas", "contabilidad", "admin"),
  recibirComprobante,
  volverAlNegocio,
  alAprobar("pago_venta"),
  paymentsController.record
);
router.get("/comprobantes/:archivo", authMiddleware, requireRole("admin", "ventas", "contabilidad"), verComprobante);

// ── Ajustes ─────────────────────────────────────────────────
router.get("/settings", authMiddleware, settingsController.list);
router.post("/settings", authMiddleware, requireRole("admin"), settingsController.save);

// ── Solicitudes (bandeja de aprobaciones) ───────────────────
router.get("/solicitudes", authMiddleware, solicitudesController.list);
router.post("/solicitudes", authMiddleware, requireRole("ventas", "bodega", "contabilidad"), solicitudesController.create);
router.patch("/solicitudes", authMiddleware, requireRole("admin"), solicitudesController.updateEstado);

// ── Cuentas por Pagar ──────────────────────────────────────
router.get("/cuentas-pagar", authMiddleware, requireRole("contabilidad", "admin"), cuentasPagarController.getAll);
router.get("/cuentas-pagar/:id", authMiddleware, requireRole("contabilidad", "admin"), cuentasPagarController.getById);
router.post("/cuentas-pagar", authMiddleware, requireRole("contabilidad"), cuentasPagarController.create);
router.post("/cuentas-pagar/:id/approve", authMiddleware, requireRole("admin"), cuentasPagarController.approve);
router.post("/cuentas-pagar/:id/reject", authMiddleware, requireRole("admin"), cuentasPagarController.reject);
router.post("/cuentas-pagar/:id/pay", authMiddleware, requireRole("contabilidad"), cuentasPagarController.registerPayment);
router.post("/cuentas-pagar/:id/mark-paid", authMiddleware, requireRole("contabilidad"), cuentasPagarController.markAsPaid);
router.delete("/cuentas-pagar/:id", authMiddleware, requireRole("admin"), cuentasPagarController.delete);
router.get("/cuentas-pagar-solicitudes/pendientes", authMiddleware, requireRole("admin"), cuentasPagarController.getSolicitudesPendientes);

// ── Préstamos / Pagos de Deuda ─────────────────────────────
router.get("/debts", authMiddleware, requireRole("contabilidad", "admin"), debtPaymentsController.getAll);
router.get("/debts/:debtId/payments", authMiddleware, requireRole("contabilidad", "admin"), debtPaymentsController.getByDebtId);
router.post("/debts/:debtId/pay", authMiddleware, requireRole("contabilidad"), debtPaymentsController.registerPayment);
router.post("/debts/payments/:paymentId/cancel", authMiddleware, requireRole("contabilidad"), debtPaymentsController.cancelPayment);

// ── Variantes ───────────────────────────────────────────────
router.post("/codigos-fabrica/revisar", authMiddleware, requireRole("bodega"), codigosFabricaController.revisar);
router.post("/variants/:id/codigos-fabrica", authMiddleware, requireRole("bodega"), codigosFabricaController.agregar);
router.post("/variants/:id/codigos-fabrica/quitar", authMiddleware, requireRole("bodega"), codigosFabricaController.quitar);
router.post("/variants", authMiddleware, requireRole("bodega"), variantsController.create);
router.patch("/variants", authMiddleware, requireRole("admin"), variantsController.update);
router.delete("/variants/:id", authMiddleware, requireRole("admin"), variantsController.remove);

// ── Notificaciones ─────────────────────────────────────────
router.get("/notifications/:bodegaId", authMiddleware, notificationsController.list);
router.get("/notifications/:bodegaId/unread", authMiddleware, notificationsController.unreadCount);
router.post("/notifications/mark-read", authMiddleware, requireRole("bodega"), notificationsController.markRead);
router.post("/notifications/mark-all-read", authMiddleware, requireRole("bodega"), notificationsController.markAllRead);

export default router;
