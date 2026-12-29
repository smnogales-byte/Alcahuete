'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Camera, Loader2, Plus, Sparkles, Star, X } from 'lucide-react';
import { botonLinea, botonPrincipal } from '@/components/CrearClave';
import { cupoDeFotos, mejorarConIa, mensaje, prepararFoto, type Ia } from '@/components/PublicarSandav';
import type { Product, Variant } from '@/lib/types';
import { datoDe, ordenarTallas } from '@/lib/variantes';
import { completar, ESTILOS, fondosDe, MODOS, TRAMAS, type Diseno } from './DisenoCatalogo';
import { hojasDe, normal, tonoDe, valoresDe, VerHoja, type Hoja, type Medidas } from './HojasCatalogo';
import { Empty, PAGE_SIZE, Photo, SearchBar, ShowMore } from './VentasMovil';

interface FotoGuardada { direccion: string; color: string }
interface Catalogo {
  negocio: string; datos: Record<string, string>; ia: Ia; delProducto: FotoGuardada[];
  guardado: boolean; descripcion: string; medidas: Medidas; diseno: Partial<Diseno>; fotos: FotoGuardada[];
}
/** `foto` solo la tienen las que todavía no se guardan. `principal`: 1 es la portada, 2 el título y 3 el detalle. */
interface FotoCatalogo { vista: string; foto?: Blob; color: string; principal?: number }

type Mejorada = { vista: string; foto: Blob };

const MAXIMO_FOTOS = 40;
const PRINCIPALES = 3;
const MEDIDAS = ['Largo', 'Pecho', 'Cintura', 'Cadera', 'Manga', 'Ancho', 'Alto'];
const campo = 'w-full rounded-2xl bg-zinc-100 px-4 outline-none focus-visible:outline-2 focus-visible:outline-zinc-900';

const pastilla = (elegida: boolean) => `h-10 px-4 rounded-full border text-sm ${elegida ? 'border-foreground font-semibold' : 'border-zinc-300 text-zinc-600'}`;
const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
/** "Camisas, 3 colores, 9 fotos" */
const resumen = (p: Product, fotos: number) => {
  const colores = valoresDe(p, 'Color').length;
  return [p.categoria, colores > 0 && cuantos(colores, 'color', 'colores'), fotos > 0 ? cuantos(fotos, 'foto', 'fotos') : 'Sin fotos'].filter(Boolean).join(', ');
};

async function pedir(id: string, opciones: RequestInit = {}): Promise<Catalogo> {
  const res = await fetch(`/api/catalogos/${id}`, { ...opciones, headers: { Authorization: `Bearer ${localStorage.getItem('sandav_token')}` } });
  const cuerpo = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(cuerpo.error || 'No se pudo completar. Vuelve a intentarlo.');
  return cuerpo;
}

/** Ventas elige un producto y arma su catálogo. El administrador solo lo ve. */
export default function Catalogos({ products, imagesOf, soloVer }: { products: Product[]; imagesOf: (v: Variant) => string[]; soloVer: boolean }) {
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState('');
  const [limite, setLimite] = useState(PAGE_SIZE);
  const [abierto, setAbierto] = useState<Product | null>(null);
  if (abierto) return <Editor producto={abierto} soloVer={soloVer} onVolver={() => setAbierto(null)} />;

  const categorias = [...new Set(products.map((p) => p.categoria).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
  const texto = busqueda.trim().toLowerCase();
  const visibles = products.filter((p) => (!categoria || p.categoria === categoria) && (!texto || `${p.nombre} ${p.codigoBase} ${p.categoria}`.toLowerCase().includes(texto)));
  return (
    <>
      <div className="md:w-96"><SearchBar value={busqueda} onChange={setBusqueda} placeholder="Buscar producto para el catálogo" /></div>
      {categorias.length > 1 && <div className="flex flex-wrap gap-2 mt-3" role="group" aria-label="Categoría">
        {['', ...categorias].map((c) => <button key={c} type="button" aria-pressed={categoria === c} onClick={() => setCategoria(c)} className={pastilla(categoria === c)}>{c || 'Todas'}</button>)}
      </div>}
      <ul className="grid xl:grid-cols-2 gap-x-10 mt-2">
        {visibles.slice(0, limite).map((p) => (
          <li key={p.id} className="flex items-center gap-4 py-4 border-b border-zinc-200">
            <Photo src={p.variants.flatMap(imagesOf)[0]} alt={p.nombre} className="w-16 h-16" />
            <span className="flex-1 min-w-0"><span className="block leading-snug">{p.nombre}</span><span className="block text-sm text-zinc-500">{resumen(p, new Set(p.variants.flatMap(imagesOf)).size)}</span></span>
            <button type="button" onClick={() => setAbierto(p)} aria-label={`Catálogo de ${p.nombre}`} className={botonLinea}>{soloVer ? 'Ver' : 'Catálogo'}</button>
          </li>
        ))}
      </ul>
      {visibles.length === 0 && <Empty>No se encontraron productos</Empty>}
      <ShowMore total={visibles.length} limit={limite} onMore={() => setLimite(limite + PAGE_SIZE)} />
    </>
  );
}

function Editor({ producto, soloVer, onVolver }: { producto: Product; soloVer: boolean; onVolver: () => void }) {
  const [catalogo, setCatalogo] = useState<Catalogo | null>(null);
  const [fotos, setFotos] = useState<FotoCatalogo[]>([]);
  const [descripcion, setDescripcion] = useState('');
  const [medidas, setMedidas] = useState<Medidas>({ nombres: [], filas: [] });
  const [diseno, setDiseno] = useState(completar());
  /** La mejorada de cada foto, por la dirección de la original, hasta que alguien elige. */
  const [mejoradas, setMejoradas] = useState<Record<string, Mejorada>>({});
  const [avance, setAvance] = useState('');
  const [ocupado, setOcupado] = useState('');
  const [cambio, setCambio] = useState(false);
  const [aviso, setAviso] = useState('');
  const [error, setError] = useState('');
  const abiertas = useRef<string[]>([]);
  const hechas = useRef(new Set<string>());
  useEffect(() => () => abiertas.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const tallas = ordenarTallas([...new Set(producto.variants.map((v) => datoDe(v, 'Talla')).filter(Boolean))]);
  const cargar = (c: Catalogo) => {
    setCatalogo(c);
    // La primera vez salen todas las fotos que ya tiene el producto, cada una con su color.
    const suyas = (c.fotos.length > 0 ? c.fotos : c.delProducto).slice(0, MAXIMO_FOTOS);
    setFotos(suyas.map(({ direccion, color }, i) => ({ vista: direccion, color, principal: i < PRINCIPALES ? i + 1 : undefined })));
    setDescripcion(c.descripcion);
    setDiseno(completar({ modo: suyas.length > PRINCIPALES ? 'todas' : 'principales', ...c.diseno }));
    const filas = [...tallas, ...c.medidas.filas.map((f) => f.talla).filter((t) => !tallas.includes(t))];
    setMedidas({
      nombres: c.medidas.nombres,
      filas: (filas.length > 0 ? filas : ['Única']).map((talla) => c.medidas.filas.find((f) => f.talla === talla) ?? { talla, valores: c.medidas.nombres.map(() => null) }),
    });
    setCambio(false);
  };
  useEffect(() => {
    let vigente = true;
    pedir(producto.id).then((c) => { if (vigente) cargar(c); }).catch((e) => { if (vigente) setError(mensaje(e)); });
    return () => { vigente = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [producto.id]);

  const tocar = () => { setCambio(true); setAviso(''); setError(''); };
  const cambiarFotos = (f: (antes: FotoCatalogo[]) => FotoCatalogo[]) => { tocar(); setFotos(f); };
  const abrir = (foto: Blob) => {
    const vista = URL.createObjectURL(foto);
    abiertas.current.push(vista);
    return { vista, foto };
  };
  const subir = async (archivos: File[], color: string) => {
    setError('');
    try {
      const listas: FotoCatalogo[] = [];
      for (const archivo of archivos.slice(0, MAXIMO_FOTOS - fotos.length)) listas.push({ ...abrir(await prepararFoto(archivo)), color });
      cambiarFotos((antes) => [...antes, ...listas].slice(0, MAXIMO_FOTOS));
    } catch (e) { setError(mensaje(e)); }
  };
  /** Marca o quita una principal. Con las tres ya marcadas, la nueva reemplaza a la última. */
  const marcar = (vista: string) => cambiarFotos((antes) => {
    const marcadas = antes.filter((f) => f.principal).sort((a, b) => a.principal! - b.principal!).map((f) => f.vista);
    const nuevas = marcadas.includes(vista) ? marcadas.filter((v) => v !== vista) : [...marcadas.slice(0, PRINCIPALES - 1), vista];
    return antes.map((f) => ({ ...f, principal: nuevas.indexOf(f.vista) + 1 || undefined }));
  });

  const mejorar = async (elegidas: FotoCatalogo[]) => {
    setError('');
    try {
      for (const [n, actual] of elegidas.entries()) {
        setOcupado(actual.vista);
        setAvance(elegidas.length > 1 ? ` ${n + 1} de ${elegidas.length}` : '');
        let foto = actual.foto;
        if (!foto) {
          const res = await fetch(actual.vista).catch(() => null);
          if (!res?.ok) throw new Error('No se pudo abrir esa foto. Súbela desde tu equipo y vuelve a intentarlo.');
          foto = await res.blob();
        }
        const nueva = abrir(await mejorarConIa(`catalogos/${producto.id}`, foto));
        setMejoradas((m) => ({ ...m, [actual.vista]: nueva }));
        setCatalogo((c) => c && { ...c, ia: { ...c.ia, restantes: Math.max(0, c.ia.restantes - 1) } });
      }
    } catch (e) { setError(mensaje(e)); }
    setOcupado('');
  };
  const usarMejoradas = () => Object.entries(mejoradas).forEach(([original, nueva]) => decidir(original, nueva));
  const decidir = (original: string, usar?: Mejorada) => {
    hechas.current.add(usar?.vista ?? original);
    if (usar) cambiarFotos((antes) => antes.map((f) => (f.vista === original ? { ...f, ...usar } : f)));
    setMejoradas(({ [original]: _, ...resto }) => resto);
  };

  const alternarMedida = (nombre: string) => {
    tocar();
    setMedidas(({ nombres, filas }) => {
      const i = nombres.indexOf(nombre);
      return i < 0
        ? { nombres: [...nombres, nombre], filas: filas.map((f) => ({ ...f, valores: [...f.valores, null] })) }
        : { nombres: nombres.filter((_, n) => n !== i), filas: filas.map((f) => ({ ...f, valores: f.valores.filter((_, n) => n !== i) })) };
    });
  };
  const medir = (fila: number, columna: number, valor: string) => {
    tocar();
    const numero = valor === '' ? null : Number(valor);
    setMedidas((m) => ({ ...m, filas: m.filas.map((f, i) => (i === fila ? { ...f, valores: f.valores.map((v, c) => (c === columna ? numero : v)) } : f)) }));
  };

  // Primero las principales, en su orden: así se guardan y así las usan las páginas.
  const ordenadas = [...fotos].sort((a, b) => (a.principal ?? 9) - (b.principal ?? 9));
  const guardar = async () => {
    setOcupado('guardar');
    setError('');
    try {
      const envio = new FormData();
      let nuevas = 0;
      const direcciones = ordenadas.map(({ vista, foto, color }) => {
        if (!foto) return { direccion: vista, color };
        envio.append('nuevas', foto, `foto-${nuevas}.jpg`);
        return { direccion: `nueva:${nuevas++}`, color };
      });
      envio.append('datos', JSON.stringify({ descripcion, medidas, diseno, fotos: direcciones }));
      const guardado = await pedir(producto.id, { method: 'PUT', body: envio });
      // Al guardarse, la foto cambia de dirección, pero sigue siendo una ya revisada.
      ordenadas.forEach((f, i) => { if (hechas.current.has(f.vista)) hechas.current.add(guardado.fotos[i].direccion); });
      cargar(guardado);
      setAviso('Catálogo guardado');
    } catch (e) { setError(mensaje(e)); }
    setOcupado('');
  };

  const imprimir = () => {
    const titulo = document.title;
    // Es el nombre que propone el equipo al guardar el PDF.
    document.title = `Catálogo ${producto.nombre}`;
    window.addEventListener('afterprint', () => { document.title = titulo; }, { once: true });
    window.print();
  };

  const volver = (
    <button type="button" onClick={() => { if (!cambio || confirm('Hay cambios sin guardar. ¿Salir de todos modos?')) onVolver(); }} disabled={!!ocupado} className="inline-flex items-center gap-2 h-11 pr-4">
      <ArrowLeft className="w-5 h-5" />Volver a los productos
    </button>
  );
  if (!catalogo) return <>{volver}{error ? <p role="alert" className="text-rose-700">{error}</p> : <Empty>Abriendo el catálogo…</Empty>}</>;

  const { ia, datos, negocio, delProducto } = catalogo;
  const hojas = hojasDe({ producto, negocio, datos, descripcion, medidas, modo: diseno.modo, fotos: ordenadas.map((f) => ({ src: f.vista, color: f.color })) });
  const colores = valoresDe(producto, 'Color');
  const sinFoto = colores.filter((c) => !fotos.some((f) => normal(f.color) === normal(c)));
  const tono = tonoDe(producto);
  const tiene = (id: string) => hojas.some((h) => h.id.startsWith(id));
  const faltan = [
    sinFoto.length > 0 && `Colores sin foto: ${sinFoto.join(', ')}. ${soloVer ? '' : 'Súbelas en su color.'}`,
    !tiene('medidas') && 'Medidas: escríbelas abajo.',
    colores.length === 0 && 'Colores: el producto no tiene colores registrados.',
    !tiene('pagos') && 'Evita estafas: el administrador llena los datos de pago y envío en Ajustes.',
    !tiene('redes') && 'Redes sociales: el administrador las llena en Ajustes.',
  ].filter(Boolean) as string[];
  const porAgregar = delProducto.filter((d) => !fotos.some((f) => f.vista === d.direccion));
  const traer = (cuales: FotoGuardada[]) => cambiarFotos((antes) => [...antes, ...cuales.map((d) => ({ vista: d.direccion, color: d.color }))].slice(0, MAXIMO_FOTOS));
  const puedeMejorar = ia.conectada && ia.restantes > 0;
  // Las que ya se mejoraron se quedan fuera: repetirlas tarda y, con una IA de pago, cuesta.
  // Solo las que salen en el catálogo, para no gastar de las autorizadas.
  const enUso = diseno.modo === 'todas' ? ordenadas : ordenadas.filter((f, i) => i < PRINCIPALES || ordenadas.findIndex((o) => f.color && normal(o.color) === normal(f.color)) === i);
  const porMejorar = enUso.filter((f) => !mejoradas[f.vista] && !hechas.current.has(f.vista)).slice(0, ia.restantes);

  return (
    <div>
      {volver}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h2 className="text-lg font-semibold">Catálogo de {producto.nombre}</h2>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={imprimir} disabled={hojas.length === 0} className={`${botonLinea} !h-12`}>Descargar PDF o imprimir</button>
          {!soloVer && <button type="button" onClick={guardar} disabled={!!ocupado || fotos.length === 0 || (!cambio && catalogo.guardado)} className={botonPrincipal}>
            {ocupado === 'guardar' && <Loader2 className="w-5 h-5 animate-spin" />}Guardar catálogo
          </button>}
        </div>
      </div>
      {aviso && <p role="status" className="text-green-700 mb-3">{aviso}</p>}
      {error && <p role="alert" className="text-rose-700 mb-3">{error}</p>}

      <div className={soloVer ? '' : 'grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-8 items-start'}>
        {!soloVer && <div className="space-y-8">
          {hojas.length > 0 && <ElegirDiseno portada={hojas[0]} diseno={diseno} tono={tono} onCambio={(d) => { tocar(); setDiseno(d); }} />}

          <section aria-label="Fotos">
            <h3 className="font-semibold mb-3">Fotos del catálogo</h3>
            <div className="flex flex-wrap gap-2 mb-3" role="group" aria-label="Qué fotos salen">
              {Object.entries(MODOS).map(([modo, nombre]) => <button key={modo} type="button" aria-pressed={diseno.modo === modo} onClick={() => { tocar(); setDiseno({ ...diseno, modo }); }} className={pastilla(diseno.modo === modo)}>{nombre}</button>)}
            </div>
            <p className="text-sm text-zinc-500">Con la estrella eliges las tres principales: 1 es la portada.</p>
            {porAgregar.length > 0 && fotos.length < MAXIMO_FOTOS && <button type="button" onClick={() => traer(porAgregar)} disabled={!!ocupado} className={`${botonLinea} mt-3`}>
              <Plus className="w-4 h-4" />Traer {cuantos(porAgregar.length, 'foto', 'fotos')} del producto
            </button>}
            {[...colores, ''].map((color) => {
              const esDe = (suyo: string) => (color ? normal(suyo) === normal(color) : !colores.some((c) => normal(c) === normal(suyo)));
              const suyas = fotos.filter((f) => esDe(f.color));
              if (!color && colores.length > 0 && suyas.length === 0) return null;
              const nombre = color || (colores.length > 0 ? 'Sin color' : 'Fotos');
              return (
                <div key={color} role="group" aria-label={nombre} className="mt-5">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <h4 className="font-medium">{nombre} <span className="text-sm font-normal text-zinc-500">{cuantos(suyas.length, 'foto', 'fotos')}</span></h4>
                    {fotos.length < MAXIMO_FOTOS && <label className={`${botonLinea} !px-4 cursor-pointer has-[:focus-visible]:outline-2`}>
                      <input type="file" accept="image/*" multiple disabled={!!ocupado} aria-label={`Subir fotos: ${nombre}`} className="sr-only" onChange={(e) => { subir([...(e.target.files ?? [])], color); e.target.value = ''; }} />
                      <Camera className="w-4 h-4" />Subir
                    </label>}
                  </div>
                  <ul className="grid grid-cols-3 gap-2">
                    {suyas.map((f) => (
                      <li key={f.vista} className={`rounded-xl border overflow-hidden ${f.principal ? 'border-foreground' : 'border-zinc-200'}`}>
                        <span className="relative block"><Photo src={f.vista} alt={`${nombre}, foto`} className="!w-full !h-auto aspect-square !rounded-none" />
                          {f.principal && <span className="absolute left-1.5 top-1.5 w-6 h-6 rounded-full bg-foreground text-white text-xs font-semibold flex items-center justify-center">{f.principal}</span>}
                          {ocupado === f.vista && <span className="absolute inset-0 bg-white/70 flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin" /></span>}
                        </span>
                        <span className="grid grid-cols-3">
                          <button type="button" onClick={() => marcar(f.vista)} disabled={!!ocupado} aria-pressed={!!f.principal} aria-label={f.principal ? `Principal ${f.principal}. Quitar de principales` : 'Usar como principal'} className="h-11 flex items-center justify-center"><Star className="w-4 h-4" fill={f.principal ? 'currentColor' : 'none'} /></button>
                          <button type="button" onClick={() => mejorar([f])} disabled={!!ocupado || !puedeMejorar} aria-label="Mejorar esta foto con IA" className="h-11 flex items-center justify-center disabled:text-zinc-300"><Sparkles className="w-4 h-4" /></button>
                          <button type="button" onClick={() => cambiarFotos((a) => a.filter((x) => x.vista !== f.vista))} disabled={!!ocupado} aria-label="Quitar esta foto" className="h-11 flex items-center justify-center"><X className="w-4 h-4" /></button>
                        </span>
                        {!color && colores.length > 0 && <select value="" onChange={(e) => cambiarFotos((a) => a.map((x) => (x.vista === f.vista ? { ...x, color: e.target.value } : x)))} disabled={!!ocupado} aria-label="Color de esta foto" className="w-full h-11 px-2 text-sm bg-zinc-100">
                          <option value="">Elegir color</option>{colores.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
            <div className="mt-5 rounded-2xl bg-zinc-100 p-4">
            <h3 className="font-semibold mb-2">Mejorar fotos con IA</h3>
            {ia.conectada && <button type="button" onClick={() => mejorar(porMejorar)} disabled={!!ocupado || porMejorar.length === 0} className={`${botonPrincipal} w-full`}>
              {avance && ocupado && ocupado !== 'guardar' ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
              {avance && ocupado && ocupado !== 'guardar' ? `Mejorando foto${avance}` : Object.keys(mejoradas).length > 0 && porMejorar.length === 0 ? 'Compara y elige abajo'
                : ia.restantes === 0 ? 'Sin fotos autorizadas' : porMejorar.length === 0 ? 'Fotos ya revisadas' : `Mejorar ${cuantos(porMejorar.length, 'foto', 'fotos')} con IA`}
            </button>}
            <p className="text-sm text-zinc-600 mt-2">
              {!ia.conectada ? 'La mejora de fotos con IA todavía no está conectada.'
                : ia.restantes === 0 ? cupoDeFotos(ia)
                : ia.enEsteEquipo ? 'Mejora la luz y el fondo. Tarda unos 2 minutos por foto: no cierres esta página. Después comparas y eliges.'
                : `Mejora la luz y el fondo. Las fotos se envían a ${ia.nombre}. Después comparas y eliges.`}
              {ia.conectada && ia.restantes > 0 && <span className="block mt-1 font-semibold text-zinc-900">{cupoDeFotos(ia)}</span>}
            </p>
            {Object.keys(mejoradas).length > 0 && <div className="mt-4 space-y-3">
              <p className="text-sm">Compara. Si la IA cambió algo del producto, deja la original.</p>
              {Object.keys(mejoradas).length > 1 && <button type="button" onClick={usarMejoradas} disabled={!!ocupado} className={`${botonLinea} bg-white`}>Usar las {Object.keys(mejoradas).length} mejoradas</button>}
              {fotos.filter((f) => mejoradas[f.vista]).map((f) => (
                <div key={f.vista} className="grid grid-cols-2 gap-3" role="group" aria-label={`Comparar ${f.color || 'foto'}`}>
                  {([['Dejar original', f.vista, undefined], ['Usar mejorada', mejoradas[f.vista].vista, mejoradas[f.vista]]] as const).map(([rotulo, src, usar]) => (
                    <button key={rotulo} type="button" onClick={() => decidir(f.vista, usar)} className="rounded-xl border border-zinc-300 bg-white overflow-hidden text-sm">
                      <img src={src} alt="" className="w-full aspect-square object-contain" /><span className="block py-3">{rotulo}</span>
                    </button>
                  ))}
                </div>
              ))}
            </div>}
            </div>
          </section>

          <section aria-label="Descripción">
            <label htmlFor="cat-descripcion" className="block font-semibold mb-2">Descripción corta</label>
            <textarea id="cat-descripcion" rows={3} maxLength={200} value={descripcion} onChange={(e) => { tocar(); setDescripcion(e.target.value); }} className={`${campo} py-3`} placeholder="Opcional" />
          </section>

          <section aria-label="Medidas">
            <h3 className="font-semibold mb-1">Medidas en centímetros</h3>
            <p className="text-sm text-zinc-500 mb-3">Marca las que mediste. Si no llenas ninguna, la página no sale.</p>
            <div className="flex flex-wrap gap-2">
              {[...MEDIDAS, ...medidas.nombres.filter((n) => !MEDIDAS.includes(n))].map((n) => (
                <button key={n} type="button" aria-pressed={medidas.nombres.includes(n)} onClick={() => alternarMedida(n)} className={pastilla(medidas.nombres.includes(n))}>{n}</button>
              ))}
            </div>
            {medidas.nombres.length > 0 && (
              <div className="overflow-x-auto mt-3">
                <table className="text-sm">
                  <thead><tr><th scope="col" className="text-left font-normal text-zinc-500 pr-3">Talla</th>{medidas.nombres.map((n) => <th key={n} scope="col" className="font-normal text-zinc-500 pb-1">{n}</th>)}</tr></thead>
                  <tbody>{medidas.filas.map((f, i) => (
                    <tr key={f.talla}><th scope="row" className="text-left font-medium pr-3">{f.talla}</th>
                      {f.valores.map((v, c) => <td key={c} className="p-1"><input type="number" inputMode="decimal" min="1" max="500" step="0.5" value={v ?? ''} onChange={(e) => medir(i, c, e.target.value)} aria-label={`${medidas.nombres[c]}, talla ${f.talla}`} className={`${campo} !w-20 !px-3 h-11`} /></td>)}
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </section>
        </div>}

        <section aria-label="Páginas del catálogo">
          {hojas.length === 0 ? <Empty>Agrega una foto para ver el catálogo</Empty> : <>
            <ul className="grid grid-cols-2 xl:grid-cols-3 gap-4 md:gap-6">
              {hojas.map((h) => <li key={h.id}><div className="border border-zinc-200"><VerHoja hoja={h} diseno={diseno} tono={tono} /></div><p className="text-sm text-zinc-500 mt-2">{h.nombre}</p></li>)}
            </ul>
            {faltan.length > 0 && <div className="mt-6 rounded-2xl bg-zinc-100 p-4 text-sm"><p className="font-semibold mb-1">Datos que faltan</p><ul className="space-y-1">{faltan.map((f) => <li key={f}>{f}</li>)}</ul></div>}
          </>}
        </section>
      </div>
      {createPortal(<div className="catalogo-papel" aria-hidden="true">{hojas.map((h) => <VerHoja key={h.id} hoja={h} diseno={diseno} tono={tono} />)}</div>, document.body)}
    </div>
  );
}

/** Cada estilo se muestra con la portada de este producto, tal como va a salir. */
function ElegirDiseno({ portada, diseno, tono, onCambio }: { portada: Hoja; diseno: Diseno; tono?: string; onCambio: (d: Diseno) => void }) {
  const fondos = fondosDe(tono);
  const boton = (elegido: boolean) => `rounded-2xl border p-2 text-sm ${elegido ? 'border-foreground outline outline-1 outline-foreground font-semibold' : 'border-zinc-300 text-zinc-600'}`;
  return (
    <section aria-label="Diseño">
      <h3 className="font-semibold mb-3">Estilo</h3>
      <div className="grid grid-cols-4 gap-2">
        {Object.entries(ESTILOS).map(([estilo, nombre]) => (
          <button key={estilo} type="button" aria-label={`Estilo ${nombre}`} aria-pressed={diseno.estilo === estilo} onClick={() => onCambio({ ...diseno, estilo })} className={`${boton(diseno.estilo === estilo)} !px-1.5 !text-xs`}>
            <span aria-hidden="true" className="block border border-zinc-200 mb-1.5"><VerHoja hoja={portada} diseno={{ ...diseno, estilo }} tono={tono} /></span>{nombre}
          </button>
        ))}
      </div>
      <h3 className="font-semibold mt-5 mb-3">Fondo</h3>
      <div className="grid grid-cols-4 gap-2">
        {Object.entries(fondos).map(([fondo, { nombre, papel, banda, oscuro }]) => (
          <button key={fondo} type="button" aria-label={`Fondo ${nombre}`} aria-pressed={diseno.fondo === fondo} onClick={() => onCambio({ ...diseno, fondo })} className={`${boton(diseno.fondo === fondo)} !px-1.5 !text-xs`}>
            <span className="flex h-7 rounded-lg overflow-hidden border border-zinc-200 mb-1.5">{[oscuro, banda, papel].map((c) => <span key={c} className="flex-1" style={{ background: c }} />)}</span>{nombre}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 mt-3" role="group" aria-label="Dibujo del fondo">
        {Object.entries(TRAMAS).map(([trama, nombre]) => (
          <button key={trama} type="button" aria-pressed={diseno.trama === trama} onClick={() => onCambio({ ...diseno, trama })}
            className={pastilla(diseno.trama === trama)}>{nombre}</button>
        ))}
      </div>
    </section>
  );
}
