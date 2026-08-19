import { Suspense } from "react";
import { useRole } from "@/context/RoleContext";
import DashboardLayout from "@/components/DashboardLayout";
import AdminDashboard from "@/components/AdminDashboard";
import BodegaDashboard from "@/components/BodegaDashboard";
import VentasDashboard from "@/components/VentasDashboard";
import ContabilidadDashboard from "@/components/ContabilidadDashboard";
import LoginScreen from "@/components/LoginScreen";

export default function HomePage() {
  const { role, isAuthenticated } = useRole();

  if (!isAuthenticated) return <LoginScreen />;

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
