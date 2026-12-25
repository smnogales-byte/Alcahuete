import bcrypt from "bcryptjs";
import { randomBytes, randomUUID } from "crypto";
import { baseInicial, cerrarCliente, clienteDe } from "../config/database";
import { Negocio, panelDb, validarNombreDeBase } from "../config/panel";
import { aplicarEsquema } from "./esquema.service";
import { generarClave } from "./superAdmin.service";

const falla = (mensaje: string, status = 400) => Object.assign(new Error(mensaje), { status });
const texto = (valor: unknown, maximo = 80) => (typeof valor === "string" ? valor.trim().slice(0, maximo) : "");

/** Datos sugeridos para los productos según lo que vende el negocio. El dueño los cambia en cada producto. */
export const TIPOS: Record<string, string[]> = {
  ropa: ["Talla", "Color"],
  calzado: ["Talla", "Color"],
  perfumes: ["Marca", "Aroma", "Contenido"],
  otro: [],
};

const usos = new Map<string, number>();

const SELECCION = `SELECT id, codigo, nombre, vende, dueno, dueno_usuario AS "duenoUsuario", telefono,
  base_datos AS "baseDatos", activo, creado_en AS "creadoEn", ultimo_uso AS "ultimoUso" FROM negocios WHERE listo`;

function revisarCodigo(valor: unknown): string {
  const codigo = texto(valor, 30).toLowerCase();
  if (!/^[a-z0-9-]{2,30}$/.test(codigo)) throw falla("El código lleva de 2 a 30 letras o números, sin espacios ni tildes.");
  return codigo;
}

export const negocioService = {
  async porId(id: string): Promise<Negocio | null> {
    return (await panelDb().$queryRawUnsafe<Negocio[]>(`${SELECCION} AND id = $1`, id))[0] || null;
  },

  async porCodigo(codigo: string): Promise<Negocio | null> {
    return (await panelDb().$queryRawUnsafe<Negocio[]>(`${SELECCION} AND codigo = $1`, codigo.trim().toLowerCase()))[0] || null;
  },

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
    return { ...negocio, usuarios };
  },

  async crear(datos: Record<string, unknown>, quien: string) {
    const nombre = texto(datos.nombre);
    const dueno = texto(datos.dueno);
    const usuario = texto(datos.usuario, 40);
    const tipo = texto(datos.tipo) || "otro";
    if (!nombre) throw falla("Escribe el nombre del negocio.");
    const codigo = revisarCodigo(datos.codigo);
    if (!dueno) throw falla("Escribe el nombre del dueño.");
    if (!/^\S{3,40}$/.test(usuario)) throw falla("El usuario del dueño lleva al menos 3 caracteres, sin espacios.");
    if (!(tipo in TIPOS)) throw falla("Elige el tipo de negocio.");

    const id = randomUUID();
    const base = validarNombreDeBase(`${baseInicial()}_neg_${randomBytes(4).toString("hex")}`);
    // La fila reserva el código; el negocio no se ve hasta que su base está lista.
    const reservado = await panelDb().$executeRaw`
      INSERT INTO negocios (id, codigo, nombre, vende, dueno, dueno_usuario, telefono, base_datos, listo)
      VALUES (${id}, ${codigo}, ${nombre}, ${texto(datos.vende)}, ${dueno}, ${usuario}, ${texto(datos.telefono, 30)}, ${base}, false)
      ON CONFLICT DO NOTHING`;
    if (reservado === 0) throw falla("Ese código ya lo usa otro negocio.");

    const servidor = clienteDe(baseInicial());
    let baseCreada = false;
    try {
      await servidor.$executeRawUnsafe(`CREATE DATABASE "${base}"`);
      baseCreada = true;
      await aplicarEsquema(base);
      const clave = generarClave();
      const db = clienteDe(base);
      await db.user.create({
        data: { username: usuario, nombre: dueno, rol: "admin", password: await bcrypt.hash(clave, 10), debeCambiarClave: true },
      });
      await db.setting.create({ data: { key: "atributos_sugeridos", value: JSON.stringify(TIPOS[tipo]) } });
      await panelDb().$executeRaw`UPDATE negocios SET listo = true WHERE id = ${id}`;
      await this.anotar(quien, `Creó el negocio ${nombre}`, id);
      return { id, nombre, codigo, dueno, usuario, clave };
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
    const nombre = "nombre" in datos ? texto(datos.nombre) : actual.nombre;
    const dueno = "dueno" in datos ? texto(datos.dueno) : actual.dueno;
    const vende = "vende" in datos ? texto(datos.vende) : actual.vende;
    const telefono = "telefono" in datos ? texto(datos.telefono, 30) : actual.telefono;
    const codigo = "codigo" in datos ? revisarCodigo(datos.codigo) : actual.codigo;
    if (!nombre || !dueno) throw falla("El nombre del negocio y el del dueño son obligatorios.");
    const otro = await panelDb().$queryRaw<unknown[]>`SELECT 1 FROM negocios WHERE codigo = ${codigo} AND id <> ${id}`;
    if (otro.length > 0) throw falla("Ese código ya lo usa otro negocio.");
    await panelDb().$executeRaw`UPDATE negocios SET nombre = ${nombre}, dueno = ${dueno}, vende = ${vende},
      telefono = ${telefono}, codigo = ${codigo} WHERE id = ${id}`;
    await this.anotar(quien, `Cambió los datos de ${nombre}`, id);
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
