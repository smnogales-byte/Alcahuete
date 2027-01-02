/** Fotos tomadas con el celular: Bodega las sube y el administrador las mejora con IA y las aprueba. */
export type EstadoFoto = 'nueva' | 'en_cola' | 'mejorando' | 'lista' | 'fallo' | 'aprobada';
export interface FotoSubida {
  id: string; color: string; original: string; mejorada: string | null; estado: EstadoFoto; usada: 'original' | 'mejorada' | null;
}

export async function pedirFotos<T>(ruta = '', opciones: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api/fotos-producto${ruta}`, {
    ...opciones,
    headers: {
      Authorization: `Bearer ${localStorage.getItem('sandav_token')}`,
      ...(typeof opciones.body === 'string' ? { 'Content-Type': 'application/json' } : {}),
    },
  });
  const cuerpo = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(cuerpo.error || 'No se pudo completar. Vuelve a intentarlo.');
  return cuerpo;
}
