import { prisma } from "../config/database";

export const clientService = {
  list() {
    return prisma.client.findMany({ orderBy: { nombre: "asc" } });
  },

  create(data: {
    nombre: string;
    segundoNombre?: string;
    apellidos: string;
    cedula: string;
    direccion?: string;
    correo?: string;
    telefono?: string;
    tipo: string;
    creditoAprobado?: boolean;
    montoMaximo?: number;
    plazoDias?: number;
  }) {
    return prisma.client.create({
      data: {
        nombre: data.nombre,
        segundoNombre: data.segundoNombre,
        apellidos: data.apellidos,
        cedula: data.cedula,
        direccion: data.direccion,
        correo: data.correo,
        telefono: data.telefono,
        tipo: data.tipo,
        descuentoExtra: 0,
        creditoAprobado: data.creditoAprobado || false,
        montoMaximo: data.montoMaximo,
        plazoDias: data.plazoDias,
      },
    });
  },
};
