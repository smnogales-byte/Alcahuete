'use client';

import { X } from "lucide-react";
import { Link } from "react-router-dom";
import { useRole } from "@/context/RoleContext";
import { useNavItems } from "@/lib/useNavItems";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { role, user, userBodegas } = useRole();
  const items = useNavItems();

  return (
    <aside
      className={`
        fixed left-0 top-0 h-full w-72 lg:w-60 bg-white border-r border-zinc-200 text-zinc-700 z-50 flex flex-col
        transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0
      `}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 p-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-500 transition-colors lg:hidden"
        aria-label="Cerrar menú"
      >
        <X className="w-4 h-4" />
      </button>

      <div className="flex-1 min-h-0 overflow-y-auto px-3 py-5 pt-16 lg:pt-5">
        <div className="mb-6 px-4">
          <h1 className="text-xl font-semibold text-zinc-900">Alcahuete</h1>
          {user?.negocio && <p className="text-sm text-zinc-500 truncate">{user.negocio.nombre}</p>}
        </div>

        {role === 'bodega' && userBodegas.length > 0 && (
          <div className="mb-4 px-1">
            <p className="text-sm text-zinc-500 px-3">Mis Bodegas</p>
          </div>
        )}

        <nav className="space-y-1">
          {items.map((item) => {
            const { isActive } = item;

            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={`flex items-center gap-3 px-4 h-11 rounded-full transition-colors ${
                  isActive ? "bg-zinc-100 text-zinc-900 font-semibold" : "text-zinc-600 hover:bg-zinc-50"
                }`}
              >
                <item.icon className="w-5 h-5 flex-shrink-0" />
                <span className="text-sm truncate">{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

    </aside>
  );
}
