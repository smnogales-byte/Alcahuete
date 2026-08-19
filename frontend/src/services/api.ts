// Capa de llamadas a la API del backend.
// Todas las rutas son relativas; Vite las proxya a http://localhost:4001.
// Los componentes pueden usar estos helpers o fetch() directo.

const jsonHeaders = { "Content-Type": "application/json" };

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  if (!res.ok) {
    const body = await res.text();
    throw new Error(body || `Error ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  // ── Productos ──────────────────────────────────────────
  getProducts: () => request<any[]>("/api/products"),

  // ── Clientes ───────────────────────────────────────────
  getClients: () => request<any[]>("/api/clients"),

  // ── Ventas ─────────────────────────────────────────────
  getSales: () => request<any[]>("/api/sales"),
  createSale: (payload: unknown) =>
    request("/api/sales", {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify(payload),
    }),

  // ── Finanzas ───────────────────────────────────────────
  getFinances: () => request<any>("/api/finances"),
  createExpense: (payload: unknown) =>
    request("/api/finances", {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify(payload),
    }),
  manageFinances: (action: string, payload: unknown) =>
    request("/api/finances/manage", {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ action, payload }),
    }),

  // ── Solicitudes / Aprobaciones ─────────────────────────
  getSolicitudes: () => request<any[]>("/api/solicitudes"),
  createSolicitud: (payload: unknown) =>
    request("/api/solicitudes", {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify(payload),
    }),
  updateSolicitud: (id: string, estado: string) =>
    request("/api/solicitudes", {
      method: "PATCH",
      headers: jsonHeaders,
      body: JSON.stringify({ id, estado }),
    }),

  // ── Auditoría ──────────────────────────────────────────
  getAuditLogs: () => request<any[]>("/api/audit"),
  createAuditLog: (payload: unknown) =>
    request("/api/audit", {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify(payload),
    }),
};
