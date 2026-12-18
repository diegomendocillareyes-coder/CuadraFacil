import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, AlertTriangle } from 'lucide-react'
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'

type Tipo = 'ok' | 'error'
interface ToastMsg {
  id: number
  texto: string
  tipo: Tipo
}

const Ctx = createContext<(texto: string, tipo?: Tipo) => void>(() => {})

export function useToast() {
  return useContext(Ctx)
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<ToastMsg | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const mostrar = useCallback((texto: string, tipo: Tipo = 'ok') => {
    window.clearTimeout(timer.current)
    setMsg({ id: Date.now(), texto, tipo })
    timer.current = window.setTimeout(() => setMsg(null), 2400)
  }, [])

  return (
    <Ctx.Provider value={mostrar}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex justify-center px-4 pt-safe">
        <AnimatePresence>
          {msg && (
            <motion.div
              key={msg.id}
              initial={{ y: -30, opacity: 0, scale: 0.95 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -20, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 32 }}
              className={`flex items-center gap-2 rounded-2xl px-4 py-3 text-base font-bold text-white shadow-lg ${
                msg.tipo === 'ok' ? 'bg-tinta' : 'bg-red-600'
              }`}
            >
              {msg.tipo === 'ok' ? <CheckCircle2 className="size-5 text-efectivo" /> : <AlertTriangle className="size-5" />}
              {msg.texto}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  )
}
