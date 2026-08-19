// Migración de datos: Supabase (remoto) → PostgreSQL local (sandav).
// Copia TODOS los registros de los 18 modelos preservando ids y fechas.
// Uso: npx tsx src/database/seeders/migrate-supabase.ts
import { PrismaClient } from "@prisma/client";

const SUPABASE_URL = process.env.SUPABASE_DATABASE_URL;
const LOCAL_URL = process.env.DATABASE_URL;

if (!SUPABASE_URL || !LOCAL_URL) {
  console.error("Faltan SUPABASE_DATABASE_URL o DATABASE_URL en .env");
  process.exit(1);
}

const source = new PrismaClient({
  datasources: { db: { url: SUPABASE_URL } },
});
const dest = new PrismaClient({
  datasources: { db: { url: LOCAL_URL } },
});

// Orden de copia según dependencias (FK). Los independientes van primero.
const MODELS = [
  { name: "product" },
  { name: "client" },
  { name: "bankAccount" },
  { name: "budget" },
  { name: "solicitud" },
  { name: "auditLog" },
  { name: "debt" },
  { name: "accountsPayable" },
  { name: "setting" },
  { name: "sale" },
  { name: "variant" },
  { name: "saleItem" },
  { name: "salePayment" },
  { name: "creditNote" },
  { name: "bankMovement" },
  { name: "expense" },
] as const;

async function main() {
  console.log("Migrando datos de Supabase → local...\n");

  const failures: string[] = [];

  for (const { name } of MODELS) {
    try {
      // @ts-ignore modelos dinámicos
      const rows = await source[name].findMany();
      // @ts-ignore modelos dinámicos
      const inserted = await dest[name].createMany({ data: rows });

      console.log(
        `  ${name.padEnd(16)} ✔ ${rows.length} leídos / ${inserted.count} insertados`
      );
      if (rows.length !== inserted.count) {
        failures.push(`${name}: ${rows.length} vs ${inserted.count}`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.log(`  ${name.padEnd(16)} ✖ ERROR: ${msg.slice(0, 200)}`);
      failures.push(`${name}: ${msg.slice(0, 120)}`);
    }
  }

  console.log("\n=== Verificación en local ===");
  for (const { name } of MODELS) {
    // @ts-ignore modelos dinámicos
    const count = await dest[name].count();
    console.log(`  ${name.padEnd(16)} ${count} registros`);
  }

  if (failures.length) {
    console.log(`\n⚠  Hubo ${failures.length} problemas:`);
    failures.forEach((f) => console.log(`  - ${f}`));
    process.exitCode = 1;
  } else {
    console.log("\n✔ Migración completada sin errores.");
  }

  await source.$disconnect();
  await dest.$disconnect();
}

main();
