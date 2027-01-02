import "dotenv/config";
import { createApp } from "./app";
import { enNegocio } from "./config/database";
import { prepararPanel } from "./config/panel";
import { claveDeSesiones } from "./middleware/auth";
import { authService } from "./services/auth.service";
import { directorioService } from "./services/directorio.service";
import { fotosService } from "./services/fotos.service";
import { negocioService } from "./services/negocio.service";
import { superAdminService } from "./services/superAdmin.service";

const PORT = Number(process.env.PORT) || 4001;

async function main() {
  claveDeSesiones();
  const app = createApp();

  // Verifica conectividad con la base de datos al arrancar
  await prepararPanel();
  console.log("✔ Conexión a base de datos establecida");

  // Crear usuario admin por defecto si no existe
  const primero = await negocioService.porId("principal");
  if (primero) await enNegocio(primero, () => authService.seedAdmin());
  await superAdminService.crearInicial();
  await directorioService.sincronizar();

  app.listen(PORT, () => {
    console.log(`✔ API Alcahuete escuchando en http://localhost:${PORT}`);
    fotosService.retomar().catch((e) => console.error("No se pudo retomar la mejora de fotos:", e));
  });
}

main().catch((e) => {
  console.error("✘ No se pudo iniciar el servidor:", e.message);
  process.exit(1);
});
