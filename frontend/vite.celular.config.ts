// Misma aplicación por https, para el celular: los navegadores solo dan video de la cámara en direcciones https.
// El certificado se crea en este equipo, así que el celular muestra un aviso la primera vez.
import { execFileSync } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import { mergeConfig } from "vite";
import base from "./vite.config";

const carpeta = path.resolve(__dirname, ".certificado");
const clave = path.join(carpeta, "clave.pem");
const certificado = path.join(carpeta, "certificado.pem");
const lista = path.join(carpeta, "direcciones.txt");

const ips = Object.values(os.networkInterfaces()).flat()
  .filter((r) => r && r.family === "IPv4" && !r.internal).map((r) => `IP:${r!.address}`);
const nombre = os.hostname().replace(/\.local$/, "");
const direcciones = ["DNS:localhost", `DNS:${nombre}.local`, "IP:127.0.0.1", ...ips].join(",");

// Se renueva si cambió la dirección del equipo o si está por cumplir un año.
const vigente = fs.existsSync(lista) && fs.readFileSync(lista, "utf8") === direcciones
  && Date.now() - fs.statSync(lista).mtimeMs < 360 * 86_400_000;
if (!vigente) {
  fs.mkdirSync(carpeta, { recursive: true, mode: 0o700 });
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "397", "-keyout", clave, "-out", certificado,
    "-subj", "/CN=Alcahuete", "-addext", `subjectAltName=${direcciones}`], { stdio: "ignore" });
  fs.chmodSync(clave, 0o600);
  fs.writeFileSync(lista, direcciones);
}

// El QR del comprobante va por la dirección sin certificado: al cliente no le sale el aviso.
process.env.VITE_PUERTO_COMPROBANTES = "5174";

export default mergeConfig(base, {
  cacheDir: "node_modules/.vite-celular",
  server: {
    port: Number(process.env.PORT) || 5175,
    allowedHosts: [".local"],
    https: { key: fs.readFileSync(clave), cert: fs.readFileSync(certificado) },
  },
});
