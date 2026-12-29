'use client';

import React, { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Camera, Check, ChevronDown, ChevronRight, Image as ImageIcon, Loader2, Minus, Plus, Search, Trash2 } from 'lucide-react';
import { Client, Product, Variant } from '@/lib/types';
import { abrirComprobante } from '@/lib/sesion';
import { detalleDeVariante, varianteCoincide } from '@/lib/variantes';

type PaymentMethod = 'cash' | 'transfer' | 'credit';
interface ClientTypeOption { id: string; label: string; discount: number }
interface Totals { subtotal: number; discountAmount: number; ivaAmount: number; total: number; discountPct: number }

export interface VentasMovilProps {
  tab: string;
  /** El administrador mira sin cambiar nada */
  soloVer: boolean;
  products: Product[];
  clients: Client[];
  sales: any[];
  bodegas: { id: string; nombre: string }[];
  search: string;
  setSearch: (v: string) => void;
  /** Lector de código de barras en computadora: agrega o avisa si no existe */
  onSkuEnter: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  findBySku: (sku: string) => { product: Product; variant: Variant } | null;
  stockOf: (v: Variant) => number;
  imagesOf: (v: Variant) => string[];
  addToCart: (p: Product, v: Variant, qty: number, keepSearch: boolean) => boolean;
  cart: any[];
  changeQty: (variantId: string, delta: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
  clientTypes: ClientTypeOption[];
  clientType: string;
  pickClientType: (id: string) => void;
  client: Client | null;
  pickClient: (c: Client) => void;
  totals: Totals;
  ivaRate: number;
  setIvaRate: (r: number) => void;
  paymentMethod: PaymentMethod;
  setPaymentMethod: (m: PaymentMethod) => void;
  canUseCredit: boolean;
  checkout: () => Promise<boolean>;
  openCamera: () => void;
  openNewClient: () => void;
  openPayment: (sale: any, pending: number) => void;
  openCreditNote: (sale: any) => void;
  /** Muestra el QR para que el cliente abra su comprobante */
  openComprobante: (sale: any) => void;
  /** Formularios compartidos con la versión de computadora; null si están cerrados */
  cameraPanel: ReactNode;
  newClientPanel: ReactNode;
  paymentPanel: ReactNode;
  creditNotePanel: ReactNode;
}

export const PAGE_SIZE = 30;
export const money = (n: number) => `$${n.toFixed(2)}`;
export const PAYMENT_LABELS: Record<string, string> = { cash: 'Efectivo', transfer: 'Transferencia', credit: 'Crédito' };

export const primaryButton =
  'w-full rounded-full bg-foreground text-white font-semibold flex items-center justify-center gap-2 disabled:bg-zinc-100 disabled:text-zinc-400 transition-colors';

/* ── Piezas ─────────────────────────────────────────────────────── */

export function Pill({ active, disabled, onClick, children }: { active?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={!!active}
      className={`h-10 px-4 rounded-full border text-sm whitespace-nowrap flex-shrink-0 transition-colors disabled:opacity-40 ${
        active ? 'border-foreground text-foreground font-semibold' : 'border-zinc-300 text-zinc-600'
      }`}
    >
      {children}
    </button>
  );
}

export function PillRow({ children }: { children: ReactNode }) {
  return <div className="sin-barra flex gap-2 overflow-x-auto md:flex-wrap -mx-4 px-4 md:mx-0 md:px-0 py-1">{children}</div>;
}

export function SearchBar({ value, onChange, placeholder, onEnter, action }: {
  value: string; onChange: (v: string) => void; placeholder: string; onEnter?: () => void; action?: ReactNode;
}) {
  return (
    <div className="flex items-center h-12 rounded-full bg-zinc-100 pl-4 pr-1">
      <Search className="w-5 h-5 text-zinc-500 flex-shrink-0" />
      <input
        type="search"
        enterKeyHint="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.currentTarget.blur(); onEnter?.(); } }}
        placeholder={placeholder}
        aria-label={placeholder}
        className="flex-1 min-w-0 h-full bg-transparent px-3 outline-none placeholder:text-zinc-500"
      />
      {action}
    </div>
  );
}

export function Stepper({ value, onMinus, onPlus, minusDisabled, plusDisabled }: {
  value: number; onMinus: () => void; onPlus: () => void; minusDisabled?: boolean; plusDisabled?: boolean;
}) {
  const btn = 'w-11 h-11 flex items-center justify-center rounded-full disabled:text-zinc-300';
  return (
    <div className="flex items-center h-11 rounded-full border border-zinc-300 flex-shrink-0">
      <button type="button" aria-label="Quitar uno" onClick={onMinus} disabled={minusDisabled} className={btn}><Minus className="w-4 h-4" /></button>
      <span className="w-7 text-center">{value}</span>
      <button type="button" aria-label="Agregar uno" onClick={onPlus} disabled={plusDisabled} className={btn}><Plus className="w-4 h-4" /></button>
    </div>
  );
}

export function Photo({ src, alt, className }: { src?: string; alt: string; className: string }) {
  return (
    <div className={`${className} flex-shrink-0 rounded-lg overflow-hidden bg-zinc-50 flex items-center justify-center`}>
      {src ? <img src={src} alt={alt} loading="lazy" className="w-full h-full object-cover" /> : <ImageIcon className="w-6 h-6 text-zinc-300" />}
    </div>
  );
}

/** Pantalla completa sobre la actual, con flecha para volver. */
export function Sheet({ title, onBack, footer, children }: { title: string; onBack: () => void; footer?: ReactNode; children: ReactNode }) {
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-[60] flex justify-end md:bg-black/30">
      <div className="w-full md:w-[440px] h-full bg-white flex flex-col">
      <header className="h-14 flex items-center gap-1 px-1 flex-shrink-0">
        <button type="button" onClick={onBack} aria-label="Volver" className="w-12 h-12 flex items-center justify-center"><ArrowLeft className="w-6 h-6" /></button>
        <h2 className="text-lg font-semibold">{title}</h2>
      </header>
      <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-6">{children}</div>
      {footer && <div className="px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] border-t border-zinc-200 flex-shrink-0">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

/** Los formularios compartidos ya traen su título y su botón de cerrar. */
export function SharedPanel({ children }: { children: ReactNode }) {
  return createPortal(
    <div className="fixed inset-0 z-[70] bg-white md:bg-black/30 md:flex md:items-center md:justify-center md:p-8">
      <div className="panel-simple h-full md:h-auto md:max-h-full md:w-full md:max-w-2xl md:rounded-2xl md:p-4 bg-white overflow-y-auto pb-[env(safe-area-inset-bottom)]">{children}</div>
    </div>,
    document.body
  );
}

export const Empty = ({ children }: { children: ReactNode }) => <p className="py-16 text-center text-zinc-500">{children}</p>;

export function ShowMore({ total, limit, onMore }: { total: number; limit: number; onMore: () => void }) {
  if (total <= limit) return null;
  return <button type="button" onClick={onMore} className="w-full h-12 mt-4 rounded-full border border-zinc-300 text-sm">Ver más ({total - limit})</button>;
}

/* ── Vender ─────────────────────────────────────────────────────── */

export function ProductRow({ product, discountPct, stockOf, imagesOf, addToCart }: {
  product: Product; discountPct: number;
} & Pick<VentasMovilProps, 'stockOf' | 'imagesOf' | 'addToCart'>) {
  const [variantId, setVariantId] = useState<string | null>(null);
  const [qty, setQty] = useState(0);

  const variant = product.variants.find((v) => v.id === variantId)
    || product.variants.find((v) => stockOf(v) > 0)
    || product.variants[0];
  if (!variant) return null;

  const stock = stockOf(variant);
  const discounted = variant.precioVenta * (1 - discountPct / 100);

  return (
    <li className="py-5">
      <div className="flex gap-4">
        <Photo src={imagesOf(variant)[0]} alt={product.nombre} className="w-28 h-28" />
        <div className="flex-1 min-w-0">
          <p className="text-base leading-snug">{product.nombre}</p>
          <p className="text-sm text-zinc-500 mt-0.5">{detalleDeVariante(variant)}</p>
          {discountPct > 0 && <p className="text-sm text-zinc-400 line-through mt-1">{money(variant.precioVenta)}</p>}
          <p className="mt-1">
            <span className="text-xl font-semibold text-green-700">{money(discounted)}</span>
            <span className="text-sm text-zinc-500 ml-2">{stock > 0 ? `${stock} en stock` : 'Agotado'}</span>
          </p>
        </div>
      </div>

      {product.variants.length > 1 && (
        <div className="mt-3">
          <PillRow>
            {product.variants.map((v) => (
              <Pill key={v.id} active={v.id === variant.id} disabled={stockOf(v) <= 0} onClick={() => { setVariantId(v.id); setQty(0); }}>
                {detalleDeVariante(v) || v.sku}
              </Pill>
            ))}
          </PillRow>
        </div>
      )}

      <div className="flex gap-3 mt-3">
        <Stepper value={qty} onMinus={() => setQty(qty - 1)} onPlus={() => setQty(qty + 1)} minusDisabled={qty === 0} plusDisabled={qty >= stock} />
        <button
          type="button"
          disabled={qty === 0}
          onClick={() => { if (addToCart(product, variant, qty, true)) setQty(0); }}
          className="flex-1 h-11 rounded-full border text-base transition-colors bg-foreground border-foreground text-white font-semibold disabled:bg-white disabled:border-zinc-300 disabled:text-zinc-400 disabled:font-normal"
        >
          Agregar
        </button>
      </div>
    </li>
  );
}

export function ClientSheet({ onBack, ...p }: VentasMovilProps & { onBack: () => void }) {
  const [query, setQuery] = useState('');
  const matches = p.clients.filter((c) =>
    (c.tipo === p.clientType || p.clientType === 'final') && `${c.nombre} ${c.apellidos || ''} ${c.cedula || ''}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <Sheet title="Cliente" onBack={onBack} footer={<button type="button" onClick={p.openNewClient} className="w-full h-12 rounded-full border border-foreground font-semibold">Registrar cliente nuevo</button>}>
      <PillRow>
        {p.clientTypes.map((t) => (
          <Pill key={t.id} active={p.clientType === t.id} onClick={() => p.pickClientType(t.id)}>
            {t.label}{t.discount > 0 ? ` −${t.discount}%` : ''}
          </Pill>
        ))}
      </PillRow>
      <div className="mt-3">
        <SearchBar value={query} onChange={setQuery} placeholder="Buscar cliente" />
      </div>
      <ul className="divide-y divide-zinc-200 mt-2">
        {p.clientType === 'final' && (
          <li>
            <button type="button" onClick={() => { p.pickClientType('final'); onBack(); }} className="w-full py-4 text-left">
              Consumidor Final <span className="block text-sm text-zinc-500">Sin datos de cliente</span>
            </button>
          </li>
        )}
        {matches.filter((c) => c.cedula !== '9999999999999').slice(0, 50).map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => { p.pickClient(c); onBack(); }} className="w-full py-4 flex items-center gap-3 text-left">
              <span className="flex-1 min-w-0">
                {c.nombre} {c.apellidos}
                <span className="block text-sm text-zinc-500">
                  {c.creditoAprobado ? `Crédito hasta $${(c.montoMaximo || 0).toLocaleString()} · ${c.plazoDias} días` : 'Al contado'}
                  {c.descuentoExtra > 0 && ` · ${c.descuentoExtra}% extra`}
                </span>
              </span>
              {p.client?.id === c.id && <Check className="w-5 h-5" />}
            </button>
          </li>
        ))}
      </ul>
      {matches.length === 0 && p.clientType !== 'final' && <Empty>No hay clientes de este tipo</Empty>}
    </Sheet>
  );
}

export function ClientLine({ client, onClick }: { client: Client | null; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="w-full h-12 flex items-center gap-2 text-left">
      <span className="text-zinc-500">Cliente</span>
      <span className="flex-1 min-w-0 truncate">{client ? `${client.nombre} ${client.tipo === 'final' ? '' : client.apellidos || ''}` : 'Elegir'}</span>
      <ChevronRight className="w-5 h-5 text-zinc-400" />
    </button>
  );
}

export function CartBody({ onPickClient, ...p }: VentasMovilProps & { onPickClient: () => void }) {
  const { totals, client, cart } = p;
  const creditBlocked = p.paymentMethod === 'credit' && !p.canUseCredit;

  const line = (label: string, value: string, className = 'text-zinc-600') => (
    <div className={`flex justify-between py-1 ${className}`}><span>{label}</span><span>{value}</span></div>
  );

  if (cart.length === 0) return <Empty>El carrito está vacío</Empty>;
  return (
        <>
          <ul className="divide-y divide-zinc-200">
            {cart.map((item) => (
              <li key={item.variantId} className="py-4 flex gap-4">
                <Photo src={item.imagen} alt={item.nombre} className="w-16 h-16" />
                <div className="flex-1 min-w-0">
                  <p className="leading-snug">{item.nombre}</p>
                  <p className="text-sm text-zinc-500">{item.variante} · {money(item.precio)}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <Stepper
                      value={item.cantidad}
                      onMinus={() => p.changeQty(item.variantId, -1)}
                      onPlus={() => p.changeQty(item.variantId, 1)}
                      minusDisabled={item.cantidad <= 1}
                      plusDisabled={item.cantidad >= item.maxStock}
                    />
                    <button type="button" aria-label={`Quitar ${item.nombre}`} onClick={() => p.removeItem(item.variantId)} className="w-11 h-11 flex items-center justify-center text-zinc-500"><Trash2 className="w-5 h-5" /></button>
                    <span className="ml-auto font-semibold">{money(item.precio * item.cantidad)}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <button type="button" onClick={p.clearCart} className="h-11 text-sm text-zinc-500 underline">Vaciar carrito</button>

          <div className="border-y border-zinc-200 mt-2"><ClientLine client={client} onClick={onPickClient} /></div>

          <p className="mt-5 mb-1 text-zinc-500">Forma de pago</p>
          <PillRow>
            {(['cash', 'transfer', 'credit'] as const).map((m) => (
              <Pill key={m} active={p.paymentMethod === m} disabled={m === 'credit' && !p.canUseCredit} onClick={() => p.setPaymentMethod(m)}>{PAYMENT_LABELS[m]}</Pill>
            ))}
          </PillRow>
          {creditBlocked && <p className="text-sm text-rose-600 mt-1">El total supera el límite de crédito o el cliente no tiene crédito aprobado.</p>}

          <p className="mt-5 mb-1 text-zinc-500">IVA</p>
          <PillRow>
            {[0, 0.12, 0.15].map((r) => (
              <Pill key={r} active={p.ivaRate === r} onClick={() => p.setIvaRate(r)}>{Math.round(r * 100)}%</Pill>
            ))}
          </PillRow>

          <div className="mt-5">
            {line('Subtotal', money(totals.subtotal))}
            {totals.discountPct > 0 && line(`Descuento ${totals.discountPct}%`, `−${money(totals.discountAmount)}`, 'text-green-700')}
            {line('IVA', money(totals.ivaAmount))}
            {line('Total', money(totals.total), 'text-lg font-semibold')}
          </div>
        </>
  );
}

export function CartAction({ onDone, onPickClient, ...p }: VentasMovilProps & { onDone?: () => void; onPickClient: () => void }) {
  const [sending, setSending] = useState(false);

  const submit = async () => {
    setSending(true);
    try {
      if (await p.checkout()) onDone?.();
    } catch {
      alert('❌ Error de conexión. Revisa el historial antes de volver a intentar.');
    } finally {
      setSending(false);
    }
  };

  if (!p.client) return <button type="button" onClick={onPickClient} className={`${primaryButton} h-12`}>Elegir cliente</button>;
  return (
    <button type="button" onClick={submit} disabled={sending} className={`${primaryButton} h-12`}>
      {sending && <Loader2 className="w-4 h-4 animate-spin" />} Emitir factura · {money(p.totals.total)}
    </button>
  );
}

function CartSheet({ onBack, ...p }: VentasMovilProps & { onBack: () => void; onPickClient: () => void }) {
  return (
    <Sheet title="Carrito" onBack={onBack} footer={p.cart.length > 0 && <CartAction {...p} onDone={onBack} />}>
      <CartBody {...p} />
    </Sheet>
  );
}

function Vender(p: VentasMovilProps) {
  const [onlyStock, setOnlyStock] = useState(false);
  const [category, setCategory] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [cartOpen, setCartOpen] = useState(false);
  const [clientOpen, setClientOpen] = useState(false);

  const categories = [...new Set(p.products.map((x) => x.categoria).filter(Boolean))];
  const q = p.search.trim().toLowerCase();
  const results = p.products.filter((x) =>
    x.variants.length > 0
    && (!category || x.categoria === category)
    && (!onlyStock || x.variants.some((v) => p.stockOf(v) > 0))
    && (!q || x.nombre.toLowerCase().includes(q) || x.variants.some((v) => varianteCoincide(v, q))));
  const units = p.cart.reduce((n, i) => n + i.cantidad, 0);

  const addScannedSku = () => {
    const found = p.findBySku(p.search);
    if (found) p.addToCart(found.product, found.variant, 1, false);
  };

  return (
    <>
      <SearchBar
        value={p.search}
        onChange={p.setSearch}
        placeholder="Buscar producto o SKU"
        onEnter={addScannedSku}
        action={<button type="button" onClick={p.openCamera} aria-label="Escanear con cámara" className="w-11 h-11 flex items-center justify-center text-zinc-600"><Camera className="w-5 h-5" /></button>}
      />
      <div className="mt-3">
        <PillRow>
          <Pill active={onlyStock} onClick={() => setOnlyStock(!onlyStock)}>En stock</Pill>
          {categories.length > 1 && categories.map((c) => (
            <Pill key={c} active={category === c} onClick={() => setCategory(category === c ? null : c)}>{c}</Pill>
          ))}
        </PillRow>
      </div>
      <div className="border-b border-zinc-200 mt-2"><ClientLine client={p.client} onClick={() => setClientOpen(true)} /></div>
      {p.totals.discountPct > 0 && <p className="inline-block mt-3 px-2 py-1 rounded bg-green-50 text-sm text-green-700">{p.totals.discountPct}% de descuento para este cliente</p>}

      <ul className="divide-y divide-zinc-200">
        {results.slice(0, limit).map((x) => (
          <ProductRow key={x.id} product={x} discountPct={p.totals.discountPct} stockOf={p.stockOf} imagesOf={p.imagesOf} addToCart={p.addToCart} />
        ))}
      </ul>
      {results.length === 0 && <Empty>No se encontraron productos</Empty>}
      <ShowMore total={results.length} limit={limit} onMore={() => setLimit(limit + PAGE_SIZE)} />

      {units > 0 && (
        <>
          <div className="h-20" />
          <div className="fixed bottom-[var(--bottom-nav-height)] inset-x-0 z-20 px-4 py-3 bg-white border-t border-zinc-200">
            <button type="button" onClick={() => setCartOpen(true)} className={`${primaryButton} h-12`}>
              Ver carrito ({units}) · {money(p.totals.total)}
            </button>
          </div>
        </>
      )}

      {cartOpen && <CartSheet {...p} onBack={() => setCartOpen(false)} onPickClient={() => setClientOpen(true)} />}
      {clientOpen && <ClientSheet {...p} onBack={() => setClientOpen(false)} />}
    </>
  );
}

/* ── Historial ──────────────────────────────────────────────────── */

export const SALE_FILTERS = { todas: 'Todas', pendientes: 'Por cobrar', pagadas: 'Pagadas' } as const;
export type SaleFilter = keyof typeof SALE_FILTERS;

function Historial({ sales, soloVer, openPayment, openCreditNote, openComprobante }: VentasMovilProps) {
  const [filter, setFilter] = useState<SaleFilter>('todas');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE_SIZE);

  const q = query.trim().toLowerCase();
  const results = sales.filter((s) =>
    (filter === 'todas' || (filter === 'pagadas' ? s.estado === 'PAGADO' : s.estado !== 'PAGADO' && s.estado !== 'ANULADO'))
    && (!q || `${s.facturaNo} ${s.client ? `${s.client.nombre} ${s.client.apellidos || ''}` : 'Consumidor Final'}`.toLowerCase().includes(q)));

  return (
    <>
      <SearchBar value={query} onChange={setQuery} placeholder="Buscar factura o cliente" />
      <div className="mt-3">
        <PillRow>
          {(Object.keys(SALE_FILTERS) as SaleFilter[]).map((f) => <Pill key={f} active={filter === f} onClick={() => setFilter(f)}>{SALE_FILTERS[f]}</Pill>)}
        </PillRow>
      </div>
      <ul className="divide-y divide-zinc-200 mt-1">
        {results.slice(0, limit).map((s) => {
          const paid = s.payments?.reduce((n: number, x: any) => n + x.monto, 0) || 0;
          const open = openId === s.id;
          const color = s.estado === 'PAGADO' ? 'text-green-700' : s.estado === 'ANULADO' ? 'text-zinc-500' : 'text-amber-700';
          return (
            <li key={s.id}>
              <button type="button" aria-expanded={open} onClick={() => setOpenId(open ? null : s.id)} className="w-full py-4 flex gap-3 text-left">
                <span className="flex-1 min-w-0">
                  <span className="block truncate">{s.client ? `${s.client.nombre} ${s.client.apellidos || ''}` : 'Consumidor Final'}</span>
                  <span className="block text-sm text-zinc-500 break-all">{s.facturaNo}</span>
                  <span className="block text-sm text-zinc-500">{new Date(s.fecha).toLocaleString()} · {PAYMENT_LABELS[s.metodo] || s.metodo}</span>
                </span>
                <span className="text-right">
                  <span className="block font-semibold">{money(s.total)}</span>
                  <span className={`block text-sm capitalize ${color}`}>{String(s.estado).toLowerCase()}</span>
                </span>
                <ChevronDown className={`w-5 h-5 text-zinc-400 flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
              </button>
              {open && (
                <div className="pb-5 space-y-3">
                  {s.items?.map((i: any) => (
                    <p key={i.id} className="flex justify-between gap-3 text-sm text-zinc-600"><span>{i.cantidad} × {i.nombre} {i.variante && `(${i.variante})`}</span><span>{money(i.precio * i.cantidad)}</span></p>
                  ))}
                  {s.payments?.map((x: any) => (
                    <p key={x.id} className="flex justify-between gap-3 text-sm text-green-700">
                      <span>Abono del {new Date(x.fecha).toLocaleDateString()} {x.comprobanteUrl && <button type="button" onClick={() => abrirComprobante(x.comprobanteUrl)} className="underline ml-1">Comprobante</button>}</span>
                      <span>{money(x.monto)}</span>
                    </p>
                  ))}
                  {soloVer && <p className="text-sm text-zinc-500">Vendió: {s.vendedor || 'Sin registrar'}{s.bodega && ` · ${s.bodega.nombre}`}</p>}
                  <button type="button" onClick={() => openComprobante(s)} className="w-full h-11 rounded-full border border-zinc-300">Comprobante con QR</button>
                  {!soloVer && <div className="flex gap-3">
                    {s.estado !== 'PAGADO' && <button type="button" onClick={() => openPayment(s, s.total - paid)} className={`${primaryButton} flex-1 h-11`}>Registrar pago</button>}
                    {s.estado !== 'ANULADO' && <button type="button" onClick={() => openCreditNote(s)} className="flex-1 h-11 rounded-full border border-zinc-300">Nota de crédito</button>}
                  </div>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {results.length === 0 && <Empty>No hay ventas para mostrar</Empty>}
      <ShowMore total={results.length} limit={limit} onMore={() => setLimit(limit + PAGE_SIZE)} />
    </>
  );
}

/* ── Inventario ─────────────────────────────────────────────────── */

function Inventario({ products, bodegas, imagesOf }: VentasMovilProps) {
  const [query, setQuery] = useState('');
  const [bodega, setBodega] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [photos, setPhotos] = useState<{ title: string; images: string[] } | null>(null);

  const q = query.trim().toLowerCase();
  // Misma búsqueda que en computadora: si coincide el producto o una variante, salen todas sus variantes
  const matches = (p: Product) => !q || p.nombre.toLowerCase().includes(q) || p.categoria?.toLowerCase().includes(q)
    || p.variants.some((v) => varianteCoincide(v, q)
      || v.bodegaStocks?.some((b: any) => b.bodega?.nombre?.toLowerCase().includes(q)));
  const rows = products.filter(matches).flatMap((p) => p.variants.map((v) => {
    const stocks = ((v.bodegaStocks || []) as any[]).filter((b) => b.stock > 0 && (!bodega || b.bodegaId === bodega));
    return { p, v, stocks, total: stocks.reduce((n, b) => n + b.stock, 0) };
  })).filter(({ v, stocks }) => (bodega ? stocks.length > 0 : (v.bodegaStocks || []).length > 0));

  return (
    <>
      <SearchBar value={query} onChange={setQuery} placeholder="Buscar en inventario" />
      <div className="mt-3">
        <PillRow>
          <Pill active={!bodega} onClick={() => setBodega(null)}>Todas</Pill>
          {bodegas.map((b) => <Pill key={b.id} active={bodega === b.id} onClick={() => setBodega(b.id)}>{b.nombre}</Pill>)}
        </PillRow>
      </div>
      <ul className="divide-y divide-zinc-200 mt-1">
        {rows.slice(0, limit).map(({ p, v, stocks, total }) => {
          const images = imagesOf(v);
          return (
            <li key={v.id} className="py-4 flex gap-4">
              <button type="button" className="self-start" aria-label={`Ver fotos de ${p.nombre}`} disabled={images.length === 0} onClick={() => setPhotos({ title: [p.nombre, detalleDeVariante(v)].filter(Boolean).join(' · '), images })}>
                <Photo src={images[0]} alt={p.nombre} className="w-20 h-20" />
              </button>
              <div className="flex-1 min-w-0">
                <p className="leading-snug">{p.nombre}</p>
                <p className="text-sm text-zinc-500">{detalleDeVariante(v)}</p>
                <p className="text-sm text-zinc-500 break-all">{v.sku}</p>
                <p className="mt-1">
                  <span className="text-lg font-semibold text-green-700">{money(v.precioVenta)}</span>
                  <span className={`text-sm ml-2 ${total <= 0 ? 'text-rose-600' : total <= v.stockMinimo ? 'text-amber-700' : 'text-zinc-500'}`}>
                    {total <= 0 ? 'Agotado' : `${total} unidades${total <= v.stockMinimo ? ', stock bajo' : ''}`}
                  </span>
                </p>
                {!bodega && stocks.length > 0 && <p className="text-sm text-zinc-500">{stocks.map((b) => `${b.bodega?.nombre}: ${b.stock}`).join(' · ')}</p>}
              </div>
            </li>
          );
        })}
      </ul>
      {rows.length === 0 && <Empty>No se encontraron productos</Empty>}
      <ShowMore total={rows.length} limit={limit} onMore={() => setLimit(limit + PAGE_SIZE)} />
      {photos && (
        <Sheet title={photos.title} onBack={() => setPhotos(null)}>
          <div className="space-y-3">{photos.images.map((src, i) => <img key={i} src={src} alt={`Foto ${i + 1}`} className="w-full rounded-lg" />)}</div>
        </Sheet>
      )}
    </>
  );
}

/** Pantallas de ventas para celular. La lógica vive en VentasDashboard; aquí solo se dibuja. */
export default function VentasMovil(props: VentasMovilProps) {
  return (
    <div className="pb-4">
      {props.tab === 'historial' ? <Historial {...props} /> : props.tab === 'inventario' ? <Inventario {...props} /> : <Vender {...props} />}
      {props.cameraPanel && <SharedPanel>{props.cameraPanel}</SharedPanel>}
      {props.newClientPanel && <SharedPanel>{props.newClientPanel}</SharedPanel>}
      {props.paymentPanel && <SharedPanel>{props.paymentPanel}</SharedPanel>}
      {props.creditNotePanel && <SharedPanel>{props.creditNotePanel}</SharedPanel>}
    </div>
  );
}
