import { AnimatePresence, motion } from 'framer-motion'
import { Loader2, LogOut } from 'lucide-react'
import { useState } from 'react'
import { BottomNav, type Tab } from './components/BottomNav'
import { Login } from './components/Login'
import { SyncBadge } from './components/SyncBadge'
import { ToastProvider } from './components/Toast'
import { cerrarSesion, useAuth, type Usuario } from './hooks/useAuth'
import { useSync } from './hooks/useSync'
import { Productos } from './pages/Productos'
import { Reportes } from './pages/Reportes'
import { Vender } from './pages/Vender'
import type { ItemCarrito } from './types'

const TITULOS: Record<Tab, string> = { vender: 'Vender', productos: 'Productos', reportes: 'Reportes' }

function Shell({ usuario }: { usuario: Usuario }) {
  const [tab, setTab] = useState<Tab>('vender')
  const [carrito, setCarrito] = useState<ItemCarrito[]>([])
  const sync = useSync(usuario.id)

  const salir = async () => {
    if (sync.pendientes > 0 && !window.confirm(`Tienes ${sync.pendientes} cambios sin subir. Se subirán cuando vuelvas a entrar. ¿Cerrar sesión?`)) return
    await cerrarSesion()
  }

  return (
    <div className="mx-auto min-h-full max-w-lg px-4 pt-safe">
      <header className="flex items-center justify-between gap-2 pt-3 pb-2">
        <div className="min-w-0">
          <p className="text-[11px] font-black tracking-[0.18em] text-efectivo uppercase">CuadraFácil</p>
          <h1 className="text-2xl leading-tight font-black">{TITULOS[tab]}</h1>
        </div>
        <div className="flex items-center gap-1">
          <SyncBadge
            online={sync.online}
            pendientes={sync.pendientes}
            sincronizando={sync.sincronizando}
            ultimoError={sync.ultimoError}
            onReintentar={() => void sync.reintentar()}
          />
          <button onClick={salir} aria-label="Cerrar sesión" title={usuario.email} className="rounded-full p-2 text-slate-400 active:bg-slate-100">
            <LogOut className="size-5" />
          </button>
        </div>
      </header>

      <main className="pb-20">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
          >
            {tab === 'vender' && <Vender userId={usuario.id} carrito={carrito} setCarrito={setCarrito} />}
            {tab === 'productos' && <Productos userId={usuario.id} />}
            {tab === 'reportes' && <Reportes userId={usuario.id} online={sync.online} />}
          </motion.div>
        </AnimatePresence>
      </main>

      <BottomNav tab={tab} onChange={setTab} />
    </div>
  )
}

export default function App() {
  const { usuario, cargando } = useAuth()
  return (
    <ToastProvider>
      {cargando ? (
        <div className="flex h-full items-center justify-center">
          <Loader2 className="size-8 animate-spin text-efectivo" />
        </div>
      ) : usuario ? (
        <Shell key={usuario.id} usuario={usuario} />
      ) : (
        <Login />
      )}
    </ToastProvider>
  )
}
