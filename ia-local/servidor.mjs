/**
 * API de la IA gratuita instalada en este equipo (FLUX.2 klein con mflux).
 * Usa el formato de OpenAI para editar imágenes, POST /v1/images/edits, que también
 * entienden otros servicios. Solo escucha en este equipo y pide una clave.
 *
 *   IA_LOCAL_CARPETA="/ruta/IA de fotos" IA_FOTOS_CLAVE="..." node ia-local/servidor.mjs
 */
import { execFile } from "node:child_process";
import { createHash, timingSafeEqual } from "node:crypto";
import fs from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const ejecutar = promisify(execFile);
const carpeta = process.env.IA_LOCAL_CARPETA;
const clave = process.env.IA_FOTOS_CLAVE;
const puerto = Number(process.env.IA_LOCAL_PUERTO || 4300);
if (!carpeta || !clave) {
  console.error("Faltan IA_LOCAL_CARPETA o IA_FOTOS_CLAVE");
  process.exit(1);
}

const LIMITE = 13 * 1024 * 1024;
const PIXELES = 1024 * 1024;
const falla = (status, mensaje) => Object.assign(new Error(mensaje), { status });
const huella = (t) => createHash("sha256").update(t).digest();
const autorizado = (cabecera = "") => timingSafeEqual(huella(cabecera), huella(`Bearer ${clave}`));

async function leer(req) {
  const partes = [];
  let total = 0;
  for await (const parte of req) {
    if ((total += parte.length) > LIMITE) throw falla(413, "La foto pesa demasiado");
    partes.push(parte);
  }
  return Buffer.concat(partes);
}

/** Conserva la proporción de la foto, con lados múltiplos de 16 como pide el modelo. */
async function medidas(archivo) {
  const { stdout } = await ejecutar("/usr/bin/sips", ["-g", "pixelWidth", "-g", "pixelHeight", archivo]);
  const [ancho, alto] = ["pixelWidth", "pixelHeight"].map((c) => Number(stdout.match(new RegExp(`${c}: (\\d+)`))?.[1]));
  if (!ancho || !alto) throw falla(400, "Esa foto no se puede abrir");
  const escala = Math.sqrt(PIXELES / (ancho * alto));
  return [ancho, alto].map((n) => String(Math.max(256, Math.round((n * escala) / 16) * 16)));
}

async function editar(foto, instruccion) {
  const temporal = await fs.mkdtemp(path.join(os.tmpdir(), "ia-fotos-"));
  try {
    const entrada = path.join(temporal, "entrada");
    const limpia = path.join(temporal, "limpia.png");
    const salida = path.join(temporal, "salida.png");
    const final = path.join(temporal, "final.jpg");
    await fs.writeFile(entrada, foto);
    const [ancho, alto] = await medidas(entrada);
    await ejecutar("/usr/bin/sips", ["-s", "format", "png", entrada, "--out", limpia]);
    // Un proceso por foto: al terminar devuelve toda la memoria al equipo.
    const { stdout, stderr } = await ejecutar(
      path.join(carpeta, "entorno/bin/mflux-generate-flux2-edit"),
      ["--model", path.join(carpeta, "modelo"), "--base-model", "flux2-klein-4b", "--image-paths", limpia,
        "--width", ancho, "--height", alto, "--steps", "4", "--seed", "42", "--low-ram",
        "--compute-precision", "float16", "--output", salida, `--prompt=${instruccion}`],
      { env: { ...process.env, HF_HOME: path.join(carpeta, "cache-hf"), HF_HUB_OFFLINE: "1" }, timeout: 10 * 60_000, maxBuffer: 16 * 1024 * 1024 },
    );
    // Con menos de 5% de batería termina sin error y sin foto.
    if (/battery below/i.test(stdout + stderr)) throw falla(503, "El equipo tiene muy poca batería. Conéctalo a la corriente y vuelve a intentarlo.");
    await ejecutar("/usr/bin/sips", ["-s", "format", "jpeg", "-s", "formatOptions", "92", salida, "--out", final]);
    return await fs.readFile(final);
  } finally {
    await fs.rm(temporal, { recursive: true, force: true });
  }
}

// De una en una: dos a la vez no caben en la memoria.
let cola = Promise.resolve();
const enFila = (tarea) => {
  const turno = cola.then(tarea);
  cola = turno.catch(() => {});
  return turno;
};

http.createServer(async (req, res) => {
  const responder = (status, datos) => res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(datos));
  try {
    if (!autorizado(req.headers.authorization)) throw falla(401, "Clave incorrecta");
    if (req.method !== "POST" || req.url !== "/v1/images/edits") throw falla(404, "No existe");
    const cuerpo = await leer(req);
    const datos = await new Response(cuerpo, { headers: { "Content-Type": req.headers["content-type"] ?? "" } })
      .formData().catch(() => { throw falla(400, "Pedido incorrecto"); });
    const foto = datos.get("image");
    const instruccion = datos.get("prompt");
    if (!foto || typeof foto === "string" || typeof instruccion !== "string" || !instruccion) throw falla(400, "Faltan image o prompt");
    const bytes = Buffer.from(await foto.arrayBuffer());
    const inicio = Date.now();
    const imagen = await enFila(() => {
      if (res.destroyed) throw falla(499, "El pedido se canceló");
      return editar(bytes, instruccion);
    });
    console.log(`Foto lista en ${Math.round((Date.now() - inicio) / 1000)} segundos`);
    responder(200, { created: Math.floor(Date.now() / 1000), data: [{ b64_json: imagen.toString("base64") }] });
  } catch (e) {
    if (!e.status) console.error("No se pudo mejorar la foto:", e.message?.slice(-1500));
    if (!res.destroyed) responder(e.status || 500, { error: { message: e.status ? e.message : "No se pudo mejorar la foto" } });
  }
}).listen(puerto, "127.0.0.1", () => console.log(`IA de fotos lista en http://127.0.0.1:${puerto}/v1/images/edits`));
