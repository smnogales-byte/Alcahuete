import { prisma } from "../config/database";
import bcrypt from "bcryptjs";
import { negocioActual } from "../config/contexto";
import { directorioService } from "./directorio.service";

interface CreateUserInput {
  username: string;
  password: string;
  nombre: string;
  rol: string;
  bodegaId?: string;
  bodegaIds?: string[];
}

interface UpdateUserInput {
  nombre?: string;
  rol?: string;
  activo?: boolean;
  password?: string;
  bodegaId?: string;
  bodegaIds?: string[];
}

const userSelect = {
  id: true,
  username: true,
  nombre: true,
  rol: true,
  activo: true,
  bodegaId: true,
  bodega: { select: { id: true, nombre: true } },
  bodegas: { include: { bodega: { select: { id: true, nombre: true } } } },
  createdAt: true,
};

/** Un negocio nunca se queda sin un administrador que pueda entrar. */
async function exigirOtroAdmin(id: string) {
  const otros = await prisma.user.count({ where: { rol: "admin", activo: true, id: { not: id } } });
  if (otros === 0) throw new Error("El negocio necesita al menos un administrador activo");
}

export const userService = {
  async list() {
    return prisma.user.findMany({
      select: userSelect,
      orderBy: { createdAt: "desc" },
    });
  },

  async create(data: CreateUserInput) {
    const { negocioId } = negocioActual();
    const username = data.username.trim();
    const hashedPassword = await bcrypt.hash(data.password, 10);

    if (!(await directorioService.reservar(username, negocioId))) {
      throw new Error("Ese nombre de usuario ya existe. Prueba con otro.");
    }

    const user = await prisma.user.create({
      data: {
        username,
        password: hashedPassword,
        nombre: data.nombre,
        rol: data.rol,
        bodegaId: data.bodegaId || null,
        ...(data.bodegaIds && data.bodegaIds.length > 0
          ? {
              bodegas: {
                create: data.bodegaIds.map((bodegaId) => ({ bodegaId })),
              },
            }
          : {}),
      },
      select: userSelect,
    }).catch(async (e) => {
      await directorioService.liberar(username, negocioId);
      throw e;
    });

    return user;
  },

  async update(id: string, data: UpdateUserInput) {
    const user = await prisma.user.findUnique({ where: { id } });

    if (!user) {
      throw new Error("Usuario no encontrado");
    }

    if (user.rol === "admin" && user.activo && (data.activo === false || (data.rol && data.rol !== "admin"))) {
      await exigirOtroAdmin(id);
    }

    const updateData: any = {};

    if (data.nombre) updateData.nombre = data.nombre;
    if (data.rol) updateData.rol = data.rol;
    if (data.activo !== undefined) updateData.activo = data.activo;
    if (data.password) {
      updateData.password = await bcrypt.hash(data.password, 10);
      updateData.sesionVersion = { increment: 1 };
    }
    if (data.bodegaId !== undefined) updateData.bodegaId = data.bodegaId || null;

    if (data.bodegaIds !== undefined) {
      await prisma.userBodega.deleteMany({ where: { userId: id } });
      if (data.bodegaIds.length > 0) {
        await prisma.userBodega.createMany({
          data: data.bodegaIds.map((bodegaId) => ({ userId: id, bodegaId })),
        });
      }
    }

    return prisma.user.update({
      where: { id },
      data: updateData,
      select: userSelect,
    });
  },

  async remove(id: string) {
    const user = await prisma.user.findUnique({ where: { id } });

    if (!user) {
      throw new Error("Usuario no encontrado");
    }

    if (user.username === "admin") {
      throw new Error("No se puede eliminar el usuario administrador principal");
    }

    if (user.rol === "admin" && user.activo) await exigirOtroAdmin(id);

    // Borrarlo dejaría sus ventas sin saber quién las hizo.
    if (await prisma.sale.count({ where: { vendedorId: id } }) > 0) {
      throw new Error("Este usuario tiene ventas registradas. Desactívalo en vez de eliminarlo, para que quede quién vendió.");
    }

    await prisma.userBodega.deleteMany({ where: { userId: id } });
    await prisma.user.delete({ where: { id } });
    await directorioService.liberar(user.username, negocioActual().negocioId);
    return { success: true };
  },

  async getRoles() {
    const users = await prisma.user.findMany({
      select: { rol: true },
      distinct: ["rol"],
    });
    return users.map((u) => u.rol);
  },

  async getMyBodegas(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        bodega: { select: { id: true, nombre: true } },
        bodegas: { include: { bodega: { select: { id: true, nombre: true } } } },
      },
    });

    if (!user) throw new Error("Usuario no encontrado");

    const allBodegas = [
      ...(user.bodega ? [{ id: user.bodega.id, nombre: user.bodega.nombre }] : []),
      ...user.bodegas.map((ub) => ub.bodega),
    ];

    return allBodegas.filter((b, i, arr) => arr.findIndex((x) => x.id === b.id) === i);
  },
};
