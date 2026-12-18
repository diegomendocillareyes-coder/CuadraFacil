import { useState, type FormEvent } from 'react'
import { parseMonto } from '../lib/format'
import { Switch } from './Switch'

export interface DatosProducto {
  nombre: string
  precio: number
  fijado: boolean
}

interface Props {
  inicial?: Partial<DatosProducto>
  textoBoton: string
  onGuardar: (d: DatosProducto) => void | Promise<void>
  extra?: React.ReactNode
}

export function ProductoForm({ inicial, textoBoton, onGuardar, extra }: Props) {
  const [nombre, setNombre] = useState(inicial?.nombre ?? '')
  const [precio, setPrecio] = useState(inicial?.precio != null ? String(inicial.precio) : '')
  const [fijado, setFijado] = useState(inicial?.fijado ?? false)
  const [guardando, setGuardando] = useState(false)

  const valido = nombre.trim().length > 0 && precio.trim() !== '' && parseMonto(precio) >= 0

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    if (!valido || guardando) return
    setGuardando(true)
    try {
      await onGuardar({ nombre: nombre.trim(), precio: parseMonto(precio), fijado })
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-3">
      <label className="block">
        <span className="mb-1 block text-sm font-bold text-slate-600">Nombre</span>
        <input
          autoFocus
          className="campo"
          placeholder="Ej: Labial mate rojo"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          maxLength={80}
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-bold text-slate-600">Precio (S/)</span>
        <input
          className="campo text-2xl font-extrabold"
          inputMode="decimal"
          placeholder="0.00"
          value={precio}
          onChange={(e) => setPrecio(e.target.value)}
        />
      </label>
      <Switch checked={fijado} onChange={setFijado} label="📌 Fijar arriba" />
      <button
        type="submit"
        disabled={!valido || guardando}
        className="w-full rounded-2xl bg-tinta py-4 text-lg font-extrabold text-white transition active:scale-[0.98] disabled:opacity-40"
      >
        {textoBoton}
      </button>
      {extra}
    </form>
  )
}
