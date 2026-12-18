import { motion } from 'framer-motion'
import { FileBarChart2, Package, ShoppingBag, type LucideIcon } from 'lucide-react'

export type Tab = 'vender' | 'productos' | 'reportes'

const TABS: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: 'vender', label: 'Vender', icon: ShoppingBag },
  { id: 'productos', label: 'Productos', icon: Package },
  { id: 'reportes', label: 'Reportes', icon: FileBarChart2 },
]

export function BottomNav({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur pb-safe">
      <div className="mx-auto grid max-w-lg grid-cols-3">
        {TABS.map(({ id, label, icon: Icon }) => {
          const activo = tab === id
          return (
            <button
              key={id}
              onClick={() => onChange(id)}
              className={`relative flex h-16 flex-col items-center justify-center gap-0.5 text-xs font-bold transition ${
                activo ? 'text-tinta' : 'text-slate-400'
              }`}
              aria-current={activo ? 'page' : undefined}
            >
              {activo && (
                <motion.span
                  layoutId="tab-activo"
                  className="absolute top-0 h-1 w-12 rounded-b-full bg-efectivo"
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                />
              )}
              <Icon className="size-6" strokeWidth={activo ? 2.6 : 2} />
              {label}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
