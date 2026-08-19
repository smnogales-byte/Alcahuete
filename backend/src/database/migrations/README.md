# Migraciones de Base de Datos

Aquí viven las migraciones SQL generadas por Prisma:

```bash
# Desde la carpeta backend/
npm run db:push          # Sincroniza el schema actual con la BD (rápido, sin historial)
npx prisma migrate dev  # Crea migraciones versionadas (recomendado en producción)
```

El archivo fuente de las entidades es `prisma/schema.prisma`.

**Nota:** `prisma/migrations/` estaba excluido en el proyecto original. Si quieres
migraciones versionadas, ejecuta `npx prisma migrate dev --name init`.
