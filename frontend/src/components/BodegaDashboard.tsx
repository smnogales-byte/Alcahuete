'use client';

import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from '@/lib/useSearchParams';
import { Package, Plus, Search, Tag, DollarSign, Barcode, Printer, Download, ArrowUpRight, AlertTriangle, X, Save, Trash2, FileText, Clock, Image as ImageIcon } from 'lucide-react';
import { Product, Variant } from '@/lib/types';

const COLOR_PALETTE = [
  { group: "BÁSICOS / NEUTROS", items: [
    { name: "Negro", hex: "#000000" }, { name: "Carbón", hex: "#262626" }, { name: "Plomo oscuro", hex: "#404040" }, { name: "Plomo", hex: "#737373" }, { name: "Gris", hex: "#a3a3a3" }, { name: "Gris claro", hex: "#d4d4d4" }, { name: "Blanco", hex: "#FFFFFF" }
  ]},
  { group: "VIVOS", items: [
    { name: "Rojo", hex: "#FF0000" }, { name: "Rojo naranja", hex: "#FF4500" }, { name: "Naranja", hex: "#FFA500" }, { name: "Ámbar", hex: "#FFBF00" }, { name: "Amarillo", hex: "#FFFF00" }, { name: "Lima", hex: "#32CD32" }, { name: "Verde puro", hex: "#00FF00" }, { name: "Verde cian", hex: "#00FF7F" }, { name: "Cian", hex: "#00FFFF" }, { name: "Cerúleo", hex: "#007BA7" }, { name: "Azul", hex: "#0000FF" }, { name: "Violeta", hex: "#8F00FF" }, { name: "Magenta", hex: "#FF00FF" }, { name: "Fucsia", hex: "#FF00FF" }
  ]},
  { group: "OSCUROS", items: [
    { name: "Granate", hex: "#800000" }, { name: "Caoba", hex: "#C04000" }, { name: "Marrón", hex: "#8B4513" }, { name: "Marrón dorado", hex: "#996515" }, { name: "Oliva", hex: "#808000" }, { name: "Verde palta", hex: "#556B2F" }, { name: "Verde estándar", hex: "#008000" }, { name: "Esmeralda", hex: "#50C878" }, { name: "Cerceta", hex: "#008080" }, { name: "Añil", hex: "#4B0082" }, { name: "Azul marino", hex: "#000080" }, { name: "Azul púrpura", hex: "#6A5ACD" }, { name: "Púrpura", hex: "#800080" }, { name: "Vino", hex: "#722F37" }
  ]},
  { group: "AGRISADOS", items: [
    { name: "Lacre", hex: "#BC3F4A" }, { name: "Cobre", hex: "#B87333" }, { name: "Canela", hex: "#D2691E" }, { name: "Dorado", hex: "#D4AF37" }, { name: "Chartreuse", hex: "#7FFF00" }, { name: "Verde manzana", hex: "#8DB600" }, { name: "Verde bosque", hex: "#228B22" }, { name: "Verde mar", hex: "#2E8B57" }, { name: "Turquesa", hex: "#40E0D0" }, { name: "Azul acero", hex: "#4682B4" }, { name: "Zafiro", hex: "#082567" }, { name: "Amatista", hex: "#9966CC" }, { name: "Purpúreo", hex: "#6A0DAD" }, { name: "Fandango", hex: "#B53389" }
  ]},
  { group: "CLAROS", items: [
    { name: "Coral", hex: "#FF7F50" }, { name: "Salmón", hex: "#FA8072" }, { name: "Melón", hex: "#FFD39B" }, { name: "Crema", hex: "#FFFDD0" }, { name: "Maíz", hex: "#FBEC5D" }, { name: "Té verde", hex: "#D0F0C0" }, { name: "Verde claro", hex: "#90EE90" }, { name: "Menta", hex: "#98FF98" }, { name: "Aguamarina", hex: "#7FFFD4" }, { name: "Celeste", hex: "#87CEEB" }, { name: "Bígaro", hex: "#CCCCFF" }, { name: "Lavanda", hex: "#E6E6FA" }, { name: "Malva", hex: "#E0B0FF" }, { name: "Rosado", hex: "#FFC0CB" }
  ]}
];

export default function BodegaDashboard() {
  const searchParams = useSearchParams();
  const currentTab = searchParams ? searchParams.get('tab') || 'inventario' : 'inventario';

  const [products, setProducts] = useState<Product[]>([]);
  const [solicitudes, setSolicitudes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch real data on mount
  useEffect(() => {
    fetch('/api/products')
      .then(res => res.json())
      .then(data => {
        setProducts(data);
        setLoading(false);
      });
    fetch('/api/solicitudes').then(res => res.json()).then(setSolicitudes);
  }, []);

  // Modals state
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);

  const [variantModalOpen, setVariantModalOpen] = useState(false);
  const [activeProductId, setActiveProductId] = useState<string | null>(null);

  const [stockModalOpen, setStockModalOpen] = useState(false);
  const [activeVariant, setActiveVariant] = useState<Variant | null>(null);

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`⚠️ ¿ESTÁS SEGURO DE ELIMINAR EL PRODUCTO: "${name.toUpperCase()}"? \n\n¡Se borrarán también todas sus variantes asociadas de forma permanente!`)) return;
    
    try {
      const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setProducts(products.filter(p => p.id !== id));
        alert("✅ Producto eliminado exitosamente.");
      } else {
        const data = await res.json();
        alert(`❌ Error del sistema: ${data.message || "No se pudo eliminar el producto."}`);
      }
    } catch (e) { alert("❌ Error de conexión al eliminar."); }
  };

  const handleDeleteVariant = async (vId: string, sku: string, pId: string) => {
    if (!confirm(`⚠️ ¿Eliminar la variante con SKU: "${sku}"? \n\nEsta acción no se puede deshacer.`)) return;

    try {
      const res = await fetch(`/api/variants/${vId}`, { method: 'DELETE' });
      if (res.ok) {
        setProducts(products.map(p => 
          p.id === pId ? { ...p, variants: p.variants.filter(v => v.id !== vId) } : p
        ));
        alert("✅ Variante eliminada.");
      } else {
        alert("❌ Error: No se pudo eliminar la variante.");
      }
    } catch (e) { alert("❌ Error de conexión."); }
  };

  const [solicitudModalOpen, setSolicitudModalOpen] = useState(false);

  // Form states
  const [newProductName, setNewProductName] = useState("");
  const [newProductCategory, setNewProductCategory] = useState("Camisetas");
  const [newProductBaseCode, setNewProductBaseCode] = useState("");
  const [newProductTela, setNewProductTela] = useState("");
  const [newProductGenero, setNewProductGenero] = useState("Unisex");

  const [varColor, setVarColor] = useState("");
  const [varColorCode, setVarColorCode] = useState("");
  const [varTalla, setVarTalla] = useState("");
  const [varTamano, setVarTamano] = useState("");
  const [varImagenUrl, setVarImagenUrl] = useState("");
  const [varStockInicial, setVarStockInicial] = useState("");
  const [varCostoInicial, setVarCostoInicial] = useState("");

  const [stockQty, setStockQty] = useState("");
  const [stockCosto, setStockCosto] = useState("");

  const [solicitudMotivo, setSolicitudMotivo] = useState("");
  const [solicitudStockDiff, setSolicitudStockDiff] = useState("");
  const [solicitudCosto, setSolicitudCosto] = useState("");

  const [galleryModalOpen, setGalleryModalOpen] = useState(false);
  const [photoList, setPhotoList] = useState<string[]>([]);
  const [newPhotoUrl, setNewPhotoUrl] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("Todas");
  const [filterStockStatus, setFilterStockStatus] = useState("Todos");
  const [filterColor, setFilterColor] = useState("Todos");
  const [filterTalla, setFilterTalla] = useState("Todas");

  const parseImages = (imgStr: string | undefined | null): string[] => {
    if (!imgStr) return [];
    try { return JSON.parse(imgStr); } catch { return [imgStr]; }
  };

  const getColorHex = (colorName: string) => {
    if (!colorName) return null;
    const clean = colorName.split('(')[0].trim().toLowerCase();
    
    // Buscar en nuestra nueva paleta maestra
    for (const group of COLOR_PALETTE) {
      const found = group.items.find(i => i.name.toLowerCase() === clean);
      if (found) return found.hex;
    }
    
    // Respaldo para colores comunes si no están en la paleta
    const fallback: { [key: string]: string } = {
      'negro': '#000000',
      'blanco': '#ffffff',
      'gris': '#6b7280',
      'celeste': '#87CEEB',
      'lima': '#32CD32'
    };
    return fallback[clean] || null;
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

  const handleAddProduct = async () => {
    if (!newProductName || !newProductBaseCode) return;
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre: newProductName,
        categoria: newProductCategory,
        codigoBase: newProductBaseCode.toUpperCase(),
      })
    });

    if (res.ok) {
      const newProduct = await res.json();
      setProducts([newProduct, ...products]);
      setIsProductModalOpen(false);
      setNewProductName("");
      setNewProductBaseCode("");
      setNewProductTela("");
      setNewProductGenero("Unisex");
    }
  };

  const submitAddVariant = async () => {
    if (!activeProductId) return alert("❌ Error del sistema: No hay producto seleccionado.");
    if (!varColor || !varTalla) return alert("⚠️ Es obligatorio escribir el Color y la Talla para ingresar datos.");

    const p = products.find(p => p.id === activeProductId);
    if (!p) return;

    const colorFormatted = varColorCode ? `${varColor} (${varColorCode})` : varColor;
    const definitiveSku = `${p.codigoBase}-${varColor.substring(0, 3).toUpperCase()}${varColorCode ? '-' + varColorCode : ''}-${varTalla}-${Math.floor(Math.random() * 9999)}`;

    const costoValue = Number(varCostoInicial) || 0;
    const margenSugerido = 20; // Margen base del 20%
    const precioVentaSugerido = costoValue * (1 + margenSugerido / 100);

    const res = await fetch('/api/variants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: activeProductId,
        sku: definitiveSku, color: colorFormatted, talla: varTalla, tamano: varTamano,
        imagenUrl: varImagenUrl.trim() ? JSON.stringify([varImagenUrl.trim()]) : null,
        costo: costoValue,
        margen: margenSugerido,
        precioVenta: precioVentaSugerido,
        stock: Number(varStockInicial) || 0,
        stockMinimo: 5
      })
    });

    if (res.ok) {
      const newVariant = await res.json();
      setProducts(products.map(p =>
        p.id === activeProductId ? { ...p, variants: [...p.variants, newVariant] } : p
      ));
      setVariantModalOpen(false);
      setVarColor(""); setVarColorCode(""); setVarTalla(""); setVarTamano(""); setVarImagenUrl(""); setVarStockInicial(""); setVarCostoInicial("");
      alert("✅ Datos guardados con éxito. Precio calculado: $" + precioVentaSugerido.toFixed(2));
      // Resetear filtros para ver el nuevo producto
      setSearchTerm(""); setFilterColor("Todos"); setFilterTalla("Todas");
    } else {
      const err = await res.text();
      alert("❌ Error desde el Servidor: No se pudo guardar. (Posible Variante Duplicada o falto de datos). Detalle técnico: " + err);
    }
  };

  const submitUpdateStock = async () => {
    if (!activeVariant || !stockQty || isNaN(Number(stockQty)) || Number(stockQty) <= 0) return alert("Cantidad inválida");
    if (!stockCosto || isNaN(Number(stockCosto)) || Number(stockCosto) < 0) return alert("Costo inválido");

    const res = await fetch('/api/variants', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: activeVariant.id, stockIncrement: Number(stockQty), costo: Number(stockCosto) })
    });

    if (res.ok) {
      const updatedVariant = await res.json();
      setProducts(products.map(p => ({
        ...p,
        variants: p.variants.map(v => v.id === updatedVariant.id ? updatedVariant : v)
      })));
      setStockModalOpen(false);
      setStockQty(""); setStockCosto("");
    }
  };

  const submitSolicitud = async () => {
    if (!activeVariant || !solicitudMotivo) return;

    const payload: any = { variantId: activeVariant.id };
    let detallesExtra = "";
    if (solicitudStockDiff && !isNaN(Number(solicitudStockDiff))) {
      payload.stockDiff = Number(solicitudStockDiff);
      detallesExtra += ` | Ajuste Stock: ${Number(solicitudStockDiff) > 0 ? '+' : ''}${solicitudStockDiff}`;
    }
    if (solicitudCosto && !isNaN(Number(solicitudCosto))) {
      payload.nuevoCosto = Number(solicitudCosto);
      detallesExtra += ` | Nuevo Costo: $${solicitudCosto}`;
    }

    const res = await fetch('/api/solicitudes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tipo: 'Ajuste Sistémico (Inventario)',
        usuario: 'Personal de Bodega',
        detalles: `Variante: ${activeVariant.sku} | Motivo: ${solicitudMotivo}${detallesExtra}`,
        valorAfectado: JSON.stringify(payload)
      })
    });

    if (res.ok) {
      const newSol = await res.json();
      setSolicitudes([newSol, ...solicitudes]);
      alert("Solicitud automatizada enviada al Administrador.");
      setSolicitudModalOpen(false);
      setSolicitudMotivo("");
      setSolicitudStockDiff("");
      setSolicitudCosto("");
    }
  };

  const submitGalleryUpdate = async () => {
    if (!activeVariant) return;
    const res = await fetch('/api/variants', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: activeVariant.id, imagenUrl: JSON.stringify(photoList) })
    });
    if (res.ok) {
      const updatedVar = await res.json();
      setProducts(products.map(p => ({
        ...p, variants: p.variants.map(v => v.id === updatedVar.id ? updatedVar : v)
      })));
      setGalleryModalOpen(false);
      setNewPhotoUrl("");
    }
  };

  const handleExportCSV = () => {
    const rows = ["Producto,Genero,Tela,SKU,Color,Talla,Costo_Compra,Stock_Real,Stock_Minimo"];
    products.forEach(p => {
      p.variants.forEach(v => {
        rows.push(`${p.nombre},${p.genero || 'N/A'},${p.tela || 'N/A'},${v.sku},${v.color},${v.talla},${v.costo},${v.stock},${v.stockMinimo}`);
      });
    });
    const blob = new Blob([rows.join("\n")], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Inventario_Alcahuete_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const dashboardStats = useMemo(() => {
    if (loading) return { totalVariants: 0, totalStock: 0, inventoryVal: 0, alerts: 0 };
    const totalVariants = products.reduce((acc, p) => acc + p.variants.length, 0);
    const totalStock = products.reduce((acc, p) => acc + p.variants.reduce((v_acc, v) => v_acc + v.stock, 0), 0);
    const inventoryVal = products.reduce((acc, p) => acc + p.variants.reduce((v_acc, v) => v_acc + (v.stock * v.costo), 0), 0);
    const alerts = products.reduce((acc, p) => acc + p.variants.filter(v => v.stock <= v.stockMinimo).length, 0);
    return { totalVariants, totalStock, inventoryVal, alerts };
  }, [products, loading]);

  const filteredProducts = useMemo(() => {
    return products.map(p => {
      // Filtrar variantes del producto
      const matchesCategory = filterCategory === "Todas" || p.categoria === filterCategory;
      if (!matchesCategory) return null;

      const filteredVariants = p.variants.filter(v => {
        const matchesSearch = !searchTerm || 
          p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || 
          v.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
          v.color.toLowerCase().includes(searchTerm.toLowerCase());
        
        const matchesStock = filterStockStatus === "Todos" || 
          (filterStockStatus === "Bajo Stock" && v.stock <= v.stockMinimo) ||
          (filterStockStatus === "Disponible" && v.stock > v.stockMinimo);
        
        const matchesColor = filterColor === "Todos" || v.color.toLowerCase().includes(filterColor.toLowerCase());
        const matchesTalla = filterTalla === "Todas" || v.talla === filterTalla;
        
        return matchesSearch && matchesStock && matchesColor && matchesTalla;
      });

      if (filteredVariants.length === 0 && (searchTerm || filterStockStatus !== "Todos" || filterColor !== "Todos" || filterTalla !== "Todas")) return null;

      return { ...p, variants: filteredVariants };
    }).filter(p => p !== null) as Product[];
  }, [products, searchTerm, filterCategory, filterStockStatus, filterColor, filterTalla]);

  return (
    <div className="space-y-12 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className="text-4xl font-black text-zinc-900 dark:text-zinc-50 tracking-tight leading-none mb-4">
            Gestión de Inventario
          </h2>
          <p className="text-zinc-500 dark:text-zinc-400 text-lg font-medium">Control físico de existencias y registro de mercancía.</p>
        </div>
        <div className="flex gap-4">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-6 py-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 transition-all shadow-sm"
          >
            <Download className="w-5 h-5" />
            Exportar CSV
          </button>
          <button
            onClick={() => setIsProductModalOpen(true)}
            className="flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-xl font-bold hover:shadow-2xl hover:-translate-y-1 transition-all shadow-primary/25"
          >
            <Plus className="w-5 h-5" />
            Nuevo Producto Base
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="bg-white dark:bg-zinc-900/50 p-6 rounded-2xl border border-zinc-100 dark:border-zinc-800 shadow-sm glass-morphism">
          <p className="text-sm font-medium text-zinc-500 mb-1">Total Productos</p>
          <h3 className="text-3xl font-black">{products.length}</h3>
          <p className="text-[10px] text-zinc-400 mt-4 font-bold">Distribuidos en {dashboardStats.totalVariants} variantes</p>
        </div>
        <div className="bg-white dark:bg-zinc-900/50 p-6 rounded-2xl border border-zinc-100 dark:border-zinc-800 shadow-sm glass-morphism">
          <p className="text-sm font-medium text-zinc-500 mb-1">Stock Físico</p>
          <h3 className="text-3xl font-black">{dashboardStats.totalStock}</h3>
          <div className="mt-4 flex items-center gap-2 text-emerald-600 text-[10px] font-bold">
            <ArrowUpRight className="w-3 h-3" /> Unidades totales
          </div>
        </div>
        <div className="bg-rose-50 dark:bg-rose-500/5 p-6 rounded-2xl border border-rose-100 dark:border-rose-500/20 shadow-sm glass-morphism">
          <p className="text-sm font-medium text-rose-600 dark:text-rose-400 mb-1">Alertas Stock</p>
          <h3 className="text-3xl font-black text-rose-600 dark:text-rose-500">{dashboardStats.alerts}</h3>
          <div className="mt-4 flex items-center gap-2 text-rose-600 dark:text-rose-400 text-[10px] font-bold">
            <AlertTriangle className="w-3 h-3" /> Requieren reposición
          </div>
        </div>
      </div>

      {solicitudes.filter(s => s.tipo === 'Ajuste Sistémico (Inventario)').length > 0 && (
        <div className="bg-white dark:bg-zinc-900/50 p-6 rounded-2xl border border-zinc-100 dark:border-zinc-800 shadow-sm glass-morphism mb-8">
          <h3 className="text-lg font-black dark:text-zinc-100 flex items-center gap-2 mb-4"><Clock className="w-5 h-5 text-primary" /> Mis Solicitudes de Autorización (Buzón)</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {solicitudes.filter(s => s.tipo === 'Ajuste Sistémico (Inventario)').slice(0, 6).map(s => (
              <div key={s.id} className="p-4 border rounded-xl dark:border-zinc-800/80 bg-zinc-50 dark:bg-zinc-800/30 flex flex-col justify-between gap-3">
                <p className="text-[11px] font-black uppercase text-zinc-400">{s.fecha.substring(0, 10)} - {s.fecha.substring(11, 16)}</p>
                <p className="text-sm font-bold opacity-80 line-clamp-2">{s.detalles}</p>
                <div>
                  {s.estado === 'pendiente' && <span className="inline-block px-2 py-1 bg-amber-100 text-amber-700 text-xs font-black rounded-md">⏳ Pendiente (Sin actualizar)</span>}
                  {s.estado === 'aprobada' && <span className="inline-block px-2 py-1 bg-emerald-100 text-emerald-700 text-xs font-black rounded-md">✔️ Aprobada (Actualizado)</span>}
                  {s.estado === 'rechazada' && <span className="inline-block px-2 py-1 bg-rose-100 text-rose-700 text-xs font-black rounded-md">❌ Rechazada</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {currentTab === 'inventario' ? (
        <div className="bg-white dark:bg-zinc-900/50 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-sm overflow-hidden glass-morphism px-8 py-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
            <div className="relative flex-1 max-w-lg">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por nombre, SKU o color..."
                className="w-full pl-12 pr-4 py-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border-none focus:ring-2 focus:ring-primary focus:outline-none transition-all text-sm font-medium"
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <select 
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="bg-zinc-50 dark:bg-zinc-800 border-none rounded-xl px-4 py-3 text-xs font-bold focus:ring-2 focus:ring-primary transition-all pr-10"
              >
                <option value="Todas">Todas las Categorías</option>
                <option>Camisetas</option><option>Pantalones</option><option>Sudaderas</option><option>Accesorios</option><option>Abrigos</option><option>Buzos</option>
              </select>
              <select 
                value={filterStockStatus}
                onChange={(e) => setFilterStockStatus(e.target.value)}
                className="bg-zinc-50 dark:bg-zinc-800 border-none rounded-xl px-4 py-3 text-xs font-bold focus:ring-2 focus:ring-primary transition-all pr-10"
              >
                <option value="Todos">Todo el Stock</option>
                <option value="Bajo Stock">Stock Bajo (Alertas)</option>
                <option value="Disponible">Disponible (&gt; Mínimo)</option>
              </select>
              {(searchTerm || filterCategory !== "Todas" || filterStockStatus !== "Todos" || filterColor !== "Todos" || filterTalla !== "Todas") && (
                <button 
                  onClick={() => { setSearchTerm(""); setFilterCategory("Todas"); setFilterStockStatus("Todos"); setFilterColor("Todos"); setFilterTalla("Todas"); }}
                  className="text-primary font-bold text-xs hover:underline px-2"
                >
                  Limpiar Filtros
                </button>
              )}
            </div>
          </div>

          <div className="space-y-12">
            {/* PANEL DE SELECCION RAPIDA (FILTROS POR CLIC) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Filtro de Colores ( Chips ) */}
              <div className="space-y-4">
                <h5 className="text-[10px] font-black uppercase text-zinc-400 tracking-widest flex items-center gap-2">
                  <Tag className="w-3.5 h-3.5" /> Selección por Color
                </h5>
                <div className="flex flex-wrap gap-2">
                  <button 
                    onClick={() => setFilterColor("Todos")}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition-all ${filterColor === "Todos" ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 hover:bg-zinc-200'}`}
                  >
                    TODOS
                  </button>
                  {Array.from(new Set(products.flatMap(p => p.variants.map(v => v.color))))
                    .sort()
                    .map(color => (
                      <button
                        key={color}
                        onClick={() => setFilterColor(color === filterColor ? "Todos" : color)}
                        className={`group flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-black transition-all ${filterColor === color ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-primary'}`}
                      >
                        <div 
                          className="w-2.5 h-2.5 rounded-full border border-zinc-200"
                          style={{ backgroundColor: getColorHex(color) || '#ccc' }}
                        />
                        {color.split('(')[0].trim()}
                      </button>
                    ))}
                </div>
              </div>

              {/* Filtro de Tallas ( Chips ) */}
              <div className="space-y-4">
                <h5 className="text-[10px] font-black uppercase text-zinc-400 tracking-widest flex items-center gap-2">
                  <Package className="w-3.5 h-3.5" /> Selección por Talla
                </h5>
                <div className="flex flex-wrap gap-2">
                  <button 
                    onClick={() => setFilterTalla("Todas")}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition-all ${filterTalla === "Todas" ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 hover:bg-zinc-200'}`}
                  >
                    TODAS
                  </button>
                  {Array.from(new Set(products.flatMap(p => p.variants.map(v => v.talla))))
                    .sort()
                    .map(talla => (
                      <button
                        key={talla}
                        onClick={() => setFilterTalla(talla === filterTalla ? "Todas" : talla)}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition-all ${filterTalla === talla ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-primary'}`}
                      >
                        {talla}
                      </button>
                    ))}
                </div>
              </div>
            </div>

            {filteredProducts.map(p => (
              <div key={p.id} className="border border-zinc-100 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
                <div className="bg-zinc-50 dark:bg-zinc-800/50 px-6 py-4 flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800">
                  <div className="flex flex-col">
                    <h4 className="text-xl font-black text-zinc-900 dark:text-zinc-50">{p.nombre}</h4>
                    <div className="flex items-center gap-4 mt-1">
                      <span className="text-[10px] font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded uppercase">{p.codigoBase}</span>
                      {p.genero && (
                        <span className="text-[10px] font-black text-indigo-500 bg-indigo-50 dark:bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-100 dark:border-indigo-900/50 uppercase">
                          👤 {p.genero}
                        </span>
                      )}
                      {p.tela && (
                        <span className="text-[10px] font-black text-amber-600 bg-amber-50 dark:bg-amber-500/10 px-2 py-0.5 rounded border border-amber-100 dark:border-amber-900/50 uppercase italic tracking-wider">
                          🧶 {p.tela}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDeleteProduct(p.id, p.nombre)}
                      className="p-2.5 bg-rose-50 dark:bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white rounded-xl transition-all border border-rose-100 dark:border-rose-900/50"
                      title="ELIMINAR PRODUCTO COMPLETO"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => { setActiveProductId(p.id); setVariantModalOpen(true); }}
                      className="px-4 py-2.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs font-black hover:bg-zinc-50 transition-all flex items-center gap-2 shadow-sm"
                    >
                      <Plus className="w-4 h-4" /> Añadir Variante
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-zinc-50/20 dark:bg-zinc-900/20">
                        <th className="px-4 py-3 text-[10px] font-black text-zinc-400 uppercase tracking-widest">SKU</th>
                        <th className="px-4 py-3 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Talla</th>
                        <th className="px-4 py-3 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Color</th>
                        <th className="px-4 py-3 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Tamaño</th>
                        <th className="px-4 py-3 text-[10px] font-black text-zinc-400 uppercase tracking-widest">P. Compra</th>
                        <th className="px-4 py-3 text-[10px] font-black text-zinc-400 uppercase tracking-widest">P. Venta</th>
                        <th className="px-4 py-3 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Stock</th>
                        <th className="px-4 py-3 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Mín.</th>
                        <th className="px-4 py-3 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-50 dark:divide-zinc-800/50">
                      {p.variants.length === 0 ? (
                        <tr><td colSpan={9} className="px-6 py-10 text-center text-zinc-400 text-sm font-bold">Sin variantes registradas</td></tr>
                      ) : (
                        p.variants.map((v, idx) => (
                          <tr key={v.sku} className={`hover:bg-zinc-100/80 dark:hover:bg-zinc-800/40 transition-all group ${idx % 2 === 0 ? 'bg-white dark:bg-zinc-900/10' : 'bg-zinc-50/50 dark:bg-zinc-800/30'}`}>
                            <td className="px-4 py-4 font-mono font-bold text-[11px] group-hover:text-primary">{v.sku}</td>
                            <td className="px-4 py-4 font-bold text-xs text-zinc-600 dark:text-zinc-300">{v.talla}</td>
                            <td className="px-4 py-4 font-bold text-xs text-zinc-600 dark:text-zinc-300">
                              <div className="flex items-center gap-3">
                                <div 
                                  className="w-3.5 h-3.5 rounded-full border border-zinc-200 dark:border-zinc-700 shadow-sm flex-shrink-0"
                                  style={{ backgroundColor: getColorHex(v.color) || '#cbd5e1' }}
                                />
                                <div className="flex flex-col">
                                  <span className="font-black text-zinc-900 dark:text-zinc-100 leading-tight">
                                    {v.color.split('(')[0].trim()}
                                  </span>
                                  {v.color.includes('(') && (
                                    <span className="text-[10px] text-primary font-mono font-bold uppercase tracking-tighter mt-0.5">
                                      CÓD: {v.color.match(/\(([^)]+)\)/)?.[1] || ''}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4 font-bold text-xs text-zinc-600 dark:text-zinc-300">{v.tamano || '-'}</td>
                            <td className="px-4 py-4 font-black text-xs text-zinc-700 dark:text-zinc-200">${v.costo.toFixed(2)}</td>
                            <td className="px-4 py-4 font-black text-xs text-primary bg-primary/5">${v.precioVenta.toFixed(2)}</td>
                            <td className="px-4 py-4">
                              <div className="flex flex-col gap-1 w-16">
                                <span className={`text-xs font-black ${v.stock <= v.stockMinimo ? 'text-rose-500' : 'text-zinc-900 dark:text-zinc-100'}`}>{v.stock}</span>
                                <div className="w-full h-1 bg-zinc-100 dark:bg-zinc-800 rounded-full">
                                  <div className={`h-full rounded-full ${v.stock <= v.stockMinimo ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min((v.stock / v.stockMinimo) * 100, 100)}%` }} />
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4 font-bold text-xs text-zinc-500">{v.stockMinimo}</td>
                            <td className="px-4 py-4">
                              <div className="flex gap-2">
                                <button onClick={() => { setActiveVariant(v); setPhotoList(parseImages(v.imagenUrl)); setGalleryModalOpen(true); }} className="p-1.5 bg-blue-100 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400 hover:bg-blue-500 hover:text-white rounded-md transition-all" title="Gestionar Galería Fotográfica"><ImageIcon className="w-3.5 h-3.5" /></button>
                                <button className="p-1.5 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-md transition-all" title="Generar Etiqueta" onClick={() => alert('Generar código de barras')}><Printer className="w-3.5 h-3.5" /></button>
                                <button onClick={() => { setActiveVariant(v); setStockModalOpen(true); }} className="p-1.5 bg-emerald-100 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white rounded-md transition-all" title="Ingresar Mercancía" ><ArrowUpRight className="w-3.5 h-3.5" /></button>
                                <button onClick={() => { setActiveVariant(v); setSolicitudModalOpen(true); }} className="p-1.5 bg-rose-100 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400 hover:bg-rose-500 hover:text-white rounded-md transition-all" title="Solicitar Corrección al Administrador" ><AlertTriangle className="w-3.5 h-3.5" /></button>
                                <button onClick={() => handleDeleteVariant(v.id, v.sku, p.id)} className="p-1.5 bg-rose-500 text-white hover:bg-rose-600 rounded-md transition-all ml-1" title="ELIMINAR VARIANTE" ><Trash2 className="w-3.5 h-3.5" /></button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-zinc-900/50 rounded-3xl border border-rose-100 dark:border-rose-900/50 shadow-sm overflow-hidden glass-morphism px-8 py-10">
          <div className="mb-10 p-6 bg-rose-50 dark:bg-rose-500/10 border-l-4 border-rose-500 rounded-r-2xl">
            <h3 className="text-2xl font-black text-rose-700 dark:text-rose-400 flex items-center gap-3">
              <AlertTriangle className="w-8 h-8" />
              Atención: Reposición Requerida
            </h3>
            <p className="font-bold text-rose-600 dark:text-rose-500 opacity-80 mt-2">Los siguientes artículos han alcanzado su límite mínimo operativo. Se demanda re-abastecimiento.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-rose-50 dark:bg-rose-900/20">
                  <th className="px-6 py-3 text-[10px] font-black text-rose-500 uppercase tracking-widest">Producto</th>
                  <th className="px-6 py-3 text-[10px] font-black text-rose-500 uppercase tracking-widest">SKU</th>
                  <th className="px-6 py-3 text-[10px] font-black text-rose-500 uppercase tracking-widest">Características</th>
                  <th className="px-6 py-3 text-[10px] font-black text-rose-500 uppercase tracking-widest">Stock Actual / Mín.</th>
                  <th className="px-6 py-3 text-[10px] font-black text-rose-500 uppercase tracking-widest">Déficit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {products.flatMap(p => p.variants)
                  .filter(v => v.stock <= v.stockMinimo)
                  .map(v => {
                    // Workaround to find base product locally since backend doesn't populate it down here
                    const bProd = products.find(p => p.variants.some(variant => variant.sku === v.sku));
                    return (
                      <tr key={v.sku} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-all">
                        <td className="px-6 py-4 font-black dark:text-white">{bProd?.nombre || 'Desconocido'}</td>
                        <td className="px-6 py-4 font-mono font-bold text-xs">{v.sku}</td>
                        <td className="px-6 py-4 font-bold text-zinc-500">{v.color} • {v.talla}</td>
                        <td className="px-6 py-4 font-black text-rose-600">{v.stock} / <span className="text-zinc-400">{v.stockMinimo}</span></td>
                        <td className="px-6 py-4 font-black text-rose-600 bg-rose-50 dark:bg-rose-500/10">Faltan {v.stockMinimo - v.stock + 1} unid.</td>
                      </tr>
                    );
                  })}
                {products.flatMap(p => p.variants).filter(v => v.stock <= v.stockMinimo).length === 0 && (
                  <tr><td colSpan={5} className="px-6 py-10 text-center font-black text-emerald-500">Todo el inventario está sano. ✅</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PANEL 1: NUEVO PRODUCTO (panel lateral izquierdo, tipo página) */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-[100] animate-in fade-in duration-300">
          <div className="absolute inset-0 bg-zinc-950/40 backdrop-blur-sm lg:hidden" onClick={() => setIsProductModalOpen(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-full max-w-md lg:max-w-lg bg-white dark:bg-zinc-900 shadow-2xl border-r border-zinc-200 dark:border-zinc-800 overflow-y-auto flex flex-col animate-in slide-in-from-left-2 duration-500">
            <div className="px-8 py-6 border-b dark:border-zinc-800 flex items-center justify-between sticky top-0 bg-white dark:bg-zinc-900 z-10">
              <h3 className="text-2xl font-black dark:text-white leading-none">Nuevo Producto Base</h3>
              <button onClick={() => setIsProductModalOpen(false)} className="text-zinc-400 hover:text-zinc-600 transition-colors"><X className="w-6 h-6" /></button>
            </div>
            <div className="p-8 space-y-6">
              <div>
                <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Nombre del Producto</label>
                <input
                  value={newProductName} onChange={(e) => setNewProductName(e.target.value)}
                  className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-xl px-4 py-4 text-sm font-bold focus:ring-2 focus:ring-primary transition-all"
                  placeholder="Ej. Sudadera Oversize..."
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Categoría</label>
                  <select
                    value={newProductCategory} onChange={(e) => setNewProductCategory(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-xl px-4 py-4 text-sm font-bold focus:ring-2 focus:ring-primary transition-all"
                  >
                    <option>Camisetas</option><option>Pantalones</option><option>Sudaderas</option><option>Accesorios</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Código Único de Referencia (Base)</label>
                  <input
                    value={newProductBaseCode} onChange={(e) => setNewProductBaseCode(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-2xl px-6 py-4 text-xl font-black focus:ring-2 focus:ring-primary transition-all text-primary font-mono uppercase"
                    placeholder="Ej. CAM-PRO"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Género / Uso</label>
                    <select
                      value={newProductGenero}
                      onChange={(e) => setNewProductGenero(e.target.value)}
                      className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-2xl px-6 py-4 text-sm font-black focus:ring-2 focus:ring-primary transition-all cursor-pointer"
                    >
                      <option>Unisex</option>
                      <option>Hombre</option>
                      <option>Mujer</option>
                      <option>Niño</option>
                      <option>Niña</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Tela o Material</label>
                    <input
                      value={newProductTela} onChange={(e) => setNewProductTela(e.target.value)}
                      className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-2xl px-6 py-4 text-sm font-black focus:ring-2 focus:ring-primary transition-all"
                      placeholder="Ej. Algodón / Suplex"
                    />
                  </div>
                </div>
              </div>
              <button onClick={handleAddProduct} className="w-full py-5 bg-primary text-primary-foreground font-black rounded-2xl shadow-xl hover:-translate-y-1 transition-all flex items-center justify-center gap-3">
                <Save className="w-5 h-5" /> GUARDAR PRODUCTO
              </button>
            </div>
          </div>
        </div>
      )
      }

      {/* MODAL 2: NUEVA VARIANTE */}
      {
        variantModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
            <div className="absolute inset-0 bg-zinc-950/40 backdrop-blur-sm" onClick={() => setVariantModalOpen(false)} />
            <div className="relative bg-white dark:bg-zinc-900 w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden glass-morphism border border-zinc-200 dark:border-zinc-800 animate-in slide-in-from-bottom-10 duration-500">
              <div className="px-8 py-6 border-b dark:border-zinc-800 flex items-center justify-between">
                <h3 className="text-2xl font-black dark:text-white leading-none">Añadir Variante</h3>
                <button onClick={() => setVariantModalOpen(false)} className="text-zinc-400 hover:text-zinc-600 transition-colors"><X className="w-6 h-6" /></button>
              </div>
              <div className="p-8 space-y-4">
                <div className="bg-zinc-50 dark:bg-zinc-800/20 p-6 rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-700/50">
                  <label className="text-[10px] font-black uppercase text-zinc-500 mb-4 block tracking-widest">Paso 1: Selecciona un Color de la Tabla</label>
                  
                  <div className="space-y-6 max-h-[250px] overflow-y-auto pr-2 custom-scrollbar">
                    {COLOR_PALETTE.map(group => (
                      <div key={group.group} className="space-y-2">
                        <h6 className="text-[9px] font-black text-zinc-400 leading-none">{group.group}</h6>
                        <div className="grid grid-cols-7 sm:grid-cols-14 gap-1.5">
                          {group.items.map(color => (
                            <button
                              key={color.name}
                              type="button"
                              onClick={() => setVarColor(color.name)}
                              className={`aspect-square rounded-md border transition-all flex items-center justify-center relative group ${varColor === color.name ? 'border-primary ring-2 ring-primary/20 scale-110 z-10 shadow-md' : 'border-zinc-200 dark:border-zinc-700 hover:border-zinc-400'}`}
                              style={{ backgroundColor: color.hex }}
                              title={color.name}
                            >
                              {varColor === color.name && (
                                <div className="absolute inset-0 flex items-center justify-center bg-black/10 rounded-md">
                                  <div className="w-2.5 h-2.5 bg-white rounded-full flex items-center justify-center text-[8px] font-black text-primary shadow-sm">✓</div>
                                </div>
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  {varColor && (
                    <div className="mt-4 flex items-center gap-2 bg-white dark:bg-zinc-900 p-3 rounded-xl border border-zinc-100 dark:border-zinc-800 animate-in slide-in-from-top-2 duration-300">
                      <div className="w-4 h-4 rounded-full shadow-inner border border-zinc-200" style={{ backgroundColor: getColorHex(varColor) || '#ccc' }} />
                      <span className="text-sm font-black text-zinc-800 dark:text-zinc-200 uppercase tracking-tighter">Color Seleccionado: {varColor}</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Paso 2: Ingresa el Código</label>
                    <input
                      value={varColorCode} onChange={(e) => setVarColorCode(e.target.value)}
                      className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-primary transition-all font-mono"
                      placeholder="Ej. 123, 642"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Talla (Ropa)</label>
                    <input
                      value={varTalla} onChange={(e) => setVarTalla(e.target.value)}
                      className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-primary transition-all"
                      placeholder="Ej. M, XL, 32"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Fotografía: Link de Internet (Op.)</label>
                  <input
                    value={varImagenUrl} onChange={(e) => setVarImagenUrl(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-primary transition-all text-primary"
                    placeholder="Ej: https://i.imgur.com/ejemplo.jpg"
                  />
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-900/10 p-4 rounded-2xl border-l-4 border-emerald-500">
                  <p className="text-xs font-black text-emerald-700 dark:text-emerald-400 mb-3 uppercase tracking-widest">Ingreso Rápido de Inventario Físico</p>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[9px] font-bold uppercase text-emerald-600/70 dark:text-emerald-400/70 mb-1 block tracking-widest">Stock Entrante (U)</label>
                      <input
                        type="number" value={varStockInicial} onChange={(e) => setVarStockInicial(e.target.value)}
                        className="w-full bg-white dark:bg-emerald-950/30 border-none rounded-xl px-4 py-2 text-sm font-bold focus:ring-2 focus:ring-emerald-500 transition-all text-emerald-700 dark:text-emerald-300"
                        placeholder="Ej. 10"
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-bold uppercase text-emerald-600/70 dark:text-emerald-400/70 mb-1 block tracking-widest">Costo Factura Unit. ($)</label>
                      <input
                        type="number" step="0.01" value={varCostoInicial} onChange={(e) => setVarCostoInicial(e.target.value)}
                        className="w-full bg-white dark:bg-emerald-950/30 border-none rounded-xl px-4 py-2 text-sm font-bold focus:ring-2 focus:ring-emerald-500 transition-all text-emerald-700 dark:text-emerald-300"
                        placeholder="Ej. 15.50"
                      />
                    </div>
                  </div>
                  <p className="text-[9px] font-bold text-emerald-600/60 dark:text-emerald-400/50 mt-3">* Posterior a la creación, cualquier edición requerirá código de autorización.</p>
                </div>
                <button onClick={submitAddVariant} className="w-full mt-4 py-4 bg-primary text-primary-foreground font-black rounded-lg shadow-xl hover:-translate-y-1 transition-all flex items-center justify-center gap-3">
                  <Plus className="w-5 h-5" /> INGRESAR DATOS
                </button>
              </div>
            </div>
          </div>
        )
      }

      {/* MODAL 3: INGRESO DE MERCANCIA (STOCK) */}
      {
        stockModalOpen && activeVariant && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
            <div className="absolute inset-0 bg-zinc-950/40 backdrop-blur-sm" onClick={() => setStockModalOpen(false)} />
            <div className="relative bg-white dark:bg-zinc-900 w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden glass-morphism border border-emerald-500/20 animate-in slide-in-from-bottom-10 duration-500">
              <div className="px-8 py-6 border-b dark:border-zinc-800 flex items-center justify-between bg-emerald-500/5">
                <h3 className="text-xl font-black text-emerald-600 dark:text-emerald-400 leading-none">Ingresar Mercancía</h3>
                <button onClick={() => setStockModalOpen(false)} className="text-zinc-400 hover:text-zinc-600 transition-colors"><X className="w-6 h-6" /></button>
              </div>
              <div className="p-8 space-y-6">
                <div className="text-center p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl">
                  <p className="text-xs text-zinc-500 font-bold uppercase tracking-widest">Variante Destino</p>
                  <p className="text-lg font-black dark:text-white mt-1">{activeVariant.sku}</p>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Cantidad Ingresada (Nuevas unidades)</label>
                  <input
                    type="number" value={stockQty} onChange={(e) => setStockQty(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-xl px-4 py-4 text-xl text-center font-black focus:ring-2 focus:ring-emerald-500 transition-all text-emerald-600"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Costo Unitario Facturado (USD)</label>
                  <div className="relative">
                    <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                    <input
                      type="number" step="0.01" value={stockCosto} onChange={(e) => setStockCosto(e.target.value)}
                      className="w-full pl-12 pr-4 bg-zinc-50 dark:bg-zinc-800 border-none rounded-xl py-4 text-xl font-black focus:ring-2 focus:ring-emerald-500 transition-all"
                      placeholder="0.00"
                    />
                  </div>
                </div>
                <button onClick={submitUpdateStock} className="w-full py-5 bg-emerald-500 text-white font-black rounded-2xl shadow-xl hover:-translate-y-1 transition-all flex items-center justify-center gap-3">
                  <Save className="w-5 h-5" /> CONFIRMAR INGRESO
                </button>
              </div>
            </div>
          </div>
        )
      }

      {/* MODAL 4: SOLICITUD DE AJUSTE */}
      {
        solicitudModalOpen && activeVariant && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
            <div className="absolute inset-0 bg-zinc-950/40 backdrop-blur-sm" onClick={() => setSolicitudModalOpen(false)} />
            <div className="relative bg-white dark:bg-zinc-900 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden glass-morphism border border-rose-500/20 animate-in slide-in-from-bottom-10 duration-500">
              <div className="px-8 py-6 border-b dark:border-zinc-800 flex items-center justify-between bg-rose-500/5">
                <h3 className="text-xl font-black text-rose-600 dark:text-rose-400 flex items-center gap-2"><FileText className="w-5 h-5" /> Enviar Solicitud al Admin</h3>
                <button onClick={() => setSolicitudModalOpen(false)} className="text-zinc-400 hover:text-zinc-600 transition-colors"><X className="w-6 h-6" /></button>
              </div>
              <div className="p-8 space-y-6">
                <div>
                  <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Referencia Afectada</label>
                  <p className="font-mono text-sm font-bold bg-zinc-50 dark:bg-zinc-800 p-3 rounded-lg text-zinc-600 dark:text-zinc-300">{activeVariant.sku}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Ajuste de Stock (Ej: -2, +5)</label>
                    <input
                      type="number" value={solicitudStockDiff} onChange={(e) => setSolicitudStockDiff(e.target.value)}
                      className="w-full bg-rose-50/50 dark:bg-rose-900/10 border-none rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-rose-500 transition-all text-rose-600"
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Corregir Costo Factura ($)</label>
                    <input
                      type="number" step="0.01" value={solicitudCosto} onChange={(e) => setSolicitudCosto(e.target.value)}
                      className="w-full bg-rose-50/50 dark:bg-rose-900/10 border-none rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-rose-500 transition-all text-rose-600"
                      placeholder="Opcional"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Motivo detallado</label>
                  <textarea
                    value={solicitudMotivo} onChange={(e) => setSolicitudMotivo(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-xl px-4 py-4 text-sm font-bold focus:ring-2 focus:ring-rose-500 transition-all min-h-[100px]"
                    placeholder="Ej. Revisión física detectó 2 unidades menos por producto dañado en la talla M..."
                  />
                </div>
                <button onClick={submitSolicitud} className="w-full mt-4 py-4 bg-rose-500 text-white font-black rounded-lg shadow-xl hover:-translate-y-1 transition-all flex items-center justify-center gap-3">
                  <AlertTriangle className="w-5 h-5" /> RADICAR SOLICITUD AUTOMATIZADA
                </button>
              </div>
            </div>
          </div>
        )
      }

      {/* MODAL 5: GALERIA DE FOTOS (Sin validacion de Admin) */}
      {
        galleryModalOpen && activeVariant && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
            <div className="absolute inset-0 bg-zinc-950/60 backdrop-blur-sm" onClick={() => setGalleryModalOpen(false)} />
            <div className="relative bg-white dark:bg-zinc-900 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden glass-morphism border border-zinc-200 dark:border-zinc-800 flex flex-col max-h-[90vh]">
              <div className="px-8 py-6 border-b dark:border-zinc-800 flex items-center justify-between">
                <h3 className="text-xl font-black flex items-center gap-2 dark:text-white"><ImageIcon className="w-5 h-5" /> Álbum Fotográfico: {activeVariant.sku}</h3>
                <button onClick={() => setGalleryModalOpen(false)} className="text-zinc-400 hover:text-zinc-600 transition-colors"><X className="w-6 h-6" /></button>
              </div>
              <div className="p-8 overflow-y-auto space-y-6">
                {photoList.length > 0 ? (
                  <div className="grid grid-cols-3 gap-4">
                    {photoList.map((url, i) => (
                      <div key={i} className="group relative aspect-square rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-sm bg-zinc-50 dark:bg-zinc-800">
                        <img src={url} alt={`Foto ${i}`} className="w-full h-full object-cover" />
                        <button onClick={() => setPhotoList(photoList.filter((_, idx) => idx !== i))} className="absolute top-2 right-2 p-1.5 bg-rose-500 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-all shadow-md"><X className="w-3 h-3" /></button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center font-bold text-sm text-zinc-400 py-10 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl">Esta variante no tiene ninguna foto. Añade enlaces JPG o PNG abajo.</p>
                )}

                <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800">
                  <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Añadir Nueva Foto por URL</label>
                  <div className="flex gap-2">
                    <input
                      value={newPhotoUrl} onChange={(e) => setNewPhotoUrl(e.target.value)}
                      className="flex-1 bg-zinc-50 dark:bg-zinc-800 border-none rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-primary transition-all text-primary"
                      placeholder="https://..."
                    />
                    <button onClick={() => { if (newPhotoUrl) { setPhotoList([...photoList, newPhotoUrl.trim()]); setNewPhotoUrl(""); } }} className="px-6 bg-primary text-white rounded-xl font-black hover:-translate-y-1 transition-all"><Plus className="w-5 h-5" /></button>
                  </div>
                </div>

                <button onClick={submitGalleryUpdate} className="w-full mt-4 py-4 bg-primary text-primary-foreground font-black rounded-xl shadow-xl hover:-translate-y-1 transition-all flex items-center justify-center gap-3">
                  <Save className="w-5 h-5" /> GUARDAR GALERÍA
                </button>
              </div>
            </div>
          </div>
        )
      }
    </div >
  );
}
