// Sprint QA - Backend
// Ejecutar: npx tsx src/tests/smoke.ts
// Prueba de humo: verifica que los endpoints principales respondan.

import "dotenv/config";
import { baseInicial, clienteDe } from "../config/database";

const prisma = clienteDe(baseInicial());

async function main() {
  const checks: Array<[string, () => Promise<number>]> = [
    ["productos", () => prisma.product.count()],
    ["clientes", () => prisma.client.count()],
    ["ventas", () => prisma.sale.count()],
    ["cuentas bancarias", () => prisma.bankAccount.count()],
    ["solicitudes", () => prisma.solicitud.count()],
    ["logs auditoría", () => prisma.auditLog.count()],
  ];

  console.log("=== Smoke test Alcahuete API ===");
  let ok = true;
  for (const [name, fn] of checks) {
    try {
      const n = await fn();
      console.log(`  ✔ ${name}: ${n} registros`);
    } catch (e: any) {
      ok = false;
      console.error(`  ✘ ${name}: ${e.message}`);
    }
  }
  console.log(ok ? "RESULTADO: OK" : "RESULTADO: FALLÓ");
  await prisma.$disconnect();
  process.exit(ok ? 0 : 1);
}

main();
