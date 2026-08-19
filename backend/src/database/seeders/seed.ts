import "dotenv/config";
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  // Clear existing data in correct order
  await prisma.saleItem.deleteMany({})
  await prisma.sale.deleteMany({})
  await prisma.auditLog.deleteMany({})
  await prisma.solicitud.deleteMany({})
  await prisma.expense.deleteMany({})
  await prisma.budget.deleteMany({})
  await prisma.bankAccount.deleteMany({})
  await prisma.debt.deleteMany({})
  await prisma.variant.deleteMany({})
  await prisma.client.deleteMany({})
  await prisma.product.deleteMany({})

  console.log('🧹 Database cleared.')

  // ── Seed Products & Variants ──
  const p1 = await prisma.product.create({
    data: {
      nombre: 'Camiseta Polo V6',
      categoria: 'Camisetas',
      codigoBase: 'CPV6',
      variants: {
        create: [
          { sku: 'CPV6-AZ-M', color: 'Azul', talla: 'M', costo: 12.50, margen: 30, precioVenta: 16.25, stock: 45, stockMinimo: 10 },
          { sku: 'CPV6-AZ-L', color: 'Azul', talla: 'L', costo: 12.50, margen: 30, precioVenta: 16.25, stock: 8, stockMinimo: 10 },
          { sku: 'CPV6-RJ-M', color: 'Rojo', talla: 'M', costo: 13.00, margen: 25, precioVenta: 16.25, stock: 30, stockMinimo: 10 },
        ]
      }
    }
  })

  // ── Seed Clients ──
  const c1 = await prisma.client.create({
    data: { nombre: 'Juan Pérez', apellidos: 'García', cedula: '1722334455', tipo: 'retail', descuentoExtra: 2, creditoAprobado: true, montoMaximo: 1500, plazoDias: 30 }
  })
  const c2 = await prisma.client.create({
    data: { nombre: 'Distribuidora', apellidos: 'LEO S.A.', cedula: '0988776655001', tipo: 'distributor', descuentoExtra: 5, creditoAprobado: true, montoMaximo: 10000, plazoDias: 60 }
  })

  // ── Seed Bank Accounts ──
  const bank1 = await prisma.bankAccount.create({
    data: { name: 'Banco Pichincha', type: 'Cuenta Corriente', balance: 24500.00, lastMove: 'Depósito Factura #1032' }
  })
  const bank2 = await prisma.bankAccount.create({
    data: { name: 'Banco Guayaquil', type: 'Cta. Ahorros Empresarial', balance: 6700.50, lastMove: 'Pago Nómina Admin' }
  })
  const bank3 = await prisma.bankAccount.create({
    data: { name: 'Caja Efectivo', type: 'Efectivo', balance: 1200.00, lastMove: 'Venta Directa' }
  })

  // ── Seed Budgets ──
  const b1 = await prisma.budget.create({
    data: { area: 'Administración', limit: 6000, spent: 4500 }
  })
  const b2 = await prisma.budget.create({
    data: { area: 'Marketing', limit: 1500, spent: 1200 }
  })

  // ── Seed Expenses ──
  await prisma.expense.create({
    data: { 
      amount: 150, 
      details: 'Papelería oficina', 
      area: 'Administración', 
      budgetId: b1.id, 
      bankAccountId: bank1.id,
      category: 'Fijo' 
    }
  })
  await prisma.expense.create({
    data: { 
      amount: 350, 
      details: 'Campaña redes sociales', 
      area: 'Marketing', 
      budgetId: b2.id, 
      bankAccountId: bank2.id,
      category: 'Variable' 
    }
  })

  // ── Seed Debts ──
  await prisma.debt.create({
    data: { name: 'Préstamo Capital', type: 'Préstamo', total: 120000, paid: 45000, nextPayment: 2400.00, dueDate: new Date('2026-04-01') }
  })
  await prisma.debt.create({
    data: { name: 'Línea de Crédito', type: 'Tarjeta', total: 35000, paid: 12000, nextPayment: 850.00, dueDate: new Date('2026-04-15') }
  })

  // ── Seed Sales (PAID and PENDING) ──
  // Paid Sale
  await prisma.sale.create({
    data: {
      facturaNo: 'FAC-2026-001',
      clientId: c1.id,
      total: 162.50,
      iva: 19.50,
      metodo: 'Transferencia',
      estado: 'PAGADO',
      items: {
        create: [
          { sku: 'CPV6-AZ-M', nombre: 'Camiseta Polo V6', variante: 'Azul / M', precio: 16.25, cantidad: 10, costoHistorico: 12.50 }
        ]
      }
    }
  })

  // Pending Sale (Accounts Receivable)
  await prisma.sale.create({
    data: {
      facturaNo: 'FAC-2026-002',
      clientId: c2.id,
      total: 487.50,
      iva: 58.50,
      metodo: 'Crédito',
      estado: 'PENDIENTE',
      items: {
        create: [
          { sku: 'CPV6-AZ-M', nombre: 'Camiseta Polo V6', variante: 'Azul / M', precio: 16.25, cantidad: 30, costoHistorico: 12.50 }
        ]
      }
    }
  })

  console.log('✅ Seed completed successfully!')
  console.log(`   🏦 Bank Accounts: 3`)
  console.log(`   🧾 Sales: 1 Paid, 1 Pending`)
  console.log(`   💸 Debts: 2`)
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
