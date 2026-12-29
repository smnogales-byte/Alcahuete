'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Clock, Copy, KeyRound, Loader2, LogOut, Plus, Store } from 'lucide-react';
import CrearClave, { botonLinea, botonPrincipal, campo } from '@/components/CrearClave';
import { TOKEN_PANEL } from '@/lib/sesion';

const TOKEN = TOKEN_PANEL;
const ROLES: Record<string, string> = { admin: 'Administrador', ventas: 'Ventas', bodega: 'Bodega', contabilidad: 'Contabilidad' };
const TIPOS = [
  { id: 'ropa', nombre: 'Ropa', pista: 'talla y color' },
  { id: 'calzado', nombre: 'Calzado', pista: 'talla y color' },
  { id: 'perfumes', nombre: 'Perfumes y cosméticos', pista: 'marca, aroma y contenido' },
  { id: 'otro', nombre: 'Otro', pista: '' },
];

interface Admin { username: string; nombre: string; debeCambiarClave: boolean }
interface Negocio {
  id: string; nombre: string; vende: string; dueno: string; duenoUsuario: string; telefono: string;
  activo: boolean; creadoEn: string; ultimoUso: string | null; usuarios: number | null;
}
interface Usuario { id: string; username: string; nombre: string; rol: string; activo: boolean }
type Detalle = Omit<Negocio, 'usuarios'> & { usuarios: Usuario[]; limiteSandav: number; enSandav: number; limiteFotosIa: number; fotosIaUsadas: number };
interface Acceso { titulo: string; nombre: string; usuario: string; clave: string }
type Vista = { en: 'lista' } | { en: 'nuevo' } | { en: 'actividad' } | { en: 'negocio'; id: string } | { en: 'acceso'; acceso: Acceso };

class SesionVencida extends Error {}

async function pedir<T>(ruta: string, metodo = 'GET', datos?: unknown): Promise<T> {
  const token = localStorage.getItem(TOKEN);
  const res = await fetch(`/api/panel${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: datos === undefined ? undefined : JSON.stringify(datos),
  });
  const cuerpo = await res.json().catch(() => ({}));
  if (res.status === 401) throw new SesionVencida('Vuelve a iniciar sesión.');
  if (!res.ok) throw new Error(cuerpo.error || 'No se pudo completar. Vuelve a intentarlo.');
  return cuerpo as T;
}

const fecha = (v: string) => new Date(v).toLocaleDateString('es', { day: '2-digit', month: '2-digit', year: 'numeric' });
const fechaHora = (v: string) => new Date(v).toLocaleString('es', { dateStyle: 'short', timeStyle: 'short' });
const uso = (v: string | null) => {
  if (!v) return 'Aún no entra';
  const dia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dias = Math.round((dia(new Date()) - dia(new Date(v))) / 86_400_000);
  return dias <= 0 ? 'Hoy' : dias === 1 ? 'Ayer' : `Hace ${dias} días`;
};
const claveAlAzar = () => {
  const letras = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  return Array.from(crypto.getRandomValues(new Uint32Array(12)), (n) => letras[n % letras.length]).join('');
};
const Estado = ({ activo }: { activo: boolean }) => (
  <span className={`font-medium ${activo ? 'text-emerald-700' : 'text-rose-700'}`}>{activo ? 'Activo' : 'Suspendido'}</span>
);
const Volver = ({ onClick }: { onClick: () => void }) => (
  <button type="button" onClick={onClick} className="h-11 inline-flex items-center gap-2 text-zinc-500"><ArrowLeft className="w-5 h-5" />Negocios</button>
);
const Dato = ({ nombre, children }: { nombre: string; children: ReactNode }) => (
  <div className="flex justify-between gap-6 text-[15px]"><dt className="text-zinc-500">{nombre}</dt><dd className="font-medium text-right break-words min-w-0">{children}</dd></div>
);

function Ventana({ titulo, children, onCerrar }: { titulo: string; children: ReactNode; onCerrar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onCerrar(); }} aria-label={titulo}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-3xl p-6 text-zinc-900 backdrop:bg-black/50">
      <h2 className="text-lg font-semibold mb-2">{titulo}</h2>
      {children}
    </dialog>
  );
}

function Lista({ negocios, ir }: { negocios: Negocio[]; ir: (v: Vista) => void }) {
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState<'Todos' | 'Activos' | 'Suspendidos'>('Todos');
  const q = busca.trim().toLowerCase();
  const visibles = negocios.filter((n) => (filtro === 'Todos' || n.activo === (filtro === 'Activos'))
    && `${n.nombre} ${n.dueno} ${n.duenoUsuario} ${n.vende}`.toLowerCase().includes(q));
  const activos = negocios.filter((n) => n.activo).length;
  const suspendidos = negocios.length - activos;
  const columnas = 'md:grid md:grid-cols-[2.2fr_1.6fr_.8fr_1.1fr_100px_20px] md:gap-4 md:items-center';
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div><h1 className="text-2xl font-semibold">Negocios</h1>
          <p className="text-zinc-500">{activos} {activos === 1 ? 'activo' : 'activos'}, {suspendidos} {suspendidos === 1 ? 'suspendido' : 'suspendidos'}</p></div>
        <button type="button" onClick={() => ir({ en: 'nuevo' })} className={`${botonPrincipal} w-full md:w-auto`}><Plus className="w-5 h-5" />Nuevo negocio</button>
      </div>
      <div className="flex flex-wrap gap-3 mb-3">
        <input type="search" aria-label="Buscar negocio o dueño" placeholder="Buscar negocio o dueño" value={busca} onChange={(e) => setBusca(e.target.value)} className={`${campo} flex-1 basis-60`} />
        <div className="flex gap-1">
          {(['Todos', 'Activos', 'Suspendidos'] as const).map((f) => (
            <button key={f} type="button" aria-pressed={filtro === f} onClick={() => setFiltro(f)} className={`h-12 px-4 rounded-full text-[15px] ${filtro === f ? 'bg-zinc-100 font-semibold' : 'text-zinc-500'}`}>{f}</button>
          ))}
        </div>
      </div>
      <div className={`hidden ${columnas} text-sm text-zinc-500 px-2 py-2`}><span>Negocio</span><span>Dueño</span><span>Usuarios</span><span>Último uso</span><span>Estado</span></div>
      {visibles.map((n) => (
        <button key={n.id} type="button" onClick={() => ir({ en: 'negocio', id: n.id })} className={`relative w-full text-left border-t border-zinc-200 py-4 md:px-2 hover:bg-zinc-50 ${columnas}`}>
          <span className="block pr-28 md:pr-0"><span className="block font-semibold">{n.nombre}</span><span className="block text-sm text-zinc-500">{n.vende || 'Sin indicar qué vende'}</span></span>
          <span className="block"><span className="block">{n.dueno || 'Sin registrar'}</span><span className="block text-sm text-zinc-500">Entra con: <strong className="font-semibold text-zinc-900">{n.duenoUsuario}</strong></span></span>
          <span className="hidden md:block">{n.usuarios ?? '—'}</span>
          <span className="block text-sm text-zinc-500">{uso(n.ultimoUso)}</span>
          <span className="absolute right-0 top-4 md:static"><Estado activo={n.activo} /></span>
          <ChevronRight className="hidden md:block w-5 h-5" />
        </button>
      ))}
      {visibles.length === 0 && <p className="py-10 text-zinc-500">No hay negocios con esa búsqueda.</p>}
    </>
  );
}

type Datos = { nombre: string; vende: string; dueno: string; telefono: string };

type CamposProps = { datos: Datos; cambiar: (c: Partial<Datos>) => void };

/** El administrador entra con el nombre del negocio, salvo en el primero, que ya tenía su usuario. */
function CampoNombre({ datos, cambiar, usuario }: CamposProps & { usuario?: string }) {
  const nombre = datos.nombre.trim().replace(/\s+/g, ' ');
  return (
    <label className="block text-sm text-zinc-500">Nombre del negocio
      <input value={datos.nombre} placeholder="Ej: Sandav" autoComplete="off" maxLength={60} onChange={(e) => cambiar({ nombre: e.target.value })} className={`${campo} mt-2`} />
      <span className="block mt-1">{usuario || nombre ? <>Su administrador entra con: <strong className="font-semibold text-zinc-900">{usuario || nombre}</strong></> : 'Con este nombre entra su administrador.'}</span>
    </label>
  );
}

function CamposOpcionales({ datos, cambiar }: CamposProps) {
  const entrada = (clave: keyof Datos, rotulo: string, ejemplo: string) => (
    <label className="block text-sm text-zinc-500">{rotulo}
      <input value={datos[clave]} placeholder={ejemplo} autoComplete="off" onChange={(e) => cambiar({ [clave]: e.target.value })} className={`${campo} mt-2`} />
    </label>
  );
  return (
    <>
      {entrada('vende', 'Qué vende (opcional)', 'Ej: Medias')}
      {entrada('dueno', 'Nombre del dueño (opcional)', 'Ej: Luis Paredes')}
      {entrada('telefono', 'Teléfono (opcional)', 'Ej: 099 555 0102')}
    </>
  );
}

function Nuevo({ ir, fallo }: { ir: (v: Vista) => void; fallo: (e: unknown) => string }) {
  const [datos, setDatos] = useState<Datos>({ nombre: '', vende: '', dueno: '', telefono: '' });
  const [tipo, setTipo] = useState('ropa');
  const [clave, setClave] = useState('');
  const [error, setError] = useState('');
  const [creando, setCreando] = useState(false);
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setCreando(true);
    setError('');
    try {
      const r = await pedir<{ nombre: string; usuario: string }>('/negocios', 'POST', { ...datos, tipo, clave });
      ir({ en: 'acceso', acceso: { titulo: `${r.nombre} ya está creado`, nombre: datos.dueno.trim() || 'su administrador', usuario: r.usuario, clave } });
    } catch (err) { setError(fallo(err)); setCreando(false); }
  };
  const pista = TIPOS.find((t) => t.id === tipo)?.pista;
  return (
    <form onSubmit={enviar} className="max-w-3xl">
      <Volver onClick={() => ir({ en: 'lista' })} />
      <h1 className="text-2xl font-semibold mt-1 mb-5">Nuevo negocio</h1>
      <div className="grid md:grid-cols-2 gap-x-6 gap-y-5">
        <CampoNombre datos={datos} cambiar={(c) => setDatos((d) => ({ ...d, ...c }))} />
        <div className="text-sm text-zinc-500">
          <label className="block">Contraseña
            <input value={clave} onChange={(e) => setClave(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} className={`${campo} mt-2`} /></label>
          <span className="flex items-center justify-between gap-3 mt-1"><span>Al menos 8 caracteres. Al entrar creará la suya.</span>
            <button type="button" onClick={() => setClave(claveAlAzar())} className="underline text-zinc-900 whitespace-nowrap py-1">Generar una</button></span>
        </div>
        <CamposOpcionales datos={datos} cambiar={(c) => setDatos((d) => ({ ...d, ...c }))} />
        <label className="block text-sm text-zinc-500">Tipo de negocio
          <select value={tipo} onChange={(e) => setTipo(e.target.value)} className={`${campo} mt-2`}>{TIPOS.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}</select>
          <span className="block mt-1">{pista ? `Sus productos empiezan con ${pista}. El dueño puede cambiarlo.` : 'El dueño define los datos de sus productos.'}</span></label>
      </div>
      <p role="alert" className="text-rose-700 text-sm min-h-5 my-4">{error}</p>
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={creando} className={botonPrincipal}>{creando && <Loader2 className="w-5 h-5 animate-spin" />}{creando ? 'Creando, tarda unos segundos' : 'Crear negocio'}</button>
        <button type="button" disabled={creando} onClick={() => ir({ en: 'lista' })} className={`${botonLinea} !h-12`}>Cancelar</button>
      </div>
    </form>
  );
}

function DatosDeAcceso({ acceso }: { acceso: Acceso }) {
  const [copiado, setCopiado] = useState('');
  const copiar = () => {
    // Fuera de localhost y sin conexión segura, el navegador no deja copiar.
    const texto = `Usuario para entrar: ${acceso.usuario}\nContraseña temporal: ${acceso.clave}`;
    (navigator.clipboard?.writeText(texto) ?? Promise.reject()).then(() => setCopiado('Datos copiados'), () => setCopiado('No se pudo copiar. Selecciona los datos a mano.'));
  };
  return (
    <div className="border border-zinc-200 rounded-2xl p-5 my-4">
      <dl className="space-y-2"><Dato nombre="Usuario para entrar">{acceso.usuario}</Dato><Dato nombre="Contraseña temporal">{acceso.clave}</Dato></dl>
      <div className="flex flex-wrap items-center gap-3 mt-4"><button type="button" onClick={copiar} className={botonLinea}><Copy className="w-4 h-4" />Copiar datos</button><span role="status" className="text-sm text-zinc-500">{copiado}</span></div>
    </div>
  );
}

function CambiarClave({ negocio, usuario, onCerrar, fallo }: { negocio: Detalle; usuario: Usuario; onCerrar: () => void; fallo: (e: unknown) => string }) {
  const [clave, setClave] = useState('');
  const [error, setError] = useState('');
  const [listo, setListo] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (clave.length < 8) return setError('La contraseña lleva al menos 8 caracteres.');
    setGuardando(true);
    try { await pedir(`/negocios/${negocio.id}/usuarios/${usuario.id}/clave`, 'POST', { clave }); setListo(true); }
    catch (err) { setError(fallo(err)); setGuardando(false); }
  };
  if (listo) return (
    <Ventana titulo="✅ El cambio de contraseña fue realizado con éxito" onCerrar={onCerrar}>
      <p className="text-zinc-500">Entrégale estos datos a {usuario.nombre}. La contraseña no se volverá a mostrar.</p>
      <DatosDeAcceso acceso={{ titulo: '', nombre: usuario.nombre, usuario: usuario.username, clave }} />
      <div className="text-right"><button type="button" onClick={onCerrar} className={botonPrincipal}>Listo</button></div>
    </Ventana>
  );
  return (
    <Ventana titulo={`Cambiar contraseña de ${usuario.nombre}`} onCerrar={onCerrar}>
      <form onSubmit={enviar}>
        <p className="text-zinc-500 mb-4">La actual no se muestra y dejará de servir. Al entrar, {usuario.nombre} tendrá que crear una propia.</p>
        <label className="block text-sm text-zinc-500">Contraseña nueva
          <input value={clave} onChange={(e) => setClave(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} className={`${campo} mt-2`} /></label>
        <p role="alert" className="text-rose-700 text-sm min-h-5 my-1">{error}</p>
        <button type="button" onClick={() => { setClave(claveAlAzar()); setError(''); }} className={botonLinea}>Generar una</button>
        <div className="flex flex-wrap justify-end gap-3 mt-5">
          <button type="button" onClick={onCerrar} className={`${botonLinea} !h-12`}>Cancelar</button>
          <button type="submit" disabled={guardando} className={botonPrincipal}>Cambiar contraseña</button>
        </div>
      </form>
    </Ventana>
  );
}

function Editar({ negocio, onCerrar, onListo, fallo }: { negocio: Detalle; onCerrar: () => void; onListo: () => void; fallo: (e: unknown) => string }) {
  const { nombre, vende, dueno, telefono } = negocio;
  const sigueAlNombre = negocio.duenoUsuario === nombre;
  const [datos, setDatos] = useState<Datos>({ nombre, vende, dueno, telefono });
  const [error, setError] = useState('');
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    try { await pedir(`/negocios/${negocio.id}`, 'PATCH', datos); onListo(); } catch (err) { setError(fallo(err)); }
  };
  return (
    <Ventana titulo="Editar datos" onCerrar={onCerrar}>
      <form onSubmit={enviar} className="space-y-4">
        <CampoNombre datos={datos} cambiar={(c) => setDatos((d) => ({ ...d, ...c }))} usuario={sigueAlNombre ? undefined : negocio.duenoUsuario} />
        <CamposOpcionales datos={datos} cambiar={(c) => setDatos((d) => ({ ...d, ...c }))} />
        {error && <p role="alert" className="text-rose-700 text-sm">{error}</p>}
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" onClick={onCerrar} className={`${botonLinea} !h-12`}>Cancelar</button><button type="submit" className={botonPrincipal}>Guardar</button>
        </div>
      </form>
    </Ventana>
  );
}

function Limite({ titulo, texto, etiqueta, ruta, actual, maximo, onListo, fallo }: {
  titulo: string; texto: string; etiqueta: string; ruta: string; actual: number; maximo: number; onListo: () => Promise<unknown>; fallo: (e: unknown) => string;
}) {
  const [valor, setValor] = useState(String(actual));
  const [aviso, setAviso] = useState({ texto: '', error: false });
  const [guardando, setGuardando] = useState(false);
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    try {
      await pedir(ruta, 'POST', { limite: valor.trim() === '' ? null : Number(valor) });
      await onListo();
      setAviso({ texto: 'Guardado', error: false });
    } catch (err) { setAviso({ texto: fallo(err), error: true }); }
    setGuardando(false);
  };
  return (
    <section className="border border-zinc-200 rounded-2xl p-5"><h2 className="text-lg font-semibold">{titulo}</h2>
      <p className="text-zinc-500 mb-4">{texto}</p>
      <form onSubmit={enviar} className="flex flex-wrap items-end gap-3">
        <label className="block text-sm text-zinc-500">{etiqueta}
          <input type="number" inputMode="numeric" min={0} max={maximo} step={1} value={valor} onChange={(e) => { setValor(e.target.value); setAviso({ texto: '', error: false }); }} className={`${campo} mt-2`} /></label>
        <button type="submit" disabled={guardando || valor === String(actual)} className={botonPrincipal}>Guardar</button>
        <span role={aviso.error ? 'alert' : 'status'} className={`text-sm py-3 ${aviso.error ? 'text-rose-700' : 'text-zinc-500'}`}>{aviso.texto}</span>
      </form>
    </section>
  );
}

function VerNegocio({ id, ir, fallo }: { id: string; ir: (v: Vista) => void; fallo: (e: unknown) => string }) {
  const [n, setN] = useState<Detalle | null>(null);
  const [error, setError] = useState('');
  const [ventana, setVentana] = useState<'estado' | 'editar' | Usuario | null>(null);
  const cargar = useCallback(() => pedir<Detalle>(`/negocios/${id}`).then(setN).catch((e) => setError(fallo(e))), [id, fallo]);
  useEffect(() => { cargar(); }, [cargar]);
  if (!n) return <><Volver onClick={() => ir({ en: 'lista' })} /><p className="py-6 text-zinc-500" role="status">{error || 'Cargando...'}</p></>;
  const cerrar = () => setVentana(null);
  const cambiarEstado = async () => {
    try { await pedir(`/negocios/${id}/estado`, 'POST', { activo: !n.activo }); cerrar(); await cargar(); } catch (e) { cerrar(); setError(fallo(e)); }
  };
  return (
    <>
      <Volver onClick={() => ir({ en: 'lista' })} />
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div><h1 className="text-2xl font-semibold">{n.nombre}</h1><Estado activo={n.activo} />
          <p className="mt-1">Usuario para entrar: <strong className="font-semibold">{n.duenoUsuario}</strong></p></div>
        <button type="button" onClick={() => setVentana('estado')} className={n.activo ? `${botonLinea} !text-rose-700` : botonPrincipal}>{n.activo ? 'Suspender negocio' : 'Activar negocio'}</button>
      </div>
      {error && <p role="alert" className="text-rose-700 text-sm mb-4">{error}</p>}
      <div className="grid md:grid-cols-2 gap-4">
        <section className="border border-zinc-200 rounded-2xl p-5"><h2 className="text-lg font-semibold mb-3">El negocio</h2>
          <dl className="space-y-2"><Dato nombre="Vende">{n.vende || 'Sin indicar'}</Dato><Dato nombre="Creado">{fecha(n.creadoEn)}</Dato><Dato nombre="Último uso">{uso(n.ultimoUso)}</Dato></dl></section>
        <section className="border border-zinc-200 rounded-2xl p-5"><h2 className="text-lg font-semibold mb-3">Su dueño</h2>
          <dl className="space-y-2"><Dato nombre="Nombre">{n.dueno || 'Sin registrar'}</Dato><Dato nombre="Usuario para entrar">{n.duenoUsuario}</Dato><Dato nombre="Teléfono">{n.telefono || 'Sin registrar'}</Dato></dl>
          <button type="button" onClick={() => setVentana('editar')} className={`${botonLinea} mt-4`}>Editar datos</button></section>
      </div>
      <div className="grid md:grid-cols-2 gap-4 my-4">
        <Limite titulo="Productos para Sandav" etiqueta="Cuántos productos puede elegir" ruta={`/negocios/${id}/limite-sandav`} actual={n.limiteSandav} maximo={1000} onListo={cargar} fallo={fallo}
          texto={`Eligió ${n.enSandav} de ${n.limiteSandav}. La versión gratuita permite 3.`} />
        <Limite titulo="Fotos con IA" etiqueta="Cuántas fotos autorizas en total" ruta={`/negocios/${id}/fotos-ia`} actual={n.limiteFotosIa} maximo={100000} onListo={cargar} fallo={fallo}
          texto={`Usó ${n.fotosIaUsadas} de ${n.limiteFotosIa}. Para darle más, sube el número.`} />
      </div>
      <section className="border border-zinc-200 rounded-2xl p-5 my-4"><h2 className="text-lg font-semibold mb-3">Usuarios y contraseñas</h2>
        {n.usuarios.map((u) => (
          <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-3 border-t border-zinc-200">
            <span><span className="block font-semibold">{u.nombre}</span><span className="block text-sm text-zinc-500">Entra con: {u.username}, {ROLES[u.rol] || u.rol}{u.activo ? '' : ', desactivado'}</span></span>
            <button type="button" aria-label={`Cambiar contraseña de ${u.nombre}`} onClick={() => setVentana(u)} className={botonLinea}>Cambiar contraseña</button>
          </div>
        ))}
      </section>
      <p className="text-sm text-zinc-500">Este panel no muestra las ventas, los clientes ni el dinero del negocio. Si cambias una contraseña, el dueño recibe un aviso.</p>
      {ventana === 'estado' && (
        <Ventana titulo={`¿${n.activo ? 'Suspender' : 'Activar'} ${n.nombre}?`} onCerrar={cerrar}>
          <p className="text-zinc-500 mb-5">{n.activo ? 'Su dueño y sus empleados no podrán entrar, y se cerrarán sus sesiones. No se borra nada y puedes activarlo cuando quieras.' : 'Su dueño y sus empleados podrán entrar otra vez, con todos sus datos como estaban.'}</p>
          <div className="flex flex-wrap justify-end gap-3"><button type="button" onClick={cerrar} className={`${botonLinea} !h-12`}>Cancelar</button><button type="button" onClick={cambiarEstado} className={botonPrincipal}>{n.activo ? 'Suspender' : 'Activar'}</button></div>
        </Ventana>
      )}
      {ventana === 'editar' && <Editar negocio={n} onCerrar={cerrar} onListo={() => { cerrar(); cargar(); }} fallo={fallo} />}
      {ventana && typeof ventana === 'object' && <CambiarClave key={ventana.id} negocio={n} usuario={ventana} onCerrar={cerrar} fallo={fallo} />}
    </>
  );
}

function Actividad({ fallo }: { fallo: (e: unknown) => string }) {
  const [filas, setFilas] = useState<{ id: string; quien: string; detalle: string; fecha: string }[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { pedir<any[]>('/actividad').then(setFilas).catch((e) => setError(fallo(e))); }, [fallo]);
  return (
    <>
      <h1 className="text-2xl font-semibold mb-4">Actividad</h1>
      {error && <p role="alert" className="text-rose-700 text-sm">{error}</p>}
      {filas?.map((f) => <div key={f.id} className="flex flex-wrap justify-between gap-x-4 py-3 border-t border-zinc-200"><span>{f.detalle}</span><span className="text-sm text-zinc-500">{f.quien}, {fechaHora(f.fecha)}</span></div>)}
      {filas?.length === 0 && <p className="text-zinc-500">Todavía no hay actividad.</p>}
    </>
  );
}

function MiClave({ onCerrar, fallo }: { onCerrar: () => void; fallo: (e: unknown) => string }) {
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [repetida, setRepetida] = useState('');
  const [error, setError] = useState('');
  const [listo, setListo] = useState(false);
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (nueva.length < 8) return setError('La contraseña lleva al menos 8 caracteres.');
    if (nueva !== repetida) return setError('Las dos contraseñas no son iguales.');
    try {
      localStorage.setItem(TOKEN, (await pedir<{ token: string }>('/clave', 'POST', { actual, nueva })).token);
      setListo(true);
    } catch (err) { setError(fallo(err)); }
  };
  if (listo) return (
    <Ventana titulo="✅ Su cambio de contraseña fue realizado con éxito" onCerrar={onCerrar}>
      <div className="text-right mt-4"><button type="button" onClick={onCerrar} className={botonPrincipal}>Listo</button></div>
    </Ventana>
  );
  const entrada = (rotulo: string, valor: string, cambiar: (v: string) => void, completar: string) => (
    <label className="block text-sm text-zinc-500">{rotulo}
      <input type="password" value={valor} onChange={(e) => cambiar(e.target.value)} autoComplete={completar} className={`${campo} mt-2`} /></label>
  );
  return (
    <Ventana titulo="Cambiar mi contraseña" onCerrar={onCerrar}>
      <form onSubmit={enviar} className="space-y-4">
        {entrada('Contraseña actual', actual, setActual, 'current-password')}
        {entrada('Contraseña nueva', nueva, setNueva, 'new-password')}
        {entrada('Repite la contraseña nueva', repetida, setRepetida, 'new-password')}
        {error && <p role="alert" className="text-rose-700 text-sm">{error}</p>}
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" onClick={onCerrar} className={`${botonLinea} !h-12`}>Cancelar</button><button type="submit" className={botonPrincipal}>Guardar</button>
        </div>
      </form>
    </Ventana>
  );
}

/** Panel de super administrador: crea y administra negocios, sin ver sus datos. */
export default function PanelPage() {
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [cargando, setCargando] = useState(true);
  const [aviso, setAviso] = useState('');
  const [vista, setVista] = useState<Vista>({ en: 'lista' });
  const [negocios, setNegocios] = useState<Negocio[]>([]);
  const [miClave, setMiClave] = useState(false);

  const salir = useCallback((mensaje = '') => { localStorage.removeItem(TOKEN); setAviso(mensaje); setAdmin(null); setNegocios([]); setVista({ en: 'lista' }); }, []);
  const fallo = useCallback((e: unknown) => {
    if (e instanceof SesionVencida) salir(e.message);
    return e instanceof Error ? e.message : 'No se pudo completar.';
  }, [salir]);

  useEffect(() => {
    if (!localStorage.getItem(TOKEN)) return setCargando(false);
    pedir<Admin>('/yo').then(setAdmin).catch(fallo).finally(() => setCargando(false));
  }, [fallo]);

  const listo = !!admin && !admin.debeCambiarClave;
  useEffect(() => {
    if (listo && vista.en === 'lista') pedir<Negocio[]>('/negocios').then((n) => { setNegocios(n); setAviso(''); }).catch((e) => setAviso(fallo(e)));
  }, [listo, vista, fallo]);

  if (cargando) return <div className="flex items-center justify-center h-dvh">Cargando...</div>;
  if (!admin) return <Navigate to="/" replace />;
  if (admin.debeCambiarClave) return (
    <CrearClave onSalir={() => salir()} onGuardar={async (nueva) => {
      try {
        const { token } = await pedir<{ token: string }>('/clave', 'POST', { nueva });
        localStorage.setItem(TOKEN, token);
        setAdmin({ ...admin, debeCambiarClave: false });
        return null;
      } catch (e) { return fallo(e); }
    }} />
  );

  const enNegocios = vista.en !== 'actividad';
  const seccion = (activa: boolean, Icono: typeof Store, nombre: string, a: Vista) => (
    <button type="button" aria-current={activa ? 'page' : undefined} onClick={() => setVista(a)}
      className={`flex-1 md:flex-none md:w-full flex flex-col md:flex-row items-center justify-center md:justify-start gap-1 md:gap-3 h-16 md:h-11 md:px-4 md:rounded-full text-xs md:text-sm border-t-2 md:border-0 ${activa ? 'border-foreground text-zinc-900 font-semibold md:bg-zinc-100' : 'border-transparent text-zinc-500'}`}>
      <Icono className="w-5 h-5" />{nombre}</button>
  );
  return (
    <div className="min-h-dvh bg-white text-zinc-900 md:grid md:grid-cols-[15rem_minmax(0,1fr)] pb-20 md:pb-0">
      <aside className="md:border-r border-zinc-200 md:px-3 md:py-5">
        <div className="flex md:block items-center justify-between px-4 pt-4 md:pt-0 md:pb-5">
          <div><p className="text-xl font-semibold">Alcahuete</p><p className="text-sm text-zinc-500">Super administrador</p></div>
          <div className="md:hidden flex">
            <button type="button" onClick={() => setMiClave(true)} aria-label="Cambiar mi contraseña" className="p-3 text-zinc-500"><KeyRound className="w-5 h-5" /></button>
            <button type="button" onClick={() => salir()} aria-label="Cerrar sesión" className="p-3 text-zinc-500"><LogOut className="w-5 h-5" /></button>
          </div>
        </div>
        <nav aria-label="Menú" className="fixed md:static inset-x-0 bottom-0 z-10 bg-white border-t md:border-0 border-zinc-200 flex md:block md:space-y-1 pb-[env(safe-area-inset-bottom)]">
          {seccion(enNegocios, Store, 'Negocios', { en: 'lista' })}
          {seccion(!enNegocios, Clock, 'Actividad', { en: 'actividad' })}
        </nav>
        <button type="button" onClick={() => setMiClave(true)} className="hidden md:flex items-center gap-3 h-11 px-4 text-sm text-zinc-500 mt-6 whitespace-nowrap"><KeyRound className="w-5 h-5" />Cambiar mi contraseña</button>
        <button type="button" onClick={() => salir()} className="hidden md:flex items-center gap-3 h-11 px-4 text-sm text-zinc-500"><LogOut className="w-5 h-5" />Cerrar sesión</button>
      </aside>
      <main className="p-4 md:px-8 md:py-6 max-w-6xl w-full">
        {vista.en === 'lista' && <>{aviso && <p role="alert" className="text-rose-700 text-sm mb-3">{aviso}</p>}<Lista negocios={negocios} ir={setVista} /></>}
        {vista.en === 'nuevo' && <Nuevo ir={setVista} fallo={fallo} />}
        {vista.en === 'negocio' && <VerNegocio key={vista.id} id={vista.id} ir={setVista} fallo={fallo} />}
        {vista.en === 'actividad' && <Actividad fallo={fallo} />}
        {vista.en === 'acceso' && (
          <div className="max-w-xl">
            <h1 className="text-2xl font-semibold">{vista.acceso.titulo}</h1>
            <p className="text-zinc-500 mt-1">Entrégale estos datos a {vista.acceso.nombre}. La contraseña se muestra solo esta vez y tendrá que cambiarla al entrar.</p>
            <DatosDeAcceso acceso={vista.acceso} />
            <button type="button" onClick={() => setVista({ en: 'lista' })} className={botonPrincipal}>Volver a Negocios</button>
          </div>
        )}
      </main>
      {miClave && <MiClave onCerrar={() => setMiClave(false)} fallo={fallo} />}
    </div>
  );
}
