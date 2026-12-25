import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🔄 Iniciando limpieza de la base de datos...');

  // 1. Eliminar pagos de deudas y deudas
  await prisma.debtPayment.deleteMany({});
  await prisma.debt.deleteMany({});
  console.log('✅ Deudas bancarias y pagos eliminados.');

  // 2. Eliminar pagos de cuentas por pagar y cuentas por pagar
  await prisma.cuentaPagarPago.deleteMany({});
  await prisma.accountsPayable.deleteMany({});
  console.log('✅ Cuentas por pagar eliminadas.');

  // 3. Eliminar gastos, movimientos bancarios, presupuestos y cuentas bancarias
  await prisma.expense.deleteMany({});
  await prisma.bankMovement.deleteMany({});
  await prisma.bankAccount.deleteMany({});
  await prisma.budget.deleteMany({});
  console.log('✅ Gastos, movimientos bancarios, presupuestos y cuentas bancarias eliminados.');

  // 4. Eliminar ventas, notas de crédito, pagos e items de venta
  await prisma.creditNote.deleteMany({});
  await prisma.salePayment.deleteMany({});
  await prisma.saleItem.deleteMany({});
  await prisma.sale.deleteMany({});
  console.log('✅ Ventas, historial de pagos e ítems eliminados.');

  // 5. Eliminar stock, variantes y productos
  await prisma.bodegaStock.deleteMany({});
  await prisma.variant.deleteMany({});
  await prisma.product.deleteMany({});
  console.log('✅ Productos, variantes y stock eliminados.');

  // 6. Eliminar clientes
  await prisma.client.deleteMany({});
  console.log('✅ Clientes eliminados.');

  // 7. Eliminar solicitudes, notificaciones y logs
  await prisma.solicitud.deleteMany({});
  await prisma.bodegaNotificacion.deleteMany({});
  await prisma.auditLog.deleteMany({});
  console.log('✅ Solicitudes, notificaciones y logs de auditoría eliminados.');

  console.log('🎉 Base de datos limpiada con éxito. Los usuarios y bodegas se mantuvieron intactos.');
}

main()
  .catch((e) => {
    console.error('❌ Error al limpiar la base de datos:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
