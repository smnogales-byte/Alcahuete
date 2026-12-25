import { prisma } from "../config/database";
import bcrypt from "bcryptjs";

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

export const userService = {
  async list() {
    return prisma.user.findMany({
      select: userSelect,
      orderBy: { createdAt: "desc" },
    });
  },

  async create(data: CreateUserInput) {
    const existing = await prisma.user.findUnique({
      where: { username: data.username },
    });

    if (existing) {
      throw new Error("El nombre de usuario ya existe");
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const user = await prisma.user.create({
      data: {
        username: data.username,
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
    });

    return user;
  },

  async update(id: string, data: UpdateUserInput) {
    const user = await prisma.user.findUnique({ where: { id } });

    if (!user) {
      throw new Error("Usuario no encontrado");
    }

    const updateData: any = {};

    if (data.nombre) updateData.nombre = data.nombre;
    if (data.rol) updateData.rol = data.rol;
    if (data.activo !== undefined) updateData.activo = data.activo;
    if (data.password) updateData.password = await bcrypt.hash(data.password, 10);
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

    await prisma.userBodega.deleteMany({ where: { userId: id } });
    await prisma.user.delete({ where: { id } });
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
