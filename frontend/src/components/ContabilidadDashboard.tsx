'use client';

import { 
  TrendingUp, TrendingDown, Landmark, Wallet, Calculator, Percent, 
  Info, Target, CreditCard, PieChart, Plus, History, Receipt, 
  ArrowRight, AlertTriangle, FileText, CheckCircle2, Clock, 
  Building2, CreditCard as CardIcon, RefreshCw, MoreHorizontal, X,
  LayoutDashboard, ShoppingBag, ShieldAlert, BarChart3,
  Calendar, CheckCircle, Briefcase, UserCheck, Search, Filter 
} from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from '@/lib/useSearchParams';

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
          className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-1 text-xs font-bold outline-none focus:border-primary transition-all"
        />
        <span className="text-zinc-400 text-xs">al</span>
        <input 
          type="date" 
          value={end} 
          onChange={(e) => onEnd(e.target.value)}
          className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-1 text-xs font-bold outline-none focus:border-primary transition-all"
        />
        {(start || end) && (
          <button 
            onClick={() => { onStart(''); onEnd(''); }}
            className="text-[10px] font-black uppercase text-primary hover:underline ml-2"
          >
            Limpiar
          </button>
        )}
      </div>
    </div>
  );
}

// --- COMPONENTS ---

interface MetricBoxProps {
  label: string;
  amount: number;
  icon: any;
  subLabel?: string;
  type?: 'positive' | 'negative' | 'neutral' | 'warning';
  formula?: string;
}

function MetricBox({ label, amount, icon: Icon, subLabel, type = 'neutral', formula }: MetricBoxProps) {
  const [showFormula, setShowFormula] = useState(false);
  
  const colors = {
    positive: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
    negative: 'bg-rose-500/10 text-rose-600 border-rose-500/20',
    warning: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
    neutral: 'bg-zinc-100 dark:bg-zinc-800/50 text-zinc-500 border-zinc-200 dark:border-zinc-800'
  };

  return (
    <div className="bg-white dark:bg-zinc-900/50 p-6 rounded-3xl border border-zinc-100 dark:border-zinc-800 glass-morphism group relative transition-all duration-500 hover:shadow-2xl hover:shadow-primary/5">
      <div className="flex items-start justify-between">
        <div className={`p-4 rounded-xl border ${colors[type]} transition-transform duration-500 group-hover:scale-110 shadow-sm`}>
           <Icon className="w-6 h-6" />
        </div>
        {formula && (
          <button 
            onMouseEnter={() => setShowFormula(true)}
            onMouseLeave={() => setShowFormula(false)}
            className="text-zinc-300 hover:text-primary transition-colors cursor-help"
          >
            <Info className="w-5 h-5" />
          </button>
        )}
      </div>
      <div className="mt-8">
        <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest leading-none mb-3">{label}</p>
        <h4 className="text-3xl font-black tracking-tighter text-zinc-900 dark:text-zinc-50 group-hover:text-primary transition-colors">
          ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </h4>
        {subLabel && <p className="text-[10px] font-bold text-zinc-500 mt-3 uppercase opacity-60 tracking-tighter">{subLabel}</p>}
      </div>

      {showFormula && formula && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 -translate-y-full mb-4 w-[280px] p-4 premium-gradient text-white rounded-2xl shadow-2xl shadow-primary/30 z-[100] animate-in zoom-in-95 duration-200">
           <p className="text-[10px] font-black text-white uppercase tracking-widest mb-2 border-b border-white/25 pb-2">Regla de Negocio V11</p>
           <p className="text-xs font-medium leading-relaxed opacity-90">{formula}</p>
           <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-full w-0 h-0 border-l-[8px] border-l-transparent border-r-[8px] border-r-transparent border-t-[8px] border-t-primary" />
        </div>
      )}
    </div>
  );
}

// --- MAIN DASHBOARD ---

export default function ContabilidadDashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Use search params for navigation
  const searchParams = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab = (rawTab === 'contabilidad' ? 'resumen' : (rawTab || 'resumen')) as any;

  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [showDebtModal, setShowDebtModal] = useState(false);
  const [showBankModal, setShowBankModal] = useState(false);
  const [showPayableModal, setShowPayableModal] = useState(false);
  const [showCollectionModal, setShowCollectionModal] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<any>(null);
  const [selectedReceivable, setSelectedReceivable] = useState<any>(null);
  
  // States for modals
  const [newExpense, setNewExpense] = useState({ details: '', amount: 0, area: '', category: 'Variable', bankAccountId: '', date: new Date().toISOString().split('T')[0] });
  const [newBudget, setNewBudget] = useState({ area: '', limit: 0, mes: '', startDate: '', endDate: '' });
  const [newDebt, setNewDebt] = useState({ name: '', total: 0, nextPayment: 0, dueDate: '', type: 'Préstamo' });
  const [newBank, setNewBank] = useState({ name: '', banco: '', type: 'Corriente', lastDigits: '', balance: 0 });
  const [newPayable, setNewPayable] = useState({ proveedor: '', facturaNo: '', monto: 0, fechaVence: '', area: 'Administración' });
  const [newCollection, setNewCollection] = useState({ monto: 0, metodo: 'Transferencia', registradoPor: 'Contabilidad' });
  const [comprobanteFile, setComprobanteFile] = useState<File | null>(null);

  // Date Filters
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/finances');
      if (!res.ok) throw new Error(`Error ${res.status}: ${res.statusText}`);
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error('Error al cargar datos financieros:', err);
      alert('❌ Error al conectar con el servidor. Verifique que el servidor esté funcionando.');
    } finally {
      setLoading(false);
    }
  };

  const { metrics, budgets, bankAccounts, debts, expenses = [], incomes = [], accountsReceivable = [], accountsPayable = [] } = data || {};

  const filteredIncomes = useMemo(() => {
    if (!incomes) return [];
    return incomes.filter((inc: any) => {
      const dateStr = inc.date || inc.createdAt;
      if (!dateStr) return true;
      const date = new Date(dateStr).toISOString().split('T')[0];
      if (filterStartDate && date < filterStartDate) return false;
      if (filterEndDate && date > filterEndDate) return false;
      return true;
    });
  }, [incomes, filterStartDate, filterEndDate]);

  const filteredIncomesTotal = useMemo(() => {
    return filteredIncomes.reduce((sum: number, inc: any) => sum + (inc.total || 0), 0);
  }, [filteredIncomes]);

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Validar campos requeridos
      if (!newExpense.area) {
        alert("❌ Debe seleccionar un área.");
        return;
      }
      if (!newExpense.amount || newExpense.amount <= 0) {
        alert("❌ Debe ingresar un monto válido.");
        return;
      }
      if (!newExpense.details) {
        alert("❌ Debe ingresar una justificación del gasto.");
        return;
      }

      // ADVERTENCIA (no bloquea): presupuesto del área
      const presupuestoArea = budgets.find((b: any) => b.area === newExpense.area);
      if (presupuestoArea) {
        const disponible = presupuestoArea.limit - presupuestoArea.spent;
        if (newExpense.amount > disponible) {
          const confirmar = confirm(
            `⚠️ ADVERTENCIA: Presupuesto insuficiente para ${newExpense.area}.\n\n` +
            `Límite: $${presupuestoArea.limit.toLocaleString()}\n` +
            `Gastado: $${presupuestoArea.spent.toLocaleString()}\n` +
            `Disponible: $${disponible.toLocaleString()}\n` +
            `Solicitado: $${newExpense.amount.toLocaleString()}\n\n` +
            `¿Desea enviar la solicitud para aprobación del Administrador?`
          );
          if (!confirmar) return;
        }
      } else {
        const confirmar = confirm(
          `⚠️ ADVERTENCIA: No existe un presupuesto definido para el área "${newExpense.area}".\n\n` +
          `¿Desea enviar la solicitud para aprobación del Administrador?`
        );
        if (!confirmar) return;
      }

      // Enviar como PENDIENTE_APROBACION — El administrador debe aprobar
      const res = await fetch('/api/finances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newExpense, estado: 'PENDIENTE_APROBACION' })
      });
      const result = await res.json();
      
      if (res.ok) {
        alert("✅ Solicitud de gasto enviada.\n\nEstado: PENDIENTE DE APROBACIÓN\nEl administrador debe autorizar este gasto antes de ser ejecutado.");
        setShowExpenseModal(false);
        fetchData();
      } else {
        alert("❌ Error: " + (result.error || "No se pudo registrar el gasto. Verifique los datos."));
      }
    } catch (err) {
      alert("❌ Error de conexión al servidor.");
    }
  };

  const handleCollectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReceivable) return;
    try {
      const formData = new FormData();
      formData.append('saleId', selectedReceivable.id);
      formData.append('monto', newCollection.monto.toString());
      formData.append('metodo', newCollection.metodo);
      formData.append('registradoPor', newCollection.registradoPor);
      if (comprobanteFile) {
        formData.append('comprobante', comprobanteFile);
      }
      const res = await fetch('/api/sales/payments', { method: 'POST', body: formData });
      if (res.ok) {
        alert("✅ Abono/Pago registrado correctamente.");
        setShowCollectionModal(false);
        setComprobanteFile(null);
        fetchData();
      } else {
        const err = await res.json();
        alert("❌ Error: " + (err?.error || "No se pudo registrar."));
      }
    } catch { alert("❌ Error de conexión."); }
  };

  const handleGenericCreate = async (action: string, payload: any) => {
    try {
      // Validar campos requeridos según acción
      if (action === 'CREATE_BUDGET') {
        if (!payload.area?.trim()) { alert("❌ Debe ingresar un nombre de área."); return; }
        if (!payload.startDate) { alert("❌ Debe seleccionar una fecha de inicio."); return; }
        if (!payload.endDate) { alert("❌ Debe seleccionar una fecha de finalización."); return; }
        if (!payload.limit || payload.limit <= 0) { alert("❌ Debe ingresar un monto límite válido."); return; }
      }
      if (action === 'CREATE_DEBT') {
        if (!payload.name?.trim()) { alert("❌ Debe ingresar un nombre para el préstamo."); return; }
        if (!payload.total || payload.total <= 0) { alert("❌ Debe ingresar un monto total válido."); return; }
        if (!payload.nextPayment || payload.nextPayment <= 0) { alert("❌ Debe ingresar una cuota mensual válida."); return; }
        if (!payload.dueDate) { alert("❌ Debe seleccionar una fecha de vencimiento."); return; }
      }
      if (action === 'CREATE_PAYABLE') {
        if (!payload.proveedor?.trim()) { alert("❌ Debe ingresar un proveedor o concepto."); return; }
        if (!payload.monto || payload.monto <= 0) { alert("❌ Debe ingresar un monto válido."); return; }
        if (!payload.fechaVence) { alert("❌ Debe seleccionar una fecha de vencimiento."); return; }
      }
      const res = await fetch('/api/finances/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, payload })
      });
      if (res.ok) {
        alert(`✅ Registro exitoso.`);
        setShowExpenseModal(false);
        setShowBudgetModal(false);
        setShowDebtModal(false);
        setShowPayableModal(false);
        fetchData();
      } else {
        const err = await res.json().catch(() => ({}));
        alert(`❌ Error: ${err.error || err.message || 'No se pudo completar la operación.'}`);
      }
    } catch (err) {
      alert("❌ Error de conexión al servidor.");
    }
  };

  const handleUpdatePayableStatus = async (id: string, nuevoEstado: string) => {
    const res = await fetch('/api/finances/manage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'UPDATE_PAYABLE_STATUS', payload: { id, estado: nuevoEstado } })
    });
    if (res.ok) {
      alert(`✅ Estado actualizado a ${nuevoEstado}.`);
      fetchData();
    } else {
      alert("❌ Error al actualizar el estado.");
    }
  };

  const handleCreateBank = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/bank-accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newBank)
      });
      if (res.ok) {
        alert("✅ Cuenta bancaria inicializada.");
        setShowBankModal(false);
        fetchData();
      } else {
        const result = await res.json();
        alert("❌ Error: " + (result?.error || "No se pudo registrar la cuenta."));
      }
    } catch (err) {
      alert("❌ Error de conexión.");
    }
  };

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center min-h-[600px]">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary"></div>
          <RefreshCw className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 text-primary animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-10 animate-in fade-in duration-700 w-full">
      
      {/* HEADER BAR (FULL WIDTH) */}
      <div className="flex items-center justify-between">
         <div className="flex items-center gap-6">
            <div className="w-1.5 h-12 bg-primary rounded-full" />
            <div>
               <h1 className="text-5xl font-black dark:text-white tracking-tighter leading-none capitalize italic">
                 {activeTab.replace('-', ' ')} <span className="text-primary italic">V11</span>
               </h1>
               <p className="text-[10px] font-black text-zinc-500 mt-2 uppercase tracking-widest flex items-center gap-2">
                 <RefreshCw className="w-3 h-3 text-primary" /> Sincronización en tiempo real activa
               </p>
            </div>
         </div>
      </div>

      {/* ACCIÓN PRINCIPAL MOVIDA A CADA PESTAÑA RESPECTIVA */}


      {/* CONTENT AREA (REMOVED INTERNAL SIDEBAR) */}
      <div className="flex-1 space-y-10">
        
        {activeTab === 'resumen' && (
          <div className="space-y-10">

            {/* FILA 1: MÉTRICAS PRINCIPALES */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <MetricBox label="Ventas Cobradas" amount={metrics.ingresosCobrados} icon={TrendingUp} type="positive" subLabel="Dinero ingresado" />
              <MetricBox label="Costo Mercadería" amount={metrics.costoVentas} icon={ShoppingBag} type="negative" subLabel="Costo de lo vendido" />
              <MetricBox label="Utilidad Bruta" amount={metrics.utilidadBruta} icon={Target} type="positive" subLabel="Ganancia real" />
              <MetricBox label="Gastos Operativos" amount={metrics.totalEgresos} icon={TrendingDown} type="negative" subLabel="Egresos registrados" />
              <MetricBox label="Por Cobrar" amount={metrics.porCobrar} icon={Clock} type="warning" subLabel="Créditos pendientes" />
            </div>

            {/* FILA 2: UTILIDAD NETA + BANCOS */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
               
               {/* UTILIDAD NETA – INDICADOR MAESTRO */}
               <div className="xl:col-span-2 premium-gradient p-12 rounded-[3rem] text-white shadow-2xl shadow-primary/25 relative overflow-hidden flex flex-col justify-between min-h-[420px]">
                  <div className="absolute top-0 right-0 p-12 opacity-10 scale-150 rotate-12"><Calculator className="w-64 h-64" /></div>
                  
                  <div>
                     <p className="text-[10px] font-black uppercase tracking-widest opacity-70 mb-2">Fórmula: (Ventas - Costos) - Gastos - Cuotas Bancarias</p>
                     <div className="flex items-center gap-3 mb-6">
                        <div className="w-8 h-8 rounded-full bg-white/25 flex items-center justify-center -rotate-45"><ArrowRight className="w-5 h-5 text-white"/></div>
                        <p className="text-sm font-black uppercase tracking-widest text-white italic">Utilidad Neta del Período</p>
                     </div>
                     <h2 className="text-8xl font-black tracking-tighter leading-none">${metrics.utilidadNeta.toLocaleString()}</h2>
                  </div>

                  {/* DESGLOSE DE CÁLCULO */}
                  <div className="mt-8 grid grid-cols-4 gap-4">
                     {[
                       { label: 'Ingresos', val: metrics.ingresosCobrados, color: 'text-emerald-400' },
                       { label: 'Costos', val: metrics.costoVentas, color: 'text-rose-400' },
                       { label: 'Gastos', val: metrics.totalEgresos, color: 'text-amber-400' },
                       { label: 'Cuotas', val: metrics.cuotasBancarias, color: 'text-rose-400' },
                     ].map(item => (
                       <div key={item.label} className="bg-white/5 p-4 rounded-2xl border border-white/5">
                          <p className="text-[9px] font-black uppercase tracking-widest opacity-40 mb-1">{item.label}</p>
                          <p className={`text-lg font-black tracking-tighter ${item.color}`}>${item.val.toLocaleString()}</p>
                       </div>
                     ))}
                  </div>

                  {/* ÚLTIMAS VENTAS (INGRESOS GENERADOS) */}
                  <div className="mt-8 bg-white/5 p-6 rounded-3xl border border-white/10">
                     <div className="flex justify-between items-center mb-4">
                        <h4 className="text-xs font-black uppercase tracking-widest text-primary italic">Últimas Ventas → Ingresos</h4>
                        <div className="px-3 py-1 bg-white/10 rounded-full text-[9px] font-bold">{data.salesCount} ventas</div>
                     </div>
                     <div className="space-y-2 max-h-[180px] overflow-y-auto">
                        {(data.accountsReceivable || []).slice(0, 5).map((s: any) => (
                           <div key={s.id} className="flex justify-between items-center p-3 hover:bg-white/5 rounded-xl transition-all group">
                              <div className="flex items-center gap-3">
                                 <div className={`w-2 h-2 rounded-full ${s.estado === 'PAGADO' ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'}`} />
                                 <p className="text-xs font-bold truncate max-w-[180px]">{s.client?.nombre || 'Consumidor Final'}</p>
                                 <span className="text-[9px] font-mono opacity-30">#{s.facturaNo}</span>
                              </div>
                              <div className="flex items-center gap-3">
                                 <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${s.estado === 'PAGADO' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                                    {s.estado === 'PAGADO' ? '→ BANCO' : 'CRÉDITO'}
                                 </span>
                                 <p className="text-sm font-black text-white">${s.total.toLocaleString()}</p>
                              </div>
                           </div>
                        ))}
                     </div>
                  </div>
               </div>

               {/* CUENTAS BANCARIAS – DONDE ESTÁ EL DINERO */}
               <div className="bg-white dark:bg-zinc-900/50 p-10 rounded-[3rem] border border-zinc-100 dark:border-zinc-800 glass-morphism shadow-sm flex flex-col">
                  <div className="flex justify-between items-center mb-6">
                     <div>
                        <h4 className="text-xl font-black uppercase tracking-tighter italic dark:text-white">Dónde Está el Dinero</h4>
                        <p className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest mt-1">Saldos bancarios reales</p>
                     </div>
                     <Landmark className="w-8 h-8 text-primary/30" />
                  </div>

                  {/* TOTAL CONSOLIDADO */}
                  <div className="bg-emerald-50 dark:bg-emerald-900/20 p-6 rounded-3xl mb-6 border border-emerald-200/50 dark:border-emerald-800/30">
                     <p className="text-[9px] font-black text-emerald-600 uppercase tracking-widest mb-1">Consolidado Total</p>
                     <p className="text-4xl font-black tracking-tighter text-emerald-700 dark:text-emerald-400">
                        ${bankAccounts.reduce((sum: number, b: any) => sum + b.balance, 0).toLocaleString()}
                     </p>
                  </div>

                  <div className="space-y-4 flex-1 overflow-y-auto">
                    {bankAccounts.map((b: any) => (
                      <div key={b.id} className="flex items-center justify-between p-5 bg-zinc-50 dark:bg-zinc-800/30 rounded-2xl border border-transparent hover:border-primary/30 group transition-all">
                        <div className="flex items-center gap-4">
                           <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all">
                              <Landmark className="w-5 h-5" />
                           </div>
                           <div>
                              <p className="text-sm font-black italic">{b.name}</p>
                              <p className="text-[9px] font-bold text-zinc-400 uppercase">{b.type}</p>
                           </div>
                        </div>
                        <div className="text-right">
                           <p className="text-xl font-black tracking-tighter">${b.balance.toLocaleString()}</p>
                           {b.lastMove && <p className="text-[8px] font-bold text-zinc-400 mt-1 truncate max-w-[120px]">{b.lastMove}</p>}
                        </div>
                      </div>
                    ))}
                    {bankAccounts.length === 0 && (
                      <div className="p-8 text-center border-2 border-dashed rounded-2xl text-zinc-400 text-xs font-black uppercase italic">
                         Crea tu primera cuenta bancaria o de efectivo
                      </div>
                    )}
                  </div>
               </div>
            </div>
          </div>
        )}

        {activeTab === 'ingresos' && (
           <div className="bg-white dark:bg-zinc-900 rounded-[3rem] border border-zinc-100 dark:border-zinc-800 shadow-xl overflow-hidden p-10">
              <div className="flex justify-between items-center mb-10">
                 <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-emerald-500 flex items-center justify-center rounded-2xl">
                       <TrendingUp className="text-white w-6 h-6"/>
                    </div>
                    <h3 className="text-2xl font-black italic uppercase">Registro de Ingresos <span className="text-emerald-500">(Ventas y Cobros)</span></h3>
                 </div>
                  <div className="flex items-center gap-6">
                     <div className="text-right">
                        <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Total en Período</p>
                        <p className="text-2xl font-black text-emerald-500 tracking-tighter">${filteredIncomesTotal.toLocaleString()}</p>
                     </div>
                  </div>
               </div>

               <DateFilter 
                  start={filterStartDate} 
                  end={filterEndDate} 
                  onStart={setFilterStartDate} 
                  onEnd={setFilterEndDate} 
               />

               <table className="w-full">
                  <thead>
                     <tr className="text-left text-[10px] font-black uppercase tracking-widest text-zinc-400 border-b border-zinc-100 dark:border-zinc-800">
                        <th className="px-6 py-6 font-black">Fecha</th>
                        <th className="px-6 py-6 font-black">Cliente / Concepto</th>
                        <th className="px-6 py-6 font-black">Factura</th>
                        <th className="px-6 py-6 font-black text-center">Estado</th>
                        <th className="px-6 py-6 text-right font-black">Monto Total</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-50 dark:divide-zinc-800">
                     {filteredIncomes.map((inc: any) => (
                       <tr key={inc.id} className="group hover:bg-zinc-50/50 dark:hover:bg-zinc-800/20 transition-all font-bold text-xs">
                          <td className="px-6 py-8 text-zinc-400">{new Date(inc.date || inc.createdAt).toLocaleDateString()}</td>
                          <td className="px-6 py-8 italic font-black text-emerald-600">{inc.client?.nombre || 'Consumidor Final'}</td>
                          <td className="px-6 py-8 dark:text-zinc-300 font-mono text-[10px] opacity-60">#{inc.facturaNo || inc.id}</td>
                          <td className="px-6 py-8 text-center">
                            <span className={`px-3 py-1 text-[9px] font-black uppercase rounded-full ${inc.estado === 'PAGADO' ? 'bg-emerald-500/20 text-emerald-500' : 'bg-amber-500/20 text-amber-500'}`}>
                              {inc.estado}
                            </span>
                          </td>
                          <td className="px-6 py-8 text-right font-black text-emerald-500 text-lg tracking-tighter">${inc.total.toLocaleString()}</td>
                       </tr>
                     ))}
                     {(!filteredIncomes || filteredIncomes.length === 0) && (
                       <tr>
                         <td colSpan={5} className="px-6 py-16 text-center text-zinc-400 font-black uppercase text-xs italic">
                           No hay ingresos registrados para este período
                         </td>
                       </tr>
                     )}
                  </tbody>
               </table>
           </div>
        )}

        {activeTab === 'gastos' && (
           <div className="bg-white dark:bg-zinc-900 rounded-[3rem] border border-zinc-100 dark:border-zinc-800 shadow-xl overflow-hidden p-10">
              <div className="flex justify-between items-center mb-10">
                 <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-primary flex items-center justify-center rounded-2xl">
                       <Receipt className="text-white w-6 h-6"/>
                    </div>
                    <h3 className="text-2xl font-black italic uppercase">Registro Maestro de Egresos</h3>
                 </div>
                 <button 
                   onClick={() => setShowExpenseModal(true)}
                   className="flex items-center gap-3 px-8 py-4 bg-zinc-950 dark:bg-zinc-800 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-all shadow-xl"
                 >
                   <Plus className="w-4 h-4 text-primary" /> REGISTRAR GASTO
                 </button>
              </div>
              <table className="w-full">
                 <thead>
                    <tr className="text-left text-[10px] font-black uppercase tracking-widest text-zinc-400 border-b border-zinc-100 dark:border-zinc-800">
                       <th className="px-6 py-6 font-black">Fecha</th>
                       <th className="px-6 py-6 font-black">Área Solicitante</th>
                       <th className="px-6 py-6 font-black">Justificación</th>
                       <th className="px-6 py-6 font-black">Cuenta Origen</th>
                       <th className="px-6 py-6 text-right font-black">Importe</th>
                    </tr>
                 </thead>
                  <tbody className="divide-y divide-zinc-50 dark:divide-zinc-800">
                     {expenses.map((e: any) => (
                       <tr key={e.id} className="group hover:bg-zinc-50/50 dark:hover:bg-zinc-800/20 transition-all font-bold text-xs">
                          <td className="px-6 py-8 text-zinc-400">{new Date(e.date).toLocaleDateString()}</td>
                          <td className="px-6 py-8 italic font-black text-primary">{e.area}</td>
                          <td className="px-6 py-8 dark:text-zinc-300 max-w-sm truncate">{e.details}</td>
                          <td className="px-6 py-8 text-zinc-500 uppercase font-black text-[10px]">{e.bankAccount?.name}</td>
                          <td className="px-6 py-8 text-right font-black text-rose-500 text-lg tracking-tighter">${e.amount.toLocaleString()}</td>
                       </tr>
                     ))}
                     {expenses.length === 0 && (
                       <tr>
                         <td colSpan={5} className="px-6 py-16 text-center text-zinc-400 font-black uppercase text-xs italic">
                           No hay egresos registrados
                         </td>
                       </tr>
                     )}
                  </tbody>
              </table>
           </div>
        )}

        {activeTab === 'presupuestos' && (
          <div className="space-y-6">
             <div className="flex justify-between items-center">
                <div>
                   <h3 className="text-3xl font-black uppercase italic dark:text-white">Presupuestos <span className="text-primary">Mensuales</span></h3>
                   <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mt-1">Control de gastos por área y período</p>
                </div>
                <button onClick={() => setShowBudgetModal(true)} className="flex items-center gap-3 px-8 py-4 bg-primary text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-all shadow-xl">
                   <Plus className="w-4 h-4" /> Nuevo Presupuesto
                </button>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
                {budgets.map((b: any) => {
                   const pct = b.limit > 0 ? (b.spent / b.limit) * 100 : 0;
                   const isOverBudget = pct > 90;
                   return (
                     <div key={b.id} className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 p-8 rounded-[2.5rem] shadow-sm flex flex-col justify-between hover:border-primary transition-all group overflow-hidden relative">
                        <div className="absolute -top-10 -right-10 w-40 h-40 bg-primary/5 rounded-full blur-3xl" />
                        <div>
                           {/* HEADER: Área + Estado */}
                           <div className="flex justify-between items-start mb-6">
                              <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800 group-hover:bg-primary transition-colors">
                                 <BarChart3 className="w-7 h-7 text-zinc-400 group-hover:text-white" />
                              </div>
                              <span className={`text-[9px] font-black uppercase px-3 py-1.5 rounded-xl ${isOverBudget ? 'bg-rose-500 text-white' : 'bg-emerald-500/10 text-emerald-500'}`}>
                                {pct.toFixed(0)}% Usado
                              </span>
                           </div>

                           {/* NOMBRE DEL ÁREA */}
                           <h4 className="text-2xl font-black mb-1 dark:text-white uppercase italic tracking-tighter">{b.area}</h4>

                           {/* MES / PERÍODO */}
                           <div className="flex items-center gap-2 mb-6">
                              <Calendar className="w-3 h-3 text-primary" />
                              <p className="text-[10px] font-black text-primary uppercase tracking-widest">
                                 {b.mes || 'Sin período'}
                              </p>
                           </div>

                           {/* MONTOS */}
                           <div className="flex items-baseline gap-3 mb-4">
                              <p className="text-3xl font-black tracking-tighter">${b.spent.toLocaleString()}</p>
                              <p className="text-xs text-zinc-400 font-bold opacity-60">/ ${b.limit.toLocaleString()}</p>
                           </div>

                           {/* FECHAS */}
                           <div className="flex gap-4 text-[9px] font-bold text-zinc-400 uppercase tracking-widest mb-6">
                              <span>Inicio: {b.startDate ? new Date(b.startDate).toLocaleDateString() : '-'}</span>
                              <span>Fin: {b.endDate ? new Date(b.endDate).toLocaleDateString() : '-'}</span>
                           </div>
                        </div>

                        {/* BARRA DE PROGRESO */}
                        <div className="w-full h-3 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden border p-0.5">
                           <div className={`h-full ${isOverBudget ? 'bg-rose-500' : 'bg-primary'} transition-all duration-1000 rounded-full`} style={{ width: `${Math.min(pct, 100)}%` }} />
                        </div>

                        {/* SALDO DISPONIBLE */}
                        <div className="mt-4 flex justify-between text-[9px] font-black uppercase tracking-widest">
                           <span className="text-zinc-400">Disponible</span>
                           <span className={isOverBudget ? 'text-rose-500' : 'text-emerald-500'}>${Math.max(b.limit - b.spent, 0).toLocaleString()}</span>
                        </div>
                     </div>
                   );
                })}
             </div>
          </div>
        )}

        {/* ... Other tabs like 'por-cobrar', 'por-pagar', 'bancos', 'autorizaciones' follow the same pattern ... */}
        {activeTab === 'por-cobrar' && (
           <div className="bg-white dark:bg-zinc-900 rounded-[3rem] border border-zinc-100 dark:border-zinc-800 shadow-xl overflow-hidden p-10">
              <div className="flex justify-between items-center mb-10">
                 <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-amber-500 flex items-center justify-center rounded-2xl">
                       <Clock className="text-white w-6 h-6"/>
                    </div>
                    <div>
                      <h3 className="text-2xl font-black italic uppercase">Cuentas por Cobrar <span className="text-amber-500">(Créditos)</span></h3>
                      <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mt-1">Créditos de clientes pendientes</p>
                    </div>
                 </div>
              </div>
              <table className="w-full">
                 <thead>
                    <tr className="text-left text-[10px] font-black uppercase tracking-widest text-zinc-400 border-b border-zinc-100 dark:border-zinc-800">
                       <th className="px-6 py-6 font-black">Fecha Venta</th>
                       <th className="px-6 py-6 font-black">Cliente</th>
                       <th className="px-6 py-6 font-black">Factura</th>
                       <th className="px-6 py-6 font-black text-center">Estado</th>
                       <th className="px-6 py-6 text-right font-black">Monto Adeudado</th>
                       <th className="px-6 py-6 text-center font-black opacity-50">Acción</th>
                    </tr>
                 </thead>
                 <tbody className="divide-y divide-zinc-50 dark:divide-zinc-800">
                    {accountsReceivable.map((inc: any) => {
                      const prevPaid = inc.payments?.reduce((s:number,p:any)=>s+p.monto, 0) || 0;
                      return (
                      <tr key={inc.id} className="group hover:bg-zinc-50/50 dark:hover:bg-zinc-800/20 transition-all font-bold text-xs">
                         <td className="px-6 py-8 text-zinc-400">{new Date(inc.date || inc.createdAt).toLocaleDateString()}</td>
                         <td className="px-6 py-8 italic font-black text-amber-600">{inc.client?.nombre || 'Consumidor Final'}</td>
                         <td className="px-6 py-8 dark:text-zinc-300 font-mono text-[10px] opacity-60">#{inc.facturaNo || inc.id}</td>
                         <td className="px-6 py-8 text-center">
                           <span className="px-3 py-1 text-[9px] font-black uppercase rounded-full bg-amber-500/20 text-amber-500">
                             {inc.estado}
                           </span>
                           {prevPaid > 0 && <p className="text-[8px] text-emerald-500 mt-1 uppercase">Abonado: ${prevPaid.toLocaleString()}</p>}
                         </td>
                         <td className="px-6 py-8 text-right font-black text-amber-500 text-lg tracking-tighter">${inc.total.toLocaleString()}</td>
                         <td className="px-6 py-8 text-center">
                           <div className="flex flex-col gap-2 items-center">
                             <button onClick={() => { setSelectedReceivable(inc); setNewCollection({...newCollection, monto: inc.total - prevPaid}); setShowCollectionModal(true); }} className="px-5 py-2 bg-amber-500 text-white rounded-xl text-[9px] uppercase font-black tracking-widest hover:bg-amber-600 transition-all shadow-xl shadow-amber-500/20">Abonar</button>
                             
                             {inc.payments && inc.payments.length > 0 && (
                               <div className="flex flex-col gap-1 mt-2">
                                 {inc.payments.map((p: any) => (
                                   <div key={p.id} className="flex items-center gap-2 text-[8px] bg-zinc-50 dark:bg-zinc-800 p-1.5 rounded-lg border border-zinc-100 dark:border-zinc-700">
                                     <span className="text-zinc-400 font-black">{new Date(p.fecha).toLocaleDateString()}</span>
                                     <span className="font-black text-emerald-600">${p.monto.toLocaleString()}</span>
                                     {p.comprobanteUrl && (
                                       <a href={p.comprobanteUrl} target="_blank" className="text-blue-500 hover:text-blue-600 flex items-center gap-1 font-black uppercase text-[7px] border-l border-zinc-200 pl-2">
                                         <FileText size={8}/> Ver
                                       </a>
                                     )}
                                   </div>
                                 ))}
                               </div>
                             )}
                           </div>
                         </td>
                      </tr>
                    )})}
                    {(!accountsReceivable || accountsReceivable.length === 0) && (
                      <tr>
                        <td colSpan={6} className="px-6 py-16 text-center text-zinc-400 font-black uppercase text-xs italic">
                          No hay cuentas por cobrar pendientes
                        </td>
                      </tr>
                    )}
                 </tbody>
              </table>
           </div>
        )}

        {activeTab === 'por-pagar' && (
           <div className="bg-white dark:bg-zinc-900 rounded-[3rem] border border-zinc-100 dark:border-zinc-800 shadow-xl overflow-hidden p-10">
              <div className="flex justify-between items-center mb-10">
                 <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-rose-500 flex items-center justify-center rounded-2xl">
                       <ShoppingBag className="text-white w-6 h-6"/>
                    </div>
                    <div>
                      <h3 className="text-2xl font-black italic uppercase">Cuentas por Pagar <span className="text-rose-500">(Gastos y Obligaciones)</span></h3>
                      <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mt-1">Sueldos, Servicios, Deudas autorizadas por el administrador</p>
                    </div>
                 </div>
                 <button 
                   onClick={() => setShowPayableModal(true)}
                   className="flex items-center gap-3 px-8 py-4 bg-zinc-950 dark:bg-zinc-800 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-rose-600 transition-all shadow-xl"
                 >
                   <Plus className="w-4 h-4" /> Registrar Gasto
                 </button>
              </div>
              <table className="w-full">
                 <thead>
                    <tr className="text-left text-[10px] font-black uppercase tracking-widest text-zinc-400 border-b border-zinc-100 dark:border-zinc-800">
                       <th className="px-6 py-6 font-black">Vencimiento</th>
                       <th className="px-6 py-6 font-black">Proveedor / Concepto</th>
                       <th className="px-6 py-6 font-black text-center">Referencia</th>
                       <th className="px-6 py-6 font-black text-center">Estado</th>
                       <th className="px-6 py-6 text-right font-black">Monto a Pagar</th>
                    </tr>
                 </thead>
                 <tbody className="divide-y divide-zinc-50 dark:divide-zinc-800">
                    {accountsPayable.map((p: any) => (
                      <tr key={p.id} className="group hover:bg-zinc-50/50 dark:hover:bg-zinc-800/20 transition-all font-bold text-xs">
                         <td className="px-6 py-8 text-zinc-400">{new Date(p.fechaVence).toLocaleDateString()}</td>
                         <td className="px-6 py-8 italic font-black text-rose-500">{p.proveedor}</td>
                         <td className="px-6 py-8 dark:text-zinc-300 text-center font-mono text-[10px] opacity-60">{p.facturaRef}</td>
                         <td className="px-6 py-8 text-center">
                           <span className="px-3 py-1 text-[9px] font-black uppercase rounded-full bg-amber-500/20 text-amber-500">
                             {p.estado}
                           </span>
                         </td>
                         <td className="px-6 py-8 text-right font-black text-rose-500 text-lg tracking-tighter">${p.monto.toLocaleString()}</td>
                      </tr>
                    ))}
                    {(!accountsPayable || accountsPayable.length === 0) && (
                      <tr>
                        <td colSpan={5} className="px-6 py-16 text-center text-zinc-400 font-black uppercase text-xs italic">
                          No hay cuentas por pagar registradas o pendientes
                        </td>
                      </tr>
                    )}
                 </tbody>
              </table>
           </div>
        )}
        {activeTab === 'bancos' && (
          <div className="space-y-10 animate-in fade-in duration-500">
             {/* CUENTAS BANCARIAS */}
             <div>
                <div className="flex justify-between items-center mb-6">
                   <h3 className="text-3xl font-black uppercase italic dark:text-white">Cuentas Bancarias <span className="text-primary">& Efectivo</span></h3>
                   <button 
                     onClick={() => setShowBankModal(true)}
                     className="flex items-center gap-3 px-8 py-4 bg-primary text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-all shadow-xl shadow-primary/20"
                   >
                     <Plus className="w-4 h-4" /> Registrar cuenta
                   </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                   {bankAccounts.map((b: any) => (
                     <div key={b.id} className="bg-white dark:bg-zinc-900 rounded-[3rem] border border-zinc-100 dark:border-zinc-800 hover:border-primary/40 transition-all group relative overflow-hidden shadow-sm flex flex-col">
                        
                        <div className="p-8 pb-6 border-b border-zinc-100 dark:border-zinc-800/50">
                           <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10"><Landmark className="w-32 h-32" /></div>
                           <div className="flex justify-between items-start mb-6">
                              <div className="px-4 py-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full text-[10px] font-black uppercase tracking-widest text-primary">{b.type}</div>
                              {b.lastDigits && <span className="text-[10px] font-bold text-zinc-400">****-{b.lastDigits}</span>}
                           </div>
                           <h4 className="text-2xl font-black italic mb-1 dark:text-white capitalize">{b.name}</h4>
                           <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-6">{b.banco}</p>
                           
                           <p className="text-5xl font-black tracking-tighter text-zinc-950 dark:text-white">${b.balance.toLocaleString()}</p>
                        </div>
                        
                        <div className="p-8 flex-1 bg-zinc-50 dark:bg-zinc-800/20">
                           <p className="text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-4 flex items-center gap-2">
                             <History className="w-3 h-3" /> Últimos Movimientos
                           </p>
                           
                           <div className="space-y-4">
                             {b.movements && b.movements.length > 0 ? (
                               b.movements.slice(0, 3).map((mov: any) => (
                                 <div key={mov.id} className="flex justify-between items-center text-[10px] font-bold pb-4 border-b border-dashed border-zinc-200 dark:border-zinc-800 last:border-0 last:pb-0">
                                   <div className="flex-1 truncate mr-4">
                                      <p className="text-zinc-800 dark:text-zinc-200 uppercase truncate">{mov.concepto}</p>
                                      <p className="text-zinc-400 text-[8px] mt-0.5">{new Date(mov.fecha).toLocaleDateString()}</p>
                                   </div>
                                   <div className={`text-right text-xs font-black ${mov.tipo === 'INGRESO' ? 'text-emerald-500' : 'text-rose-500'}`}>
                                      {mov.tipo === 'INGRESO' ? '+' : '-'}${mov.monto.toLocaleString()}
                                   </div>
                                 </div>
                               ))
                             ) : (
                               <p className="text-[10px] font-bold text-zinc-400 italic">No hay movimientos recientes.</p>
                             )}
                           </div>
                        </div>

                     </div>
                   ))}
                   {bankAccounts.length === 0 && (
                     <div className="col-span-full p-16 border-4 border-dashed rounded-[3rem] text-center text-zinc-400 font-black uppercase text-sm italic">
                        Aún no has registrado cuentas bancarias
                     </div>
                   )}
                </div>
             </div>
             {/* PRÉSTAMOS BANCARIOS */}
             <div>
                <div className="flex justify-between items-center mb-6">
                   <div>
                      <h3 className="text-3xl font-black uppercase italic dark:text-white">Préstamos <span className="text-rose-500">Bancarios</span></h3>
                      <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mt-1">Obligaciones financieras activas</p>
                   </div>
                   <button 
                     onClick={() => setShowDebtModal(true)}
                     className="flex items-center gap-3 px-8 py-4 bg-zinc-950 dark:bg-zinc-800 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-rose-600 transition-all shadow-xl"
                   >
                     <Plus className="w-4 h-4" /> Nuevo Préstamo
                   </button>
                </div>

                {debts.length > 0 ? (
                  <div className="bg-white dark:bg-zinc-900 rounded-[2.5rem] border border-zinc-100 dark:border-zinc-800 overflow-hidden shadow-sm">
                     <table className="w-full">
                        <thead className="bg-zinc-50 dark:bg-zinc-800/30">
                           <tr className="text-left text-[9px] font-black uppercase tracking-widest text-zinc-400">
                              <th className="px-8 py-5">Concepto</th>
                              <th className="px-8 py-5">Entidad</th>
                              <th className="px-8 py-5">Tipo</th>
                              <th className="px-8 py-5 text-right">Deuda Total</th>
                              <th className="px-8 py-5 text-right">Cuota Mensual</th>
                              <th className="px-8 py-5 text-center">Progreso</th>
                              <th className="px-8 py-5">Vencimiento</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-50 dark:divide-zinc-800">
                           {debts.map((d: any) => {
                             const pctPaid = d.total > 0 ? (d.paid / d.total) * 100 : 0;
                             return (
                               <tr key={d.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/20 transition-all group">
                                  <td className="px-8 py-6">
                                     <p className="font-black text-sm italic dark:text-white">{d.name}</p>
                                  </td>
                                  <td className="px-8 py-6 text-xs font-black text-zinc-500 uppercase">{d.entidad}</td>
                                  <td className="px-8 py-6">
                                     <span className="px-3 py-1 bg-rose-50 dark:bg-rose-500/10 text-rose-600 text-[9px] font-black uppercase rounded-full">{d.type}</span>
                                  </td>
                                  <td className="px-8 py-6 text-right text-lg font-black tracking-tighter dark:text-white">${d.total.toLocaleString()}</td>
                                  <td className="px-8 py-6 text-right text-lg font-black text-rose-500 tracking-tighter">${d.nextPayment.toLocaleString()}</td>
                                  <td className="px-8 py-6">
                                     <div className="flex items-center gap-3">
                                        <div className="flex-1 h-2.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                                           <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${pctPaid}%` }} />
                                        </div>
                                        <span className="text-[9px] font-black text-zinc-400 min-w-[35px] text-right">{pctPaid.toFixed(0)}%</span>
                                     </div>
                                  </td>
                                  <td className="px-8 py-6 text-xs font-bold text-zinc-400">{new Date(d.dueDate).toLocaleDateString()}</td>
                               </tr>
                             );
                           })}
                        </tbody>
                     </table>

                     {/* RESUMEN DE DEUDA */}
                     <div className="bg-rose-50 dark:bg-rose-950/20 p-8 border-t border-rose-100 dark:border-rose-900/30 flex justify-between items-center">
                        <div>
                           <p className="text-[9px] font-black text-rose-600 uppercase tracking-widest">Total Mensual en Cuotas</p>
                           <p className="text-3xl font-black text-rose-600 tracking-tighter">
                              ${debts.reduce((sum: number, d: any) => sum + d.nextPayment, 0).toLocaleString()}
                           </p>
                        </div>
                        <div className="text-right">
                           <p className="text-[9px] font-black text-zinc-400 uppercase">Deuda Total Acumulada</p>
                           <p className="text-xl font-black text-zinc-600 dark:text-zinc-300 tracking-tighter">
                              ${debts.reduce((sum: number, d: any) => sum + d.total, 0).toLocaleString()}
                           </p>
                        </div>
                     </div>
                  </div>
                ) : (
                  <div className="p-16 border-4 border-dashed border-rose-200 dark:border-rose-900/30 rounded-[3rem] text-center space-y-4">
                     <Building2 className="w-16 h-16 text-zinc-300 mx-auto" />
                     <p className="font-black text-zinc-400 uppercase text-sm italic">Sin obligaciones bancarias registradas</p>
                     <button onClick={() => setShowDebtModal(true)} className="px-8 py-3 bg-primary text-white rounded-2xl font-black text-[10px] uppercase shadow-lg shadow-primary/25">
                        Registrar Primer Préstamo
                     </button>
                  </div>
                )}
             </div>
          </div>
        )}
        {activeTab === 'autorizaciones' && (
           <div className="p-16 border-4 border-dashed border-primary/20 rounded-[4rem] text-center space-y-8 bg-black/5">
              <ShieldAlert className="w-24 h-24 text-primary animate-pulse mx-auto opacity-80" />
              <h3 className="text-5xl font-black italic dark:text-white">Panel de <span className="text-primary italic">Autorización Suprema</span></h3>
              <p className="text-sm font-bold text-zinc-500 max-w-xl mx-auto uppercase tracking-widest leading-loose opacity-60">
                 Cualquier movimiento que exceda el presupuesto anual o supere los $500 requiere su firma digital administrativa para ser dispersado.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto pt-10">
                 <div className="bg-white dark:bg-zinc-900 border-2 border-zinc-100 dark:border-zinc-800 p-10 rounded-[3rem] text-left flex justify-between items-center group cursor-pointer hover:border-primary transition-all shadow-xl">
                    <div>
                       <p className="text-[10px] font-black text-primary uppercase mb-3">Solicitudes de Gasto</p>
                       <h4 className="text-5xl font-black dark:text-white tracking-tighter">0</h4>
                    </div>
                    <UserCheck className="w-12 h-12 text-zinc-200 group-hover:text-primary transition-colors" />
                 </div>
                 <div className="bg-white dark:bg-zinc-900 border-2 border-zinc-100 dark:border-zinc-800 p-10 rounded-[3rem] text-left flex justify-between items-center group cursor-pointer hover:border-primary transition-all shadow-xl">
                    <div>
                       <p className="text-[10px] font-black text-amber-500 uppercase mb-3">Ajustes Presupuesto</p>
                       <h4 className="text-5xl font-black dark:text-white tracking-tighter">0</h4>
                    </div>
                    <CheckCircle className="w-12 h-12 text-zinc-200 group-hover:text-amber-500 transition-colors" />
                 </div>
              </div>
           </div>
        )}

      </div>

      {/* MODALS */}
      {showExpenseModal && (() => {
        const selectedBudget = budgets.find((b: any) => b.area === newExpense.area);
        const disponible = selectedBudget ? selectedBudget.limit - selectedBudget.spent : 0;
        const excede = newExpense.amount > disponible && selectedBudget;

        return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-zinc-950/90 backdrop-blur-xl">
           <div className="bg-white dark:bg-zinc-900 w-full max-w-xl rounded-[3rem] overflow-hidden border border-white/10 shadow-3xl animate-in zoom-in-95">
              <div className="p-8 border-b border-zinc-100 dark:border-zinc-800 flex justify-between bg-amber-50 dark:bg-amber-950/20">
                 <div>
                    <h3 className="font-black text-2xl uppercase tracking-tighter italic leading-none">SOLICITAR <span className="text-amber-600 italic">GASTO</span></h3>
                    <p className="text-[9px] font-bold text-zinc-400 mt-2 uppercase tracking-widest flex items-center gap-2">
                       <ShieldAlert className="w-3 h-3 text-amber-500" /> Requiere aprobación del Administrador
                    </p>
                 </div>
                 <button onClick={() => setShowExpenseModal(false)} className="p-3 hover:bg-rose-500 hover:text-white rounded-2xl transition-all"><X/></button>
              </div>
              <form onSubmit={handleCreateExpense} className="p-10 space-y-6 font-black">
                 {/* ÁREA + INDICADOR DE PRESUPUESTO */}
                 <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4">Área del Gasto</label>
                    <select required className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-5 font-black outline-none appearance-none" onChange={e => setNewExpense({...newExpense, area: e.target.value})}>
                       <option value="">Seleccione Área...</option>
                       {budgets.map((b: any) => <option key={b.id} value={b.area}>{b.area} — Disponible: ${(b.limit - b.spent).toLocaleString()}</option>)}
                    </select>
                 </div>

                 {/* PRESUPUESTO EN VIVO */}
                 {selectedBudget && (
                   <div className={`p-5 rounded-2xl border-2 ${excede ? 'bg-rose-50 dark:bg-rose-950/20 border-rose-300' : 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-300'}`}>
                      <div className="flex justify-between items-center mb-3">
                         <p className="text-[9px] font-black uppercase tracking-widest opacity-60">Presupuesto: {selectedBudget.area} {selectedBudget.mes ? `(${selectedBudget.mes})` : ''}</p>
                         <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${excede ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-white'}`}>
                           {excede ? 'EXCEDE' : 'OK'}
                         </span>
                      </div>
                      <div className="grid grid-cols-3 gap-4 text-center">
                         <div>
                            <p className="text-[8px] text-zinc-400 uppercase font-bold">Límite</p>
                            <p className="text-lg font-black">${selectedBudget.limit.toLocaleString()}</p>
                         </div>
                         <div>
                            <p className="text-[8px] text-zinc-400 uppercase font-bold">Gastado</p>
                            <p className="text-lg font-black text-amber-600">${selectedBudget.spent.toLocaleString()}</p>
                         </div>
                         <div>
                            <p className="text-[8px] text-zinc-400 uppercase font-bold">Disponible</p>
                            <p className={`text-lg font-black ${excede ? 'text-rose-500' : 'text-emerald-600'}`}>${disponible.toLocaleString()}</p>
                         </div>
                      </div>
                      <div className="w-full h-2 bg-zinc-200 rounded-full mt-3 overflow-hidden">
                         <div className={`h-full rounded-full ${(selectedBudget.spent / selectedBudget.limit * 100) > 90 ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min((selectedBudget.spent / selectedBudget.limit) * 100, 100)}%` }} />
                      </div>
                   </div>
                 )}

                 <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-3">
                       <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4">Importe $</label>
                       <input required type="number" step="0.01" className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-5 font-black outline-none focus:ring-4 focus:ring-primary/20 text-xl" onChange={e => setNewExpense({...newExpense, amount: parseFloat(e.target.value)})}/>
                    </div>
                     <div className="space-y-3">
                        <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4">Fecha</label>
                        <input type="date" className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-5 font-black outline-none" defaultValue={newExpense.date} onChange={e => setNewExpense({...newExpense, date: e.target.value})} />
                     </div>
                 </div>
                 <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4">Cuenta Bancaria (Origen)</label>
                    <select required className="w-full bg-primary/10 border-2 border-primary/20 rounded-2xl p-5 font-black outline-none" onChange={e => setNewExpense({...newExpense, bankAccountId: e.target.value})}>
                       <option value="">Seleccione Banco...</option>
                       {bankAccounts.map((b: any) => <option key={b.id} value={b.id}>{b.name} (${b.balance.toLocaleString()})</option>)}
                    </select>
                 </div>
                 <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4">Justificación</label>
                    <textarea required className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-5 min-h-[100px] outline-none text-sm" placeholder="Motivo del gasto..." onChange={e => setNewExpense({...newExpense, details: e.target.value})}/>
                 </div>
                 <button type="submit" className="w-full py-5 bg-amber-600 text-white font-black rounded-3xl shadow-xl uppercase tracking-widest text-xs hover:bg-amber-700 transition-all flex items-center justify-center gap-3">
                    <ShieldAlert className="w-4 h-4" /> ENVIAR PARA APROBACIÓN
                 </button>
              </form>
           </div>
        </div>
        );
      })()}

      {/* MODAL: PRESUPUESTO MENSUAL */}
      {showBudgetModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-zinc-950/90 backdrop-blur-xl">
           <div className="bg-white dark:bg-zinc-900 w-full max-w-xl rounded-[3rem] overflow-hidden border border-white/10 shadow-3xl animate-in zoom-in-95">
              <div className="p-10 border-b border-zinc-100 dark:border-zinc-800 flex justify-between bg-emerald-50 dark:bg-emerald-950/20">
                 <div>
                    <h3 className="font-black text-3xl uppercase tracking-tighter italic leading-none">NUEVO <span className="text-primary italic">PRESUPUESTO</span></h3>
                    <p className="text-[10px] font-bold text-zinc-400 mt-2 uppercase tracking-widest">Asignar límite mensual por área</p>
                 </div>
                 <button onClick={() => setShowBudgetModal(false)} className="p-3 hover:bg-rose-500 hover:text-white rounded-2xl transition-all"><X/></button>
              </div>
              <form onSubmit={(e) => { e.preventDefault(); handleGenericCreate('CREATE_BUDGET', newBudget); }} className="p-12 space-y-6">
                 <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-3">
                       <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Área Operativa</label>
                       <input required placeholder="Ej: Marketing, Logística" className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-5 font-black outline-none" onChange={e => setNewBudget({...newBudget, area: e.target.value})}/>
                    </div>
                    <div className="space-y-3">
                       <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Mes del Presupuesto</label>
                       <select className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-5 font-black outline-none appearance-none" onChange={e => setNewBudget({...newBudget, mes: e.target.value})}>
                          <option value="">Seleccione mes...</option>
                          {['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'].map(m => (
                            <option key={m} value={`${m} 2026`}>{m} 2026</option>
                          ))}
                       </select>
                    </div>
                 </div>
                 <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Monto Límite del Mes $</label>
                    <input required type="number" step="0.01" placeholder="5000" className="w-full bg-emerald-50 dark:bg-emerald-950/20 border-2 border-emerald-200 dark:border-emerald-800/30 rounded-2xl p-5 font-black outline-none text-xl text-emerald-700" onChange={e => setNewBudget({...newBudget, limit: parseFloat(e.target.value)})}/>
                 </div>
                 <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-3">
                       <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Fecha de Inicio</label>
                       <input required type="date" className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-5 font-black outline-none" onChange={e => setNewBudget({...newBudget, startDate: e.target.value})}/>
                    </div>
                    <div className="space-y-3">
                       <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Fecha de Finalización</label>
                       <input required type="date" className="w-full bg-rose-50 dark:bg-rose-950/20 border-2 border-rose-200 dark:border-rose-800/30 rounded-2xl p-5 font-black outline-none" onChange={e => setNewBudget({...newBudget, endDate: e.target.value})}/>
                    </div>
                 </div>
                 <div className="flex gap-4 pt-4">
                    <button type="button" onClick={() => setShowBudgetModal(false)} className="flex-1 py-5 bg-zinc-100 dark:bg-zinc-800 rounded-2xl font-black uppercase text-xs">Cancelar</button>
                    <button type="submit" className="flex-1 py-5 bg-primary text-white rounded-2xl font-black uppercase text-xs hover:bg-emerald-600 transition-all shadow-xl shadow-primary/20">
                      Crear Presupuesto
                    </button>
                 </div>
              </form>
           </div>
        </div>
      )}

      {/* MODAL: PRÉSTAMO BANCARIO */}
      {showDebtModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-zinc-950/90 backdrop-blur-xl">
           <div className="bg-white dark:bg-zinc-900 w-full max-w-xl rounded-[3rem] overflow-hidden border border-white/10 shadow-3xl animate-in zoom-in-95">
              <div className="p-10 border-b border-zinc-100 dark:border-zinc-800 flex justify-between bg-rose-50 dark:bg-rose-950/20">
                 <div>
                    <h3 className="font-black text-3xl uppercase tracking-tighter italic leading-none">NUEVO <span className="text-rose-500 italic">PRÉSTAMO</span></h3>
                    <p className="text-[10px] font-bold text-zinc-400 mt-2 uppercase tracking-widest">Registrar obligación bancaria</p>
                 </div>
                 <button onClick={() => setShowDebtModal(false)} className="p-3 hover:bg-rose-500 hover:text-white rounded-2xl transition-all"><X/></button>
              </div>
              <div className="p-12 space-y-6">
                 <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Nombre del Préstamo</label>
                    <input required placeholder="Ej: Crédito Vehicular 2026" className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-5 font-black outline-none" onChange={e => setNewDebt({...newDebt, name: e.target.value})}/>
                 </div>
                 <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-3">
                       <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Monto Total $</label>
                       <input required type="number" step="0.01" placeholder="50000" className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-5 font-black outline-none text-xl" onChange={e => setNewDebt({...newDebt, total: parseFloat(e.target.value)})}/>
                    </div>
                    <div className="space-y-3">
                       <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Cuota Mensual $</label>
                       <input required type="number" step="0.01" placeholder="850" className="w-full bg-rose-50 dark:bg-rose-950/20 border-2 border-rose-200 dark:border-rose-800/30 rounded-2xl p-5 font-black outline-none text-xl text-rose-600" onChange={e => setNewDebt({...newDebt, nextPayment: parseFloat(e.target.value)})}/>
                    </div>
                 </div>
                 <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-3">
                       <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Tipo de Crédito</label>
                       <select className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-5 font-black outline-none appearance-none" onChange={e => setNewDebt({...newDebt, type: e.target.value})}>
                          <option value="Préstamo">Préstamo Bancario</option>
                          <option value="Tarjeta">Tarjeta de Crédito</option>
                          <option value="Línea">Línea de Crédito</option>
                          <option value="Hipoteca">Hipotecario</option>
                          <option value="Vehicular">Vehicular</option>
                       </select>
                    </div>
                    <div className="space-y-3">
                       <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Fecha Vencimiento</label>
                       <input required type="date" className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-5 font-black outline-none" onChange={e => setNewDebt({...newDebt, dueDate: e.target.value})}/>
                    </div>
                 </div>
                 <div className="flex gap-4 pt-4">
                    <button onClick={() => setShowDebtModal(false)} className="flex-1 py-5 bg-zinc-100 dark:bg-zinc-800 rounded-2xl font-black uppercase text-xs">Cancelar</button>
                    <button 
                      onClick={() => handleGenericCreate('CREATE_DEBT', newDebt)} 
                      className="flex-1 py-5 bg-rose-600 text-white rounded-2xl font-black uppercase text-xs hover:bg-rose-700 transition-all shadow-xl shadow-rose-500/20"
                    >
                      Registrar Préstamo
                    </button>
                 </div>
              </div>
           </div>
        </div>
      )}

      {/* MODAL: NUEVA CUENTA BANCARIA */}
      {showBankModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-zinc-950/90 backdrop-blur-xl">
           <div className="bg-white dark:bg-zinc-900 w-full max-w-xl rounded-[3rem] overflow-hidden border border-white/10 shadow-3xl animate-in zoom-in-95">
              <div className="p-10 border-b border-zinc-100 dark:border-zinc-800 flex justify-between bg-emerald-50 dark:bg-emerald-950/20">
                 <div>
                    <h3 className="font-black text-3xl uppercase tracking-tighter italic leading-none">AGREGAR <span className="text-emerald-600 italic">CUENTA</span></h3>
                    <p className="text-[10px] font-bold text-emerald-600/60 mt-2 uppercase tracking-widest">Crear nueva cuenta bancaria / efectivo</p>
                 </div>
                 <button onClick={() => setShowBankModal(false)} className="p-3 hover:bg-rose-500 hover:text-white rounded-2xl transition-all"><X/></button>
              </div>
              <form onSubmit={handleCreateBank} className="p-12 space-y-6">
                 <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Nombre (Ej: Cuenta corriente principal)</label>
                    <input required className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-5 font-black outline-none" onChange={e => setNewBank({...newBank, name: e.target.value})}/>
                 </div>
                 <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-3">
                       <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Banco</label>
                       <input required placeholder="Ej: Banco Pichincha" className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-5 font-black outline-none" onChange={e => setNewBank({...newBank, banco: e.target.value})}/>
                    </div>
                    <div className="space-y-3">
                       <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Tipo</label>
                       <select className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-5 font-black outline-none appearance-none" onChange={e => setNewBank({...newBank, type: e.target.value})}>
                          <option value="Corriente">Corriente</option>
                          <option value="Ahorros">Ahorros</option>
                          <option value="Efectivo">Efectivo</option>
                       </select>
                    </div>
                 </div>
                 <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-3">
                       <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Últimos 4 dígitos</label>
                       <input placeholder="Ej: 1234" maxLength={4} className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-5 font-black outline-none" onChange={e => setNewBank({...newBank, lastDigits: e.target.value})}/>
                    </div>
                    <div className="space-y-3">
                       <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Saldo inicial ($)</label>
                       <input required type="number" step="0.01" placeholder="0.00" className="w-full bg-emerald-50 dark:bg-emerald-950/20 border-2 border-emerald-200 dark:border-emerald-800/30 rounded-2xl p-5 font-black outline-none text-xl" onChange={e => setNewBank({...newBank, balance: parseFloat(e.target.value)})}/>
                    </div>
                 </div>
                 
                 <div className="flex gap-4 pt-4">
                    <button type="button" onClick={() => setShowBankModal(false)} className="flex-1 py-5 bg-zinc-100 dark:bg-zinc-800 rounded-2xl font-black uppercase text-xs">Cancelar</button>
                    <button 
                      type="submit"
                      className="flex-1 py-5 bg-primary text-white rounded-2xl font-black uppercase text-xs hover:bg-emerald-500 hover:text-white transition-all shadow-xl"
                    >
                      Registrar Cuenta
                    </button>
                 </div>
              </form>
           </div>
        </div>
      )}

      {/* MODAL: CUENTA POR PAGAR */}
      {showPayableModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-zinc-950/90 backdrop-blur-xl">
           <div className="bg-white dark:bg-zinc-900 w-full max-w-xl rounded-[3rem] overflow-hidden border border-white/10 shadow-3xl animate-in zoom-in-95">
              <div className="p-10 border-b border-zinc-100 dark:border-zinc-800 flex justify-between bg-zinc-50 dark:bg-zinc-800/20">
                 <div>
                    <h3 className="font-black text-3xl uppercase tracking-tighter italic leading-none">NUEVA <span className="text-rose-500 italic">CUENTA POR PAGAR</span></h3>
                    <p className="text-[10px] font-bold text-zinc-400 mt-2 uppercase tracking-widest">Registrar obligación autorizada por administrador</p>
                 </div>
                 <button onClick={() => setShowPayableModal(false)} className="p-3 hover:bg-rose-500 hover:text-white rounded-2xl transition-all"><X/></button>
              </div>
              <div className="p-12 space-y-6">
                 <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Proveedor / Empleado / Concepto</label>
                    <input required placeholder="Ej: Pago Servicios Básicos, Nómina Marzo" className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-5 font-black outline-none" onChange={e => setNewPayable({...newPayable, proveedor: e.target.value})}/>
                 </div>
                 <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-3">
                       <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Factura Ref. / Código</label>
                       <input placeholder="Ej: FAC-001" className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-5 font-black outline-none" onChange={e => setNewPayable({...newPayable, facturaNo: e.target.value})}/>
                    </div>
                    <div className="space-y-3">
                       <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Monto a Pagar $</label>
                       <input required type="number" step="0.01" placeholder="0.00" className="w-full bg-rose-50 dark:bg-rose-950/20 border-2 border-rose-200 dark:border-rose-800/30 rounded-2xl p-5 font-black outline-none text-xl text-rose-600" onChange={e => setNewPayable({...newPayable, monto: parseFloat(e.target.value)})}/>
                    </div>
                 </div>
                 <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-3">
                       <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Fecha de Vencimiento / Pago</label>
                       <input required type="date" className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-5 font-black outline-none" onChange={e => setNewPayable({...newPayable, fechaVence: e.target.value})}/>
                    </div>
                    <div className="space-y-3">
                       <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Área Asignada</label>
                       <input placeholder="Ej: Administración" className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-5 font-black outline-none" onChange={e => setNewPayable({...newPayable, area: e.target.value})}/>
                    </div>
                 </div>
                 <div className="flex gap-4 pt-4">
                    <button onClick={() => setShowPayableModal(false)} className="flex-1 py-5 bg-zinc-100 dark:bg-zinc-800 rounded-2xl font-black uppercase text-xs hover:bg-zinc-200 transition-all">Cancelar</button>
                    <button 
                      onClick={() => handleGenericCreate('CREATE_PAYABLE', newPayable)} 
                      className="flex-1 py-5 bg-rose-600 text-white rounded-2xl font-black uppercase text-xs hover:bg-rose-700 transition-all shadow-xl shadow-rose-600/20"
                    >
                      Crear Registro
                    </button>
                 </div>
              </div>
           </div>
        </div>
      )}

      {/* MODAL: COLLECT PAYMENT (ABONAR / PAGAR) */}
      {showCollectionModal && selectedReceivable && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-zinc-950/90 backdrop-blur-xl">
           <div className="bg-white dark:bg-zinc-900 w-full max-w-xl rounded-[3rem] overflow-hidden border border-white/10 shadow-3xl animate-in zoom-in-95">
              <div className="p-10 border-b border-zinc-100 dark:border-zinc-800 flex justify-between bg-amber-50 dark:bg-amber-950/20">
                 <div>
                    <h3 className="font-black text-3xl uppercase tracking-tighter italic leading-none">REGISTRAR <span className="text-amber-500 italic">PAGO</span></h3>
                    <p className="text-[10px] font-bold text-zinc-400 mt-2 uppercase tracking-widest">Factura #{selectedReceivable.facturaNo || selectedReceivable.id}</p>
                 </div>
                 <button onClick={() => setShowCollectionModal(false)} className="p-3 hover:bg-rose-500 hover:text-white rounded-2xl transition-all"><X/></button>
              </div>
              <form onSubmit={handleCollectionSubmit} className="p-12 space-y-6">
                 <div className="flex justify-between items-center mb-6 bg-zinc-50 dark:bg-zinc-800/30 p-6 rounded-2xl">
                    <div>
                       <p className="text-[9px] font-black text-zinc-400 uppercase">Total Factura</p>
                       <p className="text-xl font-black">${selectedReceivable.total.toLocaleString()}</p>
                    </div>
                    {(() => {
                      const p = selectedReceivable.payments?.reduce((s:number,p:any)=>s+p.monto, 0) || 0;
                      return p > 0 ? (
                        <div className="text-right">
                           <p className="text-[9px] font-black text-amber-500 uppercase">Restante</p>
                           <p className="text-xl font-black text-amber-500">${(selectedReceivable.total - p).toLocaleString()}</p>
                        </div>
                      ) : null;
                    })()}
                 </div>

                 <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-3">
                       <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Monto a Abonar $</label>
                       <input required type="number" step="0.01" className="w-full bg-amber-50 dark:bg-amber-950/20 border-2 border-amber-200 dark:border-amber-800/30 rounded-2xl p-5 font-black outline-none text-xl text-amber-600" value={newCollection.monto} onChange={e => setNewCollection({...newCollection, monto: parseFloat(e.target.value)})}/>
                    </div>
                    <div className="space-y-3">
                       <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Método de Pago</label>
                       <select required className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-5 font-black outline-none appearance-none" value={newCollection.metodo} onChange={e => setNewCollection({...newCollection, metodo: e.target.value})}>
                          <option value="Efectivo">Efectivo</option>
                          <option value="Transferencia">Transferencia Bancaria</option>
                          <option value="Tarjeta">Tarjeta (Crédito/Débito)</option>
                       </select>
                    </div>
                 </div>

                 {(newCollection.metodo.includes('Transferencia') || newCollection.metodo.includes('Tarjeta')) && (
                   <div className="space-y-3">
                      <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Comprobante (Obligatorio para {newCollection.metodo})</label>
                      <input 
                        required 
                        type="file" 
                        accept="image/*,.pdf" 
                        onChange={e => {
                          if (e.target.files && e.target.files.length > 0) {
                             setComprobanteFile(e.target.files[0]);
                          }
                        }}
                        className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-4 font-medium text-xs outline-none file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-primary file:text-white hover:file:bg-primary/80 transition-all cursor-pointer"
                      />
                   </div>
                 )}

                 <div className="flex gap-4 pt-4">
                    <button type="button" onClick={() => setShowCollectionModal(false)} className="flex-1 py-5 bg-zinc-100 dark:bg-zinc-800 rounded-2xl font-black uppercase text-xs hover:bg-zinc-200 transition-all">Cancelar</button>
                    <button type="submit" className="flex-1 py-5 bg-amber-500 text-white rounded-2xl font-black uppercase text-xs hover:bg-amber-600 transition-all shadow-xl shadow-amber-500/20">
                      Registrar Abono
                    </button>
                 </div>
              </form>
           </div>
        </div>
      )}

    </div>
  );
}
