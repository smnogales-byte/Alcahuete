'use client';

import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from '@/lib/useSearchParams';
import { useRole } from '@/context/RoleContext';
import { api } from '@/services/api';
import { Camera, Package, Plus, Search, Tag, DollarSign, Barcode, Printer, Download, ArrowUpRight, AlertTriangle, X, Save, Trash2, FileText, Clock, Image as ImageIcon, Warehouse, Edit2, Send, ArrowRightLeft, Bell, CheckCheck, CheckCircle } from 'lucide-react';
import { Product, Variant, ProductAttribute } from '@/lib/types';
import { columnasDe, datoDe, detalleDeVariante, varianteCoincide } from '@/lib/variantes';
import CodigosFabrica from './CodigosFabrica';
import IngresarLote from './IngresarLote';
import SubirFotos from './SubirFotos';
import Etiquetas, { type PedidoEtiquetas } from './Etiquetas';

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
  const urlBodegaId = searchParams ? searchParams.get('bodega') : null;
  const { user, soloVer, activeBodegaId, setActiveBodegaId, userBodegas } = useRole();
  // El inventario general solo se consulta, y el administrador consulta todo.
  const sinAcciones = soloVer || (currentTab === 'inventario' && !urlBodegaId);

  const [products, setProducts] = useState<Product[]>([]);
  const [solicitudes, setSolicitudes] = useState<any[]>([]);
  const [categories, setCategories] = useState<{ id: string; nombre: string }[]>([]);
  const [allBodegas, setAllBodegas] = useState<{ id: string; nombre: string }[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [loading, setLoading] = useState(true);

  const bodegaId = urlBodegaId || activeBodegaId;

  useEffect(() => {
    const token = localStorage.getItem('sandav_token');
    const authHeaders = { Authorization: `Bearer ${token}` };

    if (urlBodegaId) {
      fetch(`/api/bodegas/${urlBodegaId}/products?agotados=1`, { headers: authHeaders })
        .then(res => res.json())
        .then(data => {
          setProducts(Array.isArray(data) ? data : []);
          setLoading(false);
        })
        .catch(() => {
          setProducts([]);
          setLoading(false);
        });
    } else {
      fetch('/api/products', { headers: authHeaders })
        .then(res => res.json())
        .then(data => {
          setProducts(Array.isArray(data) ? data : []);
          setLoading(false);
        })
        .catch(() => {
          setProducts([]);
          setLoading(false);
        });
    }

    fetch('/api/solicitudes', { headers: authHeaders }).then(res => res.json()).then(data => {
      if (Array.isArray(data)) setSolicitudes(data);
    }).catch(() => {});
    fetch('/api/categories/activas', { headers: authHeaders })
      .then(res => res.json())
      .then(data => { if (Array.isArray(data)) setCategories(data); })
      .catch(() => {});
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

    if (bodegaId) {
      fetch(`/api/notifications/${bodegaId}`, { headers: authHeaders })
        .then(res => res.json())
        .then(data => { if (Array.isArray(data)) setNotifications(data); })
        .catch(() => {});
      fetch(`/api/notifications/${bodegaId}/unread`, { headers: authHeaders })
        .then(res => res.json())
        .then(data => setUnreadCount(data.count || 0))
        .catch(() => {});
      fetch('/api/solicitudes', { headers: authHeaders })
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) {
            const pending = data.filter((s: any) =>
              s.tipo === 'transferencia_pendiente' && s.estado === 'pendiente'
            );
            setPendingTransfers(pending);

            const incoming = pending.filter((s: any) => {
              try {
                const d = JSON.parse(s.valorAfectado || '{}');
                return d.bodegaDestinoId === bodegaId;
              } catch { return false; }
            });
            const outgoing = pending.filter((s: any) => {
              try {
                const d = JSON.parse(s.valorAfectado || '{}');
                return d.bodegaOrigenId === bodegaId;
              } catch { return false; }
            });
            setIncomingTransfers(incoming);
            setOutgoingTransfers(outgoing);
          }
        })
        .catch(() => {});
    }
  }, [bodegaId]);

  // Load products for transfer tab — scoped to current bodega if one is selected
  useEffect(() => {
    if (!userBodegas || userBodegas.length === 0) return;
    const token = localStorage.getItem('sandav_token');
    const authHeaders = { Authorization: `Bearer ${token}` };

    const bodegasToFetch = bodegaId
      ? userBodegas.filter(b => b.id === bodegaId)
      : userBodegas;

    Promise.all(
      bodegasToFetch.map(b =>
        fetch(`/api/bodegas/${b.id}/products`, { headers: authHeaders })
          .then(r => r.json())
          .then(data => {
            if (!Array.isArray(data)) return [];
            return data.map((p: any) => ({
              ...p,
              variants: p.variants.map((v: any) => ({
                ...v,
                bodegaOrigenId: b.id,
                bodegaOrigenNombre: b.nombre,
              })),
            }));
          })
          .catch(() => [])
      )
    ).then(results => {
      const merged: any[] = [];
      for (const bodegaProducts of results) {
        for (const product of bodegaProducts) {
          const existing = merged.find((p: any) => p.id === product.id);
          if (existing) {
            existing.variants.push(...product.variants);
          } else {
            merged.push(product);
          }
        }
      }
      setTransferProducts(merged);
    });
  }, [userBodegas, bodegaId]);

  // Modals state
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);

  const [variantModalOpen, setVariantModalOpen] = useState(false);
  const [activeProductId, setActiveProductId] = useState<string | null>(null);

  const [stockModalOpen, setStockModalOpen] = useState(false);
  const [activeVariant, setActiveVariant] = useState<Variant | null>(null);

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`⚠️ ¿Solicitar eliminación del producto: "${name.toUpperCase()}"? \n\nEl administrador debe aprobar esta acción.`)) return;
    
    try {
      await api.createSolicitud({
        tipo: 'DELETE_PRODUCT',
        usuario: user?.username || 'bodega',
        detalles: `Solicitud de eliminación de producto: ${name} (ID: ${id})`,
        valorAfectado: JSON.stringify({ productId: id }),
      });
      alert("✅ Solicitud enviada. El administrador debe aprobar la eliminación.");
    } catch (e) { alert("❌ Error de conexión."); }
  };

  const handleDeleteVariant = async (vId: string, sku: string, pId: string) => {
    if (!confirm(`⚠️ ¿Solicitar eliminación de la variante: "${sku}"? \n\nEl administrador debe aprobar esta acción.`)) return;

    try {
      await api.createSolicitud({
        tipo: 'DELETE_VARIANT',
        usuario: user?.username || 'bodega',
        detalles: `Solicitud de eliminación de variante: ${sku} (ID: ${vId})`,
        valorAfectado: JSON.stringify({ variantId: vId, productId: pId }),
      });
      alert("✅ Solicitud enviada. El administrador debe aprobar la eliminación.");
    } catch (e) { alert("❌ Error de conexión."); }
  };

  const [solicitudModalOpen, setSolicitudModalOpen] = useState(false);

  const [etiquetas, setEtiquetas] = useState<PedidoEtiquetas | null>(null);
  const existenciasDe = (v: Variant) => (bodegaId ? v.bodegaStocks?.find((s) => s.bodegaId === bodegaId)?.stock || 0 : v.stock);
  const pedirEtiquetas = (producto: Product, variantes: Variant[]) =>
    setEtiquetas({ producto, filas: variantes.map((variante) => ({ variante, cantidad: variante.codigosFabrica?.length ? 0 : existenciasDe(variante) })) });

  const [loteDe, setLoteDe] = useState<string | null>(null);
  const productoDelLote = products.find(p => p.id === loteDe);

  const [codigosDe, setCodigosDe] = useState<{ productId: string; variantId: string } | null>(null);
  const [fotosDe, setFotosDe] = useState<string | null>(null);
  const productoDeFotos = products.find(p => p.id === fotosDe);
  const productoConCodigo = products.find(p => p.id === codigosDe?.productId);
  const varianteConCodigo = productoConCodigo?.variants.find(v => v.id === codigosDe?.variantId);

  // Form states
  const [newProductName, setNewProductName] = useState("");
  const [newProductBaseCode, setNewProductBaseCode] = useState("");
  const [newProductAttributes, setNewProductAttributes] = useState<Array<{
    nombre: string;
    tipo: string;
    opciones: string;
    requerido: boolean;
  }>>([]);
  const [newProductStep, setNewProductStep] = useState<1 | 2>(1);
  const [createdProductId, setCreatedProductId] = useState<string | null>(null);
  const [newVariantRows, setNewVariantRows] = useState<Array<Record<string, string>>>([]);

  const [varImagenUrl, setVarImagenUrl] = useState("");
  const [varCodigo, setVarCodigo] = useState("");
  const [varStockInicial, setVarStockInicial] = useState("");
  const [varAttributes, setVarAttributes] = useState<Record<string, string>>({});

  const [stockQty, setStockQty] = useState("");
  const [stockCosto, setStockCosto] = useState("");

  const [solicitudMotivo, setSolicitudMotivo] = useState("");
  const [solicitudStockDiff, setSolicitudStockDiff] = useState("");
  const [solicitudCosto, setSolicitudCosto] = useState("");

  const [codeChangeModalOpen, setCodeChangeModalOpen] = useState(false);
  const [codeChangeProduct, setCodeChangeProduct] = useState<Product | null>(null);
  const [codeChangeNewCode, setCodeChangeNewCode] = useState("");
  const [codeChangeMotivo, setCodeChangeMotivo] = useState("");

  const [galleryModalOpen, setGalleryModalOpen] = useState(false);
  const [photoList, setPhotoList] = useState<string[]>([]);
  const [newPhotoUrl, setNewPhotoUrl] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("Todas");
  const [filterStockStatus, setFilterStockStatus] = useState("Todos");
  const [filterColor, setFilterColor] = useState("Todos");
  const [filterTalla, setFilterTalla] = useState("Todas");
  const [filterBodega, setFilterBodega] = useState("Todas");
  const [alertBodegaId, setAlertBodegaId] = useState<string | null>(null);

  // Sync filterBodega with urlBodegaId when clicking per-bodega sidebar entry
  useEffect(() => {
    if (currentTab === 'inventario' && urlBodegaId) {
      setFilterBodega(urlBodegaId);
    } else if (currentTab === 'inventario' && !urlBodegaId) {
      setFilterBodega("Todas");
    }
  }, [urlBodegaId, currentTab]);

  // Auto-select user's bodega when entering alertas tab
  useEffect(() => {
    if (currentTab === 'alertas' && !alertBodegaId && userBodegas.length > 0) {
      setAlertBodegaId(userBodegas[0].id);
    }
  }, [currentTab, userBodegas, alertBodegaId]);

  // Smooth scroll to active panel when opened
  useEffect(() => {
    if (isProductModalOpen || variantModalOpen || stockModalOpen || solicitudModalOpen || galleryModalOpen || codeChangeModalOpen) {
      setTimeout(() => {
        const el = document.getElementById('bodega-active-panel');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 50);
    }
  }, [isProductModalOpen, variantModalOpen, stockModalOpen, solicitudModalOpen, galleryModalOpen, codeChangeModalOpen]);

  const [transferVariantId, setTransferVariantId] = useState("");
  const [transferDestBodegaId, setTransferDestBodegaId] = useState("");
  const [transferSearch, setTransferSearch] = useState("");
  const [transferSelected, setTransferSelected] = useState<Record<string, { bodegaOrigenId: string; cantidad: number }>>({});
  const [transferStatus, setTransferStatus] = useState<"idle" | "success" | "error">("idle");
  const [pendingTransfers, setPendingTransfers] = useState<any[]>([]);
  const [incomingTransfers, setIncomingTransfers] = useState<any[]>([]);
  const [outgoingTransfers, setOutgoingTransfers] = useState<any[]>([]);
  const [transferProducts, setTransferProducts] = useState<any[]>([]);

  const parseImages = (imgStr: string | undefined | null): string[] => {
    if (!imgStr) return [];
    try { return JSON.parse(imgStr); } catch { return [imgStr]; }
  };

  const generateRandomCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
    setNewProductBaseCode(code);
  };

  const requestCodeChange = async () => {
    if (!codeChangeProduct || !codeChangeNewCode.trim() || !codeChangeMotivo.trim()) return;
    try {
      await api.createSolicitud({
        tipo: 'CODIGO_BASE_CHANGE',
        usuario: user?.username || 'bodega',
        detalles: `Producto: ${codeChangeProduct.nombre} (${codeChangeProduct.codigoBase}) | Nuevo código: ${codeChangeNewCode.trim().toUpperCase()} | Motivo: ${codeChangeMotivo}`,
        valorAfectado: JSON.stringify({ productId: codeChangeProduct.id, nuevoCodigo: codeChangeNewCode.trim().toUpperCase() }),
      });
      alert("✅ Solicitud enviada. El administrador debe aprobar el cambio de código.");
      setCodeChangeModalOpen(false);
      setCodeChangeProduct(null);
      setCodeChangeNewCode("");
      setCodeChangeMotivo("");
    } catch (e) {
      alert("❌ Error de conexión.");
    }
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
    const token = localStorage.getItem('sandav_token');

    const attributesToSend = newProductAttributes
      .filter(a => a.nombre.trim())
      .map(a => ({
        nombre: a.nombre.trim(),
        tipo: a.tipo,
        opciones: a.tipo === 'selector' && a.opciones.trim() ? a.opciones.split(',').map(o => o.trim()).filter(Boolean) : undefined,
        requerido: a.requerido,
      }));

    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        nombre: newProductName,
        categoria: 'General',
        codigoBase: newProductBaseCode.toUpperCase(),
        bodegaId: bodegaId || undefined,
        usuario: user?.username || 'desconocido',
        attributes: attributesToSend.length > 0 ? attributesToSend : undefined,
      })
    });

    if (res.ok) {
      const newProduct = await res.json();
      setProducts(prev => [newProduct, ...prev]);
      setCreatedProductId(newProduct.id);
      setNewVariantRows([{}]);
      setNewProductStep(2);
    }
  };

  const addVariantRow = () => {
    setNewVariantRows([...newVariantRows, {}]);
  };

  const updateVariantRow = (idx: number, key: string, value: string) => {
    const updated = [...newVariantRows];
    updated[idx] = { ...updated[idx], [key]: value };
    setNewVariantRows(updated);
  };

  const removeVariantRow = (idx: number) => {
    if (newVariantRows.length <= 1) return;
    setNewVariantRows(newVariantRows.filter((_, i) => i !== idx));
  };

  const generateCombinations = () => {
    const selectorAttrs = newProductAttributes.filter(a => a.tipo === 'selector' && a.opciones.trim());
    if (selectorAttrs.length === 0) {
      alert("⚠️ No hay atributos tipo 'Selector' con opciones definidos. Agrega al menos uno para generar combinaciones.");
      return;
    }

    let combos: Record<string, string>[] = [{}];
    for (const attr of selectorAttrs) {
      let opts: string[];
      try { opts = JSON.parse(attr.opciones); } catch { opts = attr.opciones.split(',').map(o => o.trim()).filter(Boolean); }
      const newCombos: Record<string, string>[] = [];
      for (const combo of combos) {
        for (const opt of opts) {
          newCombos.push({ ...combo, [attr.nombre]: opt });
        }
      }
      combos = newCombos;
    }
    setNewVariantRows(combos);
  };

  const handleSubmitVariants = async () => {
    if (!createdProductId) return;
    const p = products.find(p => p.id === createdProductId);
    if (!p) return;

    const validRows = newVariantRows.filter(row => Object.values(row).some(v => v.trim()));
    if (validRows.length === 0) return alert("⚠️ Agrega al menos una variante.");

    const token = localStorage.getItem('sandav_token');

    const codigos = validRows.map(row => row.__codigo?.trim()).filter(Boolean);
    if (codigos.length > 0) {
      // Se revisan todos antes de crear la primera variante, para no dejar el producto a medias.
      const revision = await fetch('/api/codigos-fabrica/revisar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ codigos }),
      });
      if (!revision.ok) return alert(`⚠️ ${(await revision.json()).error}`);
    }

    const variantDetails: any[] = [];
    const creadas: Variant[] = [];
    for (const row of validRows) {
      const attrs: Record<string, string> = {};
      for (const attr of p.attributes || []) {
        if (row[attr.nombre]) attrs[attr.nombre] = row[attr.nombre];
      }
      const costo = 0;

      const skuTag = Object.values(attrs)[0] ? String(Object.values(attrs)[0]).substring(0, 3).toUpperCase() : "VAR";
      const sku = `${p.codigoBase}-${skuTag}-${Math.floor(Math.random() * 9999)}`;

      const res = await fetch('/api/variants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          productId: createdProductId,
          sku,
          attributes: Object.keys(attrs).length > 0 ? attrs : undefined,
          costo,
          margen: 20,
          precioVenta: 0,
          stock: parseInt(row.__stock) || 0,
          stockMinimo: 5,
          imagenUrl: row.__imagen?.trim() || undefined,
          codigoFabrica: row.__codigo?.trim() || undefined,
          bodegaId: bodegaId || undefined,
        })
      });

      if (!res.ok) {
        const err = await res.text();
        alert("❌ Error guardando variante: " + err);
        return;
      }

      creadas.push(await res.json());
      variantDetails.push({ sku, ...attrs, stock: parseInt(row.__stock) || 0, imagen: row.__imagen?.trim() || '' });
    }

    const attrNames = (p.attributes || []).map(a => a.nombre);
    const tableHeader = ['SKU', ...attrNames, 'Stock'].join(' | ');
    const tableRows = variantDetails.map(v => {
      const cols = [v.sku, ...attrNames.map(n => v[n] || ''), String(v.stock)];
      return cols.join(' | ');
    });
    const tablaResumen = [tableHeader, ...tableRows].join('\n');

    await fetch('/api/solicitudes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        tipo: 'CREACION_PRODUCTO',
        usuario: user?.username || 'desconocido',
        detalles: `Producto "${p.nombre}" (${p.codigoBase}) creado con ${variantDetails.length} variantes. Se requiere asignación de precios de venta por el administrador.\n\nDATOS INGRESADOS:\n${tablaResumen}`,
        valorAfectado: JSON.stringify({
          productId: createdProductId,
          productName: p.nombre,
          productCode: p.codigoBase,
          variantCount: variantDetails.length,
          needsPricing: true,
          variants: variantDetails,
          attributeNames: attrNames,
        }),
      })
    });

    alert(`✅ ${variantDetails.length} variante(s) creada(s). Se envió informe al administrador para asignar precios.`);

    const refreshed = await fetch('/api/products', { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json());
    if (Array.isArray(refreshed)) setProducts(refreshed);

    setIsProductModalOpen(false);
    setNewProductStep(1);
    setCreatedProductId(null);
    setNewVariantRows([]);
    setNewProductName("");
    setNewProductBaseCode("");
    setNewProductAttributes([]);
    // Lo que ya trae código de fábrica no necesita etiqueta.
    if (creadas.some(v => v.stock > 0 && !v.codigosFabrica?.length)) pedirEtiquetas(p, creadas);
  };

  const submitAddVariant = async () => {
    if (!activeProductId) return alert("❌ Error del sistema: No hay producto seleccionado.");

    const p = products.find(p => p.id === activeProductId);
    if (!p) return;

    const hasRequiredAttributes = p.attributes?.filter(a => a.requerido) || [];
    for (const attr of hasRequiredAttributes) {
      if (!varAttributes[attr.nombre]?.trim()) {
        return alert(`⚠️ El atributo "${attr.nombre}" es obligatorio.`);
      }
    }

    const skuTag = varAttributes && Object.values(varAttributes)[0] ? String(Object.values(varAttributes)[0]).substring(0, 3).toUpperCase() : "VAR";
    const definitiveSku = `${p.codigoBase}-${skuTag}-${Math.floor(Math.random() * 9999)}`;

    const hasAnyAttributes = varAttributes && Object.keys(varAttributes).length > 0;

    const token = localStorage.getItem('sandav_token');
    const res = await fetch('/api/variants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        productId: activeProductId,
        sku: definitiveSku,
        attributes: hasAnyAttributes ? varAttributes : undefined,
        imagenUrl: varImagenUrl.trim() ? varImagenUrl.trim() : undefined,
        codigoFabrica: varCodigo.trim() || undefined,
        costo: 0,
        margen: 20,
        precioVenta: 0,
        stock: Number(varStockInicial) || 0,
        stockMinimo: 5,
        bodegaId: bodegaId || undefined,
      })
    });

    if (res.ok) {
      const newVariant = await res.json();
      setProducts(prev => prev.map(p =>
        p.id === activeProductId ? { ...p, variants: [...p.variants, newVariant] } : p
      ));
      setVariantModalOpen(false);
      setVarImagenUrl(""); setVarCodigo(""); setVarStockInicial(""); setVarAttributes({});
      alert("✅ Variante creada. El administrador asignará el precio de venta.");
      if (newVariant.stock > 0 && !newVariant.codigosFabrica?.length) pedirEtiquetas(p, [newVariant]);
    } else {
      const err = await res.text();
      alert("❌ Error desde el Servidor: " + err);
    }
  };

  const submitUpdateStock = async () => {
    if (!activeVariant || !stockQty || isNaN(Number(stockQty)) || Number(stockQty) <= 0) return alert("Cantidad inválida");
    if (!stockCosto || isNaN(Number(stockCosto)) || Number(stockCosto) < 0) return alert("Costo inválido");

    const token = localStorage.getItem('sandav_token');
    const res = await fetch('/api/solicitudes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        tipo: 'STOCK_UPDATE',
        usuario: user?.username || 'bodega',
        detalles: `Modificación de inventario: ${activeVariant.sku} | Cantidad: +${stockQty} | Nuevo Costo: $${stockCosto}`,
        valorAfectado: JSON.stringify({
          variantId: activeVariant.id,
          bodegaId: bodegaId || undefined,
          stockDiff: Number(stockQty),
          nuevoCosto: Number(stockCosto)
        })
      })
    });

    if (res.ok) {
      const newSol = await res.json();
      setSolicitudes(prev => [newSol, ...prev]);
      alert("✅ Solicitud enviada. La modificación del inventario debe ser aprobada por el Administrador.");
      setStockModalOpen(false);
      // Solo las unidades que entran: las que ya estaban tienen su etiqueta.
      const producto = products.find(p => p.id === activeVariant.productId);
      if (producto && !activeVariant.codigosFabrica?.length) setEtiquetas({ producto, filas: [{ variante: activeVariant, cantidad: Math.floor(Number(stockQty)) }] });
      setStockQty(""); setStockCosto("");
    } else {
      alert("❌ Error al enviar solicitud de modificación al Administrador.");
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
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('sandav_token')}` },
      body: JSON.stringify({
        tipo: 'Ajuste Sistémico (Inventario)',
        usuario: user?.username || 'bodega',
        detalles: `Variante: ${activeVariant.sku} | Motivo: ${solicitudMotivo}${detallesExtra}`,
        valorAfectado: JSON.stringify(payload)
      })
    });

    if (res.ok) {
      const newSol = await res.json();
      setSolicitudes(prev => [newSol, ...prev]);
      alert("✅ Solicitud enviada al Administrador.");
      setSolicitudModalOpen(false);
      setSolicitudMotivo("");
      setSolicitudStockDiff("");
      setSolicitudCosto("");
    }
  };

  const submitGalleryUpdate = async () => {
    if (!activeVariant) return;
    const token = localStorage.getItem('sandav_token');
    const res = await fetch('/api/solicitudes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        tipo: 'MODIFICACION_VARIANTE',
        usuario: user?.username || 'bodega',
        detalles: `Solicitud de modificación de imágenes de variante: ${activeVariant.sku}`,
        valorAfectado: JSON.stringify({
          variantId: activeVariant.id,
          imagenUrl: JSON.stringify(photoList)
        })
      })
    });

    if (res.ok) {
      const newSol = await res.json();
      setSolicitudes(prev => [newSol, ...prev]);
      alert("✅ Solicitud enviada. La modificación requiere aprobación del Administrador.");
      setGalleryModalOpen(false);
      setNewPhotoUrl("");
    } else {
      alert("❌ Error al enviar la solicitud al administrador.");
    }
  };

  // Los datos sugeridos dependen del tipo de negocio; la persona los puede quitar o cambiar.
  const sugerirAtributos = async () => {
    try {
      const res = await fetch('/api/settings', { headers: { Authorization: `Bearer ${localStorage.getItem('sandav_token')}` } });
      const nombres = JSON.parse((await res.json()).atributos_sugeridos || '[]') as string[];
      setNewProductAttributes(prev => prev.length > 0 ? prev : nombres.map(nombre => ({ nombre, tipo: 'texto', opciones: '', requerido: false })));
    } catch { /* sin sugerencias, el formulario empieza vacío */ }
  };

  const handleExportCSV = () => {
    const columnas = columnasDe(products);
    const celda = (valor: unknown) => {
      const texto = String(valor ?? '');
      return /[",\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
    };
    const rows = [["Producto", "Genero", "Tela", "SKU", ...columnas, "Costo_Compra", "Stock_Real", "Stock_Minimo"].map(celda).join(",")];
    products.forEach(p => {
      p.variants.forEach(v => {
        rows.push([p.nombre, p.genero || 'N/A', p.tela || 'N/A', v.sku, ...columnas.map(c => datoDe(v, c) || 'N/A'), v.costo, v.stock, v.stockMinimo].map(celda).join(","));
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
    const totalStock = products.reduce((acc, p) => acc + p.variants.reduce((v_acc, v) => {
      if (urlBodegaId) {
        const bs = v.bodegaStocks?.find((s: any) => s.bodegaId === urlBodegaId);
        return v_acc + (bs ? bs.stock : 0);
      }
      return v_acc + v.stock;
    }, 0), 0);
    const inventoryVal = products.reduce((acc, p) => acc + p.variants.reduce((v_acc, v) => {
      if (urlBodegaId) {
        const bs = v.bodegaStocks?.find((s: any) => s.bodegaId === urlBodegaId);
        const stock = bs ? bs.stock : 0;
        return v_acc + (stock * v.costo);
      }
      return v_acc + (v.stock * v.costo);
    }, 0), 0);
    const alerts = products.reduce((acc, p) => acc + p.variants.filter(v => {
      if (urlBodegaId) {
        const bs = v.bodegaStocks?.find((s: any) => s.bodegaId === urlBodegaId);
        const stock = bs ? bs.stock : 0;
        return stock <= v.stockMinimo;
      }
      const bs = v.bodegaStocks?.find((s: any) => s.bodegaId === bodegaId);
      const stock = bs ? bs.stock : (bodegaId ? 0 : v.stock);
      return stock <= v.stockMinimo;
    }).length, 0);
    return { totalVariants, totalStock, inventoryVal, alerts };
  }, [products, loading, urlBodegaId]);

  const filteredProducts = useMemo(() => {
    return products.map(p => {
      const matchesCategory = filterCategory === "Todas" || p.categoria === filterCategory;
      if (!matchesCategory) return null;

      const filteredVariants = p.variants.filter(v => {
        const matchesSearch = !searchTerm || 
          p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || 
          varianteCoincide(v, searchTerm.toLowerCase()) ||
          (currentTab === 'inventario' && !urlBodegaId && v.bodegaStocks?.some((bs: any) => 
            bs.bodega?.nombre?.toLowerCase().includes(searchTerm.toLowerCase())
          ));
        
        const matchesStock = (() => {
          if (filterStockStatus === "Todos") return true;
          if (urlBodegaId) {
            const bs = v.bodegaStocks?.find((s: any) => s.bodegaId === urlBodegaId);
            const stock = bs ? bs.stock : 0;
            if (filterStockStatus === "Bajo Stock") return stock <= v.stockMinimo;
            if (filterStockStatus === "Disponible") return stock > v.stockMinimo;
          } else if (filterBodega !== "Todas") {
            const bs = v.bodegaStocks?.find((s: any) => s.bodegaId === filterBodega);
            const stock = bs ? bs.stock : 0;
            if (filterStockStatus === "Bajo Stock") return stock <= v.stockMinimo;
            if (filterStockStatus === "Disponible") return stock > v.stockMinimo;
          } else {
            const totalStock = v.bodegaStocks?.reduce((acc: number, s: any) => acc + s.stock, 0) || 0;
            if (filterStockStatus === "Bajo Stock") return totalStock <= v.stockMinimo;
            if (filterStockStatus === "Disponible") return totalStock > v.stockMinimo;
          }
          return true;
        })();
        
        const matchesColor = filterColor === "Todos" || datoDe(v, 'Color').toLowerCase().includes(filterColor.toLowerCase());
        const matchesTalla = filterTalla === "Todas" || datoDe(v, 'Talla') === filterTalla;
        
        return matchesSearch && matchesStock && matchesColor && matchesTalla;
      });

      if (filteredVariants.length === 0 && (searchTerm || filterStockStatus !== "Todos" || filterColor !== "Todos" || filterTalla !== "Todas" || filterBodega !== "Todas")) return null;

      return { ...p, variants: filteredVariants };
    }).filter(p => p !== null) as Product[];
  }, [products, searchTerm, filterCategory, filterStockStatus, filterColor, filterTalla, filterBodega, urlBodegaId]);

  const coloresUsados = products.flatMap(p => p.variants.map(v => datoDe(v, 'Color'))).filter(Boolean);
  const tallasUsadas = products.flatMap(p => p.variants.map(v => datoDe(v, 'Talla'))).filter(Boolean);

  const handleMarkNotificationRead = async (notifId: string) => {
    const token = localStorage.getItem('sandav_token');
    await fetch('/api/notifications/mark-read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id: notifId })
    });
    setNotifications(prev => prev.map(n => n.id === notifId ? { ...n, leida: true } : n));
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const handleAcceptTransfer = async (solicitudId: string) => {
    const token = localStorage.getItem('sandav_token');
    const res = await fetch('/api/bodegas/aceptar-transferencia', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ solicitudId })
    });
    if (res.ok) {
      setPendingTransfers(prev => prev.filter(s => s.id !== solicitudId));
      setIncomingTransfers(prev => prev.filter(s => s.id !== solicitudId));
      if (bodegaId) {
        fetch(`/api/bodegas/${bodegaId}/products?agotados=1`, { headers: { Authorization: `Bearer ${token}` } })
          .then(r => r.json()).then(data => setProducts(Array.isArray(data) ? data : []));
        fetch(`/api/notifications/${bodegaId}`, { headers: { Authorization: `Bearer ${token}` } })
          .then(r => r.json()).then(data => { if (Array.isArray(data)) setNotifications(data); });
        fetch(`/api/notifications/${bodegaId}/unread`, { headers: { Authorization: `Bearer ${token}` } })
          .then(r => r.json()).then(data => setUnreadCount(data.count || 0));
      }
      alert("✅ Transferencia aceptada. Stock actualizado.");
    } else {
      const err = await res.json();
      alert(`Error: ${err.error}`);
    }
  };

  const handleRejectTransfer = async (solicitudId: string) => {
    if (!confirm("¿Estás seguro de rechazar esta transferencia?")) return;
    const token = localStorage.getItem('sandav_token');
    const res = await fetch('/api/bodegas/rechazar-transferencia', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ solicitudId })
    });
    if (res.ok) {
      setPendingTransfers(prev => prev.filter(s => s.id !== solicitudId));
      setIncomingTransfers(prev => prev.filter(s => s.id !== solicitudId));
      if (bodegaId) {
        fetch(`/api/notifications/${bodegaId}`, { headers: { Authorization: `Bearer ${token}` } })
          .then(r => r.json()).then(data => { if (Array.isArray(data)) setNotifications(data); });
        fetch(`/api/notifications/${bodegaId}/unread`, { headers: { Authorization: `Bearer ${token}` } })
          .then(r => r.json()).then(data => setUnreadCount(data.count || 0));
      }
      alert("❌ Transferencia rechazada.");
    } else {
      const err = await res.json();
      alert(`Error: ${err.error}`);
    }
  };

  const toggleTransferItem = (variantId: string, bodegaOrigenId: string) => {
    setTransferSelected(prev => {
      const next = { ...prev };
      if (next[variantId] !== undefined) {
        delete next[variantId];
      } else {
        next[variantId] = { bodegaOrigenId, cantidad: 1 };
      }
      return next;
    });
  };

  const updateTransferQty = (variantId: string, qty: number) => {
    setTransferSelected(prev => {
      if (!prev[variantId]) return prev;
      return { ...prev, [variantId]: { ...prev[variantId], cantidad: qty } };
    });
  };

  const selectedCount = Object.keys(transferSelected).length;

  const handleTransfer = async () => {
    if (selectedCount === 0) return alert("Selecciona al menos un producto");
    if (!transferDestBodegaId) return alert("Selecciona la bodega destino");

    const origins = new Set(Object.values(transferSelected).map(s => s.bodegaOrigenId));
    if (origins.has(transferDestBodegaId)) return alert("La bodega destino no puede ser la misma que una de las origen");

    const token = localStorage.getItem('sandav_token');
    let successCount = 0;
    let errorCount = 0;

    for (const [variantId, info] of Object.entries(transferSelected)) {
      if (!info.cantidad || info.cantidad <= 0) continue;
      const res = await fetch('/api/bodegas/transferir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          bodegaOrigenId: info.bodegaOrigenId,
          bodegaDestinoId: transferDestBodegaId,
          variantId,
          cantidad: Number(info.cantidad),
        })
      });
      if (res.ok) successCount++;
      else errorCount++;
    }

    setTransferSelected({});
    setTransferDestBodegaId("");
    setTransferStatus(successCount > 0 ? "success" : "error");

    if (bodegaId) {
      fetch('/api/solicitudes', { headers: { Authorization: `Bearer ${token}` } })
        .then(r => r.json())
        .then(data => {
          if (Array.isArray(data)) {
            const pending = data.filter((s: any) => s.tipo === 'transferencia_pendiente' && s.estado === 'pendiente');
            setPendingTransfers(pending);
            setOutgoingTransfers(pending.filter((s: any) => {
              try { const d = JSON.parse(s.valorAfectado || '{}'); return d.bodegaOrigenId === bodegaId; } catch { return false; }
            }));
            setIncomingTransfers(pending.filter((s: any) => {
              try { const d = JSON.parse(s.valorAfectado || '{}'); return d.bodegaDestinoId === bodegaId; } catch { return false; }
            }));
          }
        });
      fetch(`/api/notifications/${bodegaId}`, { headers: { Authorization: `Bearer ${token}` } })
        .then(r => r.json())
        .then(data => { if (Array.isArray(data)) setNotifications(data); });
      fetch(`/api/notifications/${bodegaId}/unread`, { headers: { Authorization: `Bearer ${token}` } })
        .then(r => r.json())
        .then(data => setUnreadCount(data.count || 0));
    }

    const msg = errorCount > 0
      ? `${successCount} enviados, ${errorCount} fallidos`
      : `${successCount} transferencias enviadas para aprobación`;
    alert(successCount > 0 ? `✅ ${msg}` : `❌ ${msg}`);
    setTimeout(() => setTransferStatus("idle"), 3000);
  };

  return (
    <div className="space-y-12 pb-20">
      <div className="flex justify-end">
        <div className="flex gap-4 items-center">
          {bodegaId && (
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative flex items-center gap-2 px-4 py-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 transition-all shadow-sm"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[9px] font-black w-5 h-5 rounded-full flex items-center justify-center animate-pulse">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              {showNotifications && (
                <div className="absolute right-0 top-full mt-2 w-96 max-h-96 overflow-y-auto bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-800 z-50">
                  <div className="px-4 py-3 border-b dark:border-zinc-800 flex items-center justify-between sticky top-0 bg-white dark:bg-zinc-900">
                    <h4 className="font-black text-sm dark:text-white">Notificaciones</h4>
                    {!soloVer && notifications.some(n => !n.leida) && (
                      <button
                        onClick={async () => {
                          const token = localStorage.getItem('sandav_token');
                          await fetch('/api/notifications/mark-all-read', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                            body: JSON.stringify({ bodegaId })
                          });
                          setNotifications(prev => prev.map(n => ({ ...n, leida: true })));
                          setUnreadCount(0);
                        }}
                        className="text-[10px] font-black text-primary hover:underline"
                      >
                        Marcar todo leído
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <div className="p-8 text-center text-zinc-400 font-bold text-sm">Sin notificaciones</div>
                  ) : (
                    notifications.map(n => (
                      <div
                        key={n.id}
                        className={`px-4 py-3 border-b dark:border-zinc-800 last:border-0 ${!n.leida ? 'bg-primary/5' : ''}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`mt-0.5 w-2 h-2 rounded-full flex-shrink-0 ${!n.leida ? 'bg-primary' : 'bg-transparent'}`} />
                          <div>
                            <p className="font-black text-xs dark:text-white">{n.titulo}</p>
                            <p className="text-[11px] text-zinc-500 mt-0.5">{n.mensaje}</p>
                            <p className="text-[9px] text-zinc-400 mt-1">{new Date(n.createdAt).toLocaleString()}</p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
          {!(currentTab === 'inventario' && !urlBodegaId) && (
            <>
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-6 py-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 transition-all shadow-sm"
          >
            <Download className="w-5 h-5" />
            Exportar CSV
          </button>
          {!soloVer && <button
            onClick={() => {
              setIsProductModalOpen(!isProductModalOpen);
              if (!isProductModalOpen) {
                if (newProductAttributes.length === 0) sugerirAtributos();
                setNewProductStep(1);
                setCreatedProductId(null);
                setNewVariantRows([]);
              }
            }}
            className="flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-xl font-bold hover:shadow-2xl hover:-translate-y-1 transition-all shadow-primary/25"
          >
            <Plus className="w-5 h-5" />
            {isProductModalOpen ? 'Cerrar Formulario' : 'Nuevo Producto Base'}
          </button>}
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="tarjeta-dato bg-white dark:bg-zinc-900/50 p-6 rounded-2xl border border-zinc-100 dark:border-zinc-800 shadow-sm glass-morphism">
          <p className="text-sm font-medium text-zinc-500 mb-1">Total Productos</p>
          <h3 className="text-3xl font-black">{products.length}</h3>
          <p className="text-[10px] text-zinc-400 mt-4 font-bold">Distribuidos en {dashboardStats.totalVariants} variantes</p>
        </div>
        <div className="tarjeta-dato bg-white dark:bg-zinc-900/50 p-6 rounded-2xl border border-zinc-100 dark:border-zinc-800 shadow-sm glass-morphism">
          <p className="text-sm font-medium text-zinc-500 mb-1">Stock Físico</p>
          <h3 className="text-3xl font-black">{dashboardStats.totalStock}</h3>
          <div className="mt-4 flex items-center gap-2 text-emerald-600 text-[10px] font-bold">
            <ArrowUpRight className="w-3 h-3" /> Unidades totales
          </div>
        </div>
        <div className="tarjeta-dato bg-rose-50 dark:bg-rose-500/5 p-6 rounded-2xl border border-rose-100 dark:border-rose-500/20 shadow-sm glass-morphism">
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

      {etiquetas && (
        <Etiquetas key={etiquetas.filas.map(f => `${f.variante.id}:${f.cantidad}`).join()} pedido={etiquetas} onCerrar={() => setEtiquetas(null)} />
      )}

      {productoDeFotos && <SubirFotos key={productoDeFotos.id} producto={productoDeFotos} onCerrar={() => setFotosDe(null)} />}

      {productoDelLote && (
        <IngresarLote key={productoDelLote.id} producto={productoDelLote} bodegaId={bodegaId || undefined} usuario={user?.username || 'bodega'} onCerrar={() => setLoteDe(null)}
          onNuevaVariante={() => { setLoteDe(null); setActiveProductId(productoDelLote.id); setVariantModalOpen(true); }}
          onEnviado={(nuevas, filas) => {
            setSolicitudes(prev => [...nuevas, ...prev]);
            if (filas.some(f => !f.variante.codigosFabrica?.length)) {
              setEtiquetas({ producto: productoDelLote, filas: filas.map(f => (f.variante.codigosFabrica?.length ? { ...f, cantidad: 0 } : f)) });
            }
          }} />
      )}

      {productoConCodigo && varianteConCodigo && (
        <CodigosFabrica key={varianteConCodigo.id} producto={productoConCodigo} variante={varianteConCodigo} onCerrar={() => setCodigosDe(null)}
          onCambio={(codigosFabrica) => setProducts(prev => prev.map(p => p.id !== productoConCodigo.id ? p : { ...p, variants: p.variants.map(v => v.id === varianteConCodigo.id ? { ...v, codigosFabrica } : v) }))} />
      )}

      {isProductModalOpen && (
        <div id="bodega-active-panel" className="bg-white dark:bg-zinc-900 rounded-[2.5rem] border-2 border-primary/30 shadow-xl overflow-hidden mb-8 animate-in fade-in duration-300">
          <div className="px-8 py-6 border-b dark:border-zinc-800 flex items-center justify-between bg-primary/5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary flex items-center justify-center rounded-xl text-white">
                <Plus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-black uppercase tracking-tight dark:text-white">Nuevo Producto Base</h3>
                <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mt-0.5">
                  {newProductStep === 1 ? 'Paso 1: Definir Producto y Atributos' : 'Paso 2: Agregar Variantes en Tabla'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex gap-2">
                <div className={`w-8 h-1 rounded-full ${newProductStep === 1 ? 'bg-primary' : 'bg-primary/30'}`} />
                <div className={`w-8 h-1 rounded-full ${newProductStep === 2 ? 'bg-primary' : 'bg-zinc-200 dark:bg-zinc-700'}`} />
              </div>
              <button onClick={() => { setIsProductModalOpen(false); setNewProductStep(1); setCreatedProductId(null); setNewVariantRows([]); }} className="p-2 text-zinc-400 hover:text-zinc-600 rounded-xl transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>
          </div>

          {newProductStep === 1 && (
            <div className="p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Nombre del Producto</label>
                  <input value={newProductName} onChange={(e) => setNewProductName(e.target.value)} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-4 py-3.5 text-sm font-bold focus:ring-2 focus:ring-primary outline-none transition-all" placeholder="Ej. Camiseta, Zapato, Perfume..." />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Código Único de Referencia</label>
                  <div className="flex gap-2">
                    <input value={newProductBaseCode} onChange={(e) => setNewProductBaseCode(e.target.value.toUpperCase())} className="flex-1 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-4 py-3.5 text-lg font-black focus:ring-2 focus:ring-primary outline-none text-primary font-mono uppercase" placeholder="Ej. CAM-PRO" />
                    <button onClick={generateRandomCode} type="button" className="px-5 py-3.5 bg-emerald-500 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-emerald-600 transition-all whitespace-nowrap shadow-md shadow-emerald-500/20" title="Generar código aleatorio">Generar</button>
                  </div>
                </div>
              </div>

              <div className="bg-violet-50 dark:bg-violet-900/10 p-6 rounded-2xl border border-violet-200 dark:border-violet-800/30">
                <div className="flex items-center justify-between mb-4">
                  <label className="text-[10px] font-black uppercase text-violet-600 tracking-widest">Atributos del Producto (Columnas de la Tabla)</label>
                  <span className="text-[9px] font-bold text-violet-400 uppercase">Tú defines las columnas</span>
                </div>
                <p className="text-[10px] text-violet-500/70 mb-4">
                  Define los campos que cada variante tendrá. Ej: <strong>cantidad, tela, color, talla, material</strong> o <strong>cantidad, distribuidor, fecha_caducidad, nombre_producto</strong>. Lo que tú quieras.
                </p>
                {newProductAttributes.length > 0 && (
                  <div className="space-y-3 mb-4">
                    {newProductAttributes.map((attr, idx) => (
                      <div key={idx} className="flex items-center gap-3 bg-white dark:bg-zinc-900 p-3 rounded-xl border border-violet-100 dark:border-zinc-800">
                        <div className="flex-1 grid grid-cols-3 gap-2">
                          <input value={attr.nombre} onChange={(e) => { const u = [...newProductAttributes]; u[idx].nombre = e.target.value; setNewProductAttributes(u); }} className="bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs font-bold focus:ring-2 focus:ring-violet-500 outline-none" placeholder="Nombre (ej: Color, Talla)" />
                          <select value={attr.tipo} onChange={(e) => { const u = [...newProductAttributes]; u[idx].tipo = e.target.value; setNewProductAttributes(u); }} className="bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs font-bold focus:ring-2 focus:ring-violet-500 outline-none cursor-pointer">
                            <option value="texto">Texto</option><option value="numero">Número</option><option value="fecha">Fecha</option><option value="selector">Selector</option>
                          </select>
                          {attr.tipo === 'selector' ? (
                            <input value={attr.opciones} onChange={(e) => { const u = [...newProductAttributes]; u[idx].opciones = e.target.value; setNewProductAttributes(u); }} className="bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs font-bold focus:ring-2 focus:ring-violet-500 outline-none" placeholder="Opciones: S,M,L,XL" />
                          ) : (
                            <div className="flex items-center gap-2">
                              <label className="flex items-center gap-1.5 cursor-pointer">
                                <input type="checkbox" checked={attr.requerido} onChange={(e) => { const u = [...newProductAttributes]; u[idx].requerido = e.target.checked; setNewProductAttributes(u); }} className="rounded border-zinc-300 text-violet-500 focus:ring-violet-500" />
                                <span className="text-[9px] font-bold text-zinc-500 uppercase">Requerido</span>
                              </label>
                            </div>
                          )}
                        </div>
                        <button onClick={() => setNewProductAttributes(newProductAttributes.filter((_, i) => i !== idx))} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"><X className="w-4 h-4" /></button>
                      </div>
                    ))}
                  </div>
                )}
                <button onClick={() => setNewProductAttributes([...newProductAttributes, { nombre: '', tipo: 'texto', opciones: '', requerido: false }])} className="w-full py-2.5 border-2 border-dashed border-violet-300 dark:border-violet-700 rounded-xl text-violet-500 text-xs font-black uppercase tracking-widest hover:bg-violet-100 dark:hover:bg-violet-900/20 transition-all flex items-center justify-center gap-2">
                  <Plus className="w-4 h-4" /> Añadir Atributo (Columna)
                </button>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button onClick={() => { setIsProductModalOpen(false); setNewProductStep(1); setCreatedProductId(null); setNewVariantRows([]); }} className="px-6 py-3.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 font-black rounded-xl text-xs uppercase tracking-widest hover:bg-zinc-200 transition-all">Cancelar</button>
                <button onClick={handleAddProduct} className="px-8 py-3.5 bg-primary text-primary-foreground font-black rounded-xl shadow-lg hover:-translate-y-0.5 transition-all flex items-center gap-2 text-xs uppercase tracking-widest">
                  <Save className="w-4 h-4" /> Siguiente: Agregar Variantes
                </button>
              </div>
            </div>
          )}

          {newProductStep === 2 && (
            <div className="p-8 space-y-6">
              <div className="bg-emerald-50 dark:bg-emerald-900/10 p-4 rounded-2xl border border-emerald-200 dark:border-emerald-800/30 flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                <div className="text-xs text-emerald-700 dark:text-emerald-400">
                  <span className="font-black">Producto creado:</span> {newProductName} ({newProductBaseCode.toUpperCase()})
                  {newProductAttributes.length > 0 && <span className="ml-1 font-bold"> — Columnas: {newProductAttributes.map(a => a.nombre).join(', ')}</span>}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <h4 className="text-sm font-black uppercase text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
                  <Package className="w-4 h-4 text-primary" /> Tabla de Variantes ({newVariantRows.length})
                </h4>
                <div className="flex gap-2">
                  {newProductAttributes.some(a => a.tipo === 'selector' && a.opciones.trim()) && (
                    <button onClick={generateCombinations} type="button" className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-black text-[10px] uppercase tracking-wider transition-all flex items-center gap-1.5">
                      <Barcode className="w-3.5 h-3.5" /> Auto-generar Combinaciones
                    </button>
                  )}
                  <button onClick={addVariantRow} type="button" className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 rounded-xl font-bold text-[10px] uppercase transition-all flex items-center gap-1.5 dark:text-white">
                    <Plus className="w-3.5 h-3.5" /> Agregar Fila
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="border-b border-zinc-200 dark:border-zinc-800 text-[9px] font-black uppercase tracking-widest text-zinc-400">
                      {newProductAttributes.map(a => <th key={a.nombre} className="p-3">{a.nombre}{a.requerido && <span className="text-red-500 ml-0.5">*</span>}</th>)}
                      <th className="p-3">Código de fábrica (si trae)</th>
                      <th className="p-3">Imagen URL</th>
                      <th className="p-3">Stock</th>
                      <th className="p-3 text-center">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {newVariantRows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/20">
                        {newProductAttributes.map(a => (
                          <td key={a.nombre} className="p-2">
                            {a.tipo === 'selector' && a.opciones ? (
                              <select value={row[a.nombre] || ''} onChange={e => updateVariantRow(idx, a.nombre, e.target.value)} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl p-3 text-xs font-bold outline-none dark:text-white">
                                <option value="">...</option>
                                {(() => { try { const opts = JSON.parse(a.opciones); return Array.isArray(opts) ? opts.map((o: string) => <option key={o} value={o}>{o}</option>) : null; } catch { return a.opciones.split(',').map(o => o.trim()).filter(Boolean).map(o => <option key={o} value={o}>{o}</option>); } })()}
                              </select>
                            ) : a.tipo === 'fecha' ? (
                              <input type="date" value={row[a.nombre] || ''} onChange={e => updateVariantRow(idx, a.nombre, e.target.value)} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl p-3 text-xs font-bold outline-none dark:text-white" />
                            ) : (
                              <input value={row[a.nombre] || ''} onChange={e => updateVariantRow(idx, a.nombre, e.target.value)} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl p-3 text-xs font-bold outline-none dark:text-white" placeholder={a.nombre} type={a.tipo === 'numero' ? 'number' : 'text'} />
                            )}
                          </td>
                        ))}
                        <td className="p-2"><input type="text" value={row.__codigo || ''} onChange={e => updateVariantRow(idx, '__codigo', e.target.value)} aria-label="Código de fábrica" className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl p-3 text-xs font-bold outline-none" placeholder="Escanear" /></td>
                        <td className="p-2"><input type="text" value={row.__imagen || ''} onChange={e => updateVariantRow(idx, '__imagen', e.target.value)} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl p-3 text-xs font-bold outline-none dark:text-white text-primary" placeholder="https://..." /></td>
                        <td className="p-2"><input type="number" value={row.__stock || ''} onChange={e => updateVariantRow(idx, '__stock', e.target.value)} className="w-full bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-700 rounded-xl p-3 text-xs font-black text-emerald-600 dark:text-emerald-400 outline-none [&::-webkit-inner-spin-button]:appearance-none" placeholder="Stock" /></td>
                        <td className="p-2 text-center">
                          <button type="button" onClick={() => removeVariantRow(idx)} disabled={newVariantRows.length <= 1} className="p-2 hover:bg-rose-100 dark:hover:bg-rose-900/30 text-rose-500 rounded-xl transition-all disabled:opacity-30"><Trash2 className="w-4 h-4" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-amber-50 border border-amber-200 dark:bg-amber-950/30 dark:border-amber-800/40 rounded-2xl p-4 flex items-center gap-3 text-amber-800 dark:text-amber-300 text-xs">
                <FileText className="w-5 h-5 flex-shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <span className="font-black uppercase tracking-wider block text-[11px]">Informes para Autorización</span>
                  Si dejas el precio vacío, el administrador lo asignará desde su panel.
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button onClick={() => { setNewProductStep(1); }} className="px-6 py-3.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 font-black rounded-xl text-xs uppercase tracking-widest hover:bg-zinc-200 transition-all">← Volver</button>
                <button onClick={handleSubmitVariants} className="px-8 py-3.5 bg-primary text-primary-foreground font-black rounded-xl shadow-lg hover:-translate-y-0.5 transition-all flex items-center gap-2 text-xs uppercase tracking-widest">
                  <CheckCircle className="w-4 h-4" /> Enviar Informe ({newVariantRows.length} Variantes)
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {variantModalOpen && (
        <div id="bodega-active-panel" className="bg-white dark:bg-zinc-900 rounded-[2.5rem] border-2 border-primary/30 shadow-xl overflow-hidden mb-8 animate-in fade-in duration-300">
          <div className="px-8 py-6 border-b dark:border-zinc-800 flex items-center justify-between bg-primary/5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary flex items-center justify-center rounded-xl text-white">
                <Plus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-black uppercase tracking-tight dark:text-white">Añadir Variante al Producto</h3>
                <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mt-0.5">
                  {products.find(p => p.id === activeProductId)?.nombre || 'Producto Base'}
                </p>
              </div>
            </div>
            <button onClick={() => setVariantModalOpen(false)} className="p-2 text-zinc-400 hover:text-zinc-600 rounded-xl transition-colors">
              <X className="w-6 h-6" />
            </button>
          </div>
          <div className="p-8 space-y-6">
            <div className="bg-violet-50 dark:bg-violet-900/10 p-6 rounded-2xl border border-violet-200 dark:border-violet-800/30">
              <label className="text-[10px] font-black uppercase text-violet-600 mb-4 block tracking-widest">Atributos del Producto</label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(() => {
                  const activeProduct = products.find(p => p.id === activeProductId);
                  if (!activeProduct?.attributes || activeProduct.attributes.length === 0) {
                    return <p className="text-xs text-zinc-400">Este producto no tiene atributos definidos.</p>;
                  }
                  return activeProduct.attributes.map((attr) => (
                    <div key={attr.id}>
                      <label className="text-[9px] font-bold uppercase text-zinc-500 mb-1.5 block tracking-widest">
                        {attr.nombre}{attr.requerido && <span className="text-red-500 ml-1">*</span>}
                      </label>
                      {attr.tipo === 'selector' && attr.opciones ? (
                        <select value={varAttributes[attr.nombre] || ''} onChange={(e) => setVarAttributes({ ...varAttributes, [attr.nombre]: e.target.value })} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2.5 text-sm font-bold focus:ring-2 focus:ring-violet-500 outline-none cursor-pointer">
                          <option value="">Seleccionar...</option>
                          {(() => { try { const opts = typeof attr.opciones === 'string' ? JSON.parse(attr.opciones) : attr.opciones; return Array.isArray(opts) ? opts.map((o: string) => <option key={o} value={o}>{o}</option>) : null; } catch { return null; } })()}
                        </select>
                      ) : attr.tipo === 'fecha' ? (
                        <input type="date" value={varAttributes[attr.nombre] || ''} onChange={(e) => setVarAttributes({ ...varAttributes, [attr.nombre]: e.target.value })} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2.5 text-sm font-bold focus:ring-2 focus:ring-violet-500 outline-none" />
                      ) : (
                        <input value={varAttributes[attr.nombre] || ''} onChange={(e) => setVarAttributes({ ...varAttributes, [attr.nombre]: e.target.value })} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2.5 text-sm font-bold focus:ring-2 focus:ring-violet-500 outline-none" placeholder={attr.nombre} type={attr.tipo === 'numero' ? 'number' : 'text'} />
                      )}
                    </div>
                  ));
                })()}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Imagen URL (Opcional)</label>
                <input value={varImagenUrl} onChange={(e) => setVarImagenUrl(e.target.value)} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-primary outline-none text-primary" placeholder="https://..." />
              </div>
              <div>
                <label htmlFor="var-codigo" className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Código de fábrica (si ya trae)</label>
                <input id="var-codigo" value={varCodigo} onChange={(e) => setVarCodigo(e.target.value)} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-4 py-3 text-sm font-bold outline-none" placeholder="Escanear o escribir" />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Stock Entrante</label>
                <input type="number" value={varStockInicial} onChange={(e) => setVarStockInicial(e.target.value)} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-emerald-500 outline-none" placeholder="0" />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setVariantModalOpen(false)} className="px-6 py-3.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 font-black rounded-xl text-xs uppercase tracking-widest hover:bg-zinc-200 transition-all">
                Cancelar
              </button>
              <button onClick={submitAddVariant} className="px-8 py-3.5 bg-primary text-primary-foreground font-black rounded-xl shadow-lg hover:-translate-y-0.5 transition-all flex items-center gap-2 text-xs uppercase tracking-widest">
                <Plus className="w-4 h-4" /> Ingresar Variante
              </button>
            </div>
          </div>
        </div>
      )}

      {stockModalOpen && activeVariant && (
        <div id="bodega-active-panel" className="bg-white dark:bg-zinc-900 rounded-[2.5rem] border-2 border-emerald-500/30 shadow-xl overflow-hidden mb-8 animate-in fade-in duration-300">
          <div className="px-8 py-6 border-b dark:border-zinc-800 flex items-center justify-between bg-emerald-500/5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-500 flex items-center justify-center rounded-xl text-white">
                <ArrowUpRight className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-black uppercase tracking-tight text-emerald-600 dark:text-emerald-400">Ingresar Mercancía</h3>
                <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mt-0.5">Variante: {activeVariant.sku}</p>
              </div>
            </div>
            <button onClick={() => setStockModalOpen(false)} className="p-2 text-zinc-400 hover:text-zinc-600 rounded-xl transition-colors">
              <X className="w-6 h-6" />
            </button>
          </div>
          <div className="p-8 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Cantidad Ingresada (Nuevas unidades)</label>
                <input
                  type="number" value={stockQty} onChange={(e) => setStockQty(e.target.value)}
                  className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-4 py-3.5 text-xl text-center font-black focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-emerald-600"
                  placeholder="0"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Costo Unitario Facturado (USD)</label>
                <div className="relative">
                  <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                  <input
                    type="number" step="0.01" value={stockCosto} onChange={(e) => setStockCosto(e.target.value)}
                    className="w-full pl-12 pr-4 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl py-3.5 text-xl font-black focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setStockModalOpen(false)} className="px-6 py-3.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 font-black rounded-xl text-xs uppercase tracking-widest hover:bg-zinc-200 transition-all">
                Cancelar
              </button>
              <button onClick={submitUpdateStock} className="px-8 py-3.5 bg-emerald-500 text-white font-black rounded-xl shadow-lg hover:-translate-y-0.5 transition-all flex items-center gap-2 text-xs uppercase tracking-widest">
                <Save className="w-4 h-4" /> Confirmar Ingreso
              </button>
            </div>
          </div>
        </div>
      )}

      {solicitudModalOpen && activeVariant && (
        <div id="bodega-active-panel" className="bg-white dark:bg-zinc-900 rounded-[2.5rem] border-2 border-rose-500/30 shadow-xl overflow-hidden mb-8 animate-in fade-in duration-300">
          <div className="px-8 py-6 border-b dark:border-zinc-800 flex items-center justify-between bg-rose-500/5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-rose-500 flex items-center justify-center rounded-xl text-white">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-black uppercase tracking-tight text-rose-600 dark:text-rose-400">Enviar Solicitud de Ajuste al Admin</h3>
                <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mt-0.5">Referencia: {activeVariant.sku}</p>
              </div>
            </div>
            <button onClick={() => setSolicitudModalOpen(false)} className="p-2 text-zinc-400 hover:text-zinc-600 rounded-xl transition-colors">
              <X className="w-6 h-6" />
            </button>
          </div>
          <div className="p-8 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Ajuste de Stock (Ej: -2, +5)</label>
                <input
                  type="number" value={solicitudStockDiff} onChange={(e) => setSolicitudStockDiff(e.target.value)}
                  className="w-full bg-rose-50/50 dark:bg-rose-900/10 border border-rose-200 dark:border-rose-800/30 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-rose-500 outline-none transition-all text-rose-600"
                  placeholder="0"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Corregir Costo Factura ($)</label>
                <input
                  type="number" step="0.01" value={solicitudCosto} onChange={(e) => setSolicitudCosto(e.target.value)}
                  className="w-full bg-rose-50/50 dark:bg-rose-900/10 border border-rose-200 dark:border-rose-800/30 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-rose-500 outline-none transition-all text-rose-600"
                  placeholder="Opcional"
                />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Motivo Detallado</label>
              <textarea
                value={solicitudMotivo} onChange={(e) => setSolicitudMotivo(e.target.value)}
                className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-rose-500 outline-none transition-all min-h-[90px]"
                placeholder="Ej. Revisión física detectó 2 unidades menos por producto dañado en la talla M..."
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setSolicitudModalOpen(false)} className="px-6 py-3.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 font-black rounded-xl text-xs uppercase tracking-widest hover:bg-zinc-200 transition-all">
                Cancelar
              </button>
              <button onClick={submitSolicitud} className="px-8 py-3.5 bg-rose-500 text-white font-black rounded-xl shadow-lg hover:-translate-y-0.5 transition-all flex items-center gap-2 text-xs uppercase tracking-widest">
                <AlertTriangle className="w-4 h-4" /> Radicar Solicitud
              </button>
            </div>
          </div>
        </div>
      )}

      {galleryModalOpen && activeVariant && (
        <div id="bodega-active-panel" className="bg-white dark:bg-zinc-900 rounded-[2.5rem] border-2 border-blue-500/30 shadow-xl overflow-hidden mb-8 animate-in fade-in duration-300">
          <div className="px-8 py-6 border-b dark:border-zinc-800 flex items-center justify-between bg-blue-500/5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-500 flex items-center justify-center rounded-xl text-white">
                <ImageIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-black uppercase tracking-tight text-blue-600 dark:text-blue-400">Álbum Fotográfico</h3>
                <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mt-0.5">Variante: {activeVariant.sku}</p>
              </div>
            </div>
            <button onClick={() => setGalleryModalOpen(false)} className="p-2 text-zinc-400 hover:text-zinc-600 rounded-xl transition-colors">
              <X className="w-6 h-6" />
            </button>
          </div>
          <div className="p-8 space-y-6">
            {photoList.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
                {photoList.map((url, i) => (
                  <div key={i} className="group relative aspect-square rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-sm bg-zinc-50 dark:bg-zinc-800">
                    <img src={url} alt={`Foto ${i}`} className="w-full h-full object-cover" />
                    <button onClick={() => setPhotoList(photoList.filter((_, idx) => idx !== i))} className="absolute top-2 right-2 p-1.5 bg-rose-500 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-all shadow-md">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center font-bold text-sm text-zinc-400 py-8 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl">Esta variante no tiene fotos registradas. Añade enlaces JPG o PNG abajo.</p>
            )}

            <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Añadir Nueva Foto por URL</label>
              <div className="flex gap-2">
                <input
                  value={newPhotoUrl} onChange={(e) => setNewPhotoUrl(e.target.value)}
                  className="flex-1 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-primary outline-none text-primary"
                  placeholder="https://..."
                />
                <button onClick={() => { if (newPhotoUrl) { setPhotoList([...photoList, newPhotoUrl.trim()]); setNewPhotoUrl(""); } }} className="px-6 bg-primary text-white rounded-xl font-black hover:-translate-y-0.5 transition-all flex items-center gap-1 text-xs uppercase tracking-widest">
                  <Plus className="w-4 h-4" /> Agregar
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setGalleryModalOpen(false)} className="px-6 py-3.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 font-black rounded-xl text-xs uppercase tracking-widest hover:bg-zinc-200 transition-all">
                Cancelar
              </button>
              <button onClick={submitGalleryUpdate} className="px-8 py-3.5 bg-blue-600 text-white font-black rounded-xl shadow-lg hover:-translate-y-0.5 transition-all flex items-center gap-2 text-xs uppercase tracking-widest">
                <Save className="w-4 h-4" /> Guardar Galería
              </button>
            </div>
          </div>
        </div>
      )}

      {codeChangeModalOpen && codeChangeProduct && (
        <div id="bodega-active-panel" className="bg-white dark:bg-zinc-900 rounded-[2.5rem] border-2 border-amber-500/30 shadow-xl overflow-hidden mb-8 animate-in fade-in duration-300">
          <div className="px-8 py-6 border-b dark:border-zinc-800 flex items-center justify-between bg-amber-500/5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-500 flex items-center justify-center rounded-xl text-white">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-black uppercase tracking-tight text-amber-600 dark:text-amber-400">Solicitar Cambio de Código</h3>
                <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mt-0.5">Producto: {codeChangeProduct.nombre} (Actual: {codeChangeProduct.codigoBase})</p>
              </div>
            </div>
            <button onClick={() => setCodeChangeModalOpen(false)} className="p-2 text-zinc-400 hover:text-zinc-600 rounded-xl transition-colors">
              <X className="w-6 h-6" />
            </button>
          </div>
          <div className="p-8 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Nuevo Código Base</label>
                <input
                  value={codeChangeNewCode} onChange={(e) => setCodeChangeNewCode(e.target.value.toUpperCase())}
                  className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-primary outline-none transition-all font-mono uppercase"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Motivo del Cambio</label>
                <input
                  value={codeChangeMotivo} onChange={(e) => setCodeChangeMotivo(e.target.value)}
                  className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-primary outline-none transition-all"
                  placeholder="Describe por qué necesitas cambiar el código..."
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setCodeChangeModalOpen(false)} className="px-6 py-3.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 font-black rounded-xl text-xs uppercase tracking-widest hover:bg-zinc-200 transition-all">
                Cancelar
              </button>
              <button onClick={requestCodeChange} className="px-8 py-3.5 bg-amber-500 text-white font-black rounded-xl shadow-lg hover:-translate-y-0.5 transition-all flex items-center gap-2 text-xs uppercase tracking-widest">
                <Send className="w-4 h-4" /> Enviar Solicitud
              </button>
            </div>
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
                placeholder={currentTab === 'inventario' && !urlBodegaId ? "Buscar por nombre, SKU, color, talla o bodega..." : "Buscar por nombre, SKU o color..."}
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
                {categories.map(c => <option key={c.id} value={c.nombre}>{c.nombre}</option>)}
              </select>
              {!urlBodegaId && allBodegas.length > 1 && (
                <select 
                  value={filterBodega}
                  onChange={(e) => setFilterBodega(e.target.value)}
                  className="bg-zinc-50 dark:bg-zinc-800 border-none rounded-xl px-4 py-3 text-xs font-bold focus:ring-2 focus:ring-primary transition-all pr-10"
              >
                <option value="Todas">Todas las Bodegas</option>
                {allBodegas.map(b => <option key={b.id} value={b.id}>{b.nombre}</option>)}
              </select>
              )}
              <select 
                value={filterStockStatus}
                onChange={(e) => setFilterStockStatus(e.target.value)}
                className="bg-zinc-50 dark:bg-zinc-800 border-none rounded-xl px-4 py-3 text-xs font-bold focus:ring-2 focus:ring-primary transition-all pr-10"
              >
                <option value="Todos">Todo el Stock</option>
                <option value="Bajo Stock">Stock Bajo (Alertas)</option>
                <option value="Disponible">Disponible (&gt; Mínimo)</option>
              </select>
              {(searchTerm || filterCategory !== "Todas" || filterStockStatus !== "Todos" || filterColor !== "Todos" || filterTalla !== "Todas" || filterBodega !== "Todas") && (
                <button 
                  onClick={() => { setSearchTerm(""); setFilterCategory("Todas"); setFilterStockStatus("Todos"); setFilterColor("Todos"); setFilterTalla("Todas"); setFilterBodega("Todas"); }}
                  className="text-primary font-bold text-xs hover:underline px-2"
                >
                  Limpiar Filtros
                </button>
              )}
            </div>
          </div>

          <div className="space-y-12">
            {/* PANEL DE SELECCION RAPIDA (FILTROS POR CLIC) */}
            {(coloresUsados.length > 0 || tallasUsadas.length > 0) && <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Filtro de Colores ( Chips ) */}
              {coloresUsados.length > 0 && <div className="space-y-4">
                <h5 className="text-[10px] font-black uppercase text-zinc-400 tracking-widest flex items-center gap-2">
                  <Tag className="w-3.5 h-3.5" /> Selección por Color
                </h5>
                <div className="flex flex-wrap gap-2">
                  <button 
                    onClick={() => setFilterColor("Todos")}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition-all ${filterColor === "Todos" ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 hover:bg-zinc-200'}`}
                  >
                    Todos
                  </button>
                  {Array.from(new Set(coloresUsados))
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
              </div>}

              {/* Filtro de Tallas ( Chips ) */}
              {tallasUsadas.length > 0 && <div className="space-y-4">
                <h5 className="text-[10px] font-black uppercase text-zinc-400 tracking-widest flex items-center gap-2">
                  <Package className="w-3.5 h-3.5" /> Selección por Talla
                </h5>
                <div className="flex flex-wrap gap-2">
                  <button 
                    onClick={() => setFilterTalla("Todas")}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition-all ${filterTalla === "Todas" ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 hover:bg-zinc-200'}`}
                  >
                    Todas
                  </button>
                  {Array.from(new Set(tallasUsadas))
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
              </div>}
            </div>}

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
                  {!sinAcciones && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => { setCodeChangeProduct(p); setCodeChangeNewCode(p.codigoBase); setCodeChangeMotivo(""); setCodeChangeModalOpen(true); }}
                      className="p-2.5 bg-amber-50 dark:bg-amber-500/10 text-amber-600 hover:bg-amber-500 hover:text-white rounded-xl transition-all border border-amber-100 dark:border-amber-900/50"
                      title="Solicitar cambio de Código Base"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteProduct(p.id, p.nombre)}
                      className="p-2.5 bg-rose-50 dark:bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white rounded-xl transition-all border border-rose-100 dark:border-rose-900/50"
                      title="Solicitar eliminación (requiere admin)"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    {p.variants.length > 0 && <button
                      onClick={() => setLoteDe(p.id)}
                      className="px-4 py-2.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs font-black hover:bg-zinc-50 transition-all flex items-center gap-2 shadow-sm"
                    >
                      <ArrowUpRight className="w-4 h-4" /> Ingresar lote
                    </button>}
                    {p.variants.length > 0 && <button
                      onClick={() => pedirEtiquetas(p, p.variants)}
                      className="px-4 py-2.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs font-black hover:bg-zinc-50 transition-all flex items-center gap-2 shadow-sm"
                    >
                      <Printer className="w-4 h-4" /> Etiquetas
                    </button>}
                    {p.variants.length > 0 && <button
                      onClick={() => setFotosDe(p.id)}
                      className="px-4 py-2.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs font-black hover:bg-zinc-50 transition-all flex items-center gap-2 shadow-sm"
                    >
                      <Camera className="w-4 h-4" /> Subir fotos
                    </button>}
                    <button
                      onClick={() => { setActiveProductId(p.id); setVariantModalOpen(true); }}
                      className="px-4 py-2.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs font-black hover:bg-zinc-50 transition-all flex items-center gap-2 shadow-sm"
                    >
                      <Plus className="w-4 h-4" /> Añadir Variante
                    </button>
                  </div>
                  )}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-zinc-50/20 dark:bg-zinc-900/20">
                        <th className="px-4 py-3 text-[10px] font-black text-zinc-400 uppercase tracking-widest">SKU</th>
                        {(p.attributes && p.attributes.length > 0 ? p.attributes : []).map(a => (
                          <th key={a.id} className="px-4 py-3 text-[10px] font-black text-zinc-400 uppercase tracking-widest">{a.nombre}</th>
                        ))}
                        {urlBodegaId ? (
                          <th className="px-4 py-3 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Stock</th>
                        ) : userBodegas.length > 1 ? (
                          userBodegas.map(b => (
                            <th key={b.id} className="px-4 py-3 text-[10px] font-black text-zinc-400 uppercase tracking-widest text-center">{b.nombre}</th>
                          ))
                        ) : (
                          <th className="px-4 py-3 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Stock</th>
                        )}
                        <th className="px-4 py-3 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Mín.</th>
                        {currentTab === 'inventario' && !urlBodegaId && (
                          <th className="px-4 py-3 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Ubicación</th>
                        )}
                        {!sinAcciones && (
                          <th className="px-4 py-3 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Acciones</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-50 dark:divide-zinc-800/50">
                      {p.variants.length === 0 ? (
                        <tr><td colSpan={7} className="px-6 py-10 text-center text-zinc-400 text-sm font-bold">Sin variantes registradas</td></tr>
                      ) : (
                        p.variants.map((v, idx) => (
                          <tr key={v.sku} className={`hover:bg-zinc-100/80 dark:hover:bg-zinc-800/40 transition-all group ${idx % 2 === 0 ? 'bg-white dark:bg-zinc-900/10' : 'bg-zinc-50/50 dark:bg-zinc-800/30'}`}>
                            <td className="px-4 py-4 font-mono font-bold text-[11px] group-hover:text-primary">{v.sku}{v.codigosFabrica?.map(c => <span key={c.codigo} className="block font-sans font-normal text-zinc-500">Fábrica: {c.codigo}</span>)}</td>
                            {(p.attributes && p.attributes.length > 0 ? p.attributes : []).map(a => (
                              <td key={a.id} className="px-4 py-4 font-bold text-xs text-zinc-600 dark:text-zinc-300">
                                {v.attributes && typeof v.attributes === 'object' ? (v.attributes as any)[a.nombre] || '-' : '-'}
                              </td>
                            ))}
                            {urlBodegaId ? (() => {
                              const bs = v.bodegaStocks?.find((s: any) => s.bodegaId === urlBodegaId);
                              const displayStock = bs ? bs.stock : 0;
                              return (
                                <td className="px-4 py-4">
                                  <div className="flex flex-col gap-1 w-16">
                                    <span className={`text-xs font-black ${displayStock <= v.stockMinimo ? 'text-rose-500' : 'text-zinc-900 dark:text-zinc-100'}`}>{displayStock}</span>
                                    <div className="w-full h-1 bg-zinc-100 dark:bg-zinc-800 rounded-full">
                                      <div className={`h-full rounded-full ${displayStock <= v.stockMinimo ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min((displayStock / v.stockMinimo) * 100, 100)}%` }} />
                                    </div>
                                  </div>
                                </td>
                              );
                            })() : userBodegas.length > 1 ? (
                              userBodegas.map(b => {
                                const bs = v.bodegaStocks?.find((s: any) => s.bodegaId === b.id);
                                const stock = bs ? bs.stock : 0;
                                return (
                                  <td key={b.id} className="px-4 py-4 text-center">
                                    <span className={`font-black text-xs ${stock <= v.stockMinimo && stock > 0 ? 'text-amber-500' : stock === 0 ? 'text-zinc-300 dark:text-zinc-600' : 'text-emerald-600'}`}>
                                      {stock > 0 ? stock : '—'}
                                    </span>
                                  </td>
                                );
                              })
                            ) : (
                              <td className="px-4 py-4">
                                <div className="flex flex-col gap-1 w-16">
                                  {(() => {
                                    const bs = v.bodegaStocks?.[0];
                                    const displayStock = bs ? bs.stock : 0;
                                    return (
                                      <>
                                        <span className={`text-xs font-black ${displayStock <= v.stockMinimo ? 'text-rose-500' : 'text-zinc-900 dark:text-zinc-100'}`}>{displayStock}</span>
                                        <div className="w-full h-1 bg-zinc-100 dark:bg-zinc-800 rounded-full">
                                          <div className={`h-full rounded-full ${displayStock <= v.stockMinimo ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min((displayStock / v.stockMinimo) * 100, 100)}%` }} />
                                        </div>
                                      </>
                                    );
                                  })()}
                                </div>
                              </td>
                            )}
                            <td className="px-4 py-4 font-bold text-xs text-zinc-500">{v.stockMinimo}</td>
                            {currentTab === 'inventario' && !urlBodegaId && (
                              <td className="px-4 py-4">
                                <div className="flex flex-wrap gap-1">
                                  {v.bodegaStocks?.filter((bs: any) => bs.stock > 0).map((bs: any) => (
                                    <span key={bs.bodegaId} className="text-[10px] font-black bg-primary/10 text-primary px-2 py-0.5 rounded-full whitespace-nowrap">
                                      {bs.bodega?.nombre || 'Bodega'}
                                    </span>
                                  ))}
                                  {(!v.bodegaStocks || v.bodegaStocks.filter((bs: any) => bs.stock > 0).length === 0) && (
                                    <span className="text-[10px] font-bold text-zinc-400">Sin stock</span>
                                  )}
                                </div>
                              </td>
                            )}
                            {!sinAcciones && (
                            <td className="px-4 py-4">
                              <div className="flex gap-2">
                                <button onClick={() => { setActiveVariant(v); setPhotoList(parseImages(v.imagenUrl)); setGalleryModalOpen(true); }} className="p-1.5 bg-blue-100 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400 hover:bg-blue-500 hover:text-white rounded-md transition-all" title="Gestionar Galería Fotográfica"><ImageIcon className="w-3.5 h-3.5" /></button>
                                <button className="p-1.5 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-md transition-all" title="Imprimir etiquetas" onClick={() => pedirEtiquetas(p, [v])}><Printer className="w-3.5 h-3.5" /></button>
                                <button className="p-1.5 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-md transition-all" title="Código de fábrica" onClick={() => setCodigosDe({ productId: p.id, variantId: v.id })}><Barcode className="w-3.5 h-3.5" /></button>
                                <button onClick={() => { setActiveVariant(v); setStockModalOpen(true); }} className="p-1.5 bg-emerald-100 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white rounded-md transition-all" title="Ingresar Mercancía" ><ArrowUpRight className="w-3.5 h-3.5" /></button>
                                <button onClick={() => { setActiveVariant(v); setSolicitudModalOpen(true); }} className="p-1.5 bg-rose-100 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400 hover:bg-rose-500 hover:text-white rounded-md transition-all" title="Solicitar Corrección al Administrador" ><AlertTriangle className="w-3.5 h-3.5" /></button>
                                <button onClick={() => handleDeleteVariant(v.id, v.sku, p.id)} className="p-1.5 bg-rose-500 text-white hover:bg-rose-600 rounded-md transition-all ml-1" title="Solicitar eliminación (requiere admin)" ><Trash2 className="w-3.5 h-3.5" /></button>
                              </div>
                            </td>
                            )}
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
      ) : currentTab === 'transferencias' ? (
        <div className="bg-white dark:bg-zinc-900/50 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-sm overflow-hidden glass-morphism px-8 py-10">
          <div className="mb-10 p-6 bg-blue-50 dark:bg-blue-500/10 border-l-4 border-blue-500 rounded-r-2xl">
            <h3 className="text-2xl font-black text-blue-700 dark:text-blue-400 flex items-center gap-3">
              <ArrowRightLeft className="w-8 h-8" />
              Transferencia entre Bodegas
            </h3>
            <p className="font-bold text-blue-600 dark:text-blue-500 opacity-80 mt-2">{soloVer ? 'Transferencias pendientes de esta bodega.' : 'Selecciona un producto, la bodega destino y la cantidad a trasladar.'}</p>
          </div>

          {bodegaId ? (
            <div className="space-y-8">

              {/* TRANSFERENCIAS RECIBIDAS (para aceptar/rechazar) */}
              {incomingTransfers.length > 0 && (
                <div className="bg-amber-50 dark:bg-amber-500/5 border border-amber-200 dark:border-amber-500/20 rounded-2xl p-6">
                  <h4 className="font-black text-amber-700 dark:text-amber-400 flex items-center gap-2 mb-4">
                    <Bell className="w-5 h-5" /> Transferencias Recibidas ({incomingTransfers.length})
                  </h4>
                  <p className="text-xs text-amber-600 dark:text-amber-500 mb-4 font-bold">Otras bodegas te envían productos. Acepta o rechaza.</p>
                  <div className="space-y-3">
                    {incomingTransfers.map(s => {
                      const data = JSON.parse(s.valorAfectado || '{}');
                      const origen = allBodegas.find(b => b.id === data.bodegaOrigenId);
                      return (
                        <div key={s.id} className="bg-white dark:bg-zinc-900 rounded-xl p-4 border border-amber-200 dark:border-amber-500/10 flex items-center justify-between gap-4">
                          <div>
                            <p className="text-sm font-black dark:text-white">{s.detalles}</p>
                            <p className="text-[11px] text-zinc-500 mt-1">De: <span className="font-black text-amber-700">{origen?.nombre || 'Desconocida'}</span> — {new Date(s.fecha).toLocaleString()}</p>
                          </div>
                          {!soloVer && <div className="flex gap-2 flex-shrink-0">
                            <button
                              onClick={() => handleAcceptTransfer(s.id)}
                              className="px-4 py-2 bg-emerald-500 text-white font-black text-xs rounded-xl hover:bg-emerald-600 transition-all"
                            >
                              ✓ Aceptar
                            </button>
                            <button
                              onClick={() => handleRejectTransfer(s.id)}
                              className="px-4 py-2 bg-rose-500 text-white font-black text-xs rounded-xl hover:bg-rose-600 transition-all"
                            >
                              ✗ Rechazar
                            </button>
                          </div>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TRANSFERENCIAS ENVIADAS (pendientes de aprobación) */}
              {outgoingTransfers.length > 0 && (
                <div className="bg-blue-50 dark:bg-blue-500/5 border border-blue-200 dark:border-blue-500/20 rounded-2xl p-6">
                  <h4 className="font-black text-blue-700 dark:text-blue-400 flex items-center gap-2 mb-4">
                    <Send className="w-5 h-5" /> Transferencias Enviadas ({outgoingTransfers.length})
                  </h4>
                  <p className="text-xs text-blue-600 dark:text-blue-500 mb-4 font-bold">Transferencias que enviaste. Esperando aprobación de la bodega destino.</p>
                  <div className="space-y-3">
                    {outgoingTransfers.map(s => {
                      const data = JSON.parse(s.valorAfectado || '{}');
                      const destino = allBodegas.find(b => b.id === data.bodegaDestinoId);
                      return (
                        <div key={s.id} className="bg-white dark:bg-zinc-900 rounded-xl p-4 border border-blue-200 dark:border-blue-500/10 flex items-center justify-between gap-4">
                          <div>
                            <p className="text-sm font-black dark:text-white">{s.detalles}</p>
                            <p className="text-[11px] text-zinc-500 mt-1">Para: <span className="font-black text-blue-700">{destino?.nombre || 'Desconocida'}</span> — {new Date(s.fecha).toLocaleString()}</p>
                          </div>
                          <span className="px-3 py-1.5 bg-amber-100 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 font-black text-[10px] rounded-full uppercase tracking-widest flex-shrink-0">
                            Pendiente
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {soloVer && incomingTransfers.length === 0 && outgoingTransfers.length === 0 && (
                <p className="py-10 text-center text-zinc-500">No hay transferencias pendientes en esta bodega.</p>
              )}

              {!soloVer && <>
              {/* FORMULARIO ENVIAR - MULTI-SELECCIÓN */}
              <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-100 dark:border-zinc-800 overflow-hidden">
                <div className="px-6 py-4 border-b dark:border-zinc-800 flex items-center justify-between gap-4">
                  <h4 className="font-black text-sm dark:text-white flex items-center gap-2">
                    <ArrowRightLeft className="w-4 h-4 text-blue-500" /> Selecciona productos para transferir
                  </h4>
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                      <input
                        type="text"
                        placeholder="Buscar producto, SKU, color..."
                        value={transferSearch}
                        onChange={(e) => setTransferSearch(e.target.value)}
                        className="pl-9 pr-4 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs font-bold focus:ring-2 focus:ring-blue-500 transition-all w-56"
                      />
                    </div>
                    <span className="text-xs font-bold text-zinc-400">
                      {selectedCount} seleccionado{selectedCount !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-zinc-50 dark:bg-zinc-800/50">
                        <th className="px-4 py-3 w-10"></th>
                        <th className="px-4 py-3 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Producto</th>
                        <th className="px-4 py-3 text-[10px] font-black text-zinc-400 uppercase tracking-widest">SKU</th>
                        <th className="px-4 py-3 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Detalle</th>
                        {!bodegaId && <th className="px-4 py-3 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Bodega Origen</th>}
                        <th className="px-4 py-3 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Stock</th>
                        <th className="px-4 py-3 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Cant. a enviar</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-50 dark:divide-zinc-800/50">
                      {transferProducts.flatMap(p => p.variants.map((v: any) => ({ ...v, productName: p.nombre }))).filter(v => {
                        if (!transferSearch.trim()) return true;
                        const q = transferSearch.toLowerCase();
                        return v.productName.toLowerCase().includes(q) || varianteCoincide(v, q) || (v.bodegaOrigenNombre && v.bodegaOrigenNombre.toLowerCase().includes(q));
                      }).map(v => {
                        const bs = v.bodegaStocks?.find((s: any) => s.bodegaId === v.bodegaOrigenId);
                        const stock = bs ? bs.stock : 0;
                        const isSelected = transferSelected[v.id] !== undefined;
                        return (
                          <tr
                            key={v.id}
                            onClick={() => toggleTransferItem(v.id, v.bodegaOrigenId)}
                            className={`cursor-pointer transition-all ${isSelected ? 'bg-blue-50 dark:bg-blue-500/10' : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/30'}`}
                          >
                            <td className="px-4 py-3">
                              <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${isSelected ? 'bg-blue-500 border-blue-500' : 'border-zinc-300 dark:border-zinc-600'}`}>
                                {isSelected && <span className="text-white text-[10px] font-black">✓</span>}
                              </div>
                            </td>
                            <td className="px-4 py-3 font-black text-xs dark:text-white">{v.productName}</td>
                            <td className="px-4 py-3 font-mono font-bold text-[11px] text-zinc-500">{v.sku}</td>
                            <td className="px-4 py-3 font-bold text-xs text-zinc-600 dark:text-zinc-300">{detalleDeVariante(v) || '—'}</td>
                            {!bodegaId && (
                              <td className="px-4 py-3">
                                <span className="inline-block px-2 py-0.5 bg-blue-100 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 rounded-full text-[10px] font-black">{v.bodegaOrigenNombre}</span>
                              </td>
                            )}
                            <td className="px-4 py-3">
                              <span className={`font-black text-xs ${stock <= v.stockMinimo ? 'text-rose-500' : 'text-emerald-600'}`}>{stock}</span>
                            </td>
                            <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                              {isSelected && (
                                <input
                                  type="number"
                                  min={1}
                                  max={stock}
                                  value={transferSelected[v.id]?.cantidad || 1}
                                  onChange={(e) => updateTransferQty(v.id, Number(e.target.value))}
                                  className="w-20 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-1.5 text-xs font-bold text-center focus:ring-2 focus:ring-blue-500 transition-all"
                                />
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* BODEGA DESTINO + BOTÓN */}
              {(() => {
                const selectedOrigins = new Set(Object.values(transferSelected).map(s => s.bodegaOrigenId));
                const excludedBodegas = new Set([...selectedOrigins, ...(bodegaId ? [bodegaId] : [])]);
                return (
                  <div className="flex items-end gap-4">
                    <div className="flex-1">
                      <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Bodega Destino</label>
                      <select
                        value={transferDestBodegaId}
                        onChange={(e) => setTransferDestBodegaId(e.target.value)}
                        className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-xl px-4 py-4 text-sm font-bold focus:ring-2 focus:ring-primary transition-all"
                      >
                        <option value="">Seleccionar bodega...</option>
                        {allBodegas.filter(b => !excludedBodegas.has(b.id)).map(b => (
                          <option key={b.id} value={b.id}>{b.nombre}</option>
                        ))}
                      </select>
                      {excludedBodegas.has(transferDestBodegaId) && (
                        <p className="text-[10px] text-rose-500 font-bold mt-1">No puedes enviar a la misma bodega</p>
                      )}
                    </div>
                    <button
                      onClick={handleTransfer}
                      disabled={selectedCount === 0 || !transferDestBodegaId}
                      className="px-8 py-4 bg-blue-600 text-white font-black rounded-xl shadow-xl hover:-translate-y-1 transition-all flex items-center gap-3 disabled:opacity-40 disabled:hover:translate-y-0 disabled:cursor-not-allowed"
                    >
                      <ArrowRightLeft className="w-5 h-5" /> ENVIAR {selectedCount > 0 ? `(${selectedCount})` : ''}
                    </button>
                  </div>
                );
              })()}
              </>}

              {transferStatus === "success" && (
                <div className="p-4 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-xl text-center">
                  <p className="font-black text-emerald-600 dark:text-emerald-400">✅ Transferencia realizada con éxito</p>
                </div>
              )}
              {transferStatus === "error" && (
                <div className="p-4 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 rounded-xl text-center">
                  <p className="font-black text-rose-600 dark:text-rose-400">❌ Error en la transferencia</p>
                </div>
              )}
            </div>
          ) : (
            <div className="p-10 text-center">
              <p className="text-zinc-400 font-bold">No hay una bodega activa seleccionada para transferir.</p>
            </div>
          )}

          {notifications.length > 0 && (
            <div className="mt-10">
              <h4 className="text-lg font-black dark:text-white flex items-center gap-2 mb-4">
                <Bell className="w-5 h-5" /> Últimas Notificaciones
              </h4>
              <div className="space-y-2">
                {notifications.slice(0, 10).map(n => (
                  <div
                    key={n.id}
                    onClick={() => !soloVer && !n.leida && handleMarkNotificationRead(n.id)}
                    className={`p-4 rounded-xl border dark:border-zinc-800 flex items-start gap-3 transition-all ${!n.leida ? 'bg-primary/5 border-primary/20 cursor-pointer hover:bg-primary/10' : 'bg-zinc-50 dark:bg-zinc-800/30'}`}
                  >
                    <div className={`mt-1 w-2 h-2 rounded-full flex-shrink-0 ${!n.leida ? 'bg-primary' : 'bg-transparent'}`} />
                    <div className="flex-1">
                      <p className="font-black text-xs dark:text-white">{n.titulo}</p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">{n.mensaje}</p>
                      <p className="text-[9px] text-zinc-400 mt-1">{new Date(n.createdAt).toLocaleString()}</p>
                    </div>
                    {n.tipo === 'transferencia_recibida' && (
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-600 text-[9px] font-black rounded-md">RECIBIDA</span>
                    )}
                    {n.tipo === 'transferencia_enviada' && (
                      <span className="px-2 py-0.5 bg-amber-100 text-amber-600 text-[9px] font-black rounded-md">ENVIADA</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : currentTab === 'alertas' ? (
        <div className="bg-white dark:bg-zinc-900/50 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-sm overflow-hidden glass-morphism px-8 py-10">
          <div className="mb-10 p-6 bg-amber-50 dark:bg-amber-500/10 border-l-4 border-amber-500 rounded-r-2xl">
            <h3 className="text-2xl font-black text-amber-700 dark:text-amber-400 flex items-center gap-3">
              <AlertTriangle className="w-8 h-8" />
              Alertas de Stock por Bodega
            </h3>
            <p className="font-bold text-amber-600 dark:text-amber-500 opacity-80 mt-2">Selecciona una bodega para ver sus productos con stock bajo o agotado.</p>
          </div>

          <div className="mb-6">
            <label className="text-[10px] font-black uppercase text-zinc-500 mb-2 block tracking-widest">Seleccionar Bodega</label>
            <select
              value={alertBodegaId || ""}
              onChange={(e) => setAlertBodegaId(e.target.value || null)}
              className="bg-zinc-50 dark:bg-zinc-800 border-none rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-amber-500 transition-all w-full max-w-sm"
            >
              <option value="">Seleccionar bodega...</option>
              {userBodegas.map(b => (
                <option key={b.id} value={b.id}>{b.nombre}</option>
              ))}
            </select>
          </div>

          {alertBodegaId ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-amber-50 dark:bg-amber-900/20">
                    <th className="px-6 py-3 text-[10px] font-black text-amber-600 uppercase tracking-widest">Producto</th>
                    <th className="px-6 py-3 text-[10px] font-black text-amber-600 uppercase tracking-widest">SKU</th>
                    <th className="px-6 py-3 text-[10px] font-black text-amber-600 uppercase tracking-widest">Detalle</th>
                    <th className="px-6 py-3 text-[10px] font-black text-amber-600 uppercase tracking-widest text-center">Stock Actual</th>
                    <th className="px-6 py-3 text-[10px] font-black text-amber-600 uppercase tracking-widest text-center">Mínimo</th>
                    <th className="px-6 py-3 text-[10px] font-black text-amber-600 uppercase tracking-widest text-center">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {products.flatMap(p => p.variants.map(v => ({ ...v, productName: p.nombre })))
                    .filter(v => {
                      const bs = v.bodegaStocks?.find((s: any) => s.bodegaId === alertBodegaId);
                      return bs && bs.stock <= v.stockMinimo;
                    })
                    .sort((a, b) => {
                      const bsA = a.bodegaStocks?.find((s: any) => s.bodegaId === alertBodegaId);
                      const bsB = b.bodegaStocks?.find((s: any) => s.bodegaId === alertBodegaId);
                      return (bsA ? bsA.stock : 0) - (bsB ? bsB.stock : 0);
                    })
                    .map(v => {
                      const bs = v.bodegaStocks?.find((s: any) => s.bodegaId === alertBodegaId);
                      const stock = bs ? bs.stock : 0;
                      const isOutOfStock = stock === 0;
                      const isLowStock = stock > 0 && stock <= v.stockMinimo;
                      return (
                        <tr key={v.sku} className={`hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-all ${isOutOfStock ? 'bg-rose-50/50 dark:bg-rose-500/5' : 'bg-amber-50/30 dark:bg-amber-500/5'}`}>
                          <td className="px-6 py-4 font-black dark:text-white text-sm">{v.productName}</td>
                          <td className="px-6 py-4 font-mono font-bold text-xs text-zinc-500">{v.sku}</td>
                          <td className="px-6 py-4 font-bold text-xs text-zinc-600 dark:text-zinc-300">{detalleDeVariante(v) || '—'}</td>
                          <td className="px-6 py-4 text-center">
                            <span className={`font-black text-sm ${isOutOfStock ? 'text-rose-600' : 'text-amber-600'}`}>{stock}</span>
                          </td>
                          <td className="px-6 py-4 text-center font-bold text-xs text-zinc-400">{v.stockMinimo}</td>
                          <td className="px-6 py-4 text-center">
                            {isOutOfStock ? (
                              <span className="inline-block px-3 py-1 bg-rose-100 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 text-[10px] font-black rounded-full uppercase tracking-widest">Agotado</span>
                            ) : (
                              <span className="inline-block px-3 py-1 bg-amber-100 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[10px] font-black rounded-full uppercase tracking-widest">Stock Bajo</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  {products.flatMap(p => p.variants).filter(v => {
                    const bs = v.bodegaStocks?.find((s: any) => s.bodegaId === alertBodegaId);
                    return bs && bs.stock <= v.stockMinimo;
                  }).length === 0 && (
                    <tr><td colSpan={6} className="px-6 py-10 text-center font-black text-emerald-500">Todo el inventario de esta bodega está sano. ✅</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-10 text-center">
              <AlertTriangle className="w-12 h-12 text-zinc-300 mx-auto mb-4" />
              <p className="text-zinc-400 font-bold">Selecciona una bodega para ver sus alertas de stock.</p>
            </div>
          )}
        </div>
      ) : null}

    </div>
  );
}
