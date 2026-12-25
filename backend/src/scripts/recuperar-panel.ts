// Entrega una clave temporal nueva al super administrador que olvidó la suya.
// Uso, en el computador donde está el programa: npm run panel:recuperar
import "dotenv/config";
import { baseInicial, cerrarCliente } from "../config/database";
import { panelDb, prepararPanel } from "../config/panel";
import { superAdminService } from "../services/superAdmin.service";

async function main() {
  await prepararPanel();
  await superAdminService.recuperar();
  await cerrarCliente(baseInicial());
  await panelDb().$disconnect();
}

main().catch((e) => {
  console.error("✘ No se pudo recuperar:", e.message);
  process.exit(1);
});
