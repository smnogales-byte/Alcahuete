import "dotenv/config";
import { createApp } from "./app";
import { prisma } from "./config/database";
import { authService } from "./services/auth.service";

const PORT = Number(process.env.PORT) || 4001;

async function main() {
  const app = createApp();

  // Verifica conectividad con la base de datos al arrancar
  await prisma.$connect();
  console.log("✔ Conexión a base de datos establecida");

  // Crear usuario admin por defecto si no existe
  await authService.seedAdmin();

  app.listen(PORT, () => {
    console.log(`✔ API Alcahuete escuchando en http://localhost:${PORT}`);
  });
}

main().catch((e) => {
  console.error("✘ No se pudo iniciar el servidor:", e.message);
  process.exit(1);
});
