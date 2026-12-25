import bcrypt from "bcryptjs";
import { randomBytes, randomUUID } from "crypto";
import fs from "fs";
import path from "path";
import { panelDb } from "../config/panel";

export interface SuperAdmin {
  id: string;
  username: string;
  nombre: string;
  password: string;
  debeCambiarClave: boolean;
  sesionVersion: number;
}

const ARCHIVO_CLAVE = path.resolve(__dirname, "../../clave-inicial-super-administrador.txt");

export const generarClave = () => randomBytes(9).toString("base64url");

function guardarClaveTemporal(): string {
  const clave = generarClave();
  fs.rmSync(ARCHIVO_CLAVE, { force: true });
  fs.writeFileSync(
    ARCHIVO_CLAVE,
    `Panel de super administrador\n\nUsuario: superadmin\nContraseña temporal: ${clave}\n\nAl entrar tendrás que crear la tuya, y este archivo se borrará solo.\n`,
    { mode: 0o600 }
  );
  return clave;
}

export const superAdminService = {
  async porId(id: string): Promise<SuperAdmin | null> {
    const filas = await panelDb().$queryRaw<SuperAdmin[]>`SELECT id, username, nombre, password,
      debe_cambiar_clave AS "debeCambiarClave", sesion_version AS "sesionVersion" FROM super_admins WHERE id = ${id}`;
    return filas[0] || null;
  },

  async porUsuario(username: string): Promise<SuperAdmin | null> {
    const filas = await panelDb().$queryRaw<{ id: string }[]>`SELECT id FROM super_admins WHERE lower(username) = ${username.trim().toLowerCase()}`;
    return filas[0] ? this.porId(filas[0].id) : null;
  },

  async cambiarClave(id: string, nueva: string) {
    await panelDb().$executeRaw`UPDATE super_admins SET password = ${await bcrypt.hash(nueva, 10)},
      debe_cambiar_clave = false, sesion_version = sesion_version + 1 WHERE id = ${id}`;
    fs.rmSync(ARCHIVO_CLAVE, { force: true });
  },

  /** Para quien olvidó su clave: pide acceso a este computador, no se puede hacer desde la web. */
  async recuperar() {
    const clave = guardarClaveTemporal();
    await panelDb().$executeRaw`UPDATE super_admins SET password = ${await bcrypt.hash(clave, 10)},
      debe_cambiar_clave = true, sesion_version = sesion_version + 1 WHERE username = 'superadmin'`;
    console.log(`Clave temporal nueva en ${ARCHIVO_CLAVE}`);
  },

  /** La primera vez crea la cuenta con una clave al azar, guardada solo en este computador. */
  async crearInicial() {
    const hay = await panelDb().$queryRaw<unknown[]>`SELECT 1 FROM super_admins LIMIT 1`;
    if (hay.length > 0) return;
    const clave = guardarClaveTemporal();
    await panelDb().$executeRaw`INSERT INTO super_admins (id, username, nombre, password)
      VALUES (${randomUUID()}, 'superadmin', 'Super administrador', ${await bcrypt.hash(clave, 10)})`;
    console.log(`Cuenta de super administrador creada. Su clave temporal está en ${ARCHIVO_CLAVE}`);
  },
};
