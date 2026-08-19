'use client';

import { useRole } from "@/context/RoleContext";
import { useSearchParams } from '@/lib/useSearchParams';
import { useAudit } from "@/context/AuditContext";
import { TrendingUp, CreditCard, Landmark, AlertCircle, Calendar, ArrowUpRight, ArrowDownRight, Clock, Check, X, User, MessageSquare, History } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { Solicitud, Product } from "@/lib/types";
import ContabilidadDashboard from "./ContabilidadDashboard";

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
    <div className="bg-white dark:bg-zinc-900/50 p-6 rounded-2xl shadow-sm hover:shadow-xl transition-all duration-500 border border-zinc-100 dark:border-zinc-800 group relative overflow-hidden glass-morphism">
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
  const [marginUpdates, setMarginUpdates] = useState<Record<string, number>>({});
  const [stockMinimoUpdates, setStockMinimoUpdates] = useState<Record<string, number>>({});
  const [archived, setArchived] = useState<string[]>([]);
  const [filterStartDate, setFilterStartDate] = useState<string>("");
  const [filterEndDate, setFilterEndDate] = useState<string>("");
  const [processingIds, setProcessingIds] = useState<string[]>([]);

  useEffect(() => {
    const savedArchived = localStorage.getItem('archived_admin_items');
    if (savedArchived) setArchived(JSON.parse(savedArchived));

    fetch('/api/solicitudes').then(res => res.json()).then(setSolicitudes);
    fetch('/api/sales').then(res => res.json()).then(setSales);
    fetch('/api/products').then(res => res.json()).then(setProducts);
  }, []);

  const hideItem = (id: string) => {
    const nextArchived = [...archived, id];
    setArchived(nextArchived);
    localStorage.setItem('archived_admin_items', JSON.stringify(nextArchived));
  };

  const totalVentas = useMemo(() => sales.reduce((acc, s) => acc + s.total, 0), [sales]);

  const filteredSales = useMemo(() => {
    return sales.filter(s => {
      if (!filterStartDate && !filterEndDate) return true;
      const d = new Date(s.fecha).toISOString().split('T')[0];
      if (filterStartDate && d < filterStartDate) return false;
      if (filterEndDate && d > filterEndDate) return false;
      return true;
    });
  }, [sales, filterStartDate, filterEndDate]);

  const filteredLogs = useMemo(() => {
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
    const stockMin = stockMinimoUpdates[v.id] !== undefined ? stockMinimoUpdates[v.id] : v.stockMinimo;
    
    const precioVenta = v.costo * (1 + margin / 100);
    
    try {
      const res = await fetch('/api/variants', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          id: v.id, 
          margen: margin, 
          precioVenta,
          stockMinimo: stockMin
        })
      });
      if (res.ok) {
         alert('✅ Perfil de precios y alertas actualizado.');
         fetch('/api/products').then(r => r.json()).then(setProducts);
      } else {
         alert('❌ Error al actualizar.');
      }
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
          
          await fetch('/api/sales/payments', {
             method: 'POST',
             headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
             body: formData.toString()
          });
        } catch (err) {
          setProcessingIds(prev => prev.filter(p => p !== id));
          return alert("❌ No se pudo registrar el pago.");
        }
      }
      if (s.tipo === 'gasto_operativo' && s.valorAfectado) {
        try {
          const gastoRaw = JSON.parse(s.valorAfectado);
          gastoRaw.estado = 'EJECUTADO';
          const res = await fetch('/api/finances', {
             method: 'POST',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify(gastoRaw)
          });
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            setProcessingIds(prev => prev.filter(p => p !== id));
            return alert("❌ Error al registrar gasto: " + (err.error || 'Error del servidor'));
          }
        } catch (err) {
          setProcessingIds(prev => prev.filter(p => p !== id));
          return alert("❌ No se pudo registrar el gasto.");
        }
      }

      if (s.tipo === 'registro_cliente' && s.valorAfectado) {
        try {
          const clientRaw = JSON.parse(s.valorAfectado);
          const res = await fetch('/api/clients', {
             method: 'POST',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify({ ...clientRaw, creditoAprobado: true })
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

      const res = await fetch('/api/solicitudes', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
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
      
      setSolicitudes(solicitudes.map(s => s.id === id ? { ...s, estado: 'aprobada' } : s));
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
      const res = await fetch('/api/solicitudes', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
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
      setSolicitudes(solicitudes.map(s => s.id === id ? { ...s, estado: 'rechazada' } : s));
    } finally {
      setProcessingIds(prev => prev.filter(p => p !== id));
    }
  };

  return (
    <div className="space-y-12">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-4xl font-black text-zinc-900 dark:text-zinc-50 tracking-tight leading-none mb-4">
            Gestión Administrativa <span className="text-primary italic">Maestra</span>
          </h2>
        </div>
      </div>

      {['resumen', 'gastos', 'presupuestos', 'por-cobrar', 'por-pagar', 'bancos', 'autorizaciones', 'contabilidad'].includes(activeTab) && (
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
                    {solicitudes.filter(s => s.estado === 'pendiente').slice(0, 3).map(s => (
                      <div key={s.id} className="p-6 rounded-2xl border border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/10 hover:shadow-lg transition-all border-l-4 border-l-primary flex items-center gap-6">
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
                      </div>
                    ))}
                    {solicitudes.filter(s => s.estado === 'pendiente').length === 0 && <p className="text-center py-6 text-zinc-400">Sin pendientes</p>}
                  </div>
               </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'productos' && (
         <div className="bg-white dark:bg-zinc-900/50 p-10 rounded-[2.5rem] border border-zinc-100 dark:border-zinc-800 shadow-xl overflow-hidden glass-morphism animate-in fade-in duration-500">
            <h4 className="text-2xl font-black dark:text-white mb-2">Asignación de Utilidad y Precios</h4>
            <p className="text-sm text-zinc-500 mb-8">Establece el porcentaje de utilidad para calcular el precio de venta.</p>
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
                     {products.map(p => p.variants.map((v: any) => {
                        const currentMargin = marginUpdates[v.id] !== undefined ? marginUpdates[v.id] : (v.margen || 0);
                        const calculatedPrice = v.costo * (1 + currentMargin / 100);
                        return (
                           <tr key={v.id} className="hover:bg-zinc-100/50 dark:hover:bg-zinc-800/20 transition-all text-xs font-bold">
                              <td className="px-6 py-4">
                                 <p className="text-primary font-black">{p.nombre}</p>
                                 <p className="text-[10px] text-zinc-400 uppercase">{v.sku}</p>
                              </td>
                              <td className="px-6 py-4 text-center font-black">${v.costo.toFixed(2)}</td>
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
                     }))}
                  </tbody>
               </table>
            </div>
         </div>
      )}

      {activeTab === 'solicitudes' && (
        <div className="bg-white dark:bg-zinc-900/50 p-10 rounded-[2.5rem] border border-zinc-100 dark:border-zinc-800 shadow-xl glass-morphism animate-in fade-in duration-500">
           <h4 className="text-2xl font-black dark:text-white mb-8 flex justify-between items-center">Bandeja de Autorizaciones</h4>
           <div className="space-y-4">
              {solicitudes.filter(s => !archived.includes(s.id)).map(s => (
                <div key={s.id} className="p-6 rounded-2xl border border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                   <div>
                      <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase ${s.estado === 'pendiente' ? 'bg-amber-100 text-amber-600' : s.estado === 'aprobada' ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>{s.estado}</span>
                      <p className="font-black text-sm mt-2">{s.detalles}</p>
                      <p className="text-xs text-zinc-500">Solicitado por {s.usuario} el {new Date(s.fecha).toLocaleDateString()}</p>
                   </div>
                    <div className="flex gap-2">
                      {s.estado === 'pendiente' && (
                        <>
                          <button 
                            onClick={() => handleReject(s.id)} 
                            disabled={processingIds.includes(s.id)}
                            className="px-4 py-2 bg-rose-500 text-white rounded-xl text-xs font-black disabled:opacity-50 disabled:cursor-not-allowed hover:bg-rose-600 transition-all"
                          >
                            {processingIds.includes(s.id) ? 'Procesando...' : 'Rechazar'}
                          </button>
                          <button 
                            onClick={() => handleApprove(s.id)} 
                            disabled={processingIds.includes(s.id)}
                            className="px-4 py-2 bg-emerald-500 text-white rounded-xl text-xs font-black disabled:opacity-50 disabled:cursor-not-allowed hover:bg-emerald-600 transition-all"
                          >
                            {processingIds.includes(s.id) ? 'Procesando...' : 'Aprobar'}
                          </button>
                        </>
                      )}
                      <button onClick={() => hideItem(s.id)} className="p-2 text-zinc-400 hover:text-rose-500"><X className="w-5 h-5"/></button>
                   </div>
                </div>
              ))}
           </div>
        </div>
      )}

      {(activeTab === 'ventas' || activeTab === 'historial') && (
        <div className="bg-white dark:bg-zinc-900/50 p-10 rounded-[2.5rem] border border-zinc-100 dark:border-zinc-800 shadow-xl glass-morphism animate-in fade-in duration-500">
           <h4 className="text-2xl font-black dark:text-white mb-8">Libro Diario de Ventas</h4>
           <DateFilter start={filterStartDate} end={filterEndDate} onStart={setFilterStartDate} onEnd={setFilterEndDate} />
           <div className="overflow-x-auto">
              <table className="w-full">
                 <thead>
                    <tr className="text-left text-[10px] font-black uppercase tracking-widest text-zinc-500 bg-zinc-50 dark:bg-zinc-800/50">
                       <th className="px-6 py-4">Factura No</th>
                       <th className="px-6 py-4">Cliente</th>
                       <th className="px-6 py-4 text-right">Monto</th>
                       <th className="px-6 py-4">Fecha</th>
                    </tr>
                 </thead>
                 <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/50">
                    {filteredSales.map((s: any) => (
                       <tr key={s.id} className="text-xs font-bold hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                          <td className="px-6 py-4 text-primary">{s.facturaNo}</td>
                          <td className="px-6 py-4">{s.client?.nombre || 'General'}</td>
                          <td className="px-6 py-4 text-right font-black text-emerald-600">${s.total.toFixed(2)}</td>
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
    </div>
  );
}

function AdminSettingsPanel() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/settings').then(res => res.json()).then(data => {
      setSettings(data);
      setLoading(false);
    });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    const payload = Object.entries(settings).map(([key, value]) => ({ key, value }));
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
       alert("✅ Configuración guardada correctamente.");
    } else {
       alert("❌ Error al guardar.");
    }
    setSaving(false);
  };

  if (loading) return <div className="p-20 text-center font-black animate-pulse uppercase tracking-widest opacity-40">Cargando Ajustes...</div>;

  const discountFields = [
    { key: 'discount_final', label: 'Consumidor Final', desc: 'Descuento base para ventas al por menor.' },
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
                <h5 className="text-[10px] font-black uppercase tracking-widest text-zinc-400 border-b dark:border-zinc-800 pb-2">Matriz de Descuentos (%)</h5>
                {discountFields.map(field => (
                   <div key={field.key} className="p-6 bg-zinc-50 dark:bg-zinc-800/30 rounded-2xl border border-zinc-100 dark:border-zinc-800 group hover:border-primary/50 transition-all">
                      <div className="flex items-center justify-between gap-6">
                         <div className="flex-1">
                            <label className="text-sm font-black dark:text-white block">{field.label}</label>
                            <p className="text-[10px] text-zinc-400 font-bold mt-1">{field.desc}</p>
                         </div>
                         <div className="flex items-center gap-3">
                            <input 
                              type="number" 
                              value={settings[field.key] || '0'} 
                              onChange={(e) => setSettings({ ...settings, [field.key]: e.target.value })}
                              className="w-24 p-3 bg-white dark:bg-zinc-900 border-2 border-zinc-100 dark:border-zinc-800 rounded-xl text-center text-lg font-black focus:border-primary focus:ring-0 outline-none transition-all"
                            />
                            <span className="text-xl font-black text-zinc-300">%</span>
                         </div>
                      </div>
                   </div>
                ))}
             </div>

             <div className="space-y-6">
                <h5 className="text-[10px] font-black uppercase tracking-widest text-zinc-400 border-b dark:border-zinc-800 pb-2">Parámetros Fiscales</h5>
                <div className="p-6 bg-zinc-50 dark:bg-zinc-800/30 rounded-2xl border border-zinc-100 dark:border-zinc-800 group hover:border-primary/50 transition-all">
                   <div className="flex items-center justify-between gap-6">
                      <div className="flex-1">
                         <label className="text-sm font-black dark:text-white block">Impuesto IVA Predeterminado</label>
                         <p className="text-[10px] text-zinc-400 font-bold mt-1">Se aplicará automáticamente a los nuevos cálculos de factura.</p>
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
                   <p className="text-[10px] font-bold text-rose-600/70 leading-relaxed italic">
                      Los cambios en los porcentajes de descuento base afectarán de inmediato a los nuevos cálculos en la terminal POS. Las facturas emitidas anteriormente no serán modificadas para mantener la integridad histórica de la auditoría.
                   </p>
                </div>
             </div>
          </div>
       </div>
    </div>
  );
}
