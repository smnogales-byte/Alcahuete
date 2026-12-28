'use client';

import { useState } from "react";
import Sidebar from "@/components/Sidebar";
import TopBar from "@/components/TopBar";
import BottomNav from "@/components/BottomNav";
import { useRole } from "@/context/RoleContext";
import { useNombresDeColumna } from "@/lib/useNombresDeColumna";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { role, soloVer } = useRole();
  const simple = role !== 'ventas'; // Ventas ya trae sus propias pantallas simples
  const contenido = useNombresDeColumna<HTMLDivElement>(simple);

  return (
    <div className="flex h-dvh overflow-hidden transition-all duration-300">
      {/* Overlay oscuro para móvil cuando sidebar está abierto */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main className="flex-1 flex flex-col min-w-0 transition-all duration-300 lg:ml-60 bg-white">
        <TopBar onMenuToggle={() => setSidebarOpen((prev) => !prev)} />
        <div ref={contenido} className={`flex-1 overflow-y-auto p-4 md:p-6 lg:px-8 lg:pt-2 lg:pb-8 ${simple ? 'estilo-simple' : ''}`}>
          {soloVer && role !== 'admin' && (
            <p role="status" className="mb-4 px-4 py-3 rounded-xl bg-zinc-100 text-sm text-zinc-600">Solo lectura. Los cambios los hace el usuario encargado de esta área.{role === 'bodega' && ' Tú decides qué productos se publican en Sandav.'}</p>
          )}
          {children}
        </div>
        <BottomNav onMoreClick={() => setSidebarOpen(true)} />
      </main>
    </div>
  );
}

