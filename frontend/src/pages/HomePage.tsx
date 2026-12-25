import { Suspense } from "react";
import { useRole } from "@/context/RoleContext";
import DashboardLayout from "@/components/DashboardLayout";
import AdminDashboard from "@/components/AdminDashboard";
import BodegaDashboard from "@/components/BodegaDashboard";
import VentasDashboard from "@/components/VentasDashboard";
import ContabilidadDashboard from "@/components/ContabilidadDashboard";
import LoginScreen from "@/components/LoginScreen";
import CrearClave from "@/components/CrearClave";

export default function HomePage() {
  const { role, user, isAuthenticated, logout, renovarSesion } = useRole();

  if (!isAuthenticated) return <LoginScreen />;

  const guardarClave = async (clave: string) => {
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("sandav_token")}` },
        body: JSON.stringify({ newPassword: clave }),
      });
      const datos = await res.json().catch(() => ({}));
      if (!res.ok) return datos.error || "No se pudo guardar la contraseña";
      renovarSesion(datos.token);
      return null;
    } catch {
      return "Error de conexión con el servidor";
    }
  };
  if (user?.debeCambiarClave) return <CrearClave onGuardar={guardarClave} onSalir={logout} />;

  const renderDashboard = () => {
    switch (role) {
      case "admin":
        return <AdminDashboard />;
      case "bodega":
        return <BodegaDashboard />;
      case "contabilidad":
        return <ContabilidadDashboard />;
      case "ventas":
        return <VentasDashboard />;
      default:
        return <AdminDashboard />;
    }
  };

  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary" />
        </div>
      }
    >
      <DashboardLayout>{renderDashboard()}</DashboardLayout>
    </Suspense>
  );
}
