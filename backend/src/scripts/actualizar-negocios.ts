// Pone al día la base de cada negocio. Antes de cambiar una base, guarda un respaldo.
// Uso: npm run db:actualizar
import "dotenv/config";
import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import { cerrarCliente, baseInicial, urlDeBase } from "../config/database";
import { panelDb, prepararPanel } from "../config/panel";
import { aplicarEsquema, necesitaCambios } from "../services/esquema.service";

const CARPETA = process.env.RESPALDOS_DIR || path.resolve(__dirname, "../../respaldos");

async function main() {
  await prepararPanel();
  const negocios = await panelDb().$queryRaw<{ nombre: string; base: string }[]>`
    SELECT nombre, base_datos AS base FROM negocios WHERE listo ORDER BY creado_en`;

  for (const { nombre, base } of negocios) {
    if (!(await necesitaCambios(base))) {
      console.log(`✔ ${nombre}: al día`);
      continue;
    }
    fs.mkdirSync(CARPETA, { recursive: true, mode: 0o700 });
    const archivo = path.join(CARPETA, `${base}-${new Date().toISOString().replace(/[:.]/g, "-")}.dump`);
    const url = new URL(urlDeBase(base));
    url.search = "";
    execFileSync("pg_dump", ["-Fc", "-f", archivo, url.toString()], { stdio: ["ignore", "inherit", "inherit"] });
    await aplicarEsquema(base);
    console.log(`✔ ${nombre}: actualizada (respaldo en ${archivo})`);
  }
  await cerrarCliente(baseInicial());
  await panelDb().$disconnect();
}

main().catch((e) => {
  console.error("✘ No se pudo actualizar:", e.stderr || e.message);
  process.exit(1);
});
