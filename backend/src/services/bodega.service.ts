import { prisma } from "../config/database";

export const bodegaService = {
  list() {
    return prisma.bodega.findMany({
      include: {
        users: {
          select: { id: true, username: true, nombre: true, rol: true },
        },
        _count: { select: { stocks: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  },

  async listAll() {
    return prisma.bodega.findMany({
      where: { activo: true },
      select: { id: true, nombre: true, direccion: true },
      orderBy: { nombre: "asc" },
    });
  },

  async create(data: { nombre: string; direccion?: string; telefono?: string }) {
    const existing = await prisma.bodega.findUnique({
      where: { nombre: data.nombre },
    });
    if (existing) {
      throw new Error("Ya existe una bodega con ese nombre");
    }
    return prisma.bodega.create({ data });
  },

  async update(id: string, data: { nombre?: string; direccion?: string; telefono?: string; activo?: boolean }) {
    const bodega = await prisma.bodega.findUnique({ where: { id } });
    if (!bodega) throw new Error("Bodega no encontrada");
    return prisma.bodega.update({ where: { id }, data });
  },

  async remove(id: string) {
    const bodega = await prisma.bodega.findUnique({
      where: { id },
      include: { users: true },
    });
    if (!bodega) throw new Error("Bodega no encontrada");
    if (bodega.users.length > 0) {
      throw new Error("No se puede eliminar una bodega con usuarios asignados");
    }

    const affectedStocks = await prisma.bodegaStock.findMany({
      where: { bodegaId: id },
      select: { variantId: true },
    });
    const affectedVariantIds = [...new Set(affectedStocks.map(s => s.variantId))];

    await prisma.bodegaStock.deleteMany({ where: { bodegaId: id } });

    for (const variantId of affectedVariantIds) {
      const total = await prisma.bodegaStock.aggregate({
        where: { variantId },
        _sum: { stock: true },
      });
      await prisma.variant.update({
        where: { id: variantId },
        data: { stock: total._sum.stock || 0 },
      });
    }

    return prisma.bodega.delete({ where: { id } });
  },

  /** Con `agotados` incluye lo que ya se vendió todo en esta bodega, para poder ingresar el lote nuevo. */
  async listByBodega(bodegaId: string, agotados = false) {
    const allProducts = await prisma.product.findMany({
      include: {
        attributes: { orderBy: { orden: "asc" } },
        variants: {
          include: {
            codigosFabrica: { select: { codigo: true } },
            bodegaStocks: {
              include: {
                bodega: { select: { id: true, nombre: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return allProducts
      .map((p) => ({
        ...p,
        variants: p.variants.filter((v) => {
          const bs = v.bodegaStocks.find((s) => s.bodegaId === bodegaId);
          return bs && (agotados || bs.stock > 0);
        }),
      }))
      .filter((p) => p.variants.length > 0);
  },

  async getStock(bodegaId: string) {
    return prisma.bodegaStock.findMany({
      where: { bodegaId },
      include: {
        variant: {
          include: { product: true },
        },
      },
    });
  },

  async transferir(data: {
    bodegaOrigenId: string;
    bodegaDestinoId: string;
    variantId: string;
    cantidad: number;
    usuario: string;
  }) {
    if (data.bodegaOrigenId === data.bodegaDestinoId) {
      throw new Error("La bodega de origen y destino no pueden ser la misma");
    }

    const stockOrigen = await prisma.bodegaStock.findUnique({
      where: {
        bodegaId_variantId: {
          bodegaId: data.bodegaOrigenId,
          variantId: data.variantId,
        },
      },
    });

    if (!stockOrigen || stockOrigen.stock < data.cantidad) {
      throw new Error("Stock insuficiente en la bodega de origen");
    }

    const variant = await prisma.variant.findUnique({
      where: { id: data.variantId },
      include: { product: true },
    });

    const solicitud = await prisma.solicitud.create({
      data: {
        tipo: "transferencia_pendiente",
        usuario: data.usuario,
        estado: "pendiente",
        detalles: `Transferencia de ${data.cantidad} unidades de ${variant?.product?.nombre || ""} (${variant?.sku || ""})`,
        valorAfectado: JSON.stringify({
          bodegaOrigenId: data.bodegaOrigenId,
          bodegaDestinoId: data.bodegaDestinoId,
          variantId: data.variantId,
          cantidad: data.cantidad,
        }),
      },
    });

    await prisma.bodegaNotificacion.create({
      data: {
        bodegaId: data.bodegaDestinoId,
        tipo: "transferencia_pendiente",
        titulo: "Transferencia pendiente de aprobación",
        mensaje: `${data.usuario} solicita enviar ${data.cantidad} unidades de ${variant?.product?.nombre || ""} (${variant?.sku || ""}) a tu bodega. ¿Aceptas?`,
        origenId: data.usuario,
        referencia: JSON.stringify({
          solicitudId: solicitud.id,
          bodegaOrigenId: data.bodegaOrigenId,
          variantId: data.variantId,
          cantidad: data.cantidad,
          sku: variant?.sku,
          nombre: variant?.product?.nombre,
        }),
      },
    });

    return { success: true, solicitudId: solicitud.id };
  },

  async aceptarTransferencia(solicitudId: string, usuario: string) {
    const solicitud = await prisma.solicitud.findUnique({ where: { id: solicitudId } });
    if (!solicitud) throw new Error("Solicitud no encontrada");
    if (solicitud.estado !== "pendiente") throw new Error("Esta transferencia ya fue procesada");

    const data = JSON.parse(solicitud.valorAfectado || "{}");

    return prisma.$transaction(async (tx) => {
      const stockOrigen = await tx.bodegaStock.findUnique({
        where: {
          bodegaId_variantId: { bodegaId: data.bodegaOrigenId, variantId: data.variantId },
        },
      });
      if (!stockOrigen || stockOrigen.stock < data.cantidad) {
        throw new Error("Stock insuficiente en la bodega de origen");
      }

      await tx.bodegaStock.update({
        where: { bodegaId_variantId: { bodegaId: data.bodegaOrigenId, variantId: data.variantId } },
        data: { stock: { decrement: data.cantidad } },
      });

      await tx.bodegaStock.upsert({
        where: { bodegaId_variantId: { bodegaId: data.bodegaDestinoId, variantId: data.variantId } },
        update: { stock: { increment: data.cantidad } },
        create: { bodegaId: data.bodegaDestinoId, variantId: data.variantId, stock: data.cantidad },
      });

      await tx.solicitud.update({
        where: { id: solicitudId },
        data: { estado: "aprobada" },
      });

      const variant = await tx.variant.findUnique({ where: { id: data.variantId }, include: { product: true } });

      await tx.bodegaNotificacion.create({
        data: {
          bodegaId: data.bodegaOrigenId,
          tipo: "transferencia_aceptada",
          titulo: "Transferencia aceptada",
          mensaje: `Tu transferencia de ${data.cantidad} unidades de ${variant?.product?.nombre || ""} (${variant?.sku || ""}) fue ACEPTADA por la bodega destino.`,
          origenId: usuario,
          referencia: JSON.stringify({ solicitudId, ...data }),
        },
      });

      await tx.auditLog.create({
        data: {
          usuario,
          accion: "Transferencia aceptada",
          entidad: `Variante ${variant?.sku || ""}`,
          detalles: `Transferencia aceptada: ${data.cantidad} unidades`,
          tipo: "transferencia",
        },
      });

      return { success: true };
    });
  },

  async rechazarTransferencia(solicitudId: string, usuario: string) {
    const solicitud = await prisma.solicitud.findUnique({ where: { id: solicitudId } });
    if (!solicitud) throw new Error("Solicitud no encontrada");
    if (solicitud.estado !== "pendiente") throw new Error("Esta transferencia ya fue procesada");

    const data = JSON.parse(solicitud.valorAfectado || "{}");

    await prisma.solicitud.update({
      where: { id: solicitudId },
      data: { estado: "rechazada" },
    });

    const variant = await prisma.variant.findUnique({ where: { id: data.variantId }, include: { product: true } });

    await prisma.bodegaNotificacion.create({
      data: {
        bodegaId: data.bodegaOrigenId,
        tipo: "transferencia_rechazada",
        titulo: "Transferencia rechazada",
        mensaje: `Tu transferencia de ${data.cantidad} unidades de ${variant?.product?.nombre || ""} (${variant?.sku || ""}) fue RECHAZADA por la bodega destino.`,
        origenId: usuario,
        referencia: JSON.stringify({ solicitudId, ...data }),
      },
    });

    await prisma.auditLog.create({
      data: {
        usuario,
        accion: "Transferencia rechazada",
        entidad: `Variante ${variant?.sku || ""}`,
        detalles: `Transferencia rechazada: ${data.cantidad} unidades`,
        tipo: "transferencia",
      },
    });

    return { success: true };
  },
};
