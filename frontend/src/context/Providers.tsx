import { RoleProvider } from "./RoleContext";
import { AuditProvider } from "./AuditContext";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <RoleProvider>
      <AuditProvider>{children}</AuditProvider>
    </RoleProvider>
  );
}
