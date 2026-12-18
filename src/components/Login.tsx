import { Loader2, LogIn, NotebookPen } from 'lucide-react'
import { motion } from 'framer-motion'
import { useState, type FormEvent } from 'react'
import { supabase, supabaseConfigurado } from '../lib/supabase'

function traducir(msg: string): string {
  if (/invalid login credentials/i.test(msg)) return 'Correo o contraseña incorrectos.'
  if (/email not confirmed/i.test(msg)) return 'Confirma tu correo antes de entrar.'
  if (/fetch|network/i.test(msg)) return 'Sin conexión. Necesitas internet para iniciar sesión la primera vez.'
  return msg
}

export function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)

  const entrar = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setCargando(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) setError(traducir(error.message))
    setCargando(false)
  }

  return (
    <div className="flex min-h-full items-center justify-center px-6 py-10">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm"
      >
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex size-20 items-center justify-center rounded-3xl bg-efectivo text-white shadow-lg shadow-emerald-500/30">
            <NotebookPen className="size-10" strokeWidth={2.4} />
          </div>
          <h1 className="text-4xl font-black tracking-tight">CuadraFácil</h1>
          <p className="mt-2 text-base font-medium text-slate-500">Tu cuaderno de ventas, en 2 toques.</p>
        </div>

        <form onSubmit={entrar} className="tarjeta space-y-4 p-5">
          <label className="block">
            <span className="mb-1 block text-sm font-bold text-slate-600">Correo</span>
            <input
              type="email"
              autoComplete="email"
              required
              className="campo"
              placeholder="tucorreo@ejemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-bold text-slate-600">Contraseña</span>
            <input
              type="password"
              autoComplete="current-password"
              required
              className="campo"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {!supabaseConfigurado && (
            <p className="rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-800">
              Falta configurar VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env.local
            </p>
          )}
          {error && <p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
          <button
            type="submit"
            disabled={cargando}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-efectivo py-4 text-lg font-extrabold text-white shadow-md shadow-emerald-500/25 transition active:scale-[0.98] disabled:opacity-60"
          >
            {cargando ? <Loader2 className="size-6 animate-spin" /> : <LogIn className="size-6" />}
            Entrar
          </button>
        </form>
      </motion.div>
    </div>
  )
}
