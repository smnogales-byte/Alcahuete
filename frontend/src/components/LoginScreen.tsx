'use client';

import { useState } from 'react';
import { useRole } from '@/context/RoleContext';
import { Package, Store, Lock, User, ArrowRight, AlertCircle, Loader2, Eye, EyeOff } from 'lucide-react';

export default function LoginScreen() {
  const { login, aviso } = useRole();
  const [negocio, setNegocio] = useState(() => localStorage.getItem('alcahuete_negocio') || '');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(aviso);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const fallo = await login(negocio.trim(), username.trim(), password);
    if (fallo) {
      setError(fallo);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-white flex items-center justify-center p-4 relative overflow-hidden">

      <div className="p-2 sm:p-10 border-white/60 rounded-3xl w-full max-w-md relative z-10">
        <div className="flex flex-col items-center mb-7">
          <div className="w-16 h-16 premium-gradient rounded-full flex items-center justify-center mb-4 shadow-lg shadow-primary/30">
            <Package className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-semibold text-zinc-900 tracking-tight">Alcahuete</h1>
          <p className="text-zinc-500 text-sm mt-2">Acceso al Sistema V13</p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-600 p-4 rounded-xl text-sm font-bold flex items-center gap-3 mb-6 animate-in shake">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm text-zinc-500">Código del negocio</label>
            <div className="relative">
              <Store className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
              <input
                type="text"
                aria-label="Código del negocio"
                autoComplete="organization"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={negocio}
                onChange={(e) => setNegocio(e.target.value)}
                className="w-full bg-zinc-100 border border-transparent rounded-full py-3.5 pl-12 pr-4 text-zinc-900 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all placeholder:text-zinc-400"
                placeholder="El que te dio tu administrador"
                disabled={loading}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm text-zinc-500">Usuario</label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
              <input
                type="text"
                aria-label="Usuario"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-zinc-100 border border-transparent rounded-full py-3.5 pl-12 pr-4 text-zinc-900 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all placeholder:text-zinc-400"
                placeholder="Tu usuario"
                disabled={loading}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm text-zinc-500">Contraseña</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
              <input
                type={showPassword ? "text" : "password"}
                aria-label="Contraseña"
                autoComplete="current-password"
                autoCapitalize="none"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-zinc-100 border border-transparent rounded-full py-3.5 pl-12 pr-14 text-zinc-900 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all placeholder:text-zinc-400"
                placeholder="••••••••"
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                className="absolute right-1 top-1/2 -translate-y-1/2 p-3 text-zinc-400 hover:text-zinc-600 transition-colors"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-foreground text-white font-semibold text-base py-3.5 rounded-full flex items-center justify-center gap-2 hover:opacity-90 hover:shadow-lg hover:shadow-primary/30 transition-all active:scale-[0.98] group disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Iniciando sesión...
              </>
            ) : (
              <>
                Iniciar Sesión
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </button>

          <p className="text-center text-xs text-zinc-400 font-semibold">
            Contacte al administrador para obtener acceso
          </p>
          <a href="/panel" className="block text-center text-sm text-zinc-500 py-2">Entrar como super administrador</a>
        </form>
      </div>
    </div>
  );
}
