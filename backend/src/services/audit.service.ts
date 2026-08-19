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

  create(data: CreateAuditInput) {
    return prisma.auditLog.create({ data });
  },
};
