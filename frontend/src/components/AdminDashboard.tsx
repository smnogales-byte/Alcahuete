'use client';

import { useRole } from "@/context/RoleContext";
import { useSearchParams } from '@/lib/useSearchParams';
import { useAudit } from "@/context/AuditContext";
import { api } from "@/services/api";
import { TrendingUp, CreditCard, Landmark, AlertCircle, Calendar, ArrowUpRight, ArrowDownRight, Clock, Check, X, User, MessageSquare, History, Users, Loader2, Trash2, Edit2, Warehouse, Download } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { Solicitud, Product, Bodega } from "@/lib/types";
import ContabilidadDashboard from "./ContabilidadDashboard";
import BodegasManagementPanel from "./BodegasManagementPanel";
import { SeccionSandav } from "./PublicarSandav";
import FotosConIa from "./FotosConIa";

interface StatCardProps {
  label: string;
  value: string;
  subValue?: string;
  icon: any;
  trend?: string;
  trendType?: 'up' | 'down' | 'none';
  color?: string;
}

function StatCard({ label, value, subValue, icon: Icon, trend, trendType, color }: StatCardProps) {
  return (
    <div className="tarjeta-dato bg-white dark:bg-zinc-900/50 p-6 rounded-2xl shadow-sm hover:shadow-xl transition-all duration-500 border border-zinc-100 dark:border-zinc-800 group relative overflow-hidden glass-morphism">
      <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform duration-700" />
      <div className="flex items-start justify-between relative z-10">
        <div>
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mb-1">{label}</p>
          <h3 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50 group-hover:text-primary transition-colors duration-300">{value}</h3>
          {subValue && <p className="text-xs text-zinc-500 mt-2 font-medium">{subValue}</p>}
        </div>
        <div className={`p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800 text-zinc-400 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300 shadow-sm`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
      {(trend || trendType) && (
        <div className="mt-6 flex items-center gap-2 relative z-10">
          <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
            trendType === 'up' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400' :
            trendType === 'down' ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400' :
            'bg-zinc-100 text-zinc-600'
          }`}>
            {trendType === 'up' && <ArrowUpRight className="w-3 h-3" />}
            {trendType === 'down' && <ArrowDownRight className="w-3 h-3" />}
            {trend}
          </div>
          <span className="text-[10px] text-zinc-400 font-medium">vs. mes anterior</span>
        </div>
      )}
    </div>
  );
}

function DateFilter({ start, end, onStart, onEnd }: { start: string, end: string, onStart: (v: string) => void, onEnd: (v: string) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-4 p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-2xl mb-8 border border-zinc-100 dark:border-zinc-800/50">
      <div className="flex items-center gap-2">
        <Calendar className="w-4 h-4 text-zinc-400" />
        <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Filtrar por Fecha:</span>
      </div>
      <div className="flex items-center gap-2">
        <input 
          type="date" 
          value={start} 
          onChange={(e) => onStart(e.target.value)}
          className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-primary"
        />
        <span className="text-[10px] font-black text-zinc-400">AL</span>
        <input 
          type="date" 
          value={end} 
          onChange={(e) => onEnd(e.target.value)}
          className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-primary"
        />
      </div>
      {(start || end) && (
        <button 
          onClick={() => { onStart(""); onEnd(""); }}
          className="text-[10px] font-black uppercase text-rose-500 hover:text-rose-600 transition-colors"
        >
          Limpiar Filtros
        </button>
      )}
    </div>
  );
}

export default function AdminDashboard() {
  const searchParams = useSearchParams();
  const activeTab = searchParams.get('tab') || 'dashboard';

  const { addLog, logs } = useAudit();
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([]);
  const [sales, setSales] = useState<any[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [bodegas, setBodegas] = useState<Bodega[]>([]);
  const [marginUpdates, setMarginUpdates] = useState<Record<string, number>>({});
  const [costUpdates, setCostUpdates] = useState<Record<string, number>>({});
  const [stockMinimoUpdates, setStockMinimoUpdates] = useState<Record<string, number>>({});
  const [archived, setArchived] = useState<string[]>([]);
  const [filterStartDate, setFilterStartDate] = useState<string>("");
  const [filterEndDate, setFilterEndDate] = useState<string>("");
  const [processingIds, setProcessingIds] = useState<string[]>([]);

  useEffect(() => {
    const savedArchived = localStorage.getItem('archived_admin_items');
    if (savedArchived) {
      try { setArchived(JSON.parse(savedArchived)); } catch { localStorage.removeItem('archived_admin_items'); }
    }

    api.getSolicitudes().then(data => setSolicitudes(Array.isArray(data) ? data : [])).catch(() => setSolicitudes([]));
    api.getSales().then(data => setSales(Array.isArray(data) ? data : [])).catch(() => setSales([]));
    api.getProducts().then(data => setProducts(Array.isArray(data) ? data : [])).catch(() => setProducts([]));
    api.getBodegas().then(data => setBodegas(Array.isArray(data) ? data : [])).catch(() => setBodegas([]));
  }, []);

  const hideItem = (id: string) => {
    const nextArchived = [...archived, id];
    setArchived(nextArchived);
    localStorage.setItem('archived_admin_items', JSON.stringify(nextArchived));
  };

  const totalVentas = useMemo(() => Array.isArray(sales) ? sales.reduce((acc, s) => acc + (s.total || 0), 0) : 0, [sales]);

  const filteredSales = useMemo(() => {
    if (!Array.isArray(sales)) return [];
    return sales.filter(s => {
      if (!filterStartDate && !filterEndDate) return true;
      const d = new Date(s.fecha).toISOString().split('T')[0];
      if (filterStartDate && d < filterStartDate) return false;
      if (filterEndDate && d > filterEndDate) return false;
      return true;
    });
  }, [sales, filterStartDate, filterEndDate]);

  const filteredLogs = useMemo(() => {
    if (!Array.isArray(logs)) return [];
    return logs.filter(l => {
      const isArchived = archived.includes(l.id);
      if (isArchived) return false;
      if (!filterStartDate && !filterEndDate) return true;
      const d = new Date(l.fecha).toISOString().split('T')[0];
      if (filterStartDate && d < filterStartDate) return false;
      if (filterEndDate && d > filterEndDate) return false;
      return true;
    });
  }, [logs, archived, filterStartDate, filterEndDate]);
  
  const stats = [
    { label: "Ventas Totales", value: `$${totalVentas.toLocaleString()}`, trend: "+100% Real", trendType: "up", icon: TrendingUp },
    { label: "Puntos de Cobro", value: `$${(totalVentas * 0.4).toLocaleString()}`, subValue: "Estimación Cartera", icon: CreditCard, trendType: "none" },
    { label: "Disponible Proy.", value: `$${(totalVentas * 0.6).toLocaleString()}`, subValue: "Caja Estimada", icon: Landmark, trendType: "none" },
    { label: "Solicitudes Pendientes", value: solicitudes.filter(s => s.estado === 'pendiente').length.toString(), subValue: "Requeren atención", icon: Clock, trendType: "none" },
  ];

  
  const handleUpdateVariant = async (v: any) => {
    const margin = marginUpdates[v.id] !== undefined ? marginUpdates[v.id] : v.margen;
    const cost = costUpdates[v.id] !== undefined ? costUpdates[v.id] : v.costo;
    const stockMin = stockMinimoUpdates[v.id] !== undefined ? stockMinimoUpdates[v.id] : v.stockMinimo;
    
    const precioVenta = cost * (1 + margin / 100);
    
    try {
      await api.updateVariant(v.id, {
        costo: cost,
        margen: margin,
        precioVenta,
        stockMinimo: stockMin
      });
      alert('✅ Perfil de precios y alertas actualizado.');
      api.getProducts().then(data => setProducts(Array.isArray(data) ? data : [])).catch(() => setProducts([]));
    } catch {
       alert('❌ Error de red.');
    }
  };

  const handleApprove = async (id: string) => {
    if (processingIds.includes(id)) return;
    const s = solicitudes.find(x => x.id === id);
    if (!s || s.estado !== 'pendiente') return;
    
    setProcessingIds(prev => [...prev, id]);

    try {
      if (s.tipo === 'pago_venta' && s.valorAfectado) {
        try {
          const pagoRaw = JSON.parse(s.valorAfectado);
          const formData = new URLSearchParams();
          formData.append('saleId', pagoRaw.saleId);
          formData.append('monto', pagoRaw.monto);
          formData.append('metodo', pagoRaw.metodo);
          formData.append('registradoPor', pagoRaw.registradoPor);
          formData.append('isApproved', 'true');
          formData.append('solicitudId', id);
          
          await api.recordPaymentParams(formData);
        } catch (err) {
          setProcessingIds(prev => prev.filter(p => p !== id));
          return alert("❌ No se pudo registrar el pago.");
        }
      }
      if (s.tipo === 'gasto_operativo') {
        // No crear gasto aquí — solicitud.service.ts lo hace al aprobar
      } else if (s.tipo === 'registro_cliente' && s.valorAfectado) {
        try {
          const clientRaw = JSON.parse(s.valorAfectado);
          const res = await fetch('/api/clients', {
             method: 'POST',
             headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('sandav_token')}` },
             body: JSON.stringify({ ...clientRaw, creditoAprobado: true, solicitudId: id })
          });
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            setProcessingIds(prev => prev.filter(p => p !== id));
            return alert("❌ Error al crear cliente: " + (err.error || 'Error del servidor'));
          }
        } catch (err) {
          setProcessingIds(prev => prev.filter(p => p !== id));
          return alert("❌ No se pudo crear el cliente.");
        }
      }

      if (s.tipo === 'CODIGO_BASE_CHANGE' && s.valorAfectado) {
        try {
          const raw = JSON.parse(s.valorAfectado);
          const res = await fetch('/api/products', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('sandav_token')}` },
            body: JSON.stringify({ id: raw.productId, codigoBase: raw.nuevoCodigo })
          });
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            setProcessingIds(prev => prev.filter(p => p !== id));
            return alert("❌ Error al cambiar código: " + (err.error || 'Error del servidor'));
          }
        } catch (err) {
          setProcessingIds(prev => prev.filter(p => p !== id));
          return alert("❌ No se pudo cambiar el código.");
        }
      }

      if (s.tipo === 'DELETE_PRODUCT' && s.valorAfectado) {
        try {
          const raw = JSON.parse(s.valorAfectado);
          const res = await fetch(`/api/products/${raw.productId}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${localStorage.getItem('sandav_token')}` }
          });
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            setProcessingIds(prev => prev.filter(p => p !== id));
            return alert("❌ Error al eliminar producto: " + (err.error || 'Error del servidor'));
          }
        } catch (err) {
          setProcessingIds(prev => prev.filter(p => p !== id));
          return alert("❌ No se pudo eliminar el producto.");
        }
      }

      if (s.tipo === 'DELETE_VARIANT' && s.valorAfectado) {
        try {
          const raw = JSON.parse(s.valorAfectado);
          const res = await fetch(`/api/variants/${raw.variantId}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${localStorage.getItem('sandav_token')}` }
          });
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            setProcessingIds(prev => prev.filter(p => p !== id));
            return alert("❌ Error al eliminar variante: " + (err.error || 'Error del servidor'));
          }
        } catch (err) {
          setProcessingIds(prev => prev.filter(p => p !== id));
          return alert("❌ No se pudo eliminar la variante.");
        }
      }

      if (s.tipo === 'eliminacion_presupuesto' && s.valorAfectado) {
        try {
          const raw = JSON.parse(s.valorAfectado);
          const token = localStorage.getItem('sandav_token');
          const res = await fetch('/api/finances/manage', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ action: 'CONFIRM_DELETE_BUDGET', payload: { budgetId: raw.budgetId } })
          });
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            setProcessingIds(prev => prev.filter(p => p !== id));
            return alert("❌ Error al eliminar presupuesto: " + (err.error || 'Error del servidor'));
          }
        } catch (err) {
          setProcessingIds(prev => prev.filter(p => p !== id));
          return alert("❌ No se pudo eliminar el presupuesto.");
        }
      }

      if (s.tipo === 'eliminacion_banco' && s.valorAfectado) {
        try {
          const raw = JSON.parse(s.valorAfectado);
          const token = localStorage.getItem('sandav_token');
          const res = await fetch('/api/finances/manage', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ action: 'CONFIRM_DELETE_BANK_ACCOUNT', payload: { bankId: raw.bankId } })
          });
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            setProcessingIds(prev => prev.filter(p => p !== id));
            return alert("❌ Error al eliminar cuenta bancaria: " + (err.error || 'Error del servidor'));
          }
        } catch (err) {
          setProcessingIds(prev => prev.filter(p => p !== id));
          return alert("❌ No se pudo eliminar la cuenta bancaria.");
        }
      }

      const token2 = localStorage.getItem('sandav_token');
      const res = await fetch('/api/solicitudes', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token2}` },
        body: JSON.stringify({ id, estado: 'aprobada' })
      });

      if (!res.ok) {
        setProcessingIds(prev => prev.filter(p => p !== id));
        return alert("❌ Error al actualizar la solicitud.");
      }

      addLog({
        usuario: 'Administrador',
        accion: 'Aprobación Maestra',
        entidad: s.tipo,
        detalles: `Autorizado: ${s.detalles}`,
        tipo: 'aprobacion'
      });
      
      setSolicitudes(prev => prev.map(s => s.id === id ? { ...s, estado: 'aprobada' } : s));
    } finally {
      setProcessingIds(prev => prev.filter(p => p !== id));
    }
  };

  const handleReject = async (id: string) => {
    if (processingIds.includes(id)) return;
    const s = solicitudes.find(x => x.id === id);
    if (!s || s.estado !== 'pendiente') return;

    setProcessingIds(prev => [...prev, id]);

    try {
      const token = localStorage.getItem('sandav_token');
      const res = await fetch('/api/solicitudes', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id, estado: 'rechazada' })
      });

      if (!res.ok) {
        return alert("❌ Error al rechazar la solicitud.");
      }

      addLog({
        usuario: 'Administrador',
        accion: 'Rechazo de Solicitud',
        entidad: s.tipo,
        detalles: `Rechazada solicitud de ${s.usuario}: ${s.detalles}`,
        tipo: 'aprobacion'
      });
      setSolicitudes(prev => prev.map(s => s.id === id ? { ...s, estado: 'rechazada' } : s));
    } finally {
      setProcessingIds(prev => prev.filter(p => p !== id));
    }
  };

  return (
    <div className="space-y-12">
      {['resumen', 'ingresos', 'gastos', 'presupuestos', 'por-cobrar', 'por-pagar', 'bancos', 'autorizaciones', 'contabilidad'].includes(activeTab) && (
        <ContabilidadDashboard />
      )}

      {(activeTab === 'dashboard') && (
        <div className="space-y-12 animate-in fade-in duration-500">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((stat, i) => (
              <StatCard key={i} {...(stat as any)} />
            ))}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-12">
            <div className="xl:col-span-2 space-y-8">
               <div className="bg-white dark:bg-zinc-900/50 p-10 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-sm glass-morphism">
                  <h4 className="text-2xl font-black dark:text-white mb-8">Solicitudes Recientes</h4>
                   <div className="space-y-4">
                    {solicitudes.filter(s => s.estado === 'pendiente').slice(0, 3).map(s => {
                      let parsedValor: any = null;
                      try { parsedValor = JSON.parse(s.valorAfectado || '{}'); } catch {}
                      const isProductCreation = s.tipo === 'CREACION_PRODUCTO' && parsedValor?.needsPricing && parsedValor?.variants;
                      return (
                      <div key={s.id} className={`p-6 rounded-2xl border border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/10 hover:shadow-lg transition-all border-l-4 border-l-primary ${isProductCreation ? 'flex flex-col' : 'flex items-center gap-6'}`}>
                        {isProductCreation ? (
                          <>
                            <div className="flex items-center justify-between mb-3">
                              <div>
                                <span className="text-[10px] font-black uppercase tracking-widest text-primary bg-primary/20 px-2 py-0.5 rounded-full">{s.tipo.replace('_', ' ')}</span>
                                <p className="text-sm font-black text-zinc-800 dark:text-zinc-100 mt-1">Nuevo Producto: {parsedValor.productName} ({parsedValor.productCode}) — {parsedValor.variantCount} variantes</p>
                                <p className="text-[10px] font-bold text-zinc-500">Por: {s.usuario}</p>
                              </div>
                              <div className="flex gap-2">
                                <button onClick={() => handleReject(s.id)} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg"><X className="w-5 h-5"/></button>
                                <button onClick={() => handleApprove(s.id)} className="p-2 text-emerald-500 hover:bg-emerald-50 rounded-lg"><Check className="w-5 h-5"/></button>
                              </div>
                            </div>
                            <div className="overflow-x-auto">
                              <table className="w-full text-left border-collapse text-[10px]">
                                <thead>
                                  <tr className="border-b border-zinc-200 dark:border-zinc-800 text-[8px] font-black uppercase tracking-widest text-zinc-400">
                                    {parsedValor.attributeNames?.map((n: string) => <th key={n} className="p-1.5">{n}</th>)}
                                    <th className="p-1.5">Stock</th><th className="p-1.5">Costo</th><th className="p-1.5">Precio Venta</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                                  {parsedValor.variants?.slice(0, 5).map((v: any, idx: number) => (
                                    <tr key={idx}>
                                      {parsedValor.attributeNames?.map((n: string) => <td key={n} className="p-1.5 font-bold dark:text-zinc-300">{v[n] || '-'}</td>)}
                                      <td className="p-1.5 font-bold">{v.stock}</td>
                                      <td className="p-1.5 font-bold text-amber-600">Por asignar</td>
                                      <td className="p-1.5 font-bold text-amber-600">Por asignar</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                              {parsedValor.variantCount > 5 && <p className="text-[9px] text-zinc-400 mt-1">... y {parsedValor.variantCount - 5} variantes más</p>}
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                              <Clock className="w-8 h-8" />
                            </div>
                            <div className="flex-1">
                              <span className="text-[10px] font-black uppercase tracking-widest text-primary bg-primary/20 px-2 py-0.5 rounded-full">{s.tipo.replace('_', ' ')}</span>
                              <p className="text-sm font-black text-zinc-800 dark:text-zinc-100 mt-1">{s.detalles}</p>
                              <p className="text-[10px] font-bold text-zinc-500">Por: {s.usuario}</p>
                            </div>
                            <div className="flex gap-2">
                               <button onClick={() => handleReject(s.id)} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg"><X className="w-5 h-5"/></button>
                               <button onClick={() => handleApprove(s.id)} className="p-2 text-emerald-500 hover:bg-emerald-50 rounded-lg"><Check className="w-5 h-5"/></button>
                            </div>
                          </>
                        )}
                      </div>
                      );
                    })}
                    {solicitudes.filter(s => s.estado === 'pendiente').length === 0 && <p className="text-center py-6 text-zinc-400">Sin pendientes</p>}
                  </div>
               </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'fotos' && <FotosConIa />}
      {activeTab === 'productos' && <SeccionSandav productos={products} />}
      {activeTab === 'productos' && (
         <div className="bg-white dark:bg-zinc-900/50 p-10 rounded-[2.5rem] border border-zinc-100 dark:border-zinc-800 shadow-xl overflow-hidden glass-morphism animate-in fade-in duration-500">
            <h4 className="text-2xl font-black dark:text-white mb-2">Asignación de Utilidad y Precios</h4>
            <p className="text-sm text-zinc-500 mb-8">Establece el porcentaje de utilidad para calcular el precio de venta.</p>
            
            {(() => {
              const bodegaMap: Record<string, { nombre: string; items: { product: any; variant: any }[] }> = {};
              
              for (const p of products) {
                for (const v of (p.variants || [])) {
                  if (v.bodegaStocks && v.bodegaStocks.length > 0) {
                    for (const bs of v.bodegaStocks) {
                      const bId = bs.bodegaId;
                      const bName = bs.bodega?.nombre || 'Sin bodega';
                      if (!bodegaMap[bId]) bodegaMap[bId] = { nombre: bName, items: [] };
                      bodegaMap[bId].items.push({ product: p, variant: v });
                    }
                  }
                }
              }
              
              return Object.entries(bodegaMap).map(([bId, { nombre, items }]) => (
                <div key={bId} className="mb-8 last:mb-0">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
                      <Warehouse size={16} className="text-primary" />
                    </div>
                    <h5 className="text-lg font-black dark:text-white">{nombre}</h5>
                    <span className="px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-500 text-[10px] font-black rounded-md">{items.length} variantes</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-zinc-50 dark:bg-zinc-800/50">
                        <tr className="text-left text-[10px] font-black uppercase tracking-widest text-zinc-500">
                          <th className="px-6 py-4">Producto (SKU)</th>
                          <th className="px-6 py-4 text-center">Costo</th>
                          <th className="px-6 py-4 text-center">Utilidad (%)</th>
                          <th className="px-6 py-4 text-center">Stock Mínimo (Alerta)</th>
                          <th className="px-6 py-4 text-right">Precio Venta</th>
                          <th className="px-6 py-4 text-center">Acción</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/50">
                        {items.map(({ product: p, variant: v }) => {
                          const currentMargin = marginUpdates[v.id] !== undefined ? marginUpdates[v.id] : (v.margen || 0);
                          const currentCost = costUpdates[v.id] !== undefined ? costUpdates[v.id] : (v.costo || 0);
                          const calculatedPrice = currentCost * (1 + currentMargin / 100);
                          return (
                            <tr key={v.id} className="hover:bg-zinc-100/50 dark:hover:bg-zinc-800/20 transition-all text-xs font-bold">
                              <td className="px-6 py-4">
                                <p className="text-primary font-black">{p.nombre}</p>
                                <p className="text-[10px] text-zinc-400 uppercase">{v.sku}</p>
                              </td>
                              <td className="px-6 py-4 text-center">
                                <input 
                                  type="number" 
                                  className="w-20 p-2 text-center bg-zinc-100 dark:bg-zinc-800 rounded-lg outline-none"
                                  value={currentCost}
                                  onChange={(e) => setCostUpdates({...costUpdates, [v.id]: Number(e.target.value)})}
                                />
                              </td>
                              <td className="px-6 py-4 text-center">
                                <input 
                                  type="number" 
                                  className="w-20 p-2 text-center bg-zinc-100 dark:bg-zinc-800 rounded-lg outline-none"
                                  value={currentMargin}
                                  onChange={(e) => setMarginUpdates({...marginUpdates, [v.id]: Number(e.target.value)})}
                                />
                              </td>
                              <td className="px-6 py-4 text-center">
                                <input 
                                  type="number" 
                                  className="w-20 p-2 text-center bg-zinc-100 dark:bg-zinc-800 rounded-lg outline-none"
                                  value={stockMinimoUpdates[v.id] !== undefined ? stockMinimoUpdates[v.id] : v.stockMinimo}
                                  onChange={(e) => setStockMinimoUpdates({...stockMinimoUpdates, [v.id]: Number(e.target.value)})}
                                />
                              </td>
                              <td className="px-6 py-4 text-right font-black text-emerald-600">${calculatedPrice.toFixed(2)}</td>
                              <td className="px-6 py-4 text-center">
                                <button onClick={() => handleUpdateVariant(v)} className="px-4 py-2 bg-primary text-white font-black uppercase text-[10px] rounded-xl transition-all hover:scale-105 active:scale-95 shadow-sm">Guardar Cambios</button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ));
            })()}
         </div>
      )}

      {activeTab === 'solicitudes' && (
        <div className="bg-white dark:bg-zinc-900/50 p-10 rounded-[2.5rem] border border-zinc-100 dark:border-zinc-800 shadow-xl glass-morphism animate-in fade-in duration-500">
           <h4 className="text-2xl font-black dark:text-white mb-8 flex justify-between items-center">Bandeja de Autorizaciones</h4>
           <div className="space-y-4">
              {solicitudes.filter(s => !archived.includes(s.id)).map(s => {
                let parsedValor: any = null;
                try { parsedValor = JSON.parse(s.valorAfectado || '{}'); } catch {}
                const isProductCreation = s.tipo === 'CREACION_PRODUCTO' && parsedValor?.needsPricing && parsedValor?.variants;

                return (
                <div key={s.id} className="p-6 rounded-2xl border border-zinc-100 dark:border-zinc-800 flex flex-col">
                   <div className="flex items-center justify-between">
                     <div className="flex-1">
                       <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase ${s.estado === 'pendiente' ? 'bg-amber-100 text-amber-600' : s.estado === 'aprobada' ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>{s.estado}</span>
                       <p className="font-black text-sm mt-2">{s.tipo === 'CREACION_PRODUCTO' && parsedValor?.productName ? `Nuevo Producto: ${parsedValor.productName} (${parsedValor.productCode})` : s.detalles}</p>
                       <p className="text-xs text-zinc-500">Solicitado por {s.usuario} el {new Date(s.fecha).toLocaleDateString()}</p>
                     </div>
                      <div className="flex gap-2">
                        {s.estado === 'pendiente' && (
                          <>
                            <button onClick={() => handleReject(s.id)} disabled={processingIds.includes(s.id)} className="px-4 py-2 bg-rose-500 text-white rounded-xl text-xs font-black disabled:opacity-50 hover:bg-rose-600 transition-all">
                              {processingIds.includes(s.id) ? 'Procesando...' : 'Rechazar'}
                            </button>
                            <button onClick={() => handleApprove(s.id)} disabled={processingIds.includes(s.id)} className="px-4 py-2 bg-emerald-500 text-white rounded-xl text-xs font-black disabled:opacity-50 hover:bg-emerald-600 transition-all">
                              {processingIds.includes(s.id) ? 'Procesando...' : 'Aprobar'}
                            </button>
                          </>
                        )}
                        <button onClick={() => hideItem(s.id)} className="p-2 text-zinc-400 hover:text-rose-500"><X className="w-5 h-5"/></button>
                      </div>
                   </div>

                   {isProductCreation && (
                     <div className="mt-4 overflow-x-auto">
                       <p className="text-[10px] font-black uppercase text-amber-600 mb-2 tracking-widest">Tabla de Variantes Ingresadas — Asignar Costo y Precio de Venta</p>
                       <table className="w-full text-left border-collapse min-w-[600px]">
                         <thead>
                           <tr className="border-b border-zinc-200 dark:border-zinc-800 text-[9px] font-black uppercase tracking-widest text-zinc-400">
                             {parsedValor.attributeNames?.map((n: string) => <th key={n} className="p-2">{n}</th>)}
                             <th className="p-2">Stock</th>
                             <th className="p-2">Costo</th>
                             <th className="p-2">Precio Venta</th>
                           </tr>
                         </thead>
                         <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                           {parsedValor.variants?.map((v: any, idx: number) => (
                             <tr key={idx} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/20">
                               {parsedValor.attributeNames?.map((n: string) => <td key={n} className="p-2 text-xs font-bold dark:text-zinc-300">{v[n] || '-'}</td>)}
                               <td className="p-2 text-xs font-bold">{v.stock}</td>
                               <td className="p-2 text-xs font-bold text-amber-600">Por asignar</td>
                               <td className="p-2 text-xs font-bold text-amber-600">Por asignar</td>
                             </tr>
                           ))}
                         </tbody>
                       </table>
                     </div>
                   )}

                   {!isProductCreation && s.detalles?.includes('DATOS INGRESADOS:') && (
                     <div className="mt-4 bg-zinc-50 dark:bg-zinc-800/50 p-3 rounded-xl">
                       <pre className="text-[10px] font-mono text-zinc-600 dark:text-zinc-400 whitespace-pre-wrap">{s.detalles.split('DATOS INGRESADOS:')[1]?.trim()}</pre>
                     </div>
                   )}
                </div>
                );
              })}
           </div>
        </div>
      )}

      {(activeTab === 'ventas' || activeTab === 'historial') && (
        <div className="bg-white dark:bg-zinc-900/50 p-10 rounded-[2.5rem] border border-zinc-100 dark:border-zinc-800 shadow-xl glass-morphism animate-in fade-in duration-500">
           <div className="flex items-center justify-between mb-8">
             <h4 className="text-2xl font-black dark:text-white">Libro Diario de Ventas</h4>
             <button
               onClick={() => {
                 const headers = ['Factura No', 'Cliente', 'Vendedor', 'Bodega', 'Monto', 'IVA', 'Método', 'Estado', 'Fecha'];
                 const rows = filteredSales.map((s: any) => [
                   s.facturaNo,
                   s.client?.nombre || 'General',
                   s.vendedor || 'Sin registrar',
                   s.bodega?.nombre || 'Sin bodega',
                   s.total.toFixed(2),
                   s.iva.toFixed(2),
                   s.metodo,
                   s.estado,
                   new Date(s.fecha).toLocaleDateString(),
                 ]);
                 const csv = [headers, ...rows].map(r => r.join('\t')).join('\n');
                 const blob = new Blob(['\ufeff' + csv], { type: 'text/tab-separated-values;charset=utf-8' });
                 const url = URL.createObjectURL(blob);
                 const link = document.createElement('a');
                 link.href = url;
                 link.download = `ventas_${new Date().toISOString().split('T')[0]}.csv`;
                 document.body.appendChild(link);
                 link.click();
                 document.body.removeChild(link);
                 URL.revokeObjectURL(url);
               }}
               className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-sm"
             >
               <Download className="w-4 h-4" />
               Exportar Excel
             </button>
           </div>
           <DateFilter start={filterStartDate} end={filterEndDate} onStart={setFilterStartDate} onEnd={setFilterEndDate} />
           <div className="overflow-x-auto">
              <table className="w-full">
                 <thead>
                    <tr className="text-left text-[10px] font-black uppercase tracking-widest text-zinc-500 bg-zinc-50 dark:bg-zinc-800/50">
                       <th className="px-6 py-4">Factura No</th>
                       <th className="px-6 py-4">Cliente</th>
                       <th className="px-6 py-4">Vendedor</th>
                       <th className="px-6 py-4">Bodega</th>
                       <th className="px-6 py-4 text-right">Monto</th>
                       <th className="px-6 py-4">Método</th>
                       <th className="px-6 py-4">Fecha</th>
                    </tr>
                 </thead>
                 <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/50">
                    {filteredSales.map((s: any) => (
                       <tr key={s.id} className="text-xs font-bold hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                          <td className="px-6 py-4 text-primary">{s.facturaNo}</td>
                          <td className="px-6 py-4">{s.client?.nombre || 'General'}</td>
                          <td className="px-6 py-4">{s.vendedor || 'Sin registrar'}</td>
                          <td className="px-6 py-4">
                            <span className="px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 rounded-full text-[10px] font-black text-zinc-600">
                              {s.bodega?.nombre || 'Sin bodega'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right font-black text-emerald-600">${s.total.toFixed(2)}</td>
                          <td className="px-6 py-4">
                            <span className="px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 rounded-full text-[9px] font-black uppercase text-zinc-500">{s.metodo}</span>
                          </td>
                          <td className="px-6 py-4 text-zinc-400">{new Date(s.fecha).toLocaleDateString()}</td>
                       </tr>
                    ))}
                 </tbody>
              </table>
           </div>
        </div>
      )}

      {activeTab === 'audit' && (
        <div className="bg-white dark:bg-zinc-900/50 p-10 rounded-[2.5rem] border border-zinc-100 dark:border-zinc-800 shadow-xl glass-morphism animate-in fade-in duration-500">
           <h4 className="text-2xl font-black dark:text-white mb-8">Registro de Auditoría</h4>
           <DateFilter start={filterStartDate} end={filterEndDate} onStart={setFilterStartDate} onEnd={setFilterEndDate} />
           <div className="space-y-4">
              {filteredLogs.map(log => (
                <div key={log.id} className="p-4 rounded-xl border border-zinc-50 dark:border-zinc-800 flex items-center justify-between hover:bg-zinc-50 dark:hover:bg-zinc-800/20 transition-all">
                   <div>
                      <p className="text-[10px] font-black text-primary uppercase">{log.usuario} - {log.accion}</p>
                      <p className="text-sm font-bold opacity-80">{log.detalles}</p>
                      <p className="text-[10px] text-zinc-400">{new Date(log.fecha).toLocaleString()}</p>
                   </div>
                   <button onClick={() => hideItem(log.id)} className="p-2 text-zinc-300 hover:text-rose-500 transition-colors"><X className="w-4 h-4" /></button>
                </div>
              ))}
           </div>
        </div>
      )}

      {activeTab === 'settings' && (
        <AdminSettingsPanel />
      )}

      {activeTab === 'usuarios' && (
        <UsersManagementPanel />
      )}

      {activeTab === 'bodegas' && (
        <BodegasManagementPanel />
      )}
    </div>
  );
}

/** Cada negocio escribe los suyos: nunca se llenan solos. */
const CAMPOS_CATALOGO: { clave: string; nombre: string; ejemplo: string; largo?: boolean }[] = [
  { clave: 'catalogo_marca', nombre: 'Nombre en la portada', ejemplo: 'Si lo dejas vacío, sale el nombre del negocio' },
  { clave: 'catalogo_ruc', nombre: 'RUC', ejemplo: 'Número y a nombre de quién está' },
  { clave: 'catalogo_pago', nombre: 'Datos para transferencia', ejemplo: 'Banco, tipo de cuenta, número y titular', largo: true },
  { clave: 'catalogo_transporte', nombre: 'Envíos', ejemplo: 'Con qué empresa envías y cuánto tarda', largo: true },
  { clave: 'catalogo_consejos', nombre: 'Consejos para evitar estafas', ejemplo: 'Por ejemplo: confirma con nosotros antes de pagar', largo: true },
  { clave: 'catalogo_whatsapp', nombre: 'WhatsApp', ejemplo: 'Número' },
  { clave: 'catalogo_facebook', nombre: 'Facebook', ejemplo: 'Nombre de la página' },
  { clave: 'catalogo_instagram', nombre: 'Instagram', ejemplo: '@usuario' },
  { clave: 'catalogo_tiktok', nombre: 'TikTok', ejemplo: '@usuario' },
];

function AdminSettingsPanel() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<{ id: string; nombre: string; activo: boolean }[]>([]);
  const [newCategoryName, setNewCategoryName] = useState('');

  useEffect(() => {
    api.getSettings().then(data => {
      setSettings(data || {});
      setLoading(false);
    }).catch(() => {
      setSettings({});
      setLoading(false);
    });
    api.getCategories()
      .then(data => setCategories(Array.isArray(data) ? data : []))
      .catch(() => setCategories([]));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    const payload = Object.entries(settings).map(([key, value]) => ({ key, value }));
    try {
      await api.saveSettings(payload);
      alert("✅ Configuración guardada correctamente.");
    } catch {
      alert("❌ Error al guardar.");
    }
    setSaving(false);
  };

  if (loading) return <div className="p-20 text-center font-black animate-pulse uppercase tracking-widest opacity-40">Cargando Ajustes...</div>;

  const discountFields = [
    { key: 'discount_retail', label: 'Minorista', desc: 'Descuento base para comerciantes minoristas.' },
    { key: 'discount_wholesale', label: 'Mayorista', desc: 'Descuento base para compras al por mayor.' },
    { key: 'discount_distributor', label: 'Distribuidor', desc: 'Descuento máximo para distribuidores autorizados.' },
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-5 duration-700">
       <div className="bg-white dark:bg-zinc-900/50 p-10 rounded-[2.5rem] border border-zinc-100 dark:border-zinc-800 shadow-xl glass-morphism">
          <div className="flex items-center justify-between mb-10">
             <div>
                <h4 className="text-2xl font-black dark:text-white">Ajustes del Sistema</h4>
                <p className="text-zinc-500 text-sm mt-1">Configura parámetros globales y porcentajes de descuento por tipología de cliente.</p>
             </div>
             <button 
               onClick={handleSave}
               disabled={saving}
               className="px-8 py-3 bg-primary text-primary-foreground rounded-2xl font-black shadow-lg shadow-primary/20 hover:shadow-xl transition-all disabled:opacity-50"
             >
               {saving ? 'Guardando...' : 'Guardar Cambios'}
             </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
             <div className="space-y-6">
                <h5 className="text-[10px] font-black uppercase tracking-widest text-zinc-600 border-b dark:border-zinc-800 pb-2">Matriz de Descuentos (%)</h5>
                {discountFields.map(field => (
                   <div key={field.key} className="p-6 bg-zinc-50 dark:bg-zinc-800/30 rounded-2xl border border-zinc-100 dark:border-zinc-800 group hover:border-primary/50 transition-all">
                      <div className="flex items-center justify-between gap-6">
                         <div className="flex-1">
                            <label className="text-sm font-black dark:text-white block">{field.label}</label>
                            <p className="text-[10px] text-zinc-500 font-bold mt-1">{field.desc}</p>
                         </div>
                         <div className="flex items-center gap-3">
                            <input 
                              type="number" 
                              value={settings[field.key] || '0'} 
                              onChange={(e) => setSettings({ ...settings, [field.key]: e.target.value })}
                              className="w-24 p-3 bg-white dark:bg-zinc-900 border-2 border-zinc-100 dark:border-zinc-800 rounded-xl text-center text-lg font-black focus:border-primary focus:ring-0 outline-none transition-all"
                            />
                            <span className="text-xl font-black text-zinc-500">%</span>
                         </div>
                      </div>
                   </div>
                ))}
             </div>

             <div className="space-y-6">
                <h5 className="text-[10px] font-black uppercase tracking-widest text-zinc-600 border-b dark:border-zinc-800 pb-2">Parámetros Fiscales</h5>
                <div className="p-6 bg-zinc-50 dark:bg-zinc-800/30 rounded-2xl border border-zinc-100 dark:border-zinc-800 group hover:border-primary/50 transition-all">
                   <div className="flex items-center justify-between gap-6">
                      <div className="flex-1">
                         <label className="text-sm font-black dark:text-white block">Impuesto IVA Predeterminado</label>
                         <p className="text-[10px] text-zinc-500 font-bold mt-1">Se aplicará automáticamente a los nuevos cálculos de factura.</p>
                      </div>
                      <div className="flex items-center gap-3">
                         <input 
                           type="number" 
                           step="0.01"
                           value={settings['iva_rate'] || '0.15'} 
                           onChange={(e) => setSettings({ ...settings, iva_rate: e.target.value })} 
                           className="w-24 p-3 bg-white dark:bg-zinc-900 border-2 border-zinc-100 dark:border-zinc-800 rounded-xl text-center text-lg font-black focus:border-primary outline-none transition-all"
                         />
                      </div>
                   </div>
                 </div>
                {/* Fixed the typo from manual thought review */}
                 <div className="p-6 bg-rose-500/5 rounded-2xl border border-rose-500/10">
                    <h6 className="text-xs font-black text-rose-500 uppercase flex items-center gap-2 mb-2">
                       <AlertCircle className="w-4 h-4" /> Importante
                    </h6>
                     <p className="text-[10px] font-bold text-rose-700 leading-relaxed italic">
                        Los cambios en los porcentajes de descuento base afectarán de inmediato a los nuevos cálculos en la terminal POS. Las facturas emitidas anteriormente no serán modificadas para mantener la integridad histórica de la auditoría.
                     </p>
                  </div>
               </div>
           </div>

           <div className="mt-8">
              <h5 className="text-[10px] font-black uppercase tracking-widest text-zinc-600 border-b dark:border-zinc-800 pb-2">Datos para los catálogos</h5>
              <p className="text-zinc-500 text-sm my-3">Salen impresos en los catálogos que hace Ventas, y los verán tus clientes. Lo que dejes vacío no aparece.</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {CAMPOS_CATALOGO.map(({ clave, nombre, ejemplo, largo }) => {
                  const campo = {
                    id: clave, placeholder: ejemplo, maxLength: largo ? 400 : 80, value: settings[clave] || '',
                    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setSettings({ ...settings, [clave]: e.target.value }),
                    className: 'w-full p-3 mt-1 bg-zinc-50 border border-zinc-100 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary',
                  };
                  return <div key={clave}><label htmlFor={clave}>{nombre}</label>{largo ? <textarea rows={4} {...campo} /> : <input type="text" {...campo} />}</div>;
                })}
              </div>
           </div>

           <div className="mt-8 space-y-6">
              <h5 className="text-[10px] font-black uppercase tracking-widest text-zinc-600 border-b dark:border-zinc-800 pb-2">Categorías de Productos</h5>
              <div className="flex gap-3">
                <input
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Nueva categoría..."
                  className="flex-1 p-3 bg-zinc-50 dark:bg-zinc-800/30 border border-zinc-100 dark:border-zinc-800 rounded-xl text-sm font-bold focus:ring-2 focus:ring-primary outline-none"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newCategoryName.trim()) {
                      fetch('/api/categories', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('sandav_token')}` },
                        body: JSON.stringify({ nombre: newCategoryName.trim() })
                      }).then(res => {
                        if (res.ok) return res.json();
                        return res.json().then(d => { alert(d.error); throw new Error(); });
                      }).then(cat => {
                        setCategories(prev => [...prev, cat].sort((a, b) => a.nombre.localeCompare(b.nombre)));
                        setNewCategoryName('');
                      }).catch(() => {});
                    }
                  }}
                />
                <button
                  onClick={() => {
                    if (!newCategoryName.trim()) return;
                    fetch('/api/categories', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('sandav_token')}` },
                      body: JSON.stringify({ nombre: newCategoryName.trim() })
                    }).then(res => {
                      if (res.ok) return res.json();
                      return res.json().then(d => { alert(d.error); throw new Error(); });
                    }).then(cat => {
                      setCategories(prev => [...prev, cat].sort((a, b) => a.nombre.localeCompare(b.nombre)));
                      setNewCategoryName('');
                    }).catch(() => {});
                  }}
                  className="px-6 py-3 bg-primary text-primary-foreground rounded-xl font-black shadow-lg shadow-primary/20 hover:shadow-xl transition-all"
                >
                  + Agregar
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {categories.map(cat => (
                  <div key={cat.id} className="flex items-center justify-between p-4 bg-zinc-50 dark:bg-zinc-800/30 rounded-xl border border-zinc-100 dark:border-zinc-800 group hover:border-primary/30 transition-all">
                    <span className="text-sm font-black text-zinc-700 dark:text-zinc-300">{cat.nombre}</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          fetch('/api/categories', {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('sandav_token')}` },
                            body: JSON.stringify({ id: cat.id, activo: !cat.activo })
                          }).then(() => setCategories(prev => prev.map(c => c.id === cat.id ? { ...c, activo: !c.activo } : c)));
                        }}
                        className={`text-[10px] font-black px-2 py-1 rounded-full transition-all ${cat.activo ? 'bg-emerald-500/10 text-emerald-600' : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-500'}`}
                      >
                        {cat.activo ? 'Activa' : 'Inactiva'}
                      </button>
                      <button
                        onClick={() => {
                          if (!confirm(`¿Eliminar la categoría "${cat.nombre}"?`)) return;
                          fetch(`/api/categories/${cat.id}`, {
                            method: 'DELETE',
                            headers: { Authorization: `Bearer ${localStorage.getItem('sandav_token')}` }
                          }).then(() => setCategories(prev => prev.filter(c => c.id !== cat.id)));
                        }}
                        className="p-1 text-zinc-400 hover:text-rose-500 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
           </div>
       </div>
    </div>
  );
}

interface UserRecord {
  id: string;
  username: string;
  nombre: string;
  rol: string;
  activo: boolean;
  bodegaId?: string | null;
  bodega?: { id: string; nombre: string } | null;
  bodegas?: { id: string; bodega?: { id: string; nombre: string } }[];
  createdAt: string;
}

const AVAILABLE_ROLES = [
  { value: 'admin', label: 'Administrador', color: '#1A5FB4' },
  { value: 'ventas', label: 'Ventas / POS', color: '#6B2060' },
  { value: 'bodega', label: 'Bodega / Inventario', color: '#2D6A2D' },
  { value: 'contabilidad', label: 'Contabilidad', color: '#8B4A00' },
];

function UsersManagementPanel() {
  const { user: currentUser } = useRole();
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [bodegas, setBodegas] = useState<Bodega[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);
  const [formData, setFormData] = useState({ username: '', password: '', nombre: '', rol: 'ventas', bodegaId: '', bodegaIds: [] as string[] });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // La notificación de éxito se oculta sola a los 6 segundos
  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setSuccess(''), 6000);
    return () => clearTimeout(timer);
  }, [success]);

  const loadUsers = async () => {
    try {
      const token = localStorage.getItem('sandav_token');
      const res = await fetch('/api/users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUsers(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error('Error loading users:', e);
    } finally {
      setLoading(false);
    }
  };

  const loadBodegas = async () => {
    try {
      const token = localStorage.getItem('sandav_token');
      const res = await fetch('/api/bodegas', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setBodegas(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error('Error loading bodegas:', e);
    }
  };

  useEffect(() => {
    loadUsers();
    loadBodegas();
  }, []);

  // Vendedores y personal de bodega trabajan en una bodega concreta.
  const faltaBodega = () => {
    if (!['ventas', 'bodega'].includes(formData.rol) || formData.bodegaId || formData.bodegaIds.length > 0) return false;
    setError('Elige la bodega donde va a trabajar este usuario');
    return true;
  };

  const handleCreate = async () => {
    if (!formData.username || !formData.password || !formData.nombre) {
      setError('Todos los campos son requeridos');
      return;
    }
    if (faltaBodega()) return;
    setSaving(true);
    setError('');
    try {
      const token = localStorage.getItem('sandav_token');
      const payload: any = {
        username: formData.username,
        password: formData.password,
        nombre: formData.nombre,
        rol: formData.rol,
      };
      if (formData.bodegaId) payload.bodegaId = formData.bodegaId;
      if (formData.bodegaIds.length > 0) payload.bodegaIds = formData.bodegaIds;

      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setShowForm(false);
        setFormData({ username: '', password: '', nombre: '', rol: 'ventas', bodegaId: '', bodegaIds: [] });
        loadUsers();
      } else {
        const err = await res.json();
        setError(err.error || 'Error al crear usuario');
      }
    } catch {
      setError('Error de red');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async () => {
    if (!editingUser || faltaBodega()) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const token = localStorage.getItem('sandav_token');
      const payload: any = { id: editingUser.id, nombre: formData.nombre, rol: formData.rol };
      if (formData.password) payload.password = formData.password;
      payload.bodegaId = formData.bodegaId || null;
      payload.bodegaIds = formData.bodegaIds;

      const res = await fetch('/api/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        if (payload.password) {
          setSuccess(`El cambio de contraseña de ${editingUser.username} fue realizado con éxito`);
        }
        setEditingUser(null);
        setShowForm(false);
        setFormData({ username: '', password: '', nombre: '', rol: 'ventas', bodegaId: '', bodegaIds: [] });
        loadUsers();
      } else {
        const err = await res.json();
        setError(err.error || 'Error al actualizar');
      }
    } catch {
      setError('Error de red');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (user: UserRecord) => {
    try {
      const token = localStorage.getItem('sandav_token');
      await fetch('/api/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id: user.id, activo: !user.activo }),
      });
      loadUsers();
    } catch (e) {
      console.error('Error toggling user:', e);
    }
  };

  const handleDelete = async (userId: string) => {
    if (!confirm('¿Estás seguro de eliminar este usuario?')) return;
    try {
      const token = localStorage.getItem('sandav_token');
      const res = await fetch(`/api/users/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        loadUsers();
      } else {
        const err = await res.json();
        alert(err.error || 'Error al eliminar');
      }
    } catch (e) {
      console.error('Error deleting user:', e);
    }
  };

  const startEdit = (user: UserRecord) => {
    setEditingUser(user);
    const extraBodegas = (user as any).bodegas?.map((ub: any) => ub.bodega?.id).filter(Boolean) || [];
    setFormData({
      username: user.username,
      password: '',
      nombre: user.nombre,
      rol: user.rol,
      bodegaId: (user as any).bodegaId || '',
      bodegaIds: extraBodegas,
    });
    setShowForm(true);
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingUser(null);
    setFormData({ username: '', password: '', nombre: '', rol: 'ventas', bodegaId: '', bodegaIds: [] });
    setError('');
  };

  const getRoleInfo = (rol: string) => {
    return AVAILABLE_ROLES.find(r => r.value === rol) || { value: rol, label: rol, color: '#666' };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-2xl font-black dark:text-white">Gestión de Usuarios</h4>
          <p className="text-sm text-zinc-500 mt-1">Administra los usuarios del sistema y sus roles de acceso.</p>
        </div>
        <button
          onClick={() => { cancelForm(); setShowForm(true); }}
          className="px-6 py-3 bg-primary text-white font-black rounded-xl text-xs uppercase tracking-widest hover:opacity-90 transition-all flex items-center gap-2"
        >
          <Users className="w-4 h-4" />
          Nuevo Usuario
        </button>
      </div>

      {success && (
        <div
          role="status"
          className="fixed top-28 right-6 z-50 max-w-sm bg-emerald-50 border border-emerald-200 text-emerald-700 p-4 rounded-xl text-sm font-bold shadow-xl"
        >
          ✅ {success}
        </div>
      )}

      {showForm && (
        <div className="bg-white dark:bg-zinc-900/50 p-8 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-xl">
          <h5 className="text-lg font-black dark:text-white mb-6">
            {editingUser ? 'Editar Usuario' : 'Crear Nuevo Usuario'}
          </h5>
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-600 p-4 rounded-xl text-sm font-bold mb-4">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="text-xs font-black uppercase tracking-widest text-zinc-500 block mb-2">Usuario</label>
              <input
                type="text"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                disabled={!!editingUser}
                className="w-full p-3 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl font-bold disabled:opacity-50"
                placeholder="Ej: vendedor2"
              />
            </div>
            <div>
              <label className="text-xs font-black uppercase tracking-widest text-zinc-500 block mb-2">
                {editingUser ? 'Nueva Contraseña (dejar vacío para no cambiar)' : 'Contraseña'}
              </label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full p-3 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl font-bold"
                placeholder="••••••••"
              />
            </div>
            <div>
              <label className="text-xs font-black uppercase tracking-widest text-zinc-500 block mb-2">Nombre Completo</label>
              <input
                type="text"
                value={formData.nombre}
                onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                className="w-full p-3 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl font-bold"
                placeholder="Ej: Juan Pérez"
              />
            </div>
            <div>
              <label className="text-xs font-black uppercase tracking-widest text-zinc-500 block mb-2">Rol</label>
              <select
                value={formData.rol}
                onChange={(e) => setFormData({ ...formData, rol: e.target.value })}
                className="w-full p-3 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl font-bold"
              >
                {AVAILABLE_ROLES.map(r => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-black uppercase tracking-widest text-zinc-500 block mb-2">Bodega Principal</label>
              <select
                value={formData.bodegaId}
                onChange={(e) => setFormData({ ...formData, bodegaId: e.target.value })}
                className="w-full p-3 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl font-bold"
              >
                <option value="">Elige una bodega</option>
                {bodegas.filter(b => b.activo).map(b => (
                  <option key={b.id} value={b.id}>{b.nombre}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-black uppercase tracking-widest text-zinc-500 block mb-2">Bodegas Adicionales</label>
              <div className="grid grid-cols-2 gap-2 p-3 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl max-h-40 overflow-y-auto">
                {bodegas.filter(b => b.activo && b.id !== formData.bodegaId).map(b => (
                  <label key={b.id} className="flex items-center gap-2 cursor-pointer text-sm font-bold">
                    <input
                      type="checkbox"
                      checked={formData.bodegaIds.includes(b.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setFormData({ ...formData, bodegaIds: [...formData.bodegaIds, b.id] });
                        } else {
                          setFormData({ ...formData, bodegaIds: formData.bodegaIds.filter(id => id !== b.id) });
                        }
                      }}
                      className="rounded border-zinc-300"
                    />
                    {b.nombre}
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div className="flex gap-3 mt-6">
            <button
              onClick={editingUser ? handleUpdate : handleCreate}
              disabled={saving}
              className="px-6 py-3 bg-primary text-white font-black rounded-xl text-xs uppercase tracking-widest hover:opacity-90 transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {editingUser ? 'Guardar Cambios' : 'Crear Usuario'}
            </button>
            <button
              onClick={cancelForm}
              className="px-6 py-3 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 font-black rounded-xl text-xs uppercase tracking-widest hover:bg-zinc-200 transition-all"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-zinc-900/50 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-zinc-50 dark:bg-zinc-800/50">
              <tr className="text-left text-[10px] font-black uppercase tracking-widest text-zinc-500">
                <th className="px-6 py-4">Usuario</th>
                <th className="px-6 py-4">Nombre</th>
                <th className="px-6 py-4">Rol</th>
                <th className="px-6 py-4">Bodegas</th>
                <th className="px-6 py-4 text-center">Estado</th>
                <th className="px-6 py-4">Creado</th>
                <th className="px-6 py-4 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/50">
              {users.map(u => {
                const roleInfo = getRoleInfo(u.rol);
                return (
                  <tr key={u.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/20 transition-colors">
                    <td className="px-6 py-4">
                      <p className="text-sm font-black text-zinc-900 dark:text-white">{u.username}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-bold text-zinc-700 dark:text-zinc-300">{u.nombre}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className="px-3 py-1 rounded-full text-[10px] font-black uppercase text-white"
                        style={{ backgroundColor: roleInfo.color }}
                      >
                        {roleInfo.label}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {u.bodega && <span className="px-2 py-0.5 bg-primary/10 text-primary text-[10px] font-black rounded-md">{u.bodega.nombre}</span>}
                        {(u as any).bodegas?.map((ub: any) => ub.bodega?.id !== u.bodegaId && (
                          <span key={ub.id} className="px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 text-[10px] font-bold rounded-md">{ub.bodega?.nombre}</span>
                        ))}
                        {!u.bodega && !(u as any).bodegas?.length && <span className="text-zinc-400 text-xs">—</span>}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => handleToggleActive(u)}
                        className={`px-3 py-1 rounded-full text-[10px] font-black uppercase transition-all ${
                          u.activo
                            ? 'bg-emerald-100 text-emerald-600 hover:bg-emerald-200'
                            : 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200'
                        }`}
                      >
                        {u.activo ? 'Activo' : 'Inactivo'}
                      </button>
                    </td>
                    <td className="px-6 py-4 text-xs text-zinc-400">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => startEdit(u)}
                          className="p-2 text-zinc-400 hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
                          title="Editar"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        {u.username !== 'admin' && u.id !== currentUser?.id && (
                          <button
                            onClick={() => handleDelete(u.id)}
                            className="p-2 text-zinc-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Eliminar"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {users.length === 0 && (
          <div className="text-center py-12 text-zinc-400">
            <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="font-bold">No hay usuarios registrados</p>
          </div>
        )}
      </div>
    </div>
  );
}
