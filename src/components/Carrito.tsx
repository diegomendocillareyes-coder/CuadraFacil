import { AnimatePresence, motion } from 'framer-motion'
import { Banknote, ChevronUp, Minus, Plus, Smartphone, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { money, parseMonto, round2 } from '../lib/format'
import type { ItemCarrito, MetodoPago } from '../types'

interface Props {
  items: ItemCarrito[]
  onCambiar: (key: string, cambios: Partial<ItemCarrito>) => void
  onQuitar: (key: string) => void
  onVaciar: () => void
  onCobrar: (m: MetodoPago) => void
  cobrando: boolean
}

function Fila({ item, onCambiar, onQuitar }: { item: ItemCarrito } & Pick<Props, 'onCambiar' | 'onQuitar'>) {
  const [precioTxt, setPrecioTxt] = useState(item.precio_unitario.toFixed(2))
  useEffect(() => setPrecioTxt(item.precio_unitario.toFixed(2)), [item.precio_unitario])

  const confirmarPrecio = () => {
    const n = parseMonto(precioTxt)
    onCambiar(item.key, { precio_unitario: n })
    setPrecioTxt(n.toFixed(2))
  }

  return (
    <motion.li
      layout
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className="border-b border-slate-100 py-2.5 last:border-0"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 flex-1 truncate text-base font-bold">{item.nombre_item}</p>
        <p className="text-base font-extrabold tabular-nums">{money(item.cantidad * item.precio_unitario)}</p>
      </div>
      <div className="mt-1.5 flex items-center gap-2">
        <div className="flex items-center rounded-xl border-2 border-slate-200">
          <button
            aria-label="Restar"
            onClick={() => (item.cantidad <= 1 ? onQuitar(item.key) : onCambiar(item.key, { cantidad: item.cantidad - 1 }))}
            className="flex size-10 items-center justify-center active:bg-slate-100"
          >
            {item.cantidad <= 1 ? <Trash2 className="size-5 text-red-500" /> : <Minus className="size-5" />}
          </button>
          <span className="w-8 text-center text-lg font-extrabold tabular-nums">{item.cantidad}</span>
          <button
            aria-label="Sumar"
            onClick={() => onCambiar(item.key, { cantidad: item.cantidad + 1 })}
            className="flex size-10 items-center justify-center active:bg-slate-100"
          >
            <Plus className="size-5" />
          </button>
        </div>
        <span className="text-sm font-bold text-slate-400">×</span>
        <label className="flex flex-1 items-center rounded-xl border-2 border-slate-200 px-3 focus-within:border-efectivo">
          <span className="text-sm font-bold text-slate-500">S/</span>
          <input
            aria-label="Precio unitario"
            inputMode="decimal"
            value={precioTxt}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setPrecioTxt(e.target.value)}
            onBlur={confirmarPrecio}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            className="h-10 w-full min-w-0 bg-transparent pl-1.5 text-lg font-extrabold tabular-nums outline-none"
          />
        </label>
      </div>
    </motion.li>
  )
}

/** Carrito flotante compacto con cierre en 1 toque. */
export function Carrito({ items, onCambiar, onQuitar, onVaciar, onCobrar, cobrando }: Props) {
  const [abierto, setAbierto] = useState(false)
  const total = round2(items.reduce((s, i) => s + i.cantidad * i.precio_unitario, 0))
  const unidades = items.reduce((s, i) => s + i.cantidad, 0)

  useEffect(() => {
    if (items.length === 0) setAbierto(false)
  }, [items.length])

  return (
    <AnimatePresence>
      {items.length > 0 && (
        <motion.div
          initial={{ y: 140, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 140, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
          className="fixed inset-x-0 z-20 mx-auto max-w-lg px-3"
          style={{ bottom: 'calc(4.25rem + env(safe-area-inset-bottom))' }}
        >
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_-8px_30px_rgba(15,23,42,0.15)]">
            <button
              onClick={() => setAbierto((v) => !v)}
              className="flex w-full items-center justify-between px-4 pt-3 pb-2"
              aria-expanded={abierto}
            >
              <span className="flex items-center gap-2 text-sm font-bold text-slate-500">
                <span className="flex size-7 items-center justify-center rounded-full bg-tinta text-xs font-black text-white">
                  {unidades}
                </span>
                {abierto ? 'Ocultar detalle' : 'Ver / editar'}
                <ChevronUp className={`size-4 transition ${abierto ? 'rotate-180' : ''}`} />
              </span>
              <span className="text-2xl font-black tabular-nums">{money(total)}</span>
            </button>

            <AnimatePresence initial={false}>
              {abierto && (
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: 'auto' }}
                  exit={{ height: 0 }}
                  className="overflow-hidden"
                >
                  <ul className="max-h-[38dvh] overflow-y-auto px-4">
                    <AnimatePresence initial={false}>
                      {items.map((it) => (
                        <Fila key={it.key} item={it} onCambiar={onCambiar} onQuitar={onQuitar} />
                      ))}
                    </AnimatePresence>
                  </ul>
                  <div className="px-4 pb-1 text-right">
                    <button onClick={onVaciar} className="py-1 text-sm font-bold text-red-500">
                      Vaciar carrito
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="grid grid-cols-2 gap-2 p-2 pt-1">
              <button
                disabled={cobrando}
                onClick={() => onCobrar('EFECTIVO')}
                className="flex h-16 items-center justify-center gap-2 rounded-2xl bg-efectivo text-xl font-black tracking-wide text-white shadow-md shadow-emerald-500/30 transition active:scale-[0.97] disabled:opacity-60"
              >
                <Banknote className="size-7" /> EFECTIVO
              </button>
              <button
                disabled={cobrando}
                onClick={() => onCobrar('YAPE')}
                className="flex h-16 items-center justify-center gap-2 rounded-2xl bg-yape text-xl font-black tracking-wide text-white shadow-md shadow-violet-500/30 transition active:scale-[0.97] disabled:opacity-60"
              >
                <Smartphone className="size-7" /> YAPE
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
