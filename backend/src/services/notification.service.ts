import { prisma } from "../config/database";

export const notificationService = {
  async listByBodega(bodegaId: string) {
    return prisma.bodegaNotificacion.findMany({
      where: { bodegaId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
  },

  async countUnread(bodegaId: string) {
    return prisma.bodegaNotificacion.count({
      where: { bodegaId, leida: false },
    });
  },

  async markAsRead(id: string) {
    return prisma.bodegaNotificacion.update({
      where: { id },
      data: { leida: true },
    });
  },

  async markAllAsRead(bodegaId: string) {
    return prisma.bodegaNotificacion.updateMany({
      where: { bodegaId, leida: false },
      data: { leida: true },
    });
  },
};
