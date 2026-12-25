export const TOKEN_PANEL = 'alcahuete_panel_token';
export const SESION_TERMINADA = 'sesion-terminada';

/** Avisa a la aplicación cuando el servidor cierra la sesión: negocio suspendido, clave cambiada o usuario desactivado. */
export function vigilarSesion() {
  const original = window.fetch.bind(window);
  window.fetch = async (entrada, opciones) => {
    // Solo cuenta si la petición usó la sesión vigente: una respuesta tardía de la anterior no debe cerrar la nueva.
    const token = new Headers(opciones?.headers).get('Authorization')?.replace('Bearer ', '');
    const res = await original(entrada, opciones);
    const url = typeof entrada === 'string' ? entrada : entrada instanceof URL ? entrada.pathname : entrada.url;
    const esDelNegocio = url.startsWith('/api/') && !url.startsWith('/api/panel') && url !== '/api/auth/login';
    if (res.status === 401 && esDelNegocio && token && token === localStorage.getItem('sandav_token')) {
      const { error } = await res.clone().json().catch(() => ({ error: '' }));
      window.dispatchEvent(new CustomEvent(SESION_TERMINADA, { detail: error || 'Vuelve a iniciar sesión.' }));
    }
    return res;
  };
}

/** Los comprobantes piden sesión, así que se descargan con ella y se abren en otra pestaña. */
export async function abrirComprobante(url: string) {
  const pestana = window.open('', '_blank');
  try {
    const archivo = url.split('/').pop() || '';
    const res = await fetch(`/api/comprobantes/${encodeURIComponent(archivo)}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('sandav_token')}` },
    });
    if (!res.ok) throw new Error();
    const direccion = URL.createObjectURL(await res.blob());
    if (pestana) pestana.location.href = direccion;
    setTimeout(() => URL.revokeObjectURL(direccion), 60_000);
  } catch {
    pestana?.close();
    alert('No se pudo abrir el comprobante.');
  }
}
