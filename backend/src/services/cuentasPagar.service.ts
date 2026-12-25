import { prisma } from "../config/database";

export interface CreateCuentaPagarInput {
  proveedor: string;
  facturaNo: string;
  monto: number; // Capital original
  meses: number;
  tasaInteres: number; // Tasa de interés mensual (%)
  cuotaMensual?: number; // Opcional: si se provee, se usa directamente
  fechaVence: string;
  area?: string;
  descripcion?: string;
}

export interface PagarCuotaInput {
  cuentaPagarId: string;
  monto: number;
  metodo: string;
  comprobanteUrl?: string;
  registradoPor: string;
  nota?: string;
}

function calcularInteres(monto: number, meses: number, tasaInteres: number) {
  // Tasa de interés simple: monto * (tasa/100) * meses
  const interesTotal = monto * (tasaInteres / 100) * meses;
  const montoTotal = monto + interesTotal;
  const cuotaMensual = montoTotal / meses;
  return {
    interesTotal,
    montoTotal,
    cuotaMensual,
  };
}

export const cuentasPagarService = {
  async getAll() {
    return prisma.accountsPayable.findMany({
      include: { pagos: true },
      orderBy: { fechaVence: "asc" },
    });
  },

  async getById(id: string) {
    return prisma.accountsPayable.findUnique({
      where: { id },
      include: { pagos: true },
    });
  },

  async create(data: CreateCuentaPagarInput) {
    const { interesTotal, montoTotal, cuotaMensual } = calcularInteres(
      data.monto,
      data.meses,
      data.tasaInteres
    );

    // Calcular próxima fecha de pago (1 mes desde hoy)
    const proximaFecha = new Date();
    proximaFecha.setMonth(proximaFecha.getMonth() + 1);

    return prisma.accountsPayable.create({
      data: {
        proveedor: data.proveedor,
        facturaNo: data.facturaNo,
        monto: data.monto,
        montoTotal,
        cuotaMensual: data.cuotaMensual || cuotaMensual,
        meses: data.meses,
        tasaInteres: data.tasaInteres,
        saldoPendiente: montoTotal,
        proximaFechaPago: proximaFecha,
        fechaVence: new Date(data.fechaVence),
        area: data.area || "Administración",
        descripcion: data.descripcion,
        estado: "PENDIENTE",
      },
    });
  },

  async createWithAuth(data: CreateCuentaPagarInput, usuario: string) {
    const { interesTotal, montoTotal, cuotaMensual } = calcularInteres(
      data.monto,
      data.meses,
      data.tasaInteres
    );

    // Crear solicitud de autorización
    return prisma.solicitud.create({
      data: {
        tipo: "cuenta_por_pagar",
        usuario,
        detalles: `Nueva Cuenta por Pagar: ${data.proveedor} - Capital: $${data.monto.toLocaleString()}, Interés: $${interesTotal.toLocaleString()}, Total: $${montoTotal.toLocaleString()}, Cuota: $${cuotaMensual.toLocaleString()}/mes`,
        valorAfectado: JSON.stringify({
          ...data,
          montoTotal,
          cuotaMensualCalculada: cuotaMensual,
          interesTotal,
        }),
        estado: "pendiente",
      },
    });
  },

  async approve(solicitudId: string, adminUser: string) {
    const solicitud = await prisma.solicitud.findUnique({
      where: { id: solicitudId },
    });

    if (!solicitud) throw new Error("Solicitud no encontrada");
    if (solicitud.estado !== "pendiente")
      throw new Error("La solicitud ya fue procesada");

    const payload = JSON.parse(solicitud.valorAfectado || "{}");

    // Crear la cuenta por pagar con autorización
    const proximaFecha = new Date();
    proximaFecha.setMonth(proximaFecha.getMonth() + 1);

    const cuentaPagar = await prisma.accountsPayable.create({
      data: {
        proveedor: payload.proveedor,
        facturaNo: payload.facturaNo,
        monto: payload.monto,
        montoTotal: payload.montoTotal,
        cuotaMensual: payload.cuotaMensualCalculada || payload.cuotaMensual,
        meses: payload.meses,
        tasaInteres: payload.tasaInteres,
        saldoPendiente: payload.montoTotal,
        proximaFechaPago: proximaFecha,
        fechaVence: new Date(payload.fechaVence),
        area: payload.area || "Administración",
        descripcion: payload.descripcion,
        estado: "AUTORIZADA",
        autorizadoPor: adminUser,
        fechaAprobacion: new Date(),
      },
    });

    // Actualizar solicitud
    await prisma.solicitud.update({
      where: { id: solicitudId },
      data: { estado: "aprobada" },
    });

    return cuentaPagar;
  },

  async reject(solicitudId: string, adminUser: string) {
    const solicitud = await prisma.solicitud.findUnique({
      where: { id: solicitudId },
    });

    if (!solicitud) throw new Error("Solicitud no encontrada");

    await prisma.solicitud.update({
      where: { id: solicitudId },
      data: { estado: "rechazada" },
    });

    return { message: "Solicitud rechazada" };
  },

  async registerPayment(data: PagarCuotaInput) {
    const cuenta = await prisma.accountsPayable.findUnique({
      where: { id: data.cuentaPagarId },
    });

    if (!cuenta) throw new Error("Cuenta por pagar no encontrada");
    if (cuenta.estado === "PAGADA")
      throw new Error("Esta cuenta ya está completamente pagada");
    if (data.monto <= 0) throw new Error("El monto debe ser mayor a 0");
    if (data.monto > cuenta.saldoPendiente)
      throw new Error(
        `El monto ($${data.monto}) excede el saldo pendiente ($${cuenta.saldoPendiente})`
      );

    // Registrar el pago
    const pago = await prisma.cuentaPagarPago.create({
      data: {
        cuentaPagarId: data.cuentaPagarId,
        monto: data.monto,
        metodo: data.metodo,
        comprobanteUrl: data.comprobanteUrl,
        registradoPor: data.registradoPor,
        nota: data.nota,
        cuotaNumber: cuenta.cuotasPagadas + 1,
      },
    });

    // Actualizar la cuenta
    const nuevoSaldo = cuenta.saldoPendiente - data.monto;
    const nuevasCuotasPagadas = cuenta.cuotasPagadas + 1;
    const nuevoMontoPagado = cuenta.montoPagado + data.monto;

    // Calcular próxima fecha de pago
    const nuevaProximaFecha = new Date();
    nuevaProximaFecha.setMonth(nuevaProximaFecha.getMonth() + 1);

    await prisma.accountsPayable.update({
      where: { id: data.cuentaPagarId },
      data: {
        saldoPendiente: nuevoSaldo,
        cuotasPagadas: nuevasCuotasPagadas,
        montoPagado: nuevoMontoPagado,
        proximaFechaPago: nuevoSaldo > 0 ? nuevaProximaFecha : null,
        estado: nuevoSaldo <= 0 ? "PAGADA" : cuenta.estado,
      },
    });

    return pago;
  },

  async markAsPaid(id: string) {
    const cuenta = await prisma.accountsPayable.findUnique({ where: { id } });
    if (!cuenta) throw new Error("Cuenta por pagar no encontrada");

    return prisma.accountsPayable.update({
      where: { id },
      data: {
        estado: "PAGADA",
        saldoPendiente: 0,
        montoPagado: cuenta.montoTotal,
        cuotasPagadas: cuenta.meses,
        proximaFechaPago: null,
      },
    });
  },

  async delete(id: string) {
    const cuenta = await prisma.accountsPayable.findUnique({ where: { id } });
    if (!cuenta) throw new Error("Cuenta por pagar no encontrada");
    if (cuenta.estado === "AUTORIZADA" && cuenta.montoPagado > 0) {
      throw new Error("No se puede eliminar una cuenta con pagos registrados");
    }

    // Eliminar pagos relacionados
    await prisma.cuentaPagarPago.deleteMany({
      where: { cuentaPagarId: id },
    });

    return prisma.accountsPayable.delete({ where: { id } });
  },

  async getSolicitudesPendientes() {
    return prisma.solicitud.findMany({
      where: {
        tipo: "cuenta_por_pagar",
        estado: "pendiente",
      },
      orderBy: { fecha: "desc" },
    });
  },
};
