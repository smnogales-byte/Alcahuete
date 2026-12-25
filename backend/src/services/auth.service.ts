import { prisma } from "../config/database";
import bcrypt from "bcryptjs";
import { generateToken, AuthPayload } from "../middleware/auth";

interface LoginInput {
  username: string;
  password: string;
}

interface LoginResponse {
  token: string;
  user: {
    id: string;
    username: string;
    nombre: string;
    rol: string;
    bodegaId: string | null;
    bodega: { id: string; nombre: string } | null;
    bodegas: { id: string; nombre: string }[];
  };
}

export const authService = {
  async login(data: LoginInput): Promise<LoginResponse> {
    const user = await prisma.user.findUnique({
      where: { username: data.username },
      include: {
        bodega: { select: { id: true, nombre: true } },
        bodegas: { include: { bodega: { select: { id: true, nombre: true } } } },
      },
    });

    if (!user) {
      throw new Error("Usuario o contraseña incorrectos");
    }

    if (!user.activo) {
      throw new Error("Usuario desactivado. Contacte al administrador.");
    }

    const validPassword = await bcrypt.compare(data.password, user.password);

    if (!validPassword) {
      throw new Error("Usuario o contraseña incorrectos");
    }

    const payload: AuthPayload = {
      userId: user.id,
      username: user.username,
      rol: user.rol,
      nombre: user.nombre,
      bodegaId: user.bodegaId || null,
    };

    const token = generateToken(payload);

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
        bodegaId: user.bodegaId,
        bodega: user.bodega,
        bodegas: uniqueBodegas,
      },
    };
  },

  // Cada usuario cambia solo su propia contraseña: el id sale del token.
  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });

    if (!user || !user.activo) {
      throw new Error("Usuario no encontrado o desactivado");
    }

    const validPassword = await bcrypt.compare(currentPassword, user.password);

    if (!validPassword) {
      throw new Error("La contraseña actual no es correcta");
    }

    await prisma.user.update({
      where: { id: userId },
      data: { password: await bcrypt.hash(newPassword, 10) },
    });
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
