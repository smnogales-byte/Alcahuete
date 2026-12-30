#!/bin/bash
# Lanzador Alcahuete V13 (backend + frontend)
# Sincroniza BD, levanta los servidores y abre el navegador automáticamente.

ROOT="$(cd "$(dirname "$0")" && pwd)"
BACKEND="$ROOT/backend"
FRONTEND="$ROOT/frontend"
BACKEND_PORT=4001
FRONTEND_PORT=5174
CELULAR_PORT=5175

echo "=========================================="
echo "   Iniciando Alcahuete V13..."
echo "=========================================="

# 0. Matar procesos anteriores que bloqueen los puertos
for PORT in $BACKEND_PORT $FRONTEND_PORT $CELULAR_PORT; do
  PIDS=$(lsof -ti :$PORT 2>/dev/null)
  if [ -n "$PIDS" ]; then
    echo "Limpiando procesos antiguos en puerto $PORT..."
    echo "$PIDS" | xargs kill -9 2>/dev/null
    sleep 1
  fi
done

# 0.1 Asegurar que PostgreSQL local esté corriendo (puerto 5433)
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

# 1.1 Poner al día la base de cada negocio (guarda un respaldo antes de cambiar algo)
npm run --silent db:actualizar || {
  echo ""
  echo "ERROR: No se pudo actualizar la base de datos. No se inició el programa."
  read -r -p "Pulsa Enter para cerrar..."
  exit 1
}

# Limpieza al salir (Ctrl+C)
# set -m habilita grupos de procesos: cada servidor se lanza en su propio
# grupo y al detener se mata TODO el árbol (npm + node) con kill -- -PGID.
set -m
BACKEND_PID=""
FRONTEND_PID=""
CELULAR_PID=""
IA_PID=""
cleanup() {
  echo ""
  echo "Deteniendo servidores..."
  [ -n "$BACKEND_PID" ] && kill -TERM -- -"$BACKEND_PID" 2>/dev/null
  [ -n "$FRONTEND_PID" ] && kill -TERM -- -"$FRONTEND_PID" 2>/dev/null
  [ -n "$CELULAR_PID" ] && kill -TERM -- -"$CELULAR_PID" 2>/dev/null
  [ -n "$IA_PID" ] && kill -TERM -- -"$IA_PID" 2>/dev/null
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

# 3.0 La misma aplicación por https, para usar la cámara del celular como escáner
echo "Para el celular, con el mismo Wi-Fi: https://$(ipconfig getifaddr en0 2>/dev/null || hostname):$CELULAR_PORT"
(cd "$FRONTEND" && npm run celular) &
CELULAR_PID=$!

# 3.1 Iniciar la IA gratuita de fotos, si está configurada en backend/.env y no está ya encendida
if grep -Eq '^IA_LOCAL_CARPETA="?[^"]' "$BACKEND/.env" 2>/dev/null && ! lsof -ti :4300 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Iniciando la IA de fotos..."
  node --env-file="$BACKEND/.env" "$ROOT/ia-local/servidor.mjs" &
  IA_PID=$!
fi

# 4. Esperar a que TANTO el backend COMO el frontend estén listos antes de abrir el navegador
(
  echo "Esperando que el backend esté listo..."
  BACKEND_READY=false
  for i in $(seq 1 60); do
    if curl -s "http://localhost:$BACKEND_PORT/health" 2>/dev/null | grep -q '"status":"ok"'; then
      BACKEND_READY=true
      echo "✔ Backend listo en http://localhost:$BACKEND_PORT"
      break
    fi
    sleep 0.5
  done

  if [ "$BACKEND_READY" = false ]; then
    echo "⚠️ Advertencia: El backend tardó más de lo esperado en responder."
  fi

  echo "Esperando que el frontend esté listo..."
  for i in $(seq 1 60); do
    if curl -s -o /dev/null "http://localhost:$FRONTEND_PORT"; then
      echo "✔ Frontend listo en http://localhost:$FRONTEND_PORT"
      echo "Abriendo navegador en http://localhost:$FRONTEND_PORT ..."
      open "http://localhost:$FRONTEND_PORT"
      exit 0
    fi
    sleep 0.5
  done
  echo "El frontend no respondió a tiempo. Revisa los logs."
) &

echo ""
echo "Servidores activos. Presiona Ctrl+C para detenerlos."
wait
