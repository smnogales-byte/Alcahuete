import { fotosService } from "../services/fotos.service";
import { responder } from "./publicaciones.controller";

export const fotosController = {
  list: responder(() => fotosService.list()),
  automatico: responder((req) => fotosService.automatico(req.body?.activo === true, (req as any).user)),
  mejorar: responder((req) => fotosService.mejorar(req.body?.ids)),
  aprobar: responder((req) => fotosService.aprobar(req.body?.elecciones, (req as any).user)),
  deProducto: responder((req) => fotosService.deProducto(req.params.productId)),
  subir: responder((req) => fotosService.subir(req.params.productId, String(req.body?.color ?? ""), req.file?.buffer, (req as any).user)),
  quitar: responder((req) => fotosService.quitar(req.params.id)),
};
