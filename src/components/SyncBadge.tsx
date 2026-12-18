import { CloudOff, CloudUpload, Loader2, Wifi } from 'lucide-react'

interface Props {
  online: boolean
  pendientes: number
  sincronizando: boolean
  ultimoError: string | null
  onReintentar: () => void
}

/** Indicador discreto: Online / Offline / Pendientes por sincronizar. */
export function SyncBadge({ online, pendientes, sincronizando, ultimoError, onReintentar }: Props) {
  let cls = 'bg-emerald-50 text-emerald-700 border-emerald-200'
  let icon = <Wifi className="size-3.5" />
  let txt = 'En línea'

  if (!online) {
    cls = 'bg-slate-100 text-slate-600 border-slate-200'
    icon = <CloudOff className="size-3.5" />
    txt = pendientes > 0 ? `Sin conexión · ${pendientes} por subir` : 'Sin conexión'
  } else if (sincronizando) {
    cls = 'bg-sky-50 text-sky-700 border-sky-200'
    icon = <Loader2 className="size-3.5 animate-spin" />
    txt = 'Sincronizando…'
  } else if (pendientes > 0) {
    cls = 'bg-amber-50 text-amber-800 border-amber-200'
    icon = <CloudUpload className="size-3.5" />
    txt = `${pendientes} por sincronizar`
  }

  return (
    <button
      onClick={onReintentar}
      title={ultimoError ?? 'Toca para sincronizar'}
      className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${cls}`}
    >
      {icon}
      {txt}
    </button>
  )
}
