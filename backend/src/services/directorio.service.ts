import { clienteDe } from "../config/database";
import { panelDb } from "../config/panel";

/**
 * Todos entran por la misma pantalla, así que un usuario no se repite en ningún negocio.
 * Mayúsculas, tildes y espacios no cuentan: "Medias Andinas" y "mediasandinas" son el mismo.
 */
export const normalizar = (usuario: string) =>
  usuario.normalize("NFD").replace(/[\u0300-\u036f\s]/g, "").toLowerCase();

export const directorioService = {
  async negocioDe(usuario: string): Promise<string | null> {
    const filas = await panelDb().$queryRaw<{ id: string }[]>`
      SELECT negocio_id AS id FROM usuarios WHERE usuario = ${normalizar(usuario)}`;
    return filas[0]?.id || null;
  },

  /** Aparta el usuario para el negocio. Devuelve false si ya está ocupado en la plataforma. */
  async reservar(usuario: string, negocioId: string): Promise<boolean> {
    const nombre = normalizar(usuario);
    return (await panelDb().$executeRaw`INSERT INTO usuarios (usuario, negocio_id)
      SELECT ${nombre}, ${negocioId} WHERE NOT EXISTS (SELECT 1 FROM super_admins WHERE lower(username) = ${nombre})
      ON CONFLICT DO NOTHING`) > 0;
  },

  async liberar(usuario: string, negocioId: string) {
    await panelDb().$executeRaw`DELETE FROM usuarios WHERE usuario = ${normalizar(usuario)} AND negocio_id = ${negocioId}`;
  },

  /** Al arrancar, anota los usuarios que ya existían en cada negocio. */
  async sincronizar() {
    const negocios = await panelDb().$queryRaw<{ id: string; nombre: string; base: string }[]>`
      SELECT id, nombre, base_datos AS base FROM negocios WHERE listo ORDER BY creado_en`;
    for (const { id, nombre, base } of negocios) {
      for (const { username } of await clienteDe(base).user.findMany({ select: { username: true } })) {
        if ((await this.reservar(username, id)) || (await this.negocioDe(username)) === id) continue;
        console.warn(`El usuario ${username} de ${nombre} ya existe en la plataforma y no puede entrar: hay que darle otro nombre.`);
      }
    }
  },
};
