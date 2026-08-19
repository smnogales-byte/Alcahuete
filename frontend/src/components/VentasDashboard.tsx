'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams } from '@/lib/useSearchParams';
import { ShoppingCart, User, Search, Plus, Trash2, CreditCard, Banknote, Landmark, FileText, CheckCircle2, AlertCircle, X, ChevronDown, PackageOpen, Barcode, History, LayoutDashboard, Database, Download, Image as ImageIcon, Camera } from 'lucide-react';
import { Client, Product, Variant } from '@/lib/types';
import { BrowserMultiFormatReader } from '@zxing/library';

// Las tipologías ahora se cargan dinámicamente desde los Ajustes del Administrador.

export default function VentasDashboard() {
  const searchParams = useSearchParams();
  const activeTab = searchParams.get('tab') || 'pos';

  const [clients, setClients] = useState<Client[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<any[]>([]);
  
  // Modals
  const [newClientModal, setNewClientModal] = useState(false);
  const [newClientData, setNewClientData] = useState({ 
    nombre: '', 
    segundoNombre: '',
    apellidos: '',
    cedula: '',
    correo: '',
    telefono: '',
    direccion: '',
    tipo: 'final', 
    credito: false, 
    monto: 500, 
    plazo: 30 
  });

  const [settings, setSettings] = useState<Record<string, string>>({});
  
  const clientTypes = useMemo(() => [
    { id: 'final', label: 'Consumidor Final', discount: Number(settings['discount_final'] ?? 0) },
    { id: 'retail', label: 'Minorista', discount: Number(settings['discount_retail'] ?? 0) },
    { id: 'wholesale', label: 'Mayorista', discount: Number(settings['discount_wholesale'] ?? 27) },
    { id: 'distributor', label: 'Distribuidor', discount: Number(settings['discount_distributor'] ?? 33) },
  ], [settings]);

  const [searchQuery, setSearchQuery] = useState("");
  const [clientSearch, setClientSearch] = useState("");

  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scannerControlsRef = useRef<any>(null);
  const lastScannedRef = useRef<{ sku: string; time: number } | null>(null);

  const fetchSales = () => fetch('/api/sales').then(res => res.json()).then(setSales);

  useEffect(() => {
    fetch('/api/clients').then(res => res.json()).then(setClients);
    fetch('/api/products').then(res => res.json()).then(setProducts);
    fetch('/api/settings').then(res => res.json()).then(data => {
      setSettings(data);
      if (data.iva_rate) setIvaRate(Number(data.iva_rate));
    });
    fetchSales();
  }, []);

  const [showCollectionModal, setShowCollectionModal] = useState(false);
  const [selectedSale, setSelectedSale] = useState<any>(null);
  const [newCollection, setNewCollection] = useState({ monto: 0, metodo: 'Transferencia', registradoPor: 'Vendedor' });
  const [comprobanteFile, setComprobanteFile] = useState<File | null>(null);

  const [showCreditNoteModal, setShowCreditNoteModal] = useState(false);
  const [creditNoteData, setCreditNoteData] = useState({ monto: 0, motivo: '' });
  const [selectedNCItems, setSelectedNCItems] = useState<{[itemId: string]: {cantidad: number, precio: number, name: string}}>({});

  useEffect(() => {
    const total = Object.values(selectedNCItems).reduce((acc, item) => acc + (item.precio * item.cantidad), 0);
    setCreditNoteData(prev => ({ ...prev, monto: total }));
  }, [selectedNCItems]);

  const handleCreditNoteRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSale) return;
    try {
      const res = await fetch('/api/solicitudes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipo: 'NOTA_CREDITO',
          usuario: 'Vendedor',
          detalles: `Solicitud de Nota de Crédito para Factura ${selectedSale.facturaNo}. Motivo: ${creditNoteData.motivo}. Productos: ${Object.values(selectedNCItems).map(i => `${i.cantidad}x ${i.name}`).join(', ')}`,
          valorAfectado: JSON.stringify({
             saleId: selectedSale.id,
             monto: creditNoteData.monto,
             motivo: creditNoteData.motivo,
             facturaNo: selectedSale.facturaNo,
             items: selectedNCItems
          })
        })
      });
      if (res.ok) {
        alert("📩 Solicitud de Nota de Crédito enviada al administrador.");
        setShowCreditNoteModal(false);
      } else {
        alert("❌ Error al enviar solicitud.");
      }
    } catch { alert("❌ Error de conexión."); }
  };

  const handleCollectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSale) return;
    try {
      const formData = new FormData();
      formData.append('saleId', selectedSale.id);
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
        fetchSales();
      } else {
        const err = await res.json();
        alert("❌ Error: " + (err?.error || "No se pudo registrar el pago."));
      }
    } catch { alert("❌ Error de conexión al registrar pago."); }
  };

  const [cart, setCart] = useState<any[]>([]);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [selectedClientType, setSelectedClientType] = useState<string>('final');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'transfer' | 'credit'>('cash');
  const [ivaRate, setIvaRate] = useState<number>(0.15); // Default 15%
  const parseImages = (imgStr: string | undefined | null): string[] => {
     if (!imgStr) return [];
     try { return JSON.parse(imgStr); } catch { return [imgStr]; }
  };

  const addToCart = (p: Product, v: Variant) => {
     if (v.stock <= 0) return alert("❌ Variante agotada en la Bodega.");
     
     const existing = cart.find(c => c.variantId === v.id);
     if (existing) {
        if (existing.cantidad >= v.stock) return alert("❌ Has alcanzado el límite físico en repisa.");
        setCart(cart.map(c => c.variantId === v.id ? { ...c, cantidad: c.cantidad + 1 } : c));
     } else {
        const images = parseImages(v.imagenUrl);
        setCart([...cart, {
           variantId: v.id,
           productId: p.id,
           nombre: p.nombre,
           sku: v.sku,
           variante: `${v.color} - ${v.talla}${v.tamano ? ` (${v.tamano})` : ''}`,
           precio: v.precioVenta,
           cantidad: 1,
           maxStock: v.stock,
           imagen: images[0] || null
        }]);
     }
     setSearchQuery("");
  };

  const findVariantBySku = (sku: string) => {
     const clean = sku.trim();
     const foundP = products.find(p => p.variants.some(v => v.sku.toLowerCase() === clean.toLowerCase()));
     if (!foundP) return null;
     const foundV = foundP.variants.find(v => v.sku.toLowerCase() === clean.toLowerCase());
     return foundV ? { product: foundP, variant: foundV } : null;
  };

  const handleBarcodeSubmit = (e: React.KeyboardEvent<HTMLInputElement>) => {
     if (e.key === 'Enter') {
        const found = findVariantBySku(searchQuery);
        if (found) addToCart(found.product, found.variant);
        else alert("❌ Producto no encontrado con ese código SKU.");
     }
  };

  const stopCamera = () => {
     try { scannerControlsRef.current?.stop(); } catch { /* noop */ }
     scannerControlsRef.current = null;
     setCameraModalOpen(false);
     setCameraError("");
  };

  const handleScanResult = (text: string) => {
     const now = Date.now();
     const last = lastScannedRef.current;
     if (last && last.sku === text && now - last.time < 3000) return;
     lastScannedRef.current = { sku: text, time: now };
     const found = findVariantBySku(text);
     if (found) {
        addToCart(found.product, found.variant);
        stopCamera();
        alert(`✅ ${found.product.nombre} agregado al carrito.`);
     } else {
        alert("❌ Producto no encontrado con ese código SKU.");
     }
  };

  useEffect(() => {
     if (!cameraModalOpen) return;
     let cancelled = false;
     let controls: any = null;
     const video = videoRef.current;
     if (!video) return;
     const reader = new BrowserMultiFormatReader();
     (async () => {
        try {
           controls = await reader.decodeFromConstraints(
              { audio: false, video: { facingMode: 'environment' } },
              video,
              (result) => { if (!cancelled && result && result.getText()) handleScanResult(result.getText()); }
           );
           scannerControlsRef.current = controls;
        } catch (e: any) {
           if (!cancelled) {
              setCameraModalOpen(false);
              setCameraError((e?.message || e)?.toString() || "No se pudo acceder a la cámara.");
           }
        }
     })();
     return () => {
        cancelled = true;
        try { controls?.stop(); } catch { /* noop */ }
        scannerControlsRef.current = null;
     };
  }, [cameraModalOpen]);

  const updateCartQty = (variantId: string, d: number) => {
     setCart(cart.map(c => {
        if (c.variantId === variantId) {
           const newQ = c.cantidad + d;
           if (newQ > c.maxStock) { alert("⚠️ Repisa vacía (No hay suficiente Stock físico)."); return { ...c, cantidad: c.maxStock }; }
           if (newQ <= 0) return c; 
           return { ...c, cantidad: newQ };
        }
        return c;
     }));
  };

  const setCartQty = (variantId: string, q: number) => {
     setCart(cart.map(c => {
        if (c.variantId === variantId) {
           let newQ = q;
           if (newQ > c.maxStock) { 
             alert(`⚠️ Solo hay ${c.maxStock} unidades en stock.`); 
             newQ = c.maxStock;
           }
           if (newQ < 1) newQ = 1; 
           return { ...c, cantidad: newQ };
        }
        return c;
     }));
  };

  const downloadImage = async (url: string, name: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${name}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error('Error downloading image:', error);
      window.open(url, '_blank');
    }
  };

  const totals = useMemo(() => {
    const subtotal = cart.reduce((acc, item) => acc + (item.precio * item.cantidad), 0);
    const isFinal = selectedClientType === 'final';
    const typeDiscount = clientTypes.find(t => t.id === selectedClientType)?.discount || 0;
    const clientExtraDiscount = isFinal ? 0 : (selectedClient?.descuentoExtra || 0);
    const totalDiscountRate = isFinal ? 0 : (typeDiscount + clientExtraDiscount) / 100;
    
    const discountAmount = subtotal * totalDiscountRate;
    const subtotalWithDiscount = subtotal - discountAmount;
    const ivaAmount = subtotalWithDiscount * ivaRate;
    const total = subtotalWithDiscount + ivaAmount;

    return { subtotal, discountAmount, ivaAmount, total, discountPct: isFinal ? 0 : (typeDiscount + clientExtraDiscount) };
  }, [cart, selectedClientType, selectedClient, ivaRate]);

  const canUseCredit = selectedClient?.creditoAprobado && totals.total <= (selectedClient.montoMaximo || 0);

  const handleCheckout = async () => {
    if (!selectedClient || cart.length === 0) return alert('❌ Selecciona un cliente y productos para facturar.');
    
    const res = await fetch('/api/sales', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
         clientId: selectedClient.id,
         total: totals.total,
         iva: totals.ivaAmount,
         metodo: paymentMethod,
         items: cart
      })
    });

    if (res.ok) {
       alert('✅ ¡Factura Electrónica Emitida y Stock Descontado Oficialmente!');
       setCart([]); 
       setSelectedClient(null);
       fetch('/api/products').then(res => res.json()).then(setProducts); 
    } else {
       alert('❌ Error de sistema al facturar: Verifique inventario o servidor.');
    }
  };

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientData.nombre || !newClientData.cedula || !newClientData.apellidos) return alert("❌ Cédula, Nombre y Apellidos son obligatorios.");

    // WORKFLOW: If the client is NOT "final" or requests credit, it must go through Admin Approval (Solicitud)
    if (newClientData.tipo !== 'final' || newClientData.credito) {
       const details = `Registro de Cliente ${newClientData.tipo.toUpperCase()}: ${newClientData.nombre} ${newClientData.apellidos}. ID: ${newClientData.cedula}. ${newClientData.credito ? 'SOLICITA CRÉDITO DE $' + newClientData.monto : 'Sin Crédito'}.`;
       
       const res = await fetch('/api/solicitudes', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({
            tipo: 'registro_cliente',
            usuario: 'Vendedor Web',
            detalles: details,
            valorAfectado: JSON.stringify(newClientData)
         })
       });

       if (res.ok) {
          alert("✅ Solicitud enviada al Administrador. El cliente aparecerá en el sistema una vez sea aprobado.");
          setNewClientModal(false);
          setNewClientData({ 
            nombre: '', segundoNombre: '', apellidos: '', cedula: '', correo: '', telefono: '', direccion: '',
            tipo: 'final', credito: false, monto: 500, plazo: 30 
          });
          return;
       }
    }

    // Direct save for Final Consumers
    const res = await fetch('/api/clients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre: newClientData.nombre,
        segundoNombre: newClientData.segundoNombre,
        apellidos: newClientData.apellidos,
        cedula: newClientData.cedula,
        correo: newClientData.correo,
        telefono: newClientData.telefono,
        direccion: newClientData.direccion,
        tipo: newClientData.tipo,
        creditoAprobado: newClientData.credito,
        montoMaximo: newClientData.monto,
        plazoDias: newClientData.plazo
      })
    });

    if (res.ok) {
      const created = await res.json();
      setClients([...clients, created]);
      setSelectedClient(created);
      setNewClientModal(false);
      setNewClientData({ 
        nombre: '', segundoNombre: '', apellidos: '', cedula: '', correo: '', telefono: '', direccion: '',
        tipo: 'final', credito: false, monto: 500, plazo: 30 
      });
      alert("✅ Nuevo Cliente Acoplado al Sistema.");
    } else {
      alert("❌ Error al crear cliente.");
    }
  };

  const filteredProducts = useMemo(() => {
     if (!searchQuery) return [];
     return products.filter(p => 
        p.nombre.toLowerCase().includes(searchQuery.toLowerCase()) || 
        p.variants.some(v => v.sku.toLowerCase().includes(searchQuery.toLowerCase()))
     );
  }, [searchQuery, products]);

  const resumenContent = (
    <div className="space-y-8 relative">
      <div className="flex justify-between items-center relative z-10">
        <h3 className="text-xl md:text-2xl font-black text-zinc-900 flex items-center gap-3">
          <FileText className="w-6 h-6 md:w-7 md:h-7 text-primary" />
          Resumen
        </h3>
        <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest bg-zinc-100 px-3 py-1 rounded-full border border-zinc-200">Calculadora V11</p>
      </div>

      <div className="space-y-4 pt-4 border-t border-zinc-100 relative z-10">
        <div className="flex justify-between font-bold text-zinc-500">
          <span className="text-sm">Subtotal</span>
          <span className="text-zinc-900">${totals.subtotal.toFixed(2)}</span>
        </div>
        {totals.discountPct > 0 && (
          <div className="flex justify-between font-bold text-emerald-600 bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200">
            <span className="text-sm">Descuento ({totals.discountPct}% Dinámico)</span>
            <span>-${totals.discountAmount.toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between items-center py-2">
          <span className="text-sm font-bold text-zinc-500">Impuesto IVA</span>
          <div className="flex gap-1">
            {[0, 0.12, 0.15].map(rate => (
              <button
                key={rate}
                onClick={() => setIvaRate(rate)}
                className={`w-10 py-1 rounded-lg text-[10px] font-black transition-all ${ivaRate === rate ? 'bg-primary text-white shadow-sm' : 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200'}`}
              >
                {rate * 100}%
              </button>
            ))}
          </div>
        </div>
        <div className="flex justify-between font-bold text-zinc-500">
          <span className="text-sm">Monto IVA</span>
          <span className="text-zinc-900">${totals.ivaAmount.toFixed(2)}</span>
        </div>
        <div className="pt-8 border-t border-zinc-100 flex justify-between items-end">
          <div>
            <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest block mb-2">Cobro Final Client</span>
            <span className="text-4xl md:text-6xl font-black text-primary leading-none tracking-tighter">${totals.total.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <div className="space-y-4 pt-6 relative z-10">
        <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest text-center">Protocolo de Pago</p>
        <div className="grid grid-cols-3 gap-3">
          <button onClick={() => setPaymentMethod('cash')} className={`py-4 flex flex-col items-center gap-2 rounded-2xl border transition-all ${paymentMethod === 'cash' ? 'bg-primary border-primary text-white shadow-lg shadow-primary/20' : 'bg-zinc-50 border-zinc-200 text-zinc-500 hover:bg-zinc-100'}`}>
            <Banknote className="w-5 h-5 font-bold" />
            <span className="text-[9px] font-bold uppercase tracking-widest">Efectivo</span>
          </button>
          <button onClick={() => setPaymentMethod('transfer')} className={`py-4 flex flex-col items-center gap-2 rounded-2xl border transition-all ${paymentMethod === 'transfer' ? 'bg-primary border-primary text-white shadow-lg shadow-primary/20' : 'bg-zinc-50 border-zinc-200 text-zinc-500 hover:bg-zinc-100'}`}>
            <Landmark className="w-5 h-5 font-bold" />
            <span className="text-[9px] font-bold uppercase tracking-widest">Transf.</span>
          </button>
          <button
            disabled={!canUseCredit}
            onClick={() => setPaymentMethod('credit')}
            className={`py-4 flex flex-col items-center gap-2 rounded-2xl border transition-all ${paymentMethod === 'credit' ? 'bg-primary border-primary text-white shadow-lg shadow-primary/20' : 'bg-zinc-50 border-zinc-200 text-zinc-500 hover:bg-zinc-100 disabled:opacity-30 disabled:cursor-not-allowed'}`}
          >
            <div className="relative">
              <CreditCard className="w-5 h-5 font-bold" />
              {!canUseCredit && <X className="absolute -top-1 -right-1 w-3 h-3 text-rose-500" />}
            </div>
            <span className="text-[9px] font-bold uppercase tracking-widest">Crédito</span>
          </button>
        </div>
        {paymentMethod === 'credit' && selectedClient && (
          <div className="p-3 bg-primary/10 rounded-xl border border-primary/20 animate-in slide-in-from-top-2">
            <p className="text-[10px] font-bold text-primary mb-1 uppercase tracking-widest">Crédito Interno OK</p>
            <p className="text-xs text-zinc-600">Línea Disp.: ${(selectedClient.montoMaximo || 0).toLocaleString()} • Plazo: {selectedClient.plazoDias} Días</p>
          </div>
        )}
      </div>

      <button
        onClick={handleCheckout}
        disabled={cart.length === 0 || !selectedClient}
        className="w-full py-5 md:py-6 premium-gradient text-primary-foreground text-lg md:text-xl font-black rounded-2xl shadow-lg shadow-primary/25 relative z-10 transition-all hover:-translate-y-1 active:scale-[0.98] group overflow-hidden disabled:opacity-50 disabled:hover:translate-y-0 disabled:cursor-not-allowed">
        <span className="relative z-10 tracking-widest">EMITIR FACTURA TIPO C</span>
        <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
      </button>

      {!canUseCredit && selectedClient && paymentMethod === 'credit' && (
        <div className="bg-rose-500/10 border border-rose-500/20 p-4 rounded-2xl flex items-center gap-4 text-rose-500 animate-in zoom-in-95">
          <AlertCircle className="w-6 h-6 flex-shrink-0" />
          <p className="text-xs font-bold leading-tight">Monto total de caja excede límite de crédito o Cliente está en Lista de Morosidad.</p>
        </div>
      )}
    </div>
  );

  return (
    <>
      <div className="w-full">
      {activeTab === 'historial' && (
        <div className="space-y-8 animate-in fade-in duration-500">
          <div className="flex items-center justify-between">
             <h2 className="text-4xl font-black text-zinc-900 dark:text-zinc-50 tracking-tight leading-none">
               Historial de <span className="text-primary italic">Facturación</span>
             </h2>
             <div className="p-3 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-100 dark:border-zinc-800 shadow-sm flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary"><History className="w-5 h-5"/></div>
                <div><p className="text-[10px] font-black uppercase text-zinc-400">Total Hoy</p><p className="text-sm font-black dark:text-white">{sales.length} Facturas</p></div>
             </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 rounded-[2.5rem] border border-zinc-100 dark:border-zinc-800 shadow-xl overflow-hidden glass-morphism">
             <table className="w-full">
                <thead className="bg-zinc-50 dark:bg-zinc-800/50">
                   <tr className="text-left text-[10px] font-black uppercase tracking-widest text-zinc-500 px-8">
                      <th className="px-8 py-6">Factura / Fecha</th>
                      <th className="px-8 py-6">Cliente</th>
                      <th className="px-8 py-6 text-right">Total Cobro</th>
                      <th className="px-8 py-6 text-center">Metodo / Estado</th>
                      <th className="px-8 py-6 text-center">Acción / Abono</th>
                   </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/50">
                   {sales.map((s: any) => {
                      const prevPaid = s.payments?.reduce((acc:number,p:any)=>acc+p.monto, 0) || 0;
                      return (
                      <tr key={s.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/20 transition-all">
                         <td className="px-8 py-6">
                            <p className="font-black text-xs !text-primary">{s.facturaNo}</p>
                            <p className="text-[10px] font-bold text-zinc-400 mt-1">{new Date(s.fecha).toLocaleString()}</p>
                         </td>
                         <td className="px-8 py-6 font-bold text-xs dark:text-zinc-200">{s.client?.nombre || 'Consumidor Final'}</td>
                         <td className="px-8 py-6 text-right font-black text-sm dark:text-white">${s.total.toFixed(2)}</td>
                         <td className="px-8 py-6 text-center">
                            <span className="px-3 py-1 bg-zinc-100 dark:bg-zinc-800 text-[9px] font-black uppercase rounded-full block mb-2">{s.metodo}</span>
                            <span className={`px-3 py-1 text-[9px] font-black uppercase rounded-full ${s.estado === 'PAGADO' ? 'bg-emerald-500/20 text-emerald-500' : 'bg-amber-500/20 text-amber-500'}`}>{s.estado}</span>
                            {prevPaid > 0 && s.estado !== 'PAGADO' && <p className="text-[8px] text-emerald-500 mt-2 uppercase">Abonado: ${prevPaid.toLocaleString()}</p>}
                         </td>
                         <td className="px-8 py-6 text-center flex flex-col gap-2 items-center">
                            {s.estado !== 'PAGADO' ? (
                              <button onClick={() => { setSelectedSale(s); setNewCollection({...newCollection, monto: s.total - prevPaid}); setShowCollectionModal(true); }} className="px-4 py-2 bg-primary text-primary-foreground rounded-xl text-[9px] uppercase font-black hover:bg-emerald-600 hover:text-white transition-colors shadow-sm w-full">Ingresar Pago</button>
                            ) : (
                              <span className="text-[10px] text-zinc-400 font-bold italic block mb-2">Factura Saldada</span>
                            )}
                            
                            {s.estado !== 'ANULADO' && (
                              <button 
                                onClick={() => { 
                                  setSelectedSale(s); 
                                  setCreditNoteData({monto: 0, motivo: ''}); 
                                  setSelectedNCItems({});
                                  setShowCreditNoteModal(true); 
                                }}
                                className="px-4 py-2 bg-rose-500/10 text-rose-500 rounded-xl text-[9px] uppercase font-black hover:bg-rose-500 hover:text-white transition-colors w-full border border-rose-500/20"
                              >
                                Solicitar NC
                              </button>
                            )}

                            {s.payments && s.payments.length > 0 && (
                               <div className="flex flex-col gap-1 w-full max-w-[120px]">
                                 {s.payments.map((p: any) => (
                                   <div key={p.id} className="flex items-center justify-between text-[7px] bg-zinc-50 dark:bg-zinc-800 p-1.5 rounded-lg border border-zinc-100 dark:border-zinc-700">
                                     <span className="text-zinc-400">{new Date(p.fecha).toLocaleDateString()}</span>
                                     <span className="font-black text-emerald-600">${p.monto.toLocaleString()}</span>
                                     {p.comprobanteUrl && (
                                       <a href={p.comprobanteUrl} target="_blank" className="text-blue-500 hover:text-blue-600">
                                         <FileText size={8}/>
                                       </a>
                                     )}
                                   </div>
                                 ))}
                               </div>
                            )}
                         </td>
                      </tr>
                   )})}
                </tbody>
             </table>
          </div>
       </div>
      )}

      {activeTab === 'stock' && (
        <div className="space-y-8 animate-in fade-in duration-500">
          <h2 className="text-4xl font-black text-zinc-900 dark:text-zinc-50 tracking-tight leading-none mb-8">
             Consulta de <span className="text-emerald-500 italic">Existencias</span>
          </h2>
          <div className="bg-white dark:bg-zinc-900 rounded-[2.5rem] border border-zinc-100 dark:border-zinc-800 shadow-xl overflow-hidden glass-morphism">
             <table className="w-full">
                <thead className="bg-emerald-500/5 dark:bg-emerald-500/5 border-b dark:border-zinc-800">
                   <tr className="text-left text-[10px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
                      <th className="px-8 py-6">Referencia / SKU</th>
                      <th className="px-8 py-6">Variedad</th>
                      <th className="px-8 py-6 text-center">Disponible</th>
                      <th className="px-8 py-6">Estado</th>
                      <th className="px-8 py-6 text-right">Precio P.V.P</th>
                      <th className="px-8 py-6 text-center">Acción</th>
                   </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/50">
                   {products.map(p => p.variants.map(v => (
                       <tr key={v.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/20 transition-all">
                          <td className="px-8 py-6 font-bold text-xs font-mono">{v.sku}</td>
                          <td className="px-8 py-6">
                             <div className="flex items-center gap-4">
                               <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 overflow-hidden border border-zinc-200 dark:border-zinc-700 flex-shrink-0">
                                  {parseImages(v.imagenUrl).length > 0 ? (
                                     <img src={parseImages(v.imagenUrl)[0]} className="w-full h-full object-cover" alt={v.color} />
                                  ) : (
                                     <div className="w-full h-full flex items-center justify-center"><ImageIcon className="w-4 h-4 opacity-20" /></div>
                                  )}
                               </div>
                               <div>
                                  <p className="font-black text-xs text-zinc-900 dark:text-zinc-100">{p.nombre}</p>
                                  <p className="text-[10px] font-bold text-zinc-400">{v.color} - {v.talla}</p>
                               </div>
                             </div>
                          </td>
                          <td className="px-8 py-6 text-center">
                             <span className={`text-sm font-black ${v.stock <= v.stockMinimo ? 'text-rose-500' : 'text-zinc-600 dark:text-zinc-300'}`}>{v.stock} Und.</span>
                          </td>
                          <td className="px-8 py-6">
                             {v.stock <= 0 ? (
                                <span className="px-3 py-1 bg-rose-500/10 text-rose-500 text-[9px] font-black rounded-full">AGOTADO</span>
                             ) : v.stock <= v.stockMinimo ? (
                                <span className="px-3 py-1 bg-amber-500/10 text-amber-600 text-[9px] font-black rounded-full">CRÍTICO</span>
                             ) : (
                                <span className="px-3 py-1 bg-emerald-500/10 text-emerald-600 text-[9px] font-black rounded-full">STOCK OK</span>
                             )}
                          </td>
                          <td className="px-8 py-6 text-right font-black text-lg text-emerald-600">${v.precioVenta.toFixed(2)}</td>
                          <td className="px-8 py-6 text-center">
                             {parseImages(v.imagenUrl).length > 0 ? (
                                <button 
                                  onClick={() => downloadImage(parseImages(v.imagenUrl)[0], `${v.sku}-${p.nombre}`)}
                                  className="p-2.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 rounded-xl hover:bg-primary hover:text-white transition-all shadow-sm flex items-center justify-center gap-2 mx-auto group/btn"
                                  title="Descargar Foto del Inventario"
                                >
                                   <Download className="w-4 h-4 group-hover/btn:scale-110 transition-transform" />
                                   <span className="text-[10px] font-black uppercase tracking-tighter">Foto</span>
                                </button>
                             ) : (
                                <div className="text-[10px] font-bold text-zinc-400 opacity-40 uppercase tracking-widest italic flex flex-col items-center">
                                   <ImageIcon className="w-3 h-3 mb-0.5" /> No hay foto
                                </div>
                             )}
                          </td>
                       </tr>
                   )))}
                </tbody>
             </table>
          </div>
       </div>
      )}

      {activeTab === 'pos' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 xl:gap-10 max-w-[1700px] mx-auto pb-36 md:pb-24 animate-in slide-in-from-bottom-5 duration-700">
      <div className="md:col-span-2 space-y-6 md:space-y-8">
        <div className="space-y-6">
          <h2 className="text-4xl font-black text-zinc-900 dark:text-zinc-50 tracking-tight leading-none mb-4">
            Terminal POS V11
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {clientTypes.map(type => (
              <button
                key={type.id}
                onClick={() => { setSelectedClientType(type.id); setSelectedClient(null); }}
                className={`px-4 py-4 rounded-2xl border-2 font-black transition-all duration-300 text-left relative overflow-hidden group shadow-sm ${
                  selectedClientType === type.id 
                  ? "border-primary bg-primary/5 text-primary" 
                  : "border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 text-zinc-400 hover:border-zinc-200 dark:hover:border-zinc-700 hover:text-zinc-600"
                }`}
              >
                <p className="text-[10px] uppercase mb-1 tracking-widest font-extrabold opacity-60">Matriz Tipología</p>
                <span className="text-sm">{type.label}</span>
                {type.discount > 0 && (
                  <div className={`mt-2 text-[10px] font-black inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full ${
                    selectedClientType === type.id ? 'bg-primary text-primary-foreground' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400'
                  }`}>
                    -{type.discount}% BASE
                  </div>
                )}
                {selectedClientType === type.id && <CheckCircle2 className="absolute top-4 right-4 w-5 h-5 animate-in zoom-in-50 duration-300" />}
              </button>
            ))}
          </div>
        </div>

        {/* Clients Module */}
        <div className="bg-white dark:bg-zinc-900/50 p-8 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-sm glass-morphism space-y-8">
           <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
             <div className="relative flex-1">
               <User className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
               <input 
                 type="text" 
                 value={clientSearch}
                 onChange={(e) => setClientSearch(e.target.value)}
                 placeholder="Filtrar base de datos de clientes por nombre..." 
                 className="w-full pl-14 pr-4 py-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-2xl border-none focus:ring-2 focus:ring-primary focus:outline-none transition-all text-sm font-bold shadow-inner"
               />
             </div>
             <button onClick={() => setNewClientModal(true)} className="px-6 py-4 bg-primary text-primary-foreground rounded-2xl font-black flex items-center gap-2 hover:shadow-xl hover:shadow-primary/20 transition-all">
               <Plus className="w-5 h-5" />
               Registrar Nuevo
             </button>
           </div>

           <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {clients.filter(c => (c.tipo === selectedClientType || selectedClientType === 'final') && c.nombre.toLowerCase().includes(clientSearch.toLowerCase())).slice(0,6).map((c: Client) => (
                <div 
                  key={c.id} 
                  onClick={() => { setSelectedClient(c); setSelectedClientType(c.tipo); }}
                  className={`p-4 md:p-6 rounded-2xl border-2 cursor-pointer transition-all duration-300 relative group overflow-hidden ${
                    selectedClient?.id === c.id 
                    ? "border-primary bg-primary/[0.03] shadow-lg shadow-primary/5" 
                    : "border-zinc-100 dark:border-zinc-800 hover:border-zinc-200 dark:hover:border-zinc-700"
                  }`}
                >
                  <p className="font-extrabold dark:text-white mb-2">{c.nombre}</p>
                  <div className="flex flex-wrap gap-2 mb-4">
                     {c.descuentoExtra > 0 && <span className="text-[10px] font-black bg-emerald-100 text-emerald-600 px-2 py-0.5 rounded-full">+{c.descuentoExtra}% EX</span>}
                     {c.creditoAprobado ? <span className="text-[10px] font-black bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full">CRÉDITO</span> : <span className="text-[10px] font-black bg-zinc-100 text-zinc-500 px-2 py-0.5 rounded-full">AL CONTADO</span>}
                  </div>
                  {c.creditoAprobado && (
                    <div className="text-[9px] font-bold text-zinc-400 leading-tight">
                       Max: ${c.montoMaximo?.toLocaleString()} • {c.plazoDias}D
                    </div>
                  )}
                  {selectedClient?.id === c.id && <CheckCircle2 className="absolute top-2 right-2 w-4 h-4 text-primary" />}
                </div>
              ))}
           </div>
        </div>

        {/* Product Search & Escaner */}
        <div className="bg-primary/5 border border-primary/20 p-8 rounded-3xl relative overflow-visible shadow-sm">
           <div className="absolute top-0 right-10 -mt-5 bg-white dark:bg-zinc-800 text-primary px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest shadow-md flex items-center gap-2 border border-zinc-200 dark:border-zinc-700">
             <Barcode className="w-3 h-3" /> Compatible con Escáner
           </div>
           <div className="flex flex-col sm:flex-row gap-3">
             <div className="relative flex-1">
               <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-6 h-6 text-primary/50" />
               <input 
                 type="text" 
                 value={searchQuery}
                 onChange={(e) => setSearchQuery(e.target.value)}
                 onKeyDown={handleBarcodeSubmit}
                 placeholder="Escanea SKU con pistola o busca nombre de prenda..." 
                 className="w-full pl-16 pr-4 py-6 bg-white dark:bg-zinc-900 border-2 border-primary/30 rounded-2xl focus:border-primary focus:ring-4 focus:ring-primary/20 focus:outline-none transition-all text-base font-black shadow-inner"
               />
             </div>
             <button onClick={() => setCameraModalOpen(true)} className="px-6 py-4 bg-primary text-primary-foreground rounded-2xl font-black flex items-center justify-center gap-2 hover:shadow-xl hover:shadow-primary/20 transition-all">
               <Camera className="w-5 h-5" />
               <span className="hidden md:inline text-sm">Escanear con Cámara</span>
             </button>
           </div>
           
           {/* Resultados de búsqueda rápida (No escaner puro) */}
           {searchQuery && filteredProducts.length > 0 && (
             <div className="absolute z-50 left-0 right-0 mt-4 bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden max-h-96 overflow-y-auto">
               <div className="p-4 bg-zinc-50 dark:bg-zinc-800/30 border-b border-zinc-100 dark:border-zinc-800 text-xs font-black text-zinc-400 uppercase tracking-widest">
                  Resultados Locales (Bodega)
               </div>
               {filteredProducts.map(p => (
                 <div key={p.id}>
                    {p.variants.filter(v =>
                       v.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
                       p.nombre.toLowerCase().includes(searchQuery.toLowerCase())
                    ).map(v => (
                      <button
                        key={v.id}
                        onClick={() => addToCart(p, v)}
                        className="w-full text-left flex items-center justify-between p-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 border-b border-zinc-50 dark:border-zinc-800/50 transition-colors group"
                      >
                         <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-lg bg-zinc-100 dark:bg-zinc-800 overflow-hidden border border-zinc-200 dark:border-zinc-700 flex-shrink-0">
                               {parseImages(v.imagenUrl).length > 0 ? (
                                  <img src={parseImages(v.imagenUrl)[0]} className="w-full h-full object-cover" alt={v.color} />
                               ) : (
                                  <div className="w-full h-full flex items-center justify-center"><ShoppingCart className="w-5 h-5 opacity-20" /></div>
                               )}
                            </div>
                            <div>
                               <p className="font-extrabold text-sm dark:text-zinc-200">{p.nombre}</p>
                                <p className="text-[11px] font-bold text-zinc-500 font-mono mt-1">{v.sku} <span className="text-primary opacity-70 ml-2">{v.color} - {v.talla}{v.tamano ? ` (${v.tamano})` : ''}</span></p>
                            </div>
                         </div>
                         <div className="text-right flex items-center gap-6">
                            <span className="font-black text-zinc-400 text-xs">{v.stock} en Stock</span>
                            <span className="font-black text-emerald-600 dark:text-emerald-400 text-lg">${v.precioVenta.toFixed(2)}</span>
                            <div className="w-8 h-8 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all"><Plus className="w-4 h-4"/></div>
                         </div>
                      </button>
                    ))}
                 </div>
               ))}
             </div>
           )}

           {/* Preview Catalog when no search */}
           {!searchQuery && products.length > 0 && (
             <div className="mt-8 pt-8 border-t border-primary/10">
                <p className="text-[10px] font-black text-primary/60 uppercase tracking-widest mb-6">Bodega Reciente (Snapshot)</p>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                   {products.slice(0, 5).map(p => (
                      <div key={p.id} className="space-y-2">
                         <div className="aspect-square rounded-2xl bg-white dark:bg-zinc-800 border-2 border-dashed border-zinc-100 dark:border-zinc-800/50 flex flex-col items-center justify-center text-center p-3">
                            <PackageOpen className="w-6 h-6 text-primary mb-2 opacity-40" />
                            <p className="text-[11px] font-black line-clamp-1">{p.nombre}</p>
                             <div className="mt-3 flex gap-1.5 flex-wrap justify-center overflow-y-auto max-h-24 p-1">
                                {p.variants.filter(v => v.stock > 0).slice(0, 10).map(v => (
                                   <button 
                                     key={v.id} 
                                     onClick={() => addToCart(p, v)}
                                     title={`${v.color} - ${v.talla}`}
                                     className="px-2 py-1 bg-primary/10 text-primary text-[8px] font-black rounded-lg hover:bg-primary hover:text-white transition-all border border-primary/20 shadow-sm flex items-center gap-1"
                                   >
                                      <span className="opacity-60">{v.talla}</span>
                                      <span className="w-1.5 h-1.5 rounded-full bg-primary/40" />
                                      <span>{v.color}</span>
                                   </button>
                                ))}
                             </div>
                         </div>
                      </div>
                   ))}
                </div>
             </div>
           )}
        </div>

        {/* Cart Listing */}
        <div className="bg-white dark:bg-zinc-900/50 p-8 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-sm glass-morphism">
           <div className="flex items-center justify-between mb-8">
              <h3 className="text-xl font-black dark:text-white">Carrito de Facturación ({cart.length})</h3>
              <button onClick={() => setCart([])} className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 rounded-lg text-xs font-bold hover:bg-rose-500 hover:text-white transition-all">Limpiar</button>
           </div>
           <div className="space-y-4">
              {cart.map(item => (
                <div key={item.variantId} className="group p-6 rounded-2xl border border-zinc-50 dark:border-zinc-800/60 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-all flex items-center gap-6">
                   <div className="w-16 h-16 rounded-xl bg-zinc-100 dark:bg-zinc-800 overflow-hidden flex items-center justify-center text-zinc-400 group-hover:border-primary border-2 border-transparent transition-all duration-500">
                     {item.imagen ? (
                        <img src={item.imagen} className="w-full h-full object-cover" alt={item.nombre} />
                     ) : (
                        <ShoppingCart className="w-6 h-6" />
                     )}
                   </div>
                   <div className="flex-1">
                     <p className="text-lg font-black dark:text-white leading-none mb-1">{item.nombre}</p>
                     <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">{item.sku} • <span className="text-primary">{item.variante}</span></p>
                     <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-500 text-[9px] font-black rounded-full">STOCK: {item.maxStock - item.cantidad} Disp.</span>
                        <span className="px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-500 text-[9px] font-black rounded-full">C/U: ${item.precio.toFixed(2)}</span>
                     </div>
                   </div>
                   <div className="flex items-center gap-10">
                      <div className="flex items-center gap-4 bg-zinc-100 dark:bg-zinc-800 p-1.5 rounded-xl">
                         <button onClick={() => updateCartQty(item.variantId, -1)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white dark:hover:bg-zinc-700 font-bold transition-all">-</button>
                         <span className="w-6 text-center font-black dark:text-white">{item.cantidad}</span>
                         <button onClick={() => updateCartQty(item.variantId, 1)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white dark:hover:bg-zinc-700 font-bold transition-all">+</button>
                      </div>
                      <div className="text-right min-w-[80px]">
                         <p className="text-lg font-black dark:text-white">${(item.precio * item.cantidad).toFixed(2)}</p>
                         <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-tighter">${item.precio.toFixed(2)} UNIT</p>
                      </div>
                      <button onClick={() => setCart(cart.filter(c => c.variantId !== item.variantId))} className="p-3 text-zinc-300 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-xl transition-all"><Trash2 className="w-5 h-5" /></button>
                   </div>
                </div>
              ))}
              {cart.length === 0 && (
                <div className="py-20 flex flex-col items-center justify-center text-zinc-400 opacity-60">
                   <PackageOpen className="w-16 h-16 mb-4" />
                   <p className="font-extrabold tracking-tight">El carrito está vacío</p>
                </div>
              )}
           </div>
        </div>
      </div>

      {/* Resumen de cobro: barra inferior expandible en móvil, columna continua en desktop */}
      <div className="fixed bottom-0 inset-x-0 z-40 md:hidden">
        <details className="group bg-white border-t-2 border-primary/30 shadow-[0_-10px_40px_-15px_rgba(22,18,17,0.35)]">
          <summary className="flex items-center justify-between gap-3 px-5 py-4 cursor-pointer list-none select-none">
            <div className="min-w-0">
              <p className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Cobro Final Client</p>
              <p className="text-2xl font-black text-primary leading-none tracking-tighter truncate">${totals.total.toFixed(2)}</p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">{cart.length} item(s) · Ver resumen</span>
              <div className="w-8 h-8 rounded-xl premium-gradient text-white flex items-center justify-center transition-transform duration-300 group-open:rotate-180">
                <ChevronDown className="w-4 h-4" />
              </div>
            </div>
          </summary>
          <div className="max-h-[70vh] overflow-y-auto overscroll-contain p-5 md:p-6 bg-white border-t border-zinc-100">
            {resumenContent}
          </div>
        </details>
      </div>

      <div className="hidden md:block md:sticky md:top-24 h-fit">
        <div className="bg-white rounded-2xl lg:rounded-none border-t-2 border-primary/30 md:border-t-0 lg:border-l lg:border-zinc-200 shadow-sm lg:shadow-none overflow-hidden relative group">
          <div className="premium-gradient h-2 w-full" />
          <div className="absolute top-0 right-0 w-80 h-80 bg-primary/10 rounded-full -mr-40 -mt-40 blur-[100px]" />
          <div className="p-6 md:p-8 space-y-8 relative">
            {resumenContent}
          </div>
        </div>
      </div>
      </div>
      )}

      {cameraModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm">
           <div className="bg-white dark:bg-zinc-900 w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300">
              <div className="px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                 <h3 className="font-black text-lg flex items-center gap-2"><Camera className="w-5 h-5 text-primary" /> Escanear Código de Barras</h3>
                 <button onClick={stopCamera} className="p-2 text-zinc-400 hover:text-zinc-600 rounded-xl transition-colors"><X className="w-5 h-5" /></button>
              </div>
              <div className="p-6">
                 <div className="relative aspect-video bg-zinc-950 rounded-2xl overflow-hidden">
                    <video ref={videoRef} playsInline muted autoPlay className="w-full h-full object-cover" />
                    <div className="absolute inset-x-8 top-1/2 -translate-y-1/2 h-[2px] bg-primary/90 shadow-[0_0_12px_rgba(146,82,54,0.9)]" />
                    <p className="absolute bottom-3 inset-x-0 text-center text-[10px] font-black text-white/70 uppercase tracking-widest">Apunta el código de barras a la cámara</p>
                 </div>
                 {cameraError && <p className="mt-4 text-xs font-bold text-red-500 text-center">❌ {cameraError}</p>}
                 <p className="mt-4 text-xs font-bold text-zinc-500 text-center">Nota: el SKU debe coincidir con el código de barras impreso. También puedes escribir el SKU en el buscador del POS.</p>
              </div>
           </div>
        </div>
      )}

      {newClientModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-zinc-950/60 backdrop-blur-sm">
           <div className="bg-white dark:bg-zinc-900 w-full max-w-md rounded-3xl overflow-hidden glass-morphism border border-zinc-200 dark:border-zinc-800 animate-in fade-in zoom-in-95">
              <div className="p-6 border-b border-zinc-100 dark:border-zinc-800 flex justify-between items-center">
                 <h3 className="font-black text-lg">Acoplar Nuevo Cliente</h3>
                 <button onClick={() => setNewClientModal(false)}><X className="w-5 h-5 text-zinc-400"/></button>
              </div>
              <div className="space-y-4 max-h-[60vh] overflow-y-auto px-1 pr-4">
                <div className="p-6 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                       <div>
                          <label className="text-[10px] font-black uppercase text-zinc-400 mb-1 block">Cédula / RUC *</label>
                          <input 
                            type="text" 
                            className="w-full bg-zinc-50 dark:bg-zinc-800 border-0 rounded-xl p-3 text-sm font-bold" 
                            placeholder="Ej. 1712345678"
                            value={newClientData.cedula}
                            onChange={e => setNewClientData({...newClientData, cedula: e.target.value})}
                          />
                       </div>
                       <div>
                          <label className="text-[10px] font-black uppercase text-zinc-400 mb-1 block">Correo Electrónico</label>
                          <input 
                            type="email" 
                            className="w-full bg-zinc-50 dark:bg-zinc-800 border-0 rounded-xl p-3 text-sm font-bold" 
                            placeholder="cliente@mail.com"
                            value={newClientData.correo}
                            onChange={e => setNewClientData({...newClientData, correo: e.target.value})}
                          />
                       </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                       <div>
                          <label className="text-[10px] font-black uppercase text-zinc-400 mb-1 block">Primer Nombre *</label>
                          <input 
                            type="text" 
                            className="w-full bg-zinc-50 dark:bg-zinc-800 border-0 rounded-xl p-3 text-sm font-bold" 
                            value={newClientData.nombre}
                            onChange={e => setNewClientData({...newClientData, nombre: e.target.value})}
                          />
                       </div>
                       <div>
                          <label className="text-[10px] font-black uppercase text-zinc-400 mb-1 block">Segundo Nombre</label>
                          <input 
                            type="text" 
                            className="w-full bg-zinc-50 dark:bg-zinc-800 border-0 rounded-xl p-3 text-sm font-bold" 
                            value={newClientData.segundoNombre}
                            onChange={e => setNewClientData({...newClientData, segundoNombre: e.target.value})}
                          />
                       </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                       <div className="col-span-2">
                          <label className="text-[10px] font-black uppercase text-zinc-400 mb-1 block">Apellidos Completos *</label>
                          <input 
                            type="text" 
                            className="w-full bg-zinc-50 dark:bg-zinc-800 border-0 rounded-xl p-3 text-sm font-bold" 
                            value={newClientData.apellidos}
                            onChange={e => setNewClientData({...newClientData, apellidos: e.target.value})}
                          />
                       </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                       <div>
                          <label className="text-[10px] font-black uppercase text-zinc-400 mb-1 block">Teléfono</label>
                          <input 
                            type="text" 
                            className="w-full bg-zinc-50 dark:bg-zinc-800 border-0 rounded-xl p-3 text-sm font-bold" 
                            value={newClientData.telefono}
                            onChange={e => setNewClientData({...newClientData, telefono: e.target.value})}
                          />
                       </div>
                       <div>
                          <label className="text-[10px] font-black uppercase text-zinc-400 mb-1 block">Dirección</label>
                          <input 
                            type="text" 
                            className="w-full bg-zinc-50 dark:bg-zinc-800 border-0 rounded-xl p-3 text-sm font-bold" 
                            value={newClientData.direccion}
                            onChange={e => setNewClientData({...newClientData, direccion: e.target.value})}
                          />
                       </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-black uppercase text-zinc-400 mb-2 block">Categoría de Negocio</label>
                      <div className="grid grid-cols-2 gap-2">
                        {clientTypes.map(t => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setNewClientData({...newClientData, tipo: t.id})}
                            className={`p-3 rounded-xl border-2 text-xs font-black transition-all ${newClientData.tipo === t.id ? 'border-primary bg-primary/10 text-primary' : 'border-zinc-100 dark:border-zinc-800 text-zinc-400'}`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-4 bg-zinc-50 rounded-2xl space-y-4 border border-zinc-200">
                      <div className="flex items-center justify-between">
                         <div>
                            <p className="text-zinc-900 text-xs font-black">Solicitar Línea de Crédito</p>
                            <p className="text-[9px] text-zinc-400 font-bold uppercase tracking-widest mt-0.5">Requiere aprobación Admin</p>
                         </div>
                         <button 
                           type="button"
                           onClick={() => setNewClientData({...newClientData, credito: !newClientData.credito})}
                           className={`w-12 h-6 rounded-full transition-all relative ${newClientData.credito ? 'bg-primary' : 'bg-zinc-300'}`}
                          >
                           <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${newClientData.credito ? 'right-1' : 'left-1'}`} />
                         </button>
                      </div>

                      {newClientData.credito && (
                        <div className="grid grid-cols-2 gap-3 animate-in fade-in slide-in-from-top-2">
                           <div>
                              <label className="text-[9px] font-black uppercase text-zinc-500 mb-1 block">Monto Solicitado</label>
                              <div className="relative">
                                 <span className="absolute left-3 top-2.5 text-zinc-500 text-xs">$</span>
                                 <input 
                                   type="number" 
                                   className="w-full bg-white/5 border border-white/10 rounded-xl p-2.5 pl-7 text-xs font-black text-white" 
                                   value={newClientData.monto}
                                   onChange={e => setNewClientData({...newClientData, monto: Number(e.target.value)})}
                                 />
                              </div>
                           </div>
                           <div>
                              <label className="text-[9px] font-black uppercase text-zinc-500 mb-1 block">Plazo (Días)</label>
                              <input 
                                type="number" 
                                className="w-full bg-white/5 border border-white/10 rounded-xl p-2.5 text-xs font-black text-white" 
                                value={newClientData.plazo}
                                onChange={e => setNewClientData({...newClientData, plazo: Number(e.target.value)})}
                              />
                           </div>
                        </div>
                      )}
                    </div>
                  </div>
                 <button onClick={handleCreateClient} className="w-full py-4 mt-2 bg-primary text-primary-foreground font-black rounded-xl hover:-translate-y-1 transition-all shadow-lg">GUARDAR EN SISTEMA</button>
              </div>
           </div>
        </div>
      )}

      {/* MODAL: COLLECT PAYMENT (ABONAR / PAGAR) */}
      {showCollectionModal && selectedSale && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-zinc-950/90 backdrop-blur-xl">
           <div className="bg-white dark:bg-zinc-900 w-full max-w-xl rounded-[3rem] overflow-hidden border border-white/10 shadow-3xl animate-in zoom-in-95">
              <div className="p-10 border-b border-zinc-100 dark:border-zinc-800 flex justify-between bg-primary/10">
                 <div>
                    <h3 className="font-black text-3xl uppercase tracking-tighter italic leading-none">REGISTRAR <span className="text-primary italic">PAGO</span></h3>
                    <p className="text-[10px] font-bold text-zinc-400 mt-2 uppercase tracking-widest">Factura #{selectedSale.facturaNo || selectedSale.id}</p>
                 </div>
                 <button onClick={() => setShowCollectionModal(false)} className="p-3 hover:bg-rose-500 hover:text-white rounded-2xl transition-all"><X/></button>
              </div>
              <form onSubmit={handleCollectionSubmit} className="p-12 space-y-6">
                 <div className="flex justify-between items-center mb-6 bg-zinc-50 dark:bg-zinc-800/30 p-6 rounded-2xl">
                    <div>
                       <p className="text-[9px] font-black text-zinc-400 uppercase">Total Factura</p>
                       <p className="text-xl font-black">${selectedSale.total.toLocaleString()}</p>
                    </div>
                    {(() => {
                      const p = selectedSale.payments?.reduce((s:number,pym:any)=>s+pym.monto, 0) || 0;
                      return p > 0 ? (
                        <div className="text-right">
                           <p className="text-[9px] font-black text-primary uppercase">Restante</p>
                           <p className="text-xl font-black text-primary">${(selectedSale.total - p).toLocaleString()}</p>
                        </div>
                      ) : null;
                    })()}
                 </div>

                 <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-3">
                       <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Monto a Abonar $</label>
                       <input required type="number" step="0.01" className="w-full bg-primary/5 border-2 border-primary/20 rounded-2xl p-5 font-black outline-none text-xl text-primary" value={newCollection.monto} onChange={e => setNewCollection({...newCollection, monto: parseFloat(e.target.value)})}/>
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
                    <button type="submit" className="flex-1 py-5 bg-primary text-primary-foreground rounded-2xl font-black uppercase text-xs hover:-translate-y-1 transition-all shadow-xl shadow-primary/20">
                      Registrar Abono
                    </button>
                 </div>
              </form>
           </div>
        </div>
      )}

      {/* MODAL: SOLICITAR NOTA DE CRÉDITO */}
      {showCreditNoteModal && selectedSale && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-zinc-950/90 backdrop-blur-xl">
           <div className="bg-white dark:bg-zinc-900 w-full max-w-2xl rounded-[3rem] overflow-hidden border border-white/10 shadow-3xl animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
              <div className="p-10 border-b border-zinc-100 dark:border-zinc-800 flex justify-between bg-rose-500/10 sticky top-0 z-10 backdrop-blur-md">
                 <div>
                    <h3 className="font-black text-3xl uppercase tracking-tighter italic leading-none text-rose-600">SOLICITAR <span className="italic">NC</span></h3>
                    <p className="text-[10px] font-bold text-zinc-400 mt-2 uppercase tracking-widest">Factura #{selectedSale.facturaNo}</p>
                 </div>
                 <button onClick={() => setShowCreditNoteModal(false)} className="p-3 hover:bg-rose-500 hover:text-white rounded-2xl transition-all"><X/></button>
              </div>
              <form onSubmit={handleCreditNoteRequest} className="p-12 space-y-8">
                 <div className="space-y-4">
                    <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Seleccione Productos a Devolver</p>
                    <div className="divide-y divide-zinc-100 dark:divide-zinc-800 border border-zinc-100 dark:border-zinc-800 rounded-2xl overflow-hidden">
                       {selectedSale.items?.map((item: any) => (
                          <div key={item.id} className="p-4 flex items-center justify-between hover:bg-zinc-50 dark:hover:bg-zinc-800/20 transition-colors">
                             <div className="flex items-center gap-4">
                                <input 
                                   type="checkbox" 
                                   className="w-5 h-5 accent-rose-600"
                                   checked={!!selectedNCItems[item.id]}
                                   onChange={(e) => {
                                      if (e.target.checked) {
                                         setSelectedNCItems({
                                            ...selectedNCItems,
                                            [item.id]: { cantidad: 1, precio: item.precio, name: `${item.nombre} (${item.variante})` }
                                         });
                                      } else {
                                         const newSel = { ...selectedNCItems };
                                         delete newSel[item.id];
                                         setSelectedNCItems(newSel);
                                      }
                                   }}
                                />
                                <div>
                                   <p className="text-xs font-black dark:text-zinc-200">{item.nombre}</p>
                                   <p className="text-[10px] font-bold text-zinc-400">{item.variante}</p>
                                </div>
                             </div>
                             <div className="flex items-center gap-6">
                                {selectedNCItems[item.id] && (
                                   <div className="flex items-center gap-3">
                                      <button 
                                         type="button"
                                         onClick={() => {
                                            const cur = selectedNCItems[item.id];
                                            if (cur.cantidad > 1) setSelectedNCItems({...selectedNCItems, [item.id]: {...cur, cantidad: cur.cantidad - 1}});
                                         }}
                                         className="w-6 h-6 rounded-lg bg-zinc-100 dark:bg-zinc-700 flex items-center justify-center text-xs font-black"
                                      >-</button>
                                      <span className="text-xs font-black">{selectedNCItems[item.id].cantidad}</span>
                                      <button 
                                         type="button"
                                         onClick={() => {
                                            const cur = selectedNCItems[item.id];
                                            if (cur.cantidad < item.cantidad) setSelectedNCItems({...selectedNCItems, [item.id]: {...cur, cantidad: cur.cantidad + 1}});
                                         }}
                                         className="w-6 h-6 rounded-lg bg-zinc-100 dark:bg-zinc-700 flex items-center justify-center text-xs font-black"
                                      >+</button>
                                   </div>
                                )}
                                <p className="text-sm font-black text-zinc-900 dark:text-white">${item.precio.toFixed(2)}</p>
                             </div>
                          </div>
                       ))}
                    </div>
                 </div>

                 <div className="bg-white p-8 rounded-3xl border border-zinc-200 shadow-sm flex items-center justify-between">
                    <div>
                       <p className="text-[10px] font-black text-rose-500 uppercase tracking-widest">Valor de la Nota de Crédito</p>
                       <p className="text-4xl font-black text-zinc-900 italic tracking-tighter">${creditNoteData.monto.toFixed(2)}</p>
                    </div>
                    <div className="text-right">
                       <p className="text-[10px] font-black text-zinc-400 uppercase">Productos</p>
                       <p className="text-xl font-black text-zinc-500 uppercase">{Object.values(selectedNCItems).reduce((a,b)=>a+b.cantidad, 0)} Items</p>
                    </div>
                 </div>

                 <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest opacity-50 pl-4 font-black">Justificación / Motivo</label>
                    <textarea 
                       required
                       placeholder="Proporcione una razón clara para la devolución..."
                       className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-3xl p-6 font-bold outline-none text-sm min-h-[140px] focus:ring-2 focus:ring-rose-500 transition-all"
                       value={creditNoteData.motivo}
                       onChange={e => setCreditNoteData({...creditNoteData, motivo: e.target.value})}
                    />
                 </div>

                 <div className="flex gap-4 pt-4">
                    <button type="button" onClick={() => setShowCreditNoteModal(false)} className="flex-1 py-5 bg-zinc-100 dark:bg-zinc-800 rounded-2xl font-black uppercase text-xs hover:bg-zinc-200 transition-all text-zinc-500">Cancelar</button>
                    <button type="submit" disabled={creditNoteData.monto === 0} className="flex-1 py-5 bg-rose-600 text-white rounded-2xl font-black uppercase text-xs hover:-translate-y-1 transition-all shadow-xl shadow-rose-600/20 disabled:opacity-50 disabled:translate-y-0">
                      Enviar a Revisión Admin
                    </button>
                 </div>
                 <p className="text-center text-[9px] font-black text-zinc-400 uppercase italic">Se enviará una notificación al administrador para procesar esta devolución.</p>
              </form>
           </div>
        </div>
      )}
    </div>
    </>
  );
}
