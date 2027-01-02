import type { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomBytes, randomUUID } from "crypto";
import { baseInicial, cerrarCliente, clienteDe } from "../config/database";
import { Negocio, panelDb, validarNombreDeBase } from "../config/panel";
import { directorioService, normalizar } from "./directorio.service";
import { aplicarEsquema } from "./esquema.service";

const falla = (mensaje: string, status = 400) => Object.assign(new Error(mensaje), { status });
const texto = (valor: unknown, maximo = 80) => (typeof valor === "string" ? valor.trim().slice(0, maximo) : "");

/** Datos sugeridos para los productos según lo que vende el negocio. El dueño los cambia en cada producto. */
export const TIPOS: Record<string, string[]> = {
  ropa: ["Talla", "Color"],
  calzado: ["Talla", "Color"],
  perfumes: ["Marca", "Aroma", "Contenido"],
  otro: [],
};

const OCUPADO = "Ese nombre ya lo usa otro negocio u otro usuario. Escribe uno distinto.";

function exigirNombre(nombre: string) {
  if (normalizar(nombre).length < 3) throw falla("El nombre del negocio lleva al menos 3 letras.");
}

const LIMITE_MAXIMO = 1000;
const FOTOS_MAXIMO = 100_000;

const exigirLimite = (limite: unknown, maximo: number) => {
  if (!Number.isInteger(limite) || (limite as number) < 0 || (limite as number) > maximo) {
    throw falla(`Escribe un número entero de 0 a ${maximo}.`);
  }
  return limite as number;
};

const usos = new Map<string, number>();

const SELECCION = `SELECT id, nombre, vende, dueno, dueno_usuario AS "duenoUsuario", telefono,
  base_datos AS "baseDatos", activo, creado_en AS "creadoEn", ultimo_uso AS "ultimoUso",
  limite_sandav AS "limiteSandav", limite_fotos_ia AS "limiteFotosIa" FROM negocios WHERE listo`;

/** Las que fallaron no gastan de las autorizadas. */
export const ACCION_MEJORA = "Mejoró una foto con IA";
export const fotosMejoradas = (db: Pick<PrismaClient, "auditLog">) =>
  db.auditLog.count({ where: { tipo: "mejora_ia", accion: ACCION_MEJORA } });

export const negocioService = {
  async porId(id: string): Promise<Negocio | null> {
    return (await panelDb().$queryRawUnsafe<Negocio[]>(`${SELECCION} AND id = $1`, id))[0] || null;
  },

  activos: () => panelDb().$queryRawUnsafe<Negocio[]>(`${SELECCION} AND activo`),

  async exigir(id: string): Promise<Negocio> {
    const negocio = await this.porId(id);
    if (!negocio) throw falla("Negocio no encontrado", 404);
    return negocio;
  },

  anotarUso(id: string) {
    if (Date.now() - (usos.get(id) || 0) < 5 * 60_000) return;
    usos.set(id, Date.now());
    panelDb().$executeRaw`UPDATE negocios SET ultimo_uso = now() WHERE id = ${id}`.catch(() => {});
  },

  async anotar(quien: string, detalle: string, negocioId?: string) {
    await panelDb().$executeRaw`INSERT INTO actividad (quien, detalle, negocio_id) VALUES (${quien}, ${detalle}, ${negocioId || null})`;
  },

  actividad() {
    return panelDb().$queryRaw`SELECT id::text, quien, detalle, fecha FROM actividad ORDER BY actividad.id DESC LIMIT 200`;
  },

  /** Lo que ve el panel: nunca ventas, clientes ni dinero, ni el nombre interno de la base. */
  async listar() {
    const negocios = await panelDb().$queryRawUnsafe<Negocio[]>(`${SELECCION} ORDER BY creado_en`);
    return Promise.all(
      negocios.map(async ({ baseDatos, ...n }) => ({
        ...n,
        usuarios: await clienteDe(baseDatos).user.count().catch(() => null),
      }))
    );
  },

  async detalle(id: string) {
    const { baseDatos, ...negocio } = await this.exigir(id);
    const usuarios = await clienteDe(baseDatos).user.findMany({
      select: { id: true, username: true, nombre: true, rol: true, activo: true },
      orderBy: { createdAt: "asc" },
    });
    const enSandav = await clienteDe(baseDatos).publicacionSandav.count({ where: { elegido: true } }).catch(() => 0);
    const fotosIaUsadas = await fotosMejoradas(clienteDe(baseDatos)).catch(() => 0);
    return { ...negocio, usuarios, enSandav, fotosIaUsadas };
  },

  /** Si baja del número que ya tiene enviados, no se quita ninguno: solo no puede elegir más. */
  async cambiarLimiteSandav(id: string, limite: unknown, quien: string) {
    const negocio = await this.exigir(id);
    await panelDb().$executeRaw`UPDATE negocios SET limite_sandav = ${exigirLimite(limite, LIMITE_MAXIMO)}::int WHERE id = ${id}`;
    await this.anotar(quien, `Cambió de ${negocio.limiteSandav} a ${limite} los productos que ${negocio.nombre} puede publicar en Sandav`, id);
  },

  /** Es el total autorizado, no lo que queda: lo que ya usó sigue contando. */
  async autorizarFotosIa(id: string, limite: unknown, quien: string) {
    const negocio = await this.exigir(id);
    await panelDb().$executeRaw`UPDATE negocios SET limite_fotos_ia = ${exigirLimite(limite, FOTOS_MAXIMO)}::int WHERE id = ${id}`;
    await this.anotar(quien, `Cambió de ${negocio.limiteFotosIa} a ${limite} las fotos que ${negocio.nombre} puede mejorar con IA`, id);
  },

  async crear(datos: Record<string, unknown>, quien: string) {
    const nombre = texto(datos.nombre, 60).replace(/\s+/g, " ");
    const dueno = texto(datos.dueno);
    const tipo = texto(datos.tipo) || "otro";
    const { clave } = datos;
    exigirNombre(nombre);
    if (typeof clave !== "string" || clave.length < 8) throw falla("La contraseña lleva al menos 8 caracteres.");
    if (!(tipo in TIPOS)) throw falla("Elige el tipo de negocio.");

    const id = randomUUID();
    const base = validarNombreDeBase(`${baseInicial()}_neg_${randomBytes(4).toString("hex")}`);
    // El negocio no se ve hasta que su base está lista.
    await panelDb().$executeRaw`
      INSERT INTO negocios (id, nombre, vende, dueno, dueno_usuario, telefono, base_datos, listo)
      VALUES (${id}, ${nombre}, ${texto(datos.vende)}, ${dueno}, ${nombre}, ${texto(datos.telefono, 30)}, ${base}, false)`;
    if (!(await directorioService.reservar(nombre, id))) {
      await panelDb().$executeRaw`DELETE FROM negocios WHERE id = ${id} AND NOT listo`;
      throw falla(OCUPADO);
    }

    const servidor = clienteDe(baseInicial());
    let baseCreada = false;
    try {
      await servidor.$executeRawUnsafe(`CREATE DATABASE "${base}"`);
      baseCreada = true;
      await aplicarEsquema(base);
      const db = clienteDe(base);
      await db.user.create({
        data: { username: nombre, nombre: dueno || nombre, rol: "admin", password: await bcrypt.hash(clave, 10), debeCambiarClave: true },
      });
      await db.setting.create({ data: { key: "atributos_sugeridos", value: JSON.stringify(TIPOS[tipo]) } });
      await panelDb().$executeRaw`UPDATE negocios SET listo = true WHERE id = ${id}`;
      await this.anotar(quien, `Creó el negocio ${nombre}`, id);
      return { id, nombre, usuario: nombre };
    } catch (e) {
      console.error("Error creando negocio:", e);
      // Deshace solo lo que empezó aquí: la base recién creada no tiene datos de nadie.
      await cerrarCliente(base).catch(() => {});
      if (baseCreada) await servidor.$executeRawUnsafe(`DROP DATABASE IF EXISTS "${base}" WITH (FORCE)`).catch(() => {});
      await panelDb().$executeRaw`DELETE FROM negocios WHERE id = ${id} AND NOT listo`.catch(() => {});
      throw falla("No se pudo crear el negocio. No quedó nada a medias; vuelve a intentarlo.", 500);
    }
  },

  async editar(id: string, datos: Record<string, unknown>, quien: string) {
    const actual = await this.exigir(id);
    const nombre = "nombre" in datos ? texto(datos.nombre, 60).replace(/\s+/g, " ") : actual.nombre;
    const dueno = "dueno" in datos ? texto(datos.dueno) : actual.dueno;
    const vende = "vende" in datos ? texto(datos.vende) : actual.vende;
    const telefono = "telefono" in datos ? texto(datos.telefono, 30) : actual.telefono;
    exigirNombre(nombre);
    // El administrador entra con el nombre del negocio: si cambia uno, cambia el otro.
    if (nombre !== actual.nombre && normalizar(actual.duenoUsuario) === normalizar(actual.nombre)) {
      await this.usarNombreComoUsuario(actual, nombre);
    }
    await panelDb().$executeRaw`UPDATE negocios SET nombre = ${nombre}, dueno = ${dueno}, vende = ${vende},
      telefono = ${telefono} WHERE id = ${id}`;
    await this.anotar(quien, `Cambió los datos de ${nombre}`, id);
  },

  /** El administrador del negocio pasa a entrar con este nombre. Su contraseña y sus datos no cambian. */
  async usarNombreComoUsuario(negocio: Negocio, nombre: string) {
    const anterior = negocio.duenoUsuario;
    const mismo = normalizar(anterior) === normalizar(nombre);
    if (!mismo && !(await directorioService.reservar(nombre, negocio.id))) throw falla(OCUPADO);
    try {
      await clienteDe(negocio.baseDatos).user.update({ where: { username: anterior }, data: { username: nombre } });
    } catch (e) {
      if (!mismo) await directorioService.liberar(nombre, negocio.id);
      throw e;
    }
    await panelDb().$executeRaw`UPDATE negocios SET dueno_usuario = ${nombre} WHERE id = ${negocio.id}`;
    if (!mismo) await directorioService.liberar(anterior, negocio.id);
  },

  async cambiarEstado(id: string, activo: boolean, quien: string) {
    const negocio = await this.exigir(id);
    await panelDb().$executeRaw`UPDATE negocios SET activo = ${activo} WHERE id = ${id}`;
    await this.anotar(quien, `${activo ? "Activó" : "Suspendió"} ${negocio.nombre}`, id);
  },

  async cambiarClave(id: string, userId: string, clave: unknown, quien: string) {
    const negocio = await this.exigir(id);
    if (typeof clave !== "string" || clave.length < 8) throw falla("La contraseña lleva al menos 8 caracteres.");
    const db = clienteDe(negocio.baseDatos);
    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user) throw falla("Usuario no encontrado", 404);
    await db.$transaction([
      db.user.update({
        where: { id: userId },
        data: { password: await bcrypt.hash(clave, 10), debeCambiarClave: true, sesionVersion: { increment: 1 } },
      }),
      // Queda en la auditoría del negocio y sale como aviso al dueño.
      db.auditLog.create({
        data: {
          usuario: "Super administrador",
          accion: "Cambio de contraseña",
          entidad: `Usuario ${user.username}`,
          detalles: `El super administrador cambió la contraseña de ${user.nombre} (${user.username})`,
          tipo: "clave_panel",
        },
      }),
    ]);
    await this.anotar(quien, `Cambió la contraseña de ${user.nombre}, ${negocio.nombre}`, id);
  },
};
