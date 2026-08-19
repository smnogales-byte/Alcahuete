#!/bin/bash
# Lanzador Alcahuete V11 (backend + frontend)
# Igual que el lanzador anterior: sincroniza BD, levanta los servidores
# y abre el navegador automáticamente.

ROOT="$(cd "$(dirname "$0")" && pwd)"
BACKEND="$ROOT/backend"
FRONTEND="$ROOT/frontend"
BACKEND_PORT=4001
FRONTEND_PORT=5174

echo "=========================================="
echo "   Iniciando Alcahuete V11..."
echo "=========================================="

# 0. Asegurar que PostgreSQL local esté corriendo (puerto 5433)
if ! pg_isready -h 127.0.0.1 -p 5433 >/dev/null 2>&1; then
  echo "Iniciando PostgreSQL local..."
  /opt/homebrew/opt/postgresql@16/bin/pg_ctl -D /opt/homebrew/var/postgresql@16 -l /tmp/pg16.log start
  sleep 2
fi

# 1. Sincronizar la base de datos (genera el cliente Prisma)
echo "Sincronizando Base de Datos..."
cd "$BACKEND" || exit 1
npx prisma generate || {
  echo ""
  echo "ERROR: Fallo al generar el cliente de Prisma."
  echo "Asegúrate de tener Node.js instalado y la base de datos activa."
  read -r -p "Pulsa Enter para cerrar..."
  exit 1
}

# Limpieza al salir (Ctrl+C)
# set -m habilita grupos de procesos: cada servidor se lanza en su propio
# grupo y al detener se mata TODO el árbol (npm + node) con kill -- -PGID.
set -m
BACKEND_PID=""
FRONTEND_PID=""
cleanup() {
  echo ""
  echo "Deteniendo servidores..."
  [ -n "$BACKEND_PID" ] && kill -TERM -- -"$BACKEND_PID" 2>/dev/null
  [ -n "$FRONTEND_PID" ] && kill -TERM -- -"$FRONTEND_PID" 2>/dev/null
  wait 2>/dev/null
  exit 0
}
trap cleanup INT TERM

# 2. Iniciar el backend (API, puerto 4001)
echo "Iniciando API (backend) en http://localhost:$BACKEND_PORT ..."
(cd "$BACKEND" && npm run dev) &
BACKEND_PID=$!

# 3. Iniciar el frontend (Vite, puerto 5174)
echo "Iniciando frontend en http://localhost:$FRONTEND_PORT ..."
(cd "$FRONTEND" && npm run dev) &
FRONTEND_PID=$!

# 4. Esperar a que el frontend responda y abrir el navegador
(
  for i in $(seq 1 120); do
    if curl -s -o /dev/null "http://localhost:$FRONTEND_PORT"; then
      echo "Abriendo navegador en http://localhost:$FRONTEND_PORT ..."
      open "http://localhost:$FRONTEND_PORT"
      exit 0
    fi
    sleep 1
  done
  echo "El frontend no respondió a tiempo. Revisa los logs."
) &

echo ""
echo "Servidores activos. Presiona Ctrl+C para detenerlos."
wait
