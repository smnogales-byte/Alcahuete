import { prisma } from "../config/database";

export const categoryService = {
  async list() {
    return prisma.category.findMany({ orderBy: { nombre: "asc" } });
  },

  async listActivas() {
    return prisma.category.findMany({ where: { activo: true }, orderBy: { nombre: "asc" } });
  },

  async create(nombre: string) {
    return prisma.category.create({ data: { nombre } });
  },

  async update(id: string, data: { nombre?: string; activo?: boolean }) {
    return prisma.category.update({ where: { id }, data });
  },

  async remove(id: string) {
    return prisma.category.delete({ where: { id } });
  },
};
