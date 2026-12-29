import { prisma } from "../config/database";

export interface ProductAttributeInput {
  nombre: string;
  tipo?: string; // texto, numero, boolean, selector
  opciones?: string[]; // Solo si tipo = "selector"
  requerido?: boolean;
  orden?: number;
}

export const productService = {
  list() {
    return prisma.product.findMany({
      include: {
        attributes: { orderBy: { orden: "asc" } },
        variants: {
          include: { codigosFabrica: { select: { codigo: true } }, bodegaStocks: { include: { bodega: { select: { id: true, nombre: true } } } } },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  },

  async create(data: {
    nombre: string;
    categoria: string;
    codigoBase: string;
    tela?: string;
    genero?: string;
    bodegaId?: string;
    usuario?: string;
    attributes?: ProductAttributeInput[];
  }) {
    const product = await prisma.product.create({
      data: {
        nombre: data.nombre,
        categoria: data.categoria,
        codigoBase: data.codigoBase,
        tela: data.tela,
        genero: data.genero,
        attributes: data.attributes && data.attributes.length > 0 ? {
          create: data.attributes.map((attr, idx) => ({
            nombre: attr.nombre,
            tipo: attr.tipo || "texto",
            opciones: attr.opciones ? JSON.stringify(attr.opciones) : null,
            requerido: attr.requerido || false,
            orden: attr.orden ?? idx,
          })),
        } : undefined,
      },
      include: { attributes: true },
    });

    return prisma.product.findUnique({
      where: { id: product.id },
      include: { attributes: true, variants: { include: { bodegaStocks: true } } },
    });
  },

  async remove(id: string) {
    await prisma.bodegaStock.deleteMany({
      where: { variant: { productId: id } },
    });
    await prisma.productAttribute.deleteMany({ where: { productId: id } });
    const delVariants = await prisma.variant.deleteMany({
      where: { productId: id },
    });
    await prisma.product.delete({ where: { id } });
    return { success: true, deletedVariants: delVariants.count };
  },

  async update(id: string, data: { nombre?: string; categoria?: string; codigoBase?: string; tela?: string; genero?: string }) {
    return prisma.product.update({ where: { id }, data });
  },

  async createBulk(payload: any) {
    if (!payload) throw new Error("Datos de carga requeridos");

    // Caso A: Objeto con { product: { nombre, codigoBase, ... }, variants: [ ... ], bodegaId }
    if ((payload.product || payload.productId) && Array.isArray(payload.variants)) {
      let product;
      if (payload.productId) {
        product = await prisma.product.findUnique({ where: { id: payload.productId }, include: { attributes: true } });
        if (!product) throw new Error("Producto base no encontrado");
      } else if (payload.product) {
        const codeBaseUpper = payload.product.codigoBase.trim().toUpperCase();
        product = await prisma.product.findFirst({ where: { codigoBase: codeBaseUpper }, include: { attributes: true } });
        if (!product) {
          product = await prisma.product.create({
            data: {
              nombre: payload.product.nombre.trim(),
              categoria: payload.product.categoria || "General",
              codigoBase: codeBaseUpper,
              tela: payload.product.tela,
              genero: payload.product.genero || null,
            },
            include: { attributes: true },
          });
        }
      }

      const createdVariants = [];
      for (const v of payload.variants) {
        const firstAttrValue = v.attributes ? Object.values(v.attributes)[0] : null;
        const skuTag = typeof firstAttrValue === 'string' ? firstAttrValue.substring(0, 3).toUpperCase() : "VAR";
        const skuDefinitive = `${product!.codigoBase}-${skuTag}-${Math.floor(Math.random() * 9999)}`;
        const costoVal = Number(v.costo) || 0;
        const margenVal = Number(v.margen) || 20;
        const precioVentaVal = Number(v.precioVenta) || (costoVal * (1 + margenVal / 100));
        const stockVal = Number(v.stock) || 0;

        const variant = await prisma.variant.create({
          data: {
            sku: skuDefinitive,
            color: v.color || null,
            talla: v.talla || null,
            ...(v.attributes ? { attributes: v.attributes } : {}),
            costo: costoVal,
            margen: margenVal,
            precioVenta: precioVentaVal,
            stock: stockVal,
            stockMinimo: 5,
            productId: product!.id,
            ...(payload.bodegaId ? {
              bodegaStocks: {
                create: {
                  bodegaId: payload.bodegaId,
                  stock: stockVal,
                },
              },
            } : {}),
          },
          include: { bodegaStocks: true },
        });

        createdVariants.push(variant);
      }

      return { product, variants: createdVariants };
    }

    // Caso B: Arreglo directo de ítems
    const items = Array.isArray(payload) ? payload : (payload.items || []);
    const results = [];
    for (const item of items) {
      if (!item.nombre || !item.codigoBase) continue;
      const codeBaseUpper = item.codigoBase.trim().toUpperCase();

      let product = await prisma.product.findFirst({
        where: { codigoBase: codeBaseUpper },
        include: { attributes: true },
      });

      if (!product) {
        product = await prisma.product.create({
          data: {
            nombre: item.nombre,
            categoria: item.categoria || "General",
            codigoBase: codeBaseUpper,
            tela: item.tela,
            genero: item.genero || null,
          },
          include: { attributes: true },
        });
      }

      const skuDefinitive = `${product.codigoBase}-${Math.floor(Math.random() * 9999)}`;
      const costoVal = Number(item.costo) || 0;
      const margenVal = Number(item.margen) || 20;
      const precioVentaVal = Number(item.precioVenta) || (costoVal * (1 + margenVal / 100));
      const stockVal = Number(item.stock) || 0;

      const variant = await prisma.variant.create({
        data: {
          sku: skuDefinitive,
          color: item.color || null,
          talla: item.talla || null,
          ...(item.attributes ? { attributes: item.attributes } : {}),
          costo: costoVal,
          margen: margenVal,
          precioVenta: precioVentaVal,
          stock: stockVal,
          stockMinimo: 5,
          productId: product.id,
          ...(item.bodegaId ? {
            bodegaStocks: {
              create: {
                bodegaId: item.bodegaId,
                stock: stockVal,
              },
            },
          } : {}),
        },
        include: { bodegaStocks: true },
      });

      results.push({ product, variant });
    }
    return results;
  },
};
