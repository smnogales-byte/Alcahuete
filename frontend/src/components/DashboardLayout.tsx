'use client';

import { useState } from "react";
import Sidebar from "@/components/Sidebar";
import TopBar from "@/components/TopBar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden transition-all duration-300">
      {/* Overlay oscuro para móvil cuando sidebar está abierto */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main className="flex-1 flex flex-col min-w-0 transition-all duration-300 lg:ml-64 bg-background">
        <TopBar onMenuToggle={() => setSidebarOpen((prev) => !prev)} />
        <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 transition-all duration-500">
          {children}
        </div>
      </main>
    </div>
  );
}

