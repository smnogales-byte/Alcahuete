// Entidades de datos del negocio (historias de usuario).
// Las entidades y relaciones físicas viven en prisma/schema.prisma;
// aquí se re-exportan los tipos generados por Prisma como modelo de dominio.

export type {
  Product,
  Variant,
  Client,
  Sale,
  SaleItem,
  SalePayment,
  CreditNote,
  Solicitud,
  AuditLog,
  Budget,
  Expense,
  BankAccount,
  BankMovement,
  Debt,
  AccountsPayable,
  Setting,
} from "@prisma/client";

export type { Prisma } from "@prisma/client";
