import { AnimatePresence, motion } from 'framer-motion'
import { CloudUpload, Pencil, Pin, PinOff, Plus, Search, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ProductoForm } from '../components/ProductoForm'
import { Sheet } from '../components/Sheet'
import { useToast } from '../components/Toast'
import { useProductos } from '../hooks/useProductos'
import type { ProductoLocal } from '../lib/db'
import { money, normalizar } from '../lib/format'
import { eliminarProducto, guardarProducto } from '../lib/repo'

export function Productos({ userId }: { userId: string }) {
  const productos = useProductos(userId)
  const toast = useToast()
  const [q, setQ] = useState('')
  const [editando, setEditando] = useState<ProductoLocal | 'nuevo' | null>(null)
  const [confirmarBorrar, setConfirmarBorrar] = useState(false)

  const lista = useMemo(() => {
    const t = normalizar(q.trim())
    return t ? productos.filter((p) => normalizar(p.nombre).includes(t)) : productos
  }, [productos, q])

  const togglePin = (p: ProductoLocal) =>
    guardarProducto(userId, { id: p.id, nombre: p.nombre, precio: p.precio, fijado: !p.fijado })

  const cerrar = () => {
    setEditando(null)
    setConfirmarBorrar(false)
  }

  return (
    <div className="pb-6">
      <div className="sticky top-0 z-10 -mx-4 bg-fondo/95 px-4 pt-1 pb-3 backdrop-blur">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-slate-400" />
            <input
              className="campo h-14 pl-12 text-lg"
              placeholder="Buscar en el catálogo…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <button
            onClick={() => setEditando('nuevo')}
            aria-label="Nuevo producto"
            className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-efectivo text-white shadow-md shadow-emerald-500/30 active:scale-95"
          >
            <Plus className="size-7" strokeWidth={3} />
          </button>
        </div>
        <p className="mt-2 text-sm font-semibold text-slate-500">
          {productos.length} producto{productos.length === 1 ? '' : 's'} · sin control de stock
        </p>
      </div>

      <ul className="space-y-2">
        <AnimatePresence initial={false}>
          {lista.map((p) => (
            <motion.li
              key={p.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -40 }}
              className="tarjeta flex items-center gap-2 p-2 pl-4"
            >
              <button className="min-w-0 flex-1 py-1.5 text-left" onClick={() => setEditando(p)}>
                <p className="flex items-center gap-1.5 truncate text-base font-bold">
                  {p.fijado && <Pin className="size-4 shrink-0 fill-amber-400 text-amber-500" />}
                  <span className="truncate">{p.nombre}</span>
                  {p.pendiente === 1 && <CloudUpload className="size-4 shrink-0 text-amber-500" aria-label="Pendiente de subir" />}
                </p>
                <p className="text-lg font-black text-efectivo-oscuro tabular-nums">{money(p.precio)}</p>
              </button>
              <button
                onClick={() => togglePin(p)}
                aria-label={p.fijado ? 'Desfijar' : 'Fijar arriba'}
                className={`flex size-12 items-center justify-center rounded-xl ${p.fijado ? 'bg-amber-50 text-amber-600' : 'text-slate-400'} active:bg-slate-100`}
              >
                {p.fijado ? <PinOff className="size-5" /> : <Pin className="size-5" />}
              </button>
              <button
                onClick={() => setEditando(p)}
                aria-label="Editar"
                className="flex size-12 items-center justify-center rounded-xl text-slate-500 active:bg-slate-100"
              >
                <Pencil className="size-5" />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>

      {lista.length === 0 && (
        <div className="tarjeta p-6 text-center text-slate-500">
          {q ? `No hay productos con “${q}”.` : 'Tu catálogo está vacío. Toca + para agregar.'}
        </div>
      )}

      <Sheet
        abierto={editando !== null}
        onCerrar={cerrar}
        titulo={editando === 'nuevo' ? 'Nuevo producto' : 'Editar producto'}
      >
        {editando !== null && (
          <ProductoForm
            key={editando === 'nuevo' ? 'nuevo' : editando.id}
            inicial={editando === 'nuevo' ? { nombre: q } : editando}
            textoBoton={editando === 'nuevo' ? 'Crear producto' : 'Guardar cambios'}
            onGuardar={async (d) => {
              await guardarProducto(userId, { ...d, id: editando === 'nuevo' ? undefined : editando.id })
              toast(editando === 'nuevo' ? 'Producto creado' : 'Cambios guardados')
              cerrar()
            }}
            extra={
              editando !== 'nuevo' && (
                <button
                  type="button"
                  onClick={async () => {
                    if (!confirmarBorrar) return setConfirmarBorrar(true)
                    await eliminarProducto(userId, editando.id)
                    toast('Producto eliminado')
                    cerrar()
                  }}
                  className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-base font-extrabold transition ${
                    confirmarBorrar ? 'bg-red-600 text-white' : 'bg-red-50 text-red-600'
                  }`}
                >
                  <Trash2 className="size-5" />
                  {confirmarBorrar ? 'Toca otra vez para eliminar' : 'Eliminar producto'}
                </button>
              )
            }
          />
        )}
      </Sheet>
    </div>
  )
}
