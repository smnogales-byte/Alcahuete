'use client';

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2 } from 'lucide-react';
import { useRole } from '@/context/RoleContext';

interface ChangePasswordModalProps {
  username: string;
  onClose: () => void;
  onSuccess: () => void;
}

const inputClass =
  'w-full p-3 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl font-bold dark:text-white';
const labelClass = 'text-xs font-black uppercase tracking-widest text-zinc-500 block mb-2';

export default function ChangePasswordModal({ username, onClose, onSuccess }: ChangePasswordModalProps) {
  const { renovarSesion } = useRole();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirmNext, setConfirmNext] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!current || !next || !confirmNext) {
      setError('Todos los campos son requeridos');
      return;
    }
    if (next !== confirmNext) {
      setError('La nueva contraseña y su confirmación no coinciden');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('sandav_token')}`,
        },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      if (res.ok) {
        renovarSesion((await res.json()).token);
        onSuccess();
      } else {
        const err = await res.json().catch(() => ({}));
        setError(err.error || 'No se pudo cambiar la contraseña');
      }
    } catch {
      setError('Error de conexión con el servidor');
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="change-password-title"
        className="w-full max-w-md bg-white dark:bg-zinc-900 max-h-full overflow-y-auto p-6 sm:p-8 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-2xl space-y-5"
      >
        <h5 id="change-password-title" className="text-lg font-black dark:text-white">Cambiar mi contraseña</h5>
        {error && (
          <div role="alert" className="bg-rose-50 border border-rose-200 text-rose-600 p-4 rounded-xl text-sm font-bold">
            {error}
          </div>
        )}
        {/* Ayuda al gestor de contraseñas del navegador a saber de quién es */}
        <input type="text" name="username" autoComplete="username" value={username} readOnly hidden />
        <div>
          <label htmlFor="cp-current" className={labelClass}>Contraseña actual</label>
          <input id="cp-current" type="password" autoComplete="current-password" autoFocus value={current} onChange={(e) => setCurrent(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label htmlFor="cp-new" className={labelClass}>Nueva contraseña</label>
          <input id="cp-new" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label htmlFor="cp-confirm" className={labelClass}>Repite la nueva contraseña</label>
          <input id="cp-confirm" type="password" autoComplete="new-password" value={confirmNext} onChange={(e) => setConfirmNext(e.target.value)} className={inputClass} />
        </div>
        <div className="flex gap-3 pt-1">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 bg-primary text-white font-black rounded-xl text-xs uppercase tracking-widest hover:opacity-90 transition-all disabled:opacity-50 flex items-center gap-2"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Guardar
          </button>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-6 py-3 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 font-black rounded-xl text-xs uppercase tracking-widest hover:bg-zinc-200 transition-all"
          >
            Cancelar
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
}
