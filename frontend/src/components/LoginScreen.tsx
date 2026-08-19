'use client';

import { useState } from 'react';
import { useRole } from '@/context/RoleContext';
import { Package, Lock, User, ArrowRight, AlertCircle } from 'lucide-react';

export default function LoginScreen() {
  const { login } = useRole();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const success = login(username, password);
    if (!success) {
      setError('Usuario o contraseña incorrectos');
    }
  };

  return (
    <div className="min-h-screen login-background flex items-center justify-center p-4 relative overflow-hidden">
      {/* Elementos decorativos suaves */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 blur-[120px] rounded-full" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-400/10 blur-[120px] rounded-full" />

      <div className="bg-white/90 backdrop-blur-3xl border border-white/60 p-10 rounded-3xl w-full max-w-md relative z-10 shadow-2xl shadow-zinc-900/10">
        <div className="flex flex-col items-center mb-10">
          <div className="w-20 h-20 premium-gradient rounded-full flex items-center justify-center mb-6 shadow-lg shadow-primary/30">
            <Package className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-black text-zinc-900 tracking-tight">Alcahuete</h1>
          <p className="text-zinc-400 font-bold tracking-widest text-xs uppercase mt-2">Acceso al Sistema V11</p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-600 p-4 rounded-xl text-sm font-bold flex items-center gap-3 mb-6 animate-in shake">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-black text-zinc-500 uppercase tracking-widest">Usuario</label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-4 pl-12 pr-4 text-zinc-900 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all font-bold placeholder:text-zinc-400"
                placeholder="Ej: bodega"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black text-zinc-500 uppercase tracking-widest">Contraseña</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-4 pl-12 pr-4 text-zinc-900 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all font-bold placeholder:text-zinc-400"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full premium-gradient text-white font-black text-lg py-4 rounded-xl flex items-center justify-center gap-2 hover:opacity-90 hover:shadow-lg hover:shadow-primary/30 transition-all active:scale-[0.98] group"
          >
            Iniciar Sesión
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>

          <p className="text-center text-xs text-zinc-400 font-semibold">
            Roles: <span className="text-zinc-500">admin</span> · <span className="text-zinc-500">bodega</span> ·{' '}
            <span className="text-zinc-500">ventas</span> · <span className="text-zinc-500">conta</span>
          </p>
        </form>
      </div>
    </div>
  );
}
