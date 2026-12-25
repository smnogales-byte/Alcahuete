import { execFile } from "child_process";
import path from "path";
import { promisify } from "util";
import { urlDeBase } from "../config/database";

const ejecutar = promisify(execFile);
const RAIZ = path.resolve(__dirname, "../..");
const ESQUEMA = path.join(RAIZ, "prisma/schema.prisma");
const PRISMA = require.resolve("prisma/build/index.js");

function correrPrisma(args: string[], baseDatos: string) {
  return ejecutar(process.execPath, [PRISMA, ...args], {
    cwd: RAIZ,
    env: { ...process.env, DATABASE_URL: urlDeBase(baseDatos) },
  });
}

/** SQL que falta para poner la base al día. Vacío si ya lo está. */
async function pendiente(baseDatos: string): Promise<string> {
  const { stdout } = await correrPrisma(
    ["migrate", "diff", "--from-url", urlDeBase(baseDatos), "--to-schema-datamodel", ESQUEMA, "--script"],
    baseDatos
  );
  return stdout.includes("This is an empty migration") ? "" : stdout;
}

/** Pone en la base las tablas del programa. Se detiene si algún cambio borraría tablas, columnas o datos. */
export async function aplicarEsquema(baseDatos: string) {
  if (/\bDROP (TABLE|COLUMN)\b/i.test(await pendiente(baseDatos))) {
    throw new Error(`La base ${baseDatos} tiene tablas o columnas que este programa no conoce. No se cambió nada.`);
  }
  await correrPrisma(["db", "push", "--skip-generate", "--schema", ESQUEMA], baseDatos);
}

export const necesitaCambios = async (baseDatos: string) => (await pendiente(baseDatos)) !== "";
