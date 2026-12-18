import { AnimatePresence, motion } from 'framer-motion'
import { PenLine, Pin, Plus, Search, X, Zap } from 'lucide-react'
import { useMemo, useRef, useState, type FormEvent } from 'react'
import { Carrito } from '../components/Carrito'
import { ProductoForm } from '../components/ProductoForm'
import { Sheet } from '../components/Sheet'
import { useToast } from '../components/Toast'
import { useProductos } from '../hooks/useProductos'
import type { ProductoLocal } from '../lib/db'
import { horaHHMM, money, normalizar, parseMonto, uuid } from '../lib/format'
import { guardarProducto, registrarVenta } from '../lib/repo'
import type { ItemCarrito, MetodoPago } from '../types'

interface Props {
  userId: string
  carrito: ItemCarrito[]
  setCarrito: React.Dispatch<React.SetStateAction<ItemCarrito[]>>
}

function Tile({ p, cantidad, onTap, grande }: { p: ProductoLocal; cantidad: number; onTap: () => void; grande?: boolean }) {
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={onTap}
      className={`tarjeta relative flex flex-col justify-between text-left active:border-efectivo ${
        grande ? 'min-h-24 p-3.5' : 'min-h-20 p-3'
      }`}
    >
      {p.fijado && <Pin className="absolute top-2.5 right-2.5 size-4 fill-amber-400 text-amber-500" />}
      <span className={`line-clamp-2 pr-5 font-bold leading-tight ${grande ? 'text-base' : 'text-[15px]'}`}>{p.nombre}</span>
      <span className="mt-2 text-lg font-black text-efectivo-oscuro tabular-nums">{money(p.precio)}</span>
      <AnimatePresence>
        {cantidad > 0 && (
          <motion.span
            key={cantidad}
            initial={{ scale: 0.4 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            className="absolute -top-2 -left-2 flex size-7 items-center justify-center rounded-full bg-tinta text-sm font-black text-white shadow"
          >
            {cantidad}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  )
}

export function Vender({ userId, carrito, setCarrito }: Props) {
  const productos = useProductos(userId)
  const toast = useToast()
  const [q, setQ] = useState('')
  const [nuevoAbierto, setNuevoAbierto] = useState(false)
  const [libreAbierto, setLibreAbierto] = useState(false)
  const [cobrando, setCobrando] = useState(false)
  const bloqueo = useRef(false)

  const filtrados = useMemo(() => {
    const t = normalizar(q.trim())
    if (!t) return productos
    return productos.filter((p) => normalizar(p.nombre).includes(t) || p.precio.toFixed(2).includes(t))
  }, [productos, q])

  const fijados = filtrados.filter((p) => p.fijado)
  const otros = filtrados.filter((p) => !p.fijado)
  const cantidadDe = (id: string) => carrito.filter((i) => i.producto_id === id).reduce((s, i) => s + i.cantidad, 0)

  const agregar = (p: { id: string | null; nombre: string; precio: number }) => {
    if (navigator.vibrate) navigator.vibrate(12)
    setCarrito((c) => {
      const existente = p.id ? c.find((i) => i.producto_id === p.id && i.precio_unitario === p.precio) : undefined
      if (existente) return c.map((i) => (i === existente ? { ...i, cantidad: i.cantidad + 1 } : i))
      return [...c, { key: uuid(), producto_id: p.id, nombre_item: p.nombre, cantidad: 1, precio_unitario: p.precio }]
    })
  }

  const cobrar = async (metodo: MetodoPago) => {
    if (bloqueo.current || carrito.length === 0) return
    bloqueo.current = true
    setCobrando(true)
    try {
      const v = await registrarVenta(userId, carrito, metodo)
      setCarrito([])
      setQ('')
      if (navigator.vibrate) navigator.vibrate([20, 40, 20])
      toast(`${money(v.total)} en ${metodo} · ${horaHHMM(v.fecha_hora)}`)
    } catch (e) {
      toast('No se pudo guardar la venta', 'error')
      console.error(e)
    } finally {
      bloqueo.current = false
      setCobrando(false)
    }
  }

  return (
    <div className={carrito.length > 0 ? 'pb-56' : 'pb-6'}>
      {/* Buscador */}
      <div className="sticky top-0 z-10 -mx-4 bg-fondo/95 px-4 pt-1 pb-3 backdrop-blur">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-slate-400" />
          <input
            className="campo h-14 pl-12 text-lg"
            placeholder="Buscar producto…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            enterKeyHint="search"
          />
          {q && (
            <button
              aria-label="Limpiar búsqueda"
              onClick={() => setQ('')}
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1.5 text-slate-400 active:bg-slate-100"
            >
              <X className="size-5" />
            </button>
          )}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            onClick={() => setNuevoAbierto(true)}
            className="flex h-12 items-center justify-center gap-2 rounded-2xl border-2 border-slate-200 bg-white text-base font-extrabold active:scale-[0.98]"
          >
            <Plus className="size-5" /> Nuevo
          </button>
          <button
            onClick={() => setLibreAbierto(true)}
            className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-tinta text-base font-extrabold text-white active:scale-[0.98]"
          >
            <Zap className="size-5 fill-resaltador text-resaltador" /> Venta libre
          </button>
        </div>
      </div>

      {productos.length === 0 && (
        <div className="tarjeta mt-2 p-6 text-center">
          <p className="text-lg font-bold">Aún no tienes productos</p>
          <p className="mt-1 text-slate-500">Toca “Nuevo” para crear el primero o usa “Venta libre”.</p>
        </div>
      )}

      {fijados.length > 0 && (
        <section className="mt-1">
          <h2 className="mb-2 flex items-center gap-1.5 text-sm font-black tracking-wide text-slate-500 uppercase">
            <Pin className="size-4 fill-amber-400 text-amber-500" /> Fijados
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            {fijados.map((p) => (
              <Tile key={p.id} p={p} grande cantidad={cantidadDe(p.id)} onTap={() => agregar(p)} />
            ))}
          </div>
        </section>
      )}

      {otros.length > 0 && (
        <section className="mt-5">
          <h2 className="mb-2 text-sm font-black tracking-wide text-slate-500 uppercase">
            {q ? 'Resultados' : 'Todos los productos'}
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            {otros.map((p) => (
              <Tile key={p.id} p={p} cantidad={cantidadDe(p.id)} onTap={() => agregar(p)} />
            ))}
          </div>
        </section>
      )}

      {q && filtrados.length === 0 && (
        <div className="tarjeta mt-2 p-5 text-center">
          <p className="font-bold">No hay “{q}”</p>
          <button
            onClick={() => setNuevoAbierto(true)}
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-efectivo px-4 py-2.5 font-extrabold text-white"
          >
            <Plus className="size-5" /> Crear “{q}”
          </button>
        </div>
      )}

      <Carrito
        items={carrito}
        cobrando={cobrando}
        onCambiar={(key, cambios) => setCarrito((c) => c.map((i) => (i.key === key ? { ...i, ...cambios } : i)))}
        onQuitar={(key) => setCarrito((c) => c.filter((i) => i.key !== key))}
        onVaciar={() => setCarrito([])}
        onCobrar={cobrar}
      />

      <Sheet abierto={nuevoAbierto} onCerrar={() => setNuevoAbierto(false)} titulo="Nuevo producto">
        <ProductoForm
          key={nuevoAbierto ? q : 'cerrado'}
          inicial={{ nombre: filtrados.length === 0 ? q : '' }}
          textoBoton="Guardar y agregar al carrito"
          onGuardar={async (d) => {
            const p = await guardarProducto(userId, d)
            agregar(p)
            setNuevoAbierto(false)
            setQ('')
            toast(`“${p.nombre}” creado`)
          }}
        />
      </Sheet>

      <Sheet abierto={libreAbierto} onCerrar={() => setLibreAbierto(false)} titulo="Venta rápida / libre">
        <VentaLibreForm
          onAgregar={(monto, desc) => {
            agregar({ id: null, nombre: desc || 'Venta libre', precio: monto })
            setLibreAbierto(false)
          }}
        />
      </Sheet>
    </div>
  )
}

function VentaLibreForm({ onAgregar }: { onAgregar: (monto: number, desc: string) => void }) {
  const [monto, setMonto] = useState('')
  const [desc, setDesc] = useState('')
  const valor = parseMonto(monto)

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (valor > 0) onAgregar(valor, desc.trim())
  }

  return (
    <form onSubmit={enviar} className="space-y-3">
      <label className="block">
        <span className="mb-1 block text-sm font-bold text-slate-600">Monto (S/)</span>
        <input
          autoFocus
          inputMode="decimal"
          className="campo h-20 text-center text-4xl font-black"
          placeholder="0.00"
          value={monto}
          onChange={(e) => setMonto(e.target.value)}
        />
      </label>
      <label className="block">
        <span className="mb-1 flex items-center gap-1 text-sm font-bold text-slate-600">
          <PenLine className="size-4" /> Descripción (opcional)
        </span>
        <input
          className="campo"
          placeholder="Ej: Base + Polvo + Esmalte"
          value={desc}
          maxLength={80}
          onChange={(e) => setDesc(e.target.value)}
        />
      </label>
      <button
        type="submit"
        disabled={valor <= 0}
        className="w-full rounded-2xl bg-tinta py-4 text-lg font-extrabold text-white active:scale-[0.98] disabled:opacity-40"
      >
        Agregar al carrito {valor > 0 && `· ${money(valor)}`}
      </button>
    </form>
  )
}
