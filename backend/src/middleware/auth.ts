import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { clienteDe, enNegocio, prisma } from "../config/database";
import { negocioService } from "../services/negocio.service";
import { superAdminService } from "../services/superAdmin.service";

const CLAVES_PUBLICAS = ["alcahuete-v12-secret-key"];

/** El programa no arranca con una clave vacía o conocida: cualquiera podría fabricar sesiones. */
export function claveDeSesiones(): string {
  const clave = process.env.JWT_SECRET || "";
  if (clave.length < 16 || CLAVES_PUBLICAS.includes(clave)) {
    throw new Error("Define JWT_SECRET en backend/.env con un texto largo y aleatorio");
  }
  return clave;
}

interface TokenNegocio { tipo: "negocio"; negocioId: string; userId: string; version: number }
interface TokenPanel { tipo: "panel"; id: string; version: number }

export interface AuthPayload {
  userId: string;
  username: string;
  rol: string;
  nombre: string;
  bodegaId: string | null;
  debeCambiarClave: boolean;
  negocio: { nombre: string };
}

export const generateToken = (datos: Omit<TokenNegocio, "tipo">) =>
  jwt.sign({ tipo: "negocio", ...datos }, claveDeSesiones(), { expiresIn: "24h" });
export const generarTokenPanel = (datos: Omit<TokenPanel, "tipo">) =>
  jwt.sign({ tipo: "panel", ...datos }, claveDeSesiones(), { expiresIn: "8h" });

function leerToken(req: Request): TokenNegocio | TokenPanel | null {
  const cabecera = req.headers.authorization;
  if (!cabecera?.startsWith("Bearer ")) return null;
  try {
    return jwt.verify(cabecera.slice(7), claveDeSesiones()) as TokenNegocio | TokenPanel;
  } catch {
    return null;
  }
}

export const SOLO_VER = "El administrador puede ver esta área, pero los cambios los hace el usuario encargado.";

const RUTAS_CON_CLAVE_TEMPORAL = ["/auth/verify", "/auth/change-password"];

export async function authMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    const token = leerToken(req);
    if (token?.tipo !== "negocio") return res.status(401).json({ error: "Inicia sesión para continuar" });

    const negocio = await negocioService.porId(token.negocioId);
    if (!negocio) return res.status(401).json({ error: "Inicia sesión para continuar" });
    if (!negocio.activo) {
      return res.status(401).json({ error: "Este negocio está suspendido. Comunícate con el administrador del sistema." });
    }

    // Rol y estado salen de la base, no del token: un cambio vale desde la siguiente acción.
    const user = await clienteDe(negocio.baseDatos).user.findUnique({ where: { id: token.userId } });
    if (!user || !user.activo || user.sesionVersion !== token.version) {
      return res.status(401).json({ error: "Tu sesión terminó. Vuelve a iniciar sesión." });
    }
    if (user.debeCambiarClave && !RUTAS_CON_CLAVE_TEMPORAL.includes(req.path)) {
      return res.status(403).json({ error: "Primero crea tu contraseña" });
    }

    negocioService.anotarUso(negocio.id);
    const payload: AuthPayload = {
      userId: user.id,
      username: user.username,
      rol: user.rol,
      nombre: user.nombre,
      bodegaId: user.bodegaId,
      debeCambiarClave: user.debeCambiarClave,
      negocio: { nombre: negocio.nombre },
    };
    (req as any).user = payload;
    (req as any).negocio = negocio;
    enNegocio(negocio, next);
  } catch (e) {
    next(e);
  }
}

/** Recibir archivos corta el contexto del negocio: hay que volver a entrar después de multer. */
export function volverAlNegocio(req: Request, _res: Response, next: NextFunction) {
  enNegocio((req as any).negocio, next);
}

export async function panelMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    const token = leerToken(req);
    const admin = token?.tipo === "panel" ? await superAdminService.porId(token.id) : null;
    if (!admin || admin.sesionVersion !== (token as TokenPanel).version) {
      return res.status(401).json({ error: "Inicia sesión para continuar" });
    }
    if (admin.debeCambiarClave && !["/yo", "/clave"].includes(req.path)) {
      return res.status(403).json({ error: "Primero crea tu contraseña" });
    }
    (req as any).superAdmin = admin;
    next();
  } catch (e) {
    next(e);
  }
}

export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user as AuthPayload;

    if (!user) {
      return res.status(401).json({ error: "No autenticado" });
    }

    if (!roles.includes(user.rol)) {
      return res.status(403).json({ error: user.rol === "admin" ? SOLO_VER : "No tienes permiso para esta acción" });
    }

    next();
  };
}

/** El administrador solo guarda en el área de otro rol al aprobar una solicitud pendiente de ese tipo. */
export function alAprobar(tipo: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      if ((req as any).user.rol !== "admin") return next();
      const id = req.body?.solicitudId;
      const solicitud = typeof id === "string" ? await prisma.solicitud.findUnique({ where: { id } }) : null;
      if (solicitud?.tipo !== tipo || solicitud.estado !== "pendiente") return res.status(403).json({ error: SOLO_VER });
      next();
    } catch (e) {
      next(e);
    }
  };
}
