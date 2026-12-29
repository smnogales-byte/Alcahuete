import { Request, Response } from "express";
import { codigoFabricaService, normalizarCodigo } from "../services/codigoFabrica.service";

const responder = (tarea: (req: Request) => Promise<unknown>) => async (req: Request, res: Response) => {
  try {
    res.json(await tarea(req));
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
};
const quien = (req: Request) => (req as any).user.username as string;

export const codigosFabricaController = {
  /** Antes de crear varias variantes: que ningún código esté repetido entre ellas ni en uso. */
  revisar: responder(async (req) => {
    const codigos: string[] = Array.isArray(req.body.codigos) ? req.body.codigos.map(normalizarCodigo) : [];
    const repetido = codigos.find((c, i) => codigos.findIndex((x) => x.toLowerCase() === c.toLowerCase()) !== i);
    if (repetido) throw new Error(`El código ${repetido} está en más de una fila`);
    for (const codigo of codigos) await codigoFabricaService.exigirLibre(codigo);
    return { ok: true };
  }),
  agregar: responder((req) => codigoFabricaService.agregar(req.params.id, req.body.codigo, quien(req))),
  quitar: responder((req) => codigoFabricaService.quitar(req.params.id, String(req.body.codigo ?? ""), quien(req))),
};
