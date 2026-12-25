'use client';

import { useState } from 'react';

export const campo = 'w-full bg-zinc-100 border border-transparent rounded-full h-12 px-5 text-base text-zinc-900 focus:outline-none focus:border-zinc-900 focus:bg-white placeholder:text-zinc-400';
export const botonPrincipal = 'h-12 px-6 rounded-full bg-foreground text-white font-semibold disabled:opacity-50 inline-flex items-center justify-center gap-2';
export const botonLinea = 'h-11 px-5 rounded-full border border-zinc-300 text-zinc-900 font-medium disabled:opacity-50 inline-flex items-center justify-center gap-2 whitespace-nowrap';

/** Primera entrada con una clave temporal: la persona crea la suya antes de seguir. */
export default function CrearClave({ onGuardar, onSalir }: { onGuardar: (clave: string) => Promise<string | null>; onSalir: () => void }) {
  const [clave, setClave] = useState('');
  const [repetida, setRepetida] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (clave.length < 8) return setError('La contraseña lleva al menos 8 caracteres.');
    if (clave !== repetida) return setError('Las dos contraseñas no son iguales.');
    setGuardando(true);
    setError((await onGuardar(clave)) || '');
    setGuardando(false);
  };

  return (
    <div className="min-h-dvh bg-white flex items-center justify-center p-6">
      <form onSubmit={enviar} className="w-full max-w-sm space-y-5">
        <div className="text-center">
          <h1 className="text-2xl font-semibold text-zinc-900">Crea tu contraseña</h1>
          <p className="text-zinc-500 mt-2">La que usaste es temporal. Escribe una que solo tú conozcas.</p>
        </div>
        {error && <p role="alert" className="text-rose-700 text-sm">{error}</p>}
        <label className="block text-sm text-zinc-500">Contraseña nueva
          <input type="password" autoComplete="new-password" autoFocus value={clave} onChange={(e) => setClave(e.target.value)} className={`${campo} mt-2`} />
        </label>
        <label className="block text-sm text-zinc-500">Repite la contraseña
          <input type="password" autoComplete="new-password" value={repetida} onChange={(e) => setRepetida(e.target.value)} className={`${campo} mt-2`} />
        </label>
        <button type="submit" disabled={guardando} className={`${botonPrincipal} w-full`}>Guardar y entrar</button>
        <button type="button" onClick={onSalir} className="w-full h-11 text-sm text-zinc-500">Salir</button>
      </form>
    </div>
  );
}
