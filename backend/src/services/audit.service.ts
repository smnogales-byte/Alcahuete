import { prisma } from "../config/database";

export interface CreateAuditInput {
  usuario: string;
  accion: string;
  entidad: string;
  detalles: string;
  tipo: string;
}

export const auditService = {
  list() {
    return prisma.auditLog.findMany({ orderBy: { fecha: "desc" } });
  },

  /** Contraseñas cambiadas desde el panel en los últimos 30 días. */
  avisos() {
    return prisma.auditLog.findMany({
      where: { tipo: "clave_panel", fecha: { gte: new Date(Date.now() - 30 * 86_400_000) } },
      orderBy: { fecha: "desc" },
      take: 20,
    });
  },

  create(data: CreateAuditInput) {
    return prisma.auditLog.create({ data });
  },
};
