import { prisma } from "../config/database";

export const productService = {
  list() {
    return prisma.product.findMany({
      include: { variants: true },
      orderBy: { createdAt: "desc" },
    });
  },

  create(data: {
    nombre: string;
    categoria: string;
    codigoBase: string;
    tela?: string;
    genero?: string;
  }) {
    return prisma.product.create({
      data: {
        nombre: data.nombre,
        categoria: data.categoria,
        codigoBase: data.codigoBase,
        tela: data.tela,
        genero: data.genero,
      },
      include: { variants: true },
    });
  },

  async remove(id: string) {
    const delVariants = await prisma.variant.deleteMany({
      where: { productId: id },
    });
    await prisma.product.delete({ where: { id } });
    return { success: true, deletedVariants: delVariants.count };
  },
};
