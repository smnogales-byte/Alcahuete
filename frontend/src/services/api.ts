// Capa de llamadas a la API del backend.
// Todas las rutas son relativas; Vite las proxya a http://localhost:4001.

const jsonHeaders = { "Content-Type": "application/json" };

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('sandav_token');
  if (token) {
    return { Authorization: `Bearer ${token}` };
  }
  return {};
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      ...jsonHeaders,
      ...getAuthHeaders(),
      ...options?.headers,
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(body || `Error ${res.status}`);
  }
  return res.json() as Promise<T>;
}

async function requestFormData<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...options?.headers,
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(body || `Error ${res.status}`);
  }
  return res.json() as Promise<T>;
}

async function requestFormUrlEncoded<T>(url: string, body: URLSearchParams): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      ...getAuthHeaders(),
    },
    body: body.toString(),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Error ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  // ── Auth ───────────────────────────────────────────────
  login: (username: string, password: string) =>
    request<{ token: string; user: any }>("/api/auth/login", {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ username, password }),
    }),

  verifyAuth: () => request<any>("/api/auth/verify"),

  // ── Usuarios (Admin) ──────────────────────────────────
  getUsers: () => request<any[]>("/api/users"),
  createUser: (payload: { username: string; password: string; nombre: string; rol: string }) =>
    request("/api/users", {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify(payload),
    }),
  updateUser: (id: string, data: Record<string, any>) =>
    request("/api/users", {
      method: "PATCH",
      headers: jsonHeaders,
      body: JSON.stringify({ id, ...data }),
    }),
  deleteUser: (id: string) =>
    request(`/api/users/${id}`, {
      method: "DELETE",
    }),
  getRoles: () => request<string[]>("/api/users/roles"),

  // ── Productos ──────────────────────────────────────────
  getProducts: () => request<any[]>("/api/products"),
  updateProduct: (id: string, data: Record<string, any>) =>
    request("/api/products", {
      method: "PATCH",
      headers: jsonHeaders,
      body: JSON.stringify({ id, ...data }),
    }),
  deleteProduct: (id: string) =>
    request(`/api/products/${id}`, { method: "DELETE" }) as Promise<void>,

  // ── Variantes ──────────────────────────────────────────
  updateVariant: (id: string, data: Record<string, any>) =>
    request("/api/variants", {
      method: "PATCH",
      headers: jsonHeaders,
      body: JSON.stringify({ id, ...data }),
    }),
  deleteVariant: (id: string) =>
    request(`/api/variants/${id}`, { method: "DELETE" }) as Promise<void>,

  // ── Clientes ───────────────────────────────────────────
  getClients: () => request<any[]>("/api/clients"),
  createClient: (payload: Record<string, any>) =>
    request("/api/clients", {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify(payload),
    }),
  getConsumidorFinal: () => request<any>("/api/clients/consumidor-final"),

  // ── Ventas ─────────────────────────────────────────────
  getSales: () => request<any[]>("/api/sales"),
  createSale: (payload: unknown) =>
    request("/api/sales", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  recordPayment: (formData: FormData) =>
    requestFormData("/api/sales/payments", { method: "POST", body: formData }),
  recordPaymentParams: (params: URLSearchParams) =>
    requestFormUrlEncoded("/api/sales/payments", params),

  // ── Bodegas ────────────────────────────────────────────
  getBodegas: () => request<any[]>("/api/bodegas"),
  getBodegasAll: () => request<any[]>("/api/bodegas/all"),
  getBodegaProducts: (bodegaId: string) =>
    request<any[]>(`/api/bodegas/${bodegaId}/products`),

  // ── Categorías ────────────────────────────────────────
  getCategories: () => request<any[]>("/api/categories"),
  getActiveCategories: () => request<any[]>("/api/categories/activas"),
  createCategory: (payload: { nombre: string }) =>
    request("/api/categories", {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify(payload),
    }),
  updateCategory: (id: string, data: Record<string, any>) =>
    request("/api/categories", {
      method: "PATCH",
      headers: jsonHeaders,
      body: JSON.stringify({ id, ...data }),
    }),
  deleteCategory: (id: string) =>
    request(`/api/categories/${id}`, { method: "DELETE" }) as Promise<void>,

  // ── Finanzas ───────────────────────────────────────────
  getFinances: () => request<any>("/api/finances"),
  createExpense: (payload: unknown) =>
    request("/api/finances", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  manageFinances: (action: string, payload: unknown) =>
    request("/api/finances/manage", {
      method: "POST",
      body: JSON.stringify({ action, payload }),
    }),

  // ── Cuentas Bancarias ──────────────────────────────────
  getBankAccounts: () => request<any[]>("/api/bank-accounts"),
  createBankAccount: (payload: Record<string, any>) =>
    request("/api/bank-accounts", {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify(payload),
    }),

  // ── Deudas ─────────────────────────────────────────────
  getDebts: () => request<any[]>("/api/debts"),
  getDebtPayments: (debtId: string) =>
    request<any[]>(`/api/debts/${debtId}/payments`),
  payDebt: (debtId: string, data: Record<string, any>) =>
    request(`/api/debts/${debtId}/pay`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify(data),
    }),
  cancelDebtPayment: (paymentId: string) =>
    request(`/api/debts/payments/${paymentId}/cancel`, { method: "POST" }) as Promise<void>,

  // ── Solicitudes / Aprobaciones ─────────────────────────
  getSolicitudes: () => request<any[]>("/api/solicitudes"),
  createSolicitud: (payload: unknown) =>
    request("/api/solicitudes", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateSolicitud: (id: string, estado: string) =>
    request("/api/solicitudes", {
      method: "PATCH",
      body: JSON.stringify({ id, estado }),
    }),

  // ── Auditoría ──────────────────────────────────────────
  getAuditLogs: () => request<any[]>("/api/audit"),
  createAuditLog: (payload: unknown) =>
    request("/api/audit", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // ── Settings ───────────────────────────────────────────
  getSettings: () => request<Record<string, string>>("/api/settings"),
  saveSettings: (payload: Array<{ key: string; value: string }>) =>
    request("/api/settings", {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify(payload),
    }),

  // ── Notificaciones ─────────────────────────────────────
  getNotifications: (bodegaId: string) =>
    request<any[]>(`/api/notifications/${bodegaId}`),
  getUnreadCount: (bodegaId: string) =>
    request<any>(`/api/notifications/${bodegaId}/unread`),
  markNotificationRead: (id: string) =>
    request("/api/notifications/mark-read", {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ id }),
    }),
  markAllNotificationsRead: (bodegaId: string) =>
    request("/api/notifications/mark-all-read", {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ bodegaId }),
    }),

  // ── Transferencias ─────────────────────────────────────
  transferirStock: (payload: unknown) =>
    request("/api/bodegas/transferir", {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify(payload),
    }),
  aceptarTransferencia: (payload: unknown) =>
    request("/api/bodegas/aceptar-transferencia", {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify(payload),
    }),
  rechazarTransferencia: (payload: unknown) =>
    request("/api/bodegas/rechazar-transferencia", {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify(payload),
    }),
};
