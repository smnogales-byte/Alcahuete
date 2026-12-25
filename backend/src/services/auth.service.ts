import { prisma } from "../config/database";
import bcrypt from "bcryptjs";
import { clienteDe } from "../config/database";
import { generarTokenPanel, generateToken } from "../middleware/auth";
import { anotarFallo, olvidarFallos, revisarIntentos } from "../middleware/intentos";
import { directorioService, normalizar } from "./directorio.service";
import { negocioService } from "./negocio.service";
import { superAdminService } from "./superAdmin.service";

interface LoginInput {
  username: string;
  password: string;
}

interface LoginPanel {
  panel: true;
  token: string;
}

interface LoginResponse {
  token: string;
  user: {
    id: string;
    username: string;
    nombre: string;
    rol: string;
    debeCambiarClave: boolean;
    negocio: { nombre: string };
    bodegaId: string | null;
    bodega: { id: string; nombre: string } | null;
    bodegas: { id: string; nombre: string }[];
  };
}

export const authService = {
  /** Una sola entrada: el usuario dice si es el super administrador o a qué negocio pertenece. */
  async login(data: LoginInput): Promise<LoginResponse | LoginPanel> {
    const cuenta = normalizar(data.username);
    revisarIntentos(cuenta);

    const superAdmin = await superAdminService.porUsuario(cuenta);
    if (superAdmin) {
      if (!(await bcrypt.compare(data.password, superAdmin.password))) {
        anotarFallo(cuenta);
        throw new Error("Usuario o contraseña incorrectos");
      }
      olvidarFallos(cuenta);
      return { panel: true, token: generarTokenPanel({ id: superAdmin.id, version: superAdmin.sesionVersion }) };
    }

    const negocioId = await directorioService.negocioDe(cuenta);
    const negocio = negocioId ? await negocioService.porId(negocioId) : null;
    const db = negocio && clienteDe(negocio.baseDatos);
    const usuarios = db ? await db.user.findMany({ select: { id: true, username: true } }) : [];
    const encontrado = usuarios.find((u) => normalizar(u.username) === cuenta);
    const user = db && encontrado && await db.user.findUnique({
      where: { id: encontrado.id },
      include: {
        bodega: { select: { id: true, nombre: true } },
        bodegas: { include: { bodega: { select: { id: true, nombre: true } } } },
      },
    });

    if (!negocio || !user || !(await bcrypt.compare(data.password, user.password))) {
      anotarFallo(cuenta);
      throw new Error("Usuario o contraseña incorrectos");
    }
    olvidarFallos(cuenta);

    if (!negocio.activo) {
      throw new Error("Este negocio está suspendido. Comunícate con el administrador del sistema.");
    }

    if (!user.activo) {
      throw new Error("Usuario desactivado. Contacte al administrador.");
    }

    const token = generateToken({ negocioId: negocio.id, userId: user.id, version: user.sesionVersion });

    const allBodegas = [
      ...(user.bodega ? [{ id: user.bodega.id, nombre: user.bodega.nombre }] : []),
      ...user.bodegas.map((ub) => ub.bodega),
    ];
    const uniqueBodegas = allBodegas.filter(
      (b, i, arr) => arr.findIndex((x) => x.id === b.id) === i
    );

    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        nombre: user.nombre,
        rol: user.rol,
        debeCambiarClave: user.debeCambiarClave,
        negocio: { nombre: negocio.nombre },
        bodegaId: user.bodegaId,
        bodega: user.bodega,
        bodegas: uniqueBodegas,
      },
    };
  },

  // Cada usuario cambia solo su propia contraseña: el id sale del token.
  async changePassword(negocioId: string, userId: string, currentPassword: string, newPassword: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });

    if (!user || !user.activo) {
      throw new Error("Usuario no encontrado o desactivado");
    }

    // Con una clave temporal ya la escribió al entrar; no se le pide otra vez.
    if (!user.debeCambiarClave && !(await bcrypt.compare(currentPassword, user.password))) {
      throw new Error("La contraseña actual no es correcta");
    }

    const actualizado = await prisma.user.update({
      where: { id: userId },
      data: {
        password: await bcrypt.hash(newPassword, 10),
        debeCambiarClave: false,
        sesionVersion: { increment: 1 },
      },
    });

    // Las demás sesiones se cierran; esta sigue con un token nuevo.
    return generateToken({ negocioId, userId, version: actualizado.sesionVersion });
  },

  async seedAdmin() {
    const existingAdmin = await prisma.user.findUnique({
      where: { username: "admin" },
    });

    if (!existingAdmin) {
      const initialPassword = process.env.ADMIN_INITIAL_PASSWORD;

      if (!initialPassword) {
        console.warn("No existe el usuario admin. Define ADMIN_INITIAL_PASSWORD en backend/.env y reinicia para crearlo.");
        return;
      }

      const hashedPassword = await bcrypt.hash(initialPassword, 10);
      await prisma.user.create({
        data: {
          username: "admin",
          password: hashedPassword,
          nombre: "Administrador",
          rol: "admin",
        },
      });
      console.log("Usuario admin creado con la contraseña inicial de ADMIN_INITIAL_PASSWORD");
    }
  },
};
