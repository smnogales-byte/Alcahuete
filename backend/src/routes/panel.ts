import bcrypt from "bcryptjs";
import { Request, Response, Router } from "express";
import { generarTokenPanel, panelMiddleware } from "../middleware/auth";
import { anotarFallo, olvidarFallos, revisarIntentos } from "../middleware/intentos";
import { negocioService } from "../services/negocio.service";
import { SuperAdmin, superAdminService } from "../services/superAdmin.service";

const router = Router();

const responder = (tarea: (req: Request) => Promise<unknown>) => async (req: Request, res: Response) => {
  try {
    res.json((await tarea(req)) ?? { success: true });
  } catch (e: any) {
    if (!e.status) console.error("Error en el panel:", e);
    res.status(e.status || 500).json({ error: e.status ? e.message : "Error interno del servidor" });
  }
};
const falla = (mensaje: string, status: number) => Object.assign(new Error(mensaje), { status });
const quien = (req: Request) => ((req as any).superAdmin as SuperAdmin).username;
const visible = ({ id, username, nombre, debeCambiarClave }: SuperAdmin) => ({ id, username, nombre, debeCambiarClave });

router.post("/login", responder(async (req) => {
  const { username, password } = req.body;
  if (typeof username !== "string" || typeof password !== "string") throw falla("Escribe tu usuario y tu contraseña", 400);
  const cuenta = `panel|${username}`;
  revisarIntentos(cuenta);
  const admin = await superAdminService.porUsuario(username);
  if (!admin || !(await bcrypt.compare(password, admin.password))) {
    anotarFallo(cuenta);
    throw falla("Usuario o contraseña incorrectos", 401);
  }
  olvidarFallos(cuenta);
  return { token: generarTokenPanel({ id: admin.id, version: admin.sesionVersion }), admin: visible(admin) };
}));

router.use(panelMiddleware);

router.get("/yo", responder(async (req) => visible((req as any).superAdmin)));

router.post("/clave", responder(async (req) => {
  const admin = (req as any).superAdmin as SuperAdmin;
  const { actual, nueva } = req.body;
  if (typeof nueva !== "string" || nueva.length < 8) throw falla("La contraseña lleva al menos 8 caracteres.", 400);
  if (!admin.debeCambiarClave && !(typeof actual === "string" && (await bcrypt.compare(actual, admin.password)))) {
    throw falla("La contraseña actual no es correcta", 400);
  }
  await superAdminService.cambiarClave(admin.id, nueva);
  return { token: generarTokenPanel({ id: admin.id, version: admin.sesionVersion + 1 }) };
}));

router.get("/actividad", responder(() => negocioService.actividad() as Promise<unknown>));
router.get("/negocios", responder(() => negocioService.listar()));
router.post("/negocios", responder((req) => negocioService.crear(req.body, quien(req))));
router.get("/negocios/:id", responder((req) => negocioService.detalle(req.params.id)));
router.patch("/negocios/:id", responder((req) => negocioService.editar(req.params.id, req.body, quien(req))));
router.post("/negocios/:id/estado", responder(async (req) => {
  if (typeof req.body.activo !== "boolean") throw falla("Estado inválido", 400);
  await negocioService.cambiarEstado(req.params.id, req.body.activo, quien(req));
}));
router.post("/negocios/:id/usuarios/:userId/clave", responder((req) =>
  negocioService.cambiarClave(req.params.id, req.params.userId, req.body.clave, quien(req))));

export default router;
