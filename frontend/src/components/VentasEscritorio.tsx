'use client';

import { Fragment, useState } from 'react';
import { Camera, ChevronDown } from 'lucide-react';
import { Product } from '@/lib/types';
import { abrirComprobante } from '@/lib/sesion';
import { columnasDe, datoDe, detalleDeVariante, varianteCoincide } from '@/lib/variantes';
import {
  CartAction, CartBody, ClientLine, ClientSheet, Empty, PAGE_SIZE, PAYMENT_LABELS, Photo, Pill, PillRow, primaryButton, ProductRow,
  SALE_FILTERS, SearchBar, SharedPanel, Sheet, ShowMore, money, type SaleFilter, type VentasMovilProps,
} from './VentasMovil';

const th = 'py-3 pr-4 font-normal';
const td = 'py-3 pr-4';

function Vender(p: VentasMovilProps) {
  const [onlyStock, setOnlyStock] = useState(false);
  const [category, setCategory] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [clientOpen, setClientOpen] = useState(false);

  const categories = [...new Set(p.products.map((x) => x.categoria).filter(Boolean))];
  const q = p.search.trim().toLowerCase();
  const results = p.products.filter((x) =>
    x.variants.length > 0
    && (!category || x.categoria === category)
    && (!onlyStock || x.variants.some((v) => p.stockOf(v) > 0))
    && (!q || x.nombre.toLowerCase().includes(q) || x.variants.some((v) => varianteCoincide(v, q))));
  const units = p.cart.reduce((n, i) => n + i.cantidad, 0);
  const pickClient = () => setClientOpen(true);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_350px] xl:grid-cols-[minmax(0,1fr)_380px] gap-6 xl:gap-8 items-start">
      <section aria-label="Productos">
        <div onKeyDown={(e) => { if (e.target instanceof HTMLInputElement) p.onSkuEnter(e as React.KeyboardEvent<HTMLInputElement>); }}>
          <SearchBar
            value={p.search}
            onChange={p.setSearch}
            placeholder="Buscar producto, escribir o escanear SKU"
            action={<button type="button" onClick={p.openCamera} aria-label="Escanear con cámara" className="w-11 h-11 flex items-center justify-center text-zinc-600"><Camera className="w-5 h-5" /></button>}
          />
        </div>
        <div className="mt-3">
          <PillRow>
            <Pill active={onlyStock} onClick={() => setOnlyStock(!onlyStock)}>En stock</Pill>
            {categories.length > 1 && categories.map((c) => (
              <Pill key={c} active={category === c} onClick={() => setCategory(category === c ? null : c)}>{c}</Pill>
            ))}
          </PillRow>
        </div>
        <ul className="grid xl:grid-cols-2 gap-x-10 mt-2 [&>li]:border-b [&>li]:border-zinc-200">
          {results.slice(0, limit).map((x) => (
            <ProductRow key={x.id} product={x} discountPct={p.totals.discountPct} stockOf={p.stockOf} imagesOf={p.imagesOf} addToCart={p.addToCart} />
          ))}
        </ul>
        {results.length === 0 && <Empty>No se encontraron productos</Empty>}
        <ShowMore total={results.length} limit={limit} onMore={() => setLimit(limit + PAGE_SIZE)} />
      </section>

      <aside aria-label="Carrito" className="sticky top-0 max-h-[calc(100dvh-6rem)] flex flex-col rounded-2xl border border-zinc-200">
        <h2 className="px-5 pt-4 pb-2 text-lg font-semibold">Carrito{units > 0 && ` (${units})`}</h2>
        <div className="px-5 pb-4 flex-1 min-h-0 overflow-y-auto [&_li]:gap-3 [&_li>:first-child]:w-12 [&_li>:first-child]:h-12">
          {p.cart.length === 0 && <div className="border-y border-zinc-200"><ClientLine client={p.client} onClick={pickClient} /></div>}
          <CartBody {...p} onPickClient={pickClient} />
        </div>
        {p.cart.length > 0 && <div className="px-5 py-4 border-t border-zinc-200"><CartAction {...p} onPickClient={pickClient} /></div>}
      </aside>

      {clientOpen && <ClientSheet {...p} onBack={() => setClientOpen(false)} />}
    </div>
  );
}

function Historial({ sales, soloVer, openPayment, openCreditNote, openComprobante }: VentasMovilProps) {
  const [filter, setFilter] = useState<SaleFilter>('todas');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE_SIZE);

  const nameOf = (s: any) => (s.client ? `${s.client.nombre} ${s.client.apellidos || ''}` : 'Consumidor Final');
  const q = query.trim().toLowerCase();
  const results = sales.filter((s) =>
    (filter === 'todas' || (filter === 'pagadas' ? s.estado === 'PAGADO' : s.estado !== 'PAGADO' && s.estado !== 'ANULADO'))
    && (!q || `${s.facturaNo} ${nameOf(s)}`.toLowerCase().includes(q)));

  return (
    <>
      <div className="flex items-center gap-6">
        <div className="w-96"><SearchBar value={query} onChange={setQuery} placeholder="Buscar factura o cliente" /></div>
        <PillRow>
          {(Object.keys(SALE_FILTERS) as SaleFilter[]).map((f) => <Pill key={f} active={filter === f} onClick={() => setFilter(f)}>{SALE_FILTERS[f]}</Pill>)}
        </PillRow>
      </div>
      <table className="w-full mt-4 text-left">
        <thead className="text-sm text-zinc-500 border-b border-zinc-200">
          <tr><th className={th}>Cliente</th><th className={th}>Factura</th><th className={th}>Fecha</th><th className={th}>Pago</th><th className={th}>Estado</th><th className={`${th} text-right`}>Total</th><th className="w-10"><span className="sr-only">Ver detalle</span></th></tr>
        </thead>
        <tbody>
          {results.slice(0, limit).map((s) => {
            const paid = s.payments?.reduce((n: number, x: any) => n + x.monto, 0) || 0;
            const open = openId === s.id;
            const color = s.estado === 'PAGADO' ? 'text-green-700' : s.estado === 'ANULADO' ? 'text-zinc-500' : 'text-amber-700';
            return (
              <Fragment key={s.id}>
                <tr onClick={() => setOpenId(open ? null : s.id)} className={`cursor-pointer hover:bg-zinc-50 ${open ? '' : 'border-b border-zinc-200'}`}>
                  <td className={td}>{nameOf(s)}</td>
                  <td className={`${td} text-zinc-500`}>{s.facturaNo}</td>
                  <td className={`${td} text-zinc-500`}>{new Date(s.fecha).toLocaleString()}</td>
                  <td className={`${td} text-zinc-500`}>{PAYMENT_LABELS[s.metodo] || s.metodo}</td>
                  <td className={`${td} capitalize ${color}`}>{String(s.estado).toLowerCase()}</td>
                  <td className={`${td} text-right font-semibold`}>{money(s.total)}</td>
                  <td><button type="button" aria-expanded={open} aria-label={`Ver detalle de ${s.facturaNo}`} className="w-10 h-10 flex items-center justify-center"><ChevronDown className={`w-5 h-5 text-zinc-400 transition-transform ${open ? 'rotate-180' : ''}`} /></button></td>
                </tr>
                {open && (
                  <tr className="border-b border-zinc-200">
                    <td colSpan={7} className="pb-5">
                      <div className="flex gap-10 items-end">
                        <div className="flex-1 max-w-xl space-y-2 text-sm">
                          {soloVer && <p className="text-zinc-500">Vendió: {s.vendedor || 'Sin registrar'}{s.bodega && ` · ${s.bodega.nombre}`}</p>}
                          {s.items?.map((i: any) => (
                            <p key={i.id} className="flex justify-between gap-3 text-zinc-600"><span>{i.cantidad} × {i.nombre} {i.variante && `(${i.variante})`}</span><span>{money(i.precio * i.cantidad)}</span></p>
                          ))}
                          {s.payments?.map((x: any) => (
                            <p key={x.id} className="flex justify-between gap-3 text-green-700">
                              <span>Abono del {new Date(x.fecha).toLocaleDateString()} {x.comprobanteUrl && <button type="button" onClick={() => abrirComprobante(x.comprobanteUrl)} className="underline ml-1">Comprobante</button>}</span>
                              <span>{money(x.monto)}</span>
                            </p>
                          ))}
                        </div>
                        <div className="flex gap-3 ml-auto flex-shrink-0">
                          <button type="button" onClick={() => openComprobante(s)} className="h-11 px-6 rounded-full border border-zinc-300 whitespace-nowrap">Comprobante con QR</button>
                          {!soloVer && s.estado !== 'ANULADO' && <button type="button" onClick={() => openCreditNote(s)} className="h-11 px-6 rounded-full border border-zinc-300 whitespace-nowrap">Nota de crédito</button>}
                          {!soloVer && s.estado !== 'PAGADO' && <button type="button" onClick={() => openPayment(s, s.total - paid)} className={`${primaryButton} !w-auto h-11 px-6 whitespace-nowrap`}>Registrar pago</button>}
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
      {results.length === 0 && <Empty>No hay ventas para mostrar</Empty>}
      <ShowMore total={results.length} limit={limit} onMore={() => setLimit(limit + PAGE_SIZE)} />
    </>
  );
}

function Inventario({ products, bodegas, imagesOf }: VentasMovilProps) {
  const [query, setQuery] = useState('');
  const [bodega, setBodega] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [photos, setPhotos] = useState<{ title: string; images: string[] } | null>(null);

  const q = query.trim().toLowerCase();
  const matches = (p: Product) => !q || p.nombre.toLowerCase().includes(q) || p.categoria?.toLowerCase().includes(q)
    || p.variants.some((v) => varianteCoincide(v, q)
      || v.bodegaStocks?.some((b: any) => b.bodega?.nombre?.toLowerCase().includes(q)));
  const rows = products.filter(matches).flatMap((p) => p.variants.map((v) => {
    const stocks = ((v.bodegaStocks || []) as any[]).filter((b) => b.stock > 0 && (!bodega || b.bodegaId === bodega));
    return { p, v, stocks, total: stocks.reduce((n, b) => n + b.stock, 0) };
  })).filter(({ v, stocks }) => (bodega ? stocks.length > 0 : (v.bodegaStocks || []).length > 0));

  const columnas = columnasDe(products);
  const enColumnas = columnas.length <= 3;

  return (
    <>
      <div className="flex items-center gap-6">
        <div className="w-96"><SearchBar value={query} onChange={setQuery} placeholder="Buscar por nombre, SKU o detalle" /></div>
        <PillRow>
          <Pill active={!bodega} onClick={() => setBodega(null)}>Todas</Pill>
          {bodegas.map((b) => <Pill key={b.id} active={bodega === b.id} onClick={() => setBodega(b.id)}>{b.nombre}</Pill>)}
        </PillRow>
      </div>
      <table className="w-full mt-4 text-left">
        <thead className="text-sm text-zinc-500 border-b border-zinc-200">
          <tr><th className={th}>Producto</th><th className={th}>SKU</th>{enColumnas ? columnas.map((c) => <th key={c} className={th}>{c}</th>) : <th className={th}>Detalle</th>}<th className={th}>Dónde está</th><th className={th}>Stock</th><th className="py-3 font-normal text-right">Precio</th></tr>
        </thead>
        <tbody className="divide-y divide-zinc-200">
          {rows.slice(0, limit).map(({ p, v, stocks, total }) => {
            const images = imagesOf(v);
            return (
              <tr key={v.id}>
                <td className={td}>
                  <div className="flex items-center gap-4">
                    <button type="button" aria-label={`Ver fotos de ${p.nombre}`} disabled={images.length === 0} onClick={() => setPhotos({ title: [p.nombre, detalleDeVariante(v)].filter(Boolean).join(' · '), images })}>
                      <Photo src={images[0]} alt={p.nombre} className="w-14 h-14" />
                    </button>
                    {p.nombre}
                  </div>
                </td>
                <td className={`${td} text-sm text-zinc-500`}>{v.sku}</td>
                {enColumnas
                  ? columnas.map((c) => <td key={c} className={`${td} text-zinc-600`}>{datoDe(v, c)}</td>)
                  : <td className={`${td} text-zinc-600`}>{detalleDeVariante(v)}</td>}
                <td className={`${td} text-sm text-zinc-500`}>{stocks.map((b) => `${b.bodega?.nombre}: ${b.stock}`).join(' · ') || 'Sin stock'}</td>
                <td className={`${td} ${total <= 0 ? 'text-rose-600' : total <= v.stockMinimo ? 'text-amber-700' : 'text-zinc-600'}`}>
                  {total <= 0 ? 'Agotado' : `${total} unidades${total <= v.stockMinimo ? ', stock bajo' : ''}`}
                </td>
                <td className="py-3 text-right font-semibold text-green-700">{money(v.precioVenta)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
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

/** Pantallas de ventas para computadora: misma estructura simple que en el celular. La lógica vive en VentasDashboard. */
export default function VentasEscritorio(props: VentasMovilProps) {
  return (
    <div>
      {props.tab === 'historial' ? <Historial {...props} /> : props.tab === 'inventario' ? <Inventario {...props} /> : <Vender {...props} />}
      {props.cameraPanel && <SharedPanel>{props.cameraPanel}</SharedPanel>}
      {props.newClientPanel && <SharedPanel>{props.newClientPanel}</SharedPanel>}
      {props.paymentPanel && <SharedPanel>{props.paymentPanel}</SharedPanel>}
      {props.creditNotePanel && <SharedPanel>{props.creditNotePanel}</SharedPanel>}
    </div>
  );
}
