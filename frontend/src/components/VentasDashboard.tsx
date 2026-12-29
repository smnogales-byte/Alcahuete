'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams } from '@/lib/useSearchParams';
import { useRole } from '@/context/RoleContext';
import { User, X, Camera } from 'lucide-react';
import { Client, Product, Variant } from '@/lib/types';
import { BrowserMultiFormatReader } from '@zxing/library';
import { describirVariante } from '@/lib/variantes';
import { useIsMobile } from '@/lib/useIsMobile';
import ComprobanteQr, { type VentaCompartida } from '@/components/ComprobanteQr';
import Catalogos from '@/components/Catalogos';
import VentasEscritorio from '@/components/VentasEscritorio';
import VentasMovil from '@/components/VentasMovil';

// Las tipologías ahora se cargan dinámicamente desde los Ajustes del Administrador.

export default function VentasDashboard() {
  const searchParams = useSearchParams();
  const { activeBodegaId: bodegaId, soloVer } = useRole();
  const tab = searchParams.get('tab') || 'pos';
  const activeTab = soloVer && tab === 'pos' ? 'historial' : tab;
  const isMobile = useIsMobile();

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
  const [allBodegas, setAllBodegas] = useState<{ id: string; nombre: string }[]>([]);

  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scannerControlsRef = useRef<any>(null);
  const lastScannedRef = useRef<{ sku: string; time: number } | null>(null);

  const fetchSales = () => {
    const token = localStorage.getItem('sandav_token');
    const headers = { Authorization: `Bearer ${token}` };
    fetch('/api/sales', { headers })
      .then(res => res.json())
      .then(data => setSales(Array.isArray(data) ? data : []))
      .catch(() => setSales([]));
  };

  useEffect(() => {
    const token = localStorage.getItem('sandav_token');
    const authHeaders = { Authorization: `Bearer ${token}` };

    fetch('/api/clients', { headers: authHeaders })
      .then(res => res.json())
      .then(data => setClients(Array.isArray(data) ? data : []))
      .catch(() => setClients([]));

    fetch('/api/products', { headers: authHeaders })
      .then(res => res.json())
      .then(data => setProducts(Array.isArray(data) ? data : []))
      .catch(() => setProducts([]));

    fetch('/api/bodegas/all', { headers: authHeaders })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setAllBodegas(data.map((b: any) => ({ id: b.id, nombre: b.nombre })));
        } else {
          setAllBodegas([]);
        }
      })
      .catch(() => setAllBodegas([]));

    fetch('/api/settings', { headers: authHeaders })
      .then(res => res.json())
      .then(data => {
        if (data && typeof data === 'object') {
          setSettings(data);
          if (data.iva_rate) setIvaRate(Number(data.iva_rate));
        }
      })
      .catch(() => {});
    fetchSales();
  }, [bodegaId]);

  const [comprobante, setComprobante] = useState<VentaCompartida | null>(null);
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
      const token = localStorage.getItem('sandav_token');
      const res = await fetch('/api/solicitudes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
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
      const res = await fetch('/api/sales/payments', {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('sandav_token')}` },
        body: formData
      });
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

  const stockOf = (v: Variant): number => {
     const bodegaStock = v.bodegaStocks?.find((bs: any) => bs.bodegaId === bodegaId);
     return bodegaStock ? bodegaStock.stock : v.stock;
  };

  const addToCart = (p: Product, v: Variant, qty = 1, keepSearch = false): boolean => {
     const displayStock = stockOf(v);
     if (displayStock <= 0) { alert("❌ Variante agotada en la Bodega."); return false; }

      const existing = cart.find(c => c.variantId === v.id);
      if ((existing?.cantidad || 0) + qty > displayStock) { alert("❌ Has alcanzado el límite físico en repisa."); return false; }
      if (existing) {
         setCart(prev => prev.map(c => c.variantId === v.id ? { ...c, cantidad: c.cantidad + qty } : c));
      } else {
         const images = parseImages(v.imagenUrl);
         setCart(prev => [...prev, {
            variantId: v.id,
            productId: p.id,
            nombre: p.nombre,
            sku: v.sku,
            variante: describirVariante(v),
            precio: v.precioVenta,
            cantidad: qty,
            maxStock: displayStock,
            imagen: images[0] || null
         }]);
     }
     if (!keepSearch) setSearchQuery("");
     return true;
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
     setCart(prev => prev.map(c => {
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
     setCart(prev => prev.map(c => {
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

  const handleCheckout = async (): Promise<boolean> => {
    if (!selectedClient || cart.length === 0) { alert('❌ Selecciona un cliente y productos para facturar.'); return false; }
    
    const token = localStorage.getItem('sandav_token');
    const res = await fetch('/api/sales', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
         clientId: selectedClient.id,
         total: totals.total,
         iva: totals.ivaAmount,
         metodo: paymentMethod,
         items: cart,
         bodegaId: bodegaId || undefined,
      })
    });

    if (res.ok) {
       const sale = await res.json();
       setComprobante({ id: sale.id, facturaNo: sale.facturaNo, total: sale.total, recienHecha: true });
       setCart([]); 
       setSelectedClient(null);
       fetchSales();
       if (bodegaId) {
         const token = localStorage.getItem('sandav_token');
          fetch(`/api/bodegas/${bodegaId}/products`, {
            headers: { Authorization: `Bearer ${token}` },
          }).then(res => res.json()).then(data => setProducts(Array.isArray(data) ? data : []));
        } else {
          const token = localStorage.getItem('sandav_token');
          fetch('/api/products', {
            headers: { Authorization: `Bearer ${token}` }
          }).then(res => res.json()).then(data => setProducts(Array.isArray(data) ? data : []));
        }
    } else {
       const err = await res.json().catch(() => ({}));
       alert(`❌ ${err.error || 'Error de sistema al facturar: Verifique inventario o servidor.'}`);
    }
    return res.ok;
  };

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientData.nombre || !newClientData.cedula || !newClientData.apellidos) return alert("❌ Cédula, Nombre y Apellidos son obligatorios.");

    // WORKFLOW: If the client is NOT "final" or requests credit, it must go through Admin Approval (Solicitud)
    if (newClientData.tipo !== 'final' || newClientData.credito) {
       const details = `Registro de Cliente ${newClientData.tipo.toUpperCase()}: ${newClientData.nombre} ${newClientData.apellidos}. ID: ${newClientData.cedula}. ${newClientData.credito ? 'SOLICITA CRÉDITO DE $' + newClientData.monto : 'Sin Crédito'}.`;
       
       const token = localStorage.getItem('sandav_token');
       const res = await fetch('/api/solicitudes', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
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
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('sandav_token')}` },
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
      setClients(prev => [...prev, created]);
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

  const pickClientType = (id: string) => {
    setSelectedClientType(id);
    setSelectedClient(null);
    if (id === 'final') {
      fetch('/api/clients/consumidor-final', {
        headers: { Authorization: `Bearer ${localStorage.getItem('sandav_token')}` }
      })
        .then(r => r.json())
        .then(client => setSelectedClient(client));
    }
  };

  const openPayment = (sale: any, pending: number) => {
    setSelectedSale(sale);
    setNewCollection({ ...newCollection, monto: pending });
    setShowCollectionModal(true);
  };

  const openCreditNote = (sale: any) => {
    setSelectedSale(sale);
    setCreditNoteData({ monto: 0, motivo: '' });
    setSelectedNCItems({});
    setShowCreditNoteModal(true);
  };

  const paymentPanel = showCollectionModal && selectedSale && (
            <div className="bg-white dark:bg-zinc-900 rounded-[2.5rem] border-2 border-primary/30 shadow-xl overflow-hidden mb-6 animate-in fade-in duration-300">
              <div className="p-8 border-b border-zinc-100 dark:border-zinc-800 flex justify-between items-center bg-primary/10">
                <div>
                  <h3 className="font-black text-2xl uppercase tracking-tight leading-none">Registrar <span className="text-primary">pago</span></h3>
                  <p className="text-[10px] font-bold text-zinc-400 mt-1 uppercase tracking-widest">Factura #{selectedSale.facturaNo || selectedSale.id}</p>
                </div>
                <button onClick={() => setShowCollectionModal(false)} className="p-2 hover:bg-rose-500 hover:text-white rounded-xl transition-all"><X className="w-5 h-5"/></button>
              </div>
              <form onSubmit={handleCollectionSubmit} className="p-8 space-y-6">
                <div className="flex justify-between items-center bg-zinc-50 dark:bg-zinc-800/30 p-6 rounded-2xl">
                  <div>
                    <p className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Total Factura</p>
                    <p className="text-xl font-black">${selectedSale.total.toLocaleString()}</p>
                  </div>
                  {(() => {
                    const p = selectedSale.payments?.reduce((s:number,pym:any)=>s+pym.monto, 0) || 0;
                    return p > 0 ? (
                      <div className="text-right">
                        <p className="text-[9px] font-black text-primary uppercase tracking-widest">Restante</p>
                        <p className="text-xl font-black text-primary">${(selectedSale.total - p).toLocaleString()}</p>
                      </div>
                    ) : null;
                  })()}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest opacity-50 font-black">Monto a Abonar $</label>
                    <input required type="number" step="0.01" className="w-full bg-primary/5 border-2 border-primary/20 rounded-xl p-4 font-black outline-none text-xl text-primary" value={newCollection.monto} onChange={e => setNewCollection({...newCollection, monto: parseFloat(e.target.value)})}/>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest opacity-50 font-black">Método de Pago</label>
                    <select required className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-xl p-4 font-black outline-none appearance-none" value={newCollection.metodo} onChange={e => setNewCollection({...newCollection, metodo: e.target.value})}>
                      <option value="Efectivo">Efectivo</option>
                      <option value="Transferencia">Transferencia Bancaria</option>
                      <option value="Tarjeta">Tarjeta (Crédito/Débito)</option>
                    </select>
                  </div>
                </div>

                {(newCollection.metodo.includes('Transferencia') || newCollection.metodo.includes('Tarjeta')) && (
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest opacity-50 font-black">Comprobante (Obligatorio para {newCollection.metodo})</label>
                    <input 
                      required 
                      type="file" 
                      accept="image/*,.pdf" 
                      onChange={e => {
                        if (e.target.files && e.target.files.length > 0) {
                          setComprobanteFile(e.target.files[0]);
                        }
                      }}
                      className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-xl p-3 font-medium text-xs outline-none file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-primary file:text-white hover:file:bg-primary/80 transition-all cursor-pointer"
                    />
                  </div>
                )}

                <div className="flex justify-end gap-4 pt-2">
                  <button type="button" onClick={() => setShowCollectionModal(false)} className="px-6 py-3.5 bg-zinc-100 dark:bg-zinc-800 rounded-xl font-black uppercase text-xs hover:bg-zinc-200 transition-all">Cancelar</button>
                  <button type="submit" className="px-8 py-3.5 bg-primary text-primary-foreground rounded-xl font-black uppercase text-xs hover:-translate-y-0.5 transition-all shadow-xl shadow-primary/20">
                    Registrar Abono
                  </button>
                </div>
              </form>
            </div>
          );

  const creditNotePanel = showCreditNoteModal && selectedSale && (
            <div className="bg-white dark:bg-zinc-900 rounded-[2.5rem] border-2 border-rose-500/30 shadow-xl overflow-hidden mb-6 animate-in fade-in duration-300">
              <div className="p-8 border-b border-zinc-100 dark:border-zinc-800 flex justify-between items-center bg-rose-500/10">
                <div>
                  <h3 className="font-black text-2xl uppercase tracking-tight leading-none text-rose-600">Solicitar <span className="italic">nota de crédito</span></h3>
                  <p className="text-[10px] font-bold text-zinc-400 mt-1 uppercase tracking-widest">Factura #{selectedSale.facturaNo}</p>
                </div>
                <button onClick={() => setShowCreditNoteModal(false)} className="p-2 hover:bg-rose-500 hover:text-white rounded-xl transition-all"><X className="w-5 h-5"/></button>
              </div>
              <form onSubmit={handleCreditNoteRequest} className="p-8 space-y-6">
                <div className="space-y-3">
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
                          <p className="font-black text-xs text-right min-w-[70px]">${((selectedNCItems[item.id]?.cantidad || 1) * item.precio).toFixed(2)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-zinc-400 tracking-widest">Total a Acreditar</label>
                    <div className="p-4 bg-rose-50 dark:bg-rose-950/20 rounded-xl border border-rose-100 dark:border-rose-900/30">
                      <p className="text-2xl font-black text-rose-600">
                        ${Object.values(selectedNCItems).reduce((sum: number, it: any) => sum + (it.cantidad * it.precio), 0).toFixed(2)}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-zinc-400 tracking-widest">Motivo de Devolución *</label>
                    <input 
                      required
                      placeholder="Ej. Producto con defecto de fábrica..."
                      className="w-full p-4 bg-zinc-50 dark:bg-zinc-800 rounded-xl font-bold text-xs outline-none border border-zinc-100 dark:border-zinc-700"
                      value={creditNoteData.motivo}
                      onChange={e => setCreditNoteData({...creditNoteData, motivo: e.target.value})}
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-4 pt-2">
                  <button type="button" onClick={() => setShowCreditNoteModal(false)} className="px-6 py-3.5 bg-zinc-100 dark:bg-zinc-800 rounded-xl font-black uppercase text-xs hover:bg-zinc-200 transition-all">Cancelar</button>
                  <button type="submit" disabled={Object.keys(selectedNCItems).length === 0} className="px-8 py-3.5 bg-rose-500 text-white rounded-xl font-black uppercase text-xs hover:-translate-y-0.5 transition-all shadow-xl shadow-rose-500/20 disabled:opacity-50">
                    Enviar Solicitud al Admin
                  </button>
                </div>
              </form>
            </div>
          );

  const newClientPanel = newClientModal && (
                  <div className="bg-white dark:bg-zinc-900 rounded-3xl border-2 border-primary/30 p-8 shadow-xl animate-in fade-in duration-300">
                    <div className="flex justify-between items-center pb-4 border-b border-zinc-100 dark:border-zinc-800 mb-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                          <User className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-black text-lg">Registrar Nuevo Cliente</h4>
                          <p className="text-xs text-zinc-400 font-bold">Añadir cliente a la base de datos de ventas</p>
                        </div>
                      </div>
                      <button onClick={() => setNewClientModal(false)} className="p-2 text-zinc-400 hover:text-zinc-600 rounded-xl transition-colors">
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-[10px] font-black uppercase text-zinc-400 mb-1 block">Apellidos Completos *</label>
                          <input 
                            type="text" 
                            className="w-full bg-zinc-50 dark:bg-zinc-800 border-0 rounded-xl p-3 text-sm font-bold" 
                            value={newClientData.apellidos}
                            onChange={e => setNewClientData({...newClientData, apellidos: e.target.value})}
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-black uppercase text-zinc-400 mb-1 block">Teléfono</label>
                          <input 
                            type="text" 
                            className="w-full bg-zinc-50 dark:bg-zinc-800 border-0 rounded-xl p-3 text-sm font-bold" 
                            value={newClientData.telefono}
                            onChange={e => setNewClientData({...newClientData, telefono: e.target.value})}
                          />
                        </div>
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

                      <div>
                        <label className="text-[10px] font-black uppercase text-zinc-400 mb-2 block">Categoría de Negocio</label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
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

                      <div className="p-4 bg-zinc-50 dark:bg-zinc-800/30 rounded-2xl space-y-4 border border-zinc-200 dark:border-zinc-700">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-zinc-900 dark:text-zinc-100 text-xs font-black">Solicitar Línea de Crédito</p>
                            <p className="text-[9px] text-zinc-400 font-bold uppercase tracking-widest mt-0.5">Requiere aprobación Admin</p>
                          </div>
                          <button 
                            type="button"
                            onClick={() => setNewClientData({...newClientData, credito: !newClientData.credito})}
                            className={`w-12 h-6 rounded-full transition-all relative ${newClientData.credito ? 'bg-primary' : 'bg-zinc-300 dark:bg-zinc-600'}`}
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
                                  className="w-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl p-2.5 pl-7 text-xs font-black" 
                                  value={newClientData.monto}
                                  onChange={e => setNewClientData({...newClientData, monto: Number(e.target.value)})}
                                />
                              </div>
                            </div>
                            <div>
                              <label className="text-[9px] font-black uppercase text-zinc-500 mb-1 block">Plazo (Días)</label>
                              <input 
                                type="number" 
                                className="w-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl p-2.5 text-xs font-black" 
                                value={newClientData.plazo}
                                onChange={e => setNewClientData({...newClientData, plazo: Number(e.target.value)})}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex justify-end gap-3 pt-2">
                        <button type="button" onClick={() => setNewClientModal(false)} className="px-6 py-3.5 bg-zinc-100 dark:bg-zinc-800 rounded-xl font-black uppercase text-xs hover:bg-zinc-200 transition-all">Cancelar</button>
                        <button type="button" onClick={handleCreateClient} className="px-8 py-3.5 bg-primary text-primary-foreground font-black rounded-xl hover:-translate-y-0.5 transition-all shadow-lg text-xs uppercase tracking-widest">GUARDAR CLIENTE</button>
                      </div>
                    </div>
                  </div>
                );

  const cameraPanel = cameraModalOpen && (
             <div className="mt-4 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 shadow-xl animate-in fade-in duration-300">
               <div className="flex items-center justify-between pb-4 border-b border-zinc-100 dark:border-zinc-800">
                 <h4 className="font-black text-sm uppercase tracking-wider flex items-center gap-2 text-primary">
                   <Camera className="w-4 h-4" /> Escanear Código de Barras con Cámara
                 </h4>
                 <button onClick={stopCamera} className="p-1.5 text-zinc-400 hover:text-zinc-600 rounded-lg transition-colors">
                   <X className="w-4 h-4" />
                 </button>
               </div>
               <div className="mt-4 max-w-md mx-auto">
                 <div className="relative aspect-video bg-zinc-950 rounded-xl overflow-hidden shadow-inner">
                   <video ref={videoRef} playsInline muted autoPlay className="w-full h-full object-cover" />
                   <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 h-[2px] bg-primary/90 shadow-[0_0_12px_rgba(146,82,54,0.9)]" />
                   <p className="absolute bottom-2 inset-x-0 text-center text-[9px] font-black text-white/70 uppercase tracking-widest">Apunta el código de barras a la cámara</p>
                 </div>
                 {cameraError && <p className="mt-3 text-xs font-bold text-red-500 text-center">❌ {cameraError}</p>}
                 <p className="mt-2 text-[11px] font-bold text-zinc-500 text-center">Apunta la etiqueta del producto directamente frente al lente.</p>
               </div>
             </div>
           );

  // Una sola pantalla para los dos tamaños: girar el celular no debe borrar lo que se está escribiendo.
  if (activeTab === 'catalogos') return <Catalogos products={products} imagesOf={(v) => parseImages(v.imagenUrl)} soloVer={soloVer} />;

  const Pantalla = isMobile ? VentasMovil : VentasEscritorio;
  return (
    <>
    <Pantalla
      tab={activeTab}
      soloVer={soloVer}
      products={products}
      clients={clients}
      sales={sales}
      bodegas={allBodegas}
      search={searchQuery}
      setSearch={setSearchQuery}
      onSkuEnter={handleBarcodeSubmit}
      findBySku={findVariantBySku}
      stockOf={stockOf}
      imagesOf={(v) => parseImages(v.imagenUrl)}
      addToCart={addToCart}
      cart={cart}
      changeQty={updateCartQty}
      removeItem={(id) => setCart(prev => prev.filter(c => c.variantId !== id))}
      clearCart={() => setCart([])}
      clientTypes={clientTypes}
      clientType={selectedClientType}
      pickClientType={pickClientType}
      client={selectedClient}
      pickClient={(c) => { setSelectedClient(c); setSelectedClientType(c.tipo); }}
      totals={totals}
      ivaRate={ivaRate}
      setIvaRate={setIvaRate}
      paymentMethod={paymentMethod}
      setPaymentMethod={setPaymentMethod}
      canUseCredit={!!canUseCredit}
      checkout={handleCheckout}
      openCamera={() => setCameraModalOpen(true)}
      openNewClient={() => setNewClientModal(true)}
      openPayment={openPayment}
      openCreditNote={openCreditNote}
      openComprobante={setComprobante}
      cameraPanel={cameraPanel}
      newClientPanel={newClientPanel}
      paymentPanel={paymentPanel}
      creditNotePanel={creditNotePanel}
    />
    {comprobante && <ComprobanteQr venta={comprobante} onClose={() => setComprobante(null)} />}
    </>
  );
}
