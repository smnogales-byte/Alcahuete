'use client';

import { Link } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { useNavItems } from '@/lib/useNavItems';

/** Barra de navegación inferior: solo en celulares. */
export default function BottomNav({ onMoreClick }: { onMoreClick: () => void }) {
  const items = useNavItems();
  const visible = items.filter((i) => i.primary);
  const hasMore = items.length > visible.length;
  const activeInMore = hasMore && items.some((i) => i.isActive && !i.primary);

  const itemClass = (active: boolean) =>
    `flex-1 min-w-0 flex flex-col items-center justify-center gap-1 text-[11px] border-t-2 -mt-px transition-colors ${
      active ? 'border-foreground text-foreground' : 'border-transparent text-zinc-500'
    }`;

  return (
    <nav
      aria-label="Navegación principal"
      className="md:hidden flex-shrink-0 h-[var(--bottom-nav-height)] pb-[env(safe-area-inset-bottom)] px-2 flex bg-white border-t border-zinc-200 relative z-30"
    >
      {visible.map((item) => (
        <Link key={item.path} to={item.path} aria-current={item.isActive ? 'page' : undefined} className={itemClass(item.isActive)}>
          <item.icon className="w-6 h-6" strokeWidth={1.75} />
          <span className="truncate max-w-full">{item.short || item.name}</span>
        </Link>
      ))}
      {hasMore && (
        <button type="button" onClick={onMoreClick} className={itemClass(activeInMore)}>
          <Menu className="w-6 h-6" strokeWidth={1.75} />
          <span>Más</span>
        </button>
      )}
    </nav>
  );
}
