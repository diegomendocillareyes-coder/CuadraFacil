import { motion } from 'framer-motion'
import { toBlob } from 'html-to-image'
import {
  Banknote,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Copy,
  CloudUpload,
  Download,
  ImageDown,
  Loader2,
  Search,
  Share2,
  Smartphone,
  Sigma,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ReporteHoja } from '../components/ReporteHoja'
import { Sheet } from '../components/Sheet'
import { useToast } from '../components/Toast'
import { useLiveQuery } from '../hooks/useLiveQuery'
import { db } from '../lib/db'
import { fechaLarga, horaHHMM, hoyISO, money, normalizar } from '../lib/format'
import { ventasDelDia } from '../lib/repo'
import { copiarTexto, describirItems, resumir, textoReporte } from '../lib/reporte'
import type { VentaConDetalle } from '../types'

const esWebKitIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

function moverDia(fecha: string, delta: number): string {
  const [y, m, d] = fecha.split('-').map(Number)
  return hoyISO(new Date(y, m - 1, d + delta))
}

export function Reportes({ userId, online }: { userId: string; online: boolean }) {
  const toast = useToast()
  const [fecha, setFecha] = useState(hoyISO())
  const [q, setQ] = useState('')
  const [ventas, setVentas] = useState<VentaConDetalle[]>([])
  const [cargando, setCargando] = useState(true)
  const [desdeCache, setDesdeCache] = useState(false)
  const [generando, setGenerando] = useState(false)
  const [imagen, setImagen] = useState<{ file: File; url: string } | null>(null)
  const hojaRef = useRef<HTMLDivElement>(null)

  // Se vuelve a cargar cuando cambia la cola local (venta nueva o sincronizada)
  const firmaCola = useLiveQuery(
    async () => (await db.ventasPendientes.where('user_id').equals(userId).primaryKeys()).join(','),
    [userId],
    '',
  )

  const cargar = useCallback(async () => {
    setCargando(true)
    try {
      const r = await ventasDelDia(userId, fecha)
      setVentas(r.ventas)
      setDesdeCache(r.desdeCache)
    } finally {
      setCargando(false)
    }
  }, [userId, fecha])

  useEffect(() => {
    void cargar()
  }, [cargar, firmaCola, online])

  const resumen = useMemo(() => resumir(ventas), [ventas])
  const visibles = useMemo(() => {
    const t = normalizar(q.trim())
    if (!t) return ventas
    return ventas.filter(
      (v) =>
        normalizar(describirItems(v)).includes(t) ||
        v.total.toFixed(2).includes(t) ||
        horaHHMM(v.fecha_hora).includes(t),
    )
  }, [ventas, q])

  const generarImagen = async () => {
    if (!hojaRef.current) return
    setGenerando(true)
    try {
      await document.fonts?.ready
      const opciones = { pixelRatio: 2, backgroundColor: '#FFFFFF', cacheBust: true }
      // Safari iOS a veces dibuja en blanco la primera vez: hacemos una pasada de calentamiento.
      if (esWebKitIOS()) await toBlob(hojaRef.current, opciones)
      const blob = await toBlob(hojaRef.current, opciones)
      if (!blob) throw new Error('No se generó la imagen')
      const file = new File([blob], `reporte-ventas-${fecha}.png`, { type: 'image/png' })
      if (imagen) URL.revokeObjectURL(imagen.url)
      setImagen({ file, url: URL.createObjectURL(blob) })
    } catch (e) {
      console.error(e)
      toast('No se pudo generar la imagen', 'error')
    } finally {
      setGenerando(false)
    }
  }

  const descargar = () => {
    if (!imagen) return
    const a = document.createElement('a')
    a.href = imagen.url
    a.download = imagen.file.name
    document.body.appendChild(a)
    a.click()
    a.remove()
  }

  const compartir = async () => {
    if (!imagen) return
    const datos: ShareData = { files: [imagen.file], title: `Ventas ${fecha}`, text: `Reporte de ventas – ${fechaLarga(fecha)}` }
    if (navigator.canShare?.(datos)) {
      try {
        await navigator.share(datos)
      } catch (e) {
        if ((e as DOMException).name !== 'AbortError') toast('No se pudo compartir', 'error')
      }
    } else {
      descargar()
      toast('Tu navegador no permite compartir: se descargó el PNG')
    }
  }

  const copiar = async () => {
    const ok = await copiarTexto(textoReporte(fecha, ventas))
    toast(ok ? 'Reporte copiado' : 'No se pudo copiar', ok ? 'ok' : 'error')
  }

  const esHoy = fecha === hoyISO()

  return (
    <div className="space-y-4 pb-6">
      {/* Selector de fecha */}
      <div className="tarjeta flex items-center gap-1 p-1.5">
        <button aria-label="Día anterior" onClick={() => setFecha((f) => moverDia(f, -1))} className="flex size-12 items-center justify-center rounded-xl active:bg-slate-100">
          <ChevronLeft className="size-6" />
        </button>
        <label className="relative flex flex-1 cursor-pointer flex-col items-center justify-center py-1 text-center">
          <span className="flex items-center gap-1.5 text-xs font-black tracking-wide text-slate-500 uppercase">
            <CalendarDays className="size-4" /> {esHoy ? 'Hoy' : 'Fecha'}
          </span>
          <span className="text-base leading-tight font-extrabold">{fechaLarga(fecha)}</span>
          <input
            type="date"
            aria-label="Elegir fecha"
            value={fecha}
            max={hoyISO()}
            onChange={(e) => e.target.value && setFecha(e.target.value)}
            className="absolute inset-0 opacity-0"
          />
        </label>
        <button
          aria-label="Día siguiente"
          disabled={esHoy}
          onClick={() => setFecha((f) => moverDia(f, 1))}
          className="flex size-12 items-center justify-center rounded-xl active:bg-slate-100 disabled:opacity-25"
        >
          <ChevronRight className="size-6" />
        </button>
      </div>

      {/* Tarjetas resumen */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="tarjeta border-l-[6px] border-l-efectivo p-3.5">
          <p className="flex items-center gap-1.5 text-sm font-bold text-slate-500"><Banknote className="size-4 text-efectivo" /> Efectivo</p>
          <p className="mt-1 text-2xl font-black text-efectivo-oscuro tabular-nums">{money(resumen.efectivo)}</p>
          <p className="text-xs font-semibold text-slate-400">{resumen.nEfectivo} venta{resumen.nEfectivo === 1 ? "" : "s"}</p>
        </div>
        <div className="tarjeta border-l-[6px] border-l-yape p-3.5">
          <p className="flex items-center gap-1.5 text-sm font-bold text-slate-500"><Smartphone className="size-4 text-yape" /> Yape</p>
          <p className="mt-1 text-2xl font-black text-yape-oscuro tabular-nums">{money(resumen.yape)}</p>
          <p className="text-xs font-semibold text-slate-400">{resumen.nYape} venta{resumen.nYape === 1 ? "" : "s"}</p>
        </div>
        <div className="col-span-2 flex items-center justify-between rounded-2xl bg-tinta p-4 text-white shadow-lg">
          <p className="flex items-center gap-2 text-base font-bold text-slate-300"><Sigma className="size-5" /> Total del día</p>
          <p className="text-3xl font-black tabular-nums">{money(resumen.total)}</p>
        </div>
      </div>

      {/* Exportar */}
      <div className="space-y-2">
        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={generarImagen}
          disabled={generando || cargando}
          className="flex h-16 w-full items-center justify-center gap-2.5 rounded-2xl bg-efectivo text-lg font-black text-white shadow-md shadow-emerald-500/30 disabled:opacity-60"
        >
          {generando ? <Loader2 className="size-6 animate-spin" /> : <ImageDown className="size-6" />}
          Exportar reporte en Imagen
        </motion.button>
        <div className="flex justify-center">
          <button onClick={copiar} className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold text-slate-600 active:bg-slate-100">
            <Copy className="size-4" /> Copiar en texto
          </button>
        </div>
      </div>

      {/* Lista cronológica */}
      <section>
        <div className="relative mb-2">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-slate-400" />
          <input className="campo pl-12" placeholder="Buscar producto o monto…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {desdeCache && (
          <p className="mb-2 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">
            Sin conexión: mostrando la última copia guardada + ventas pendientes.
          </p>
        )}
        <div className="tarjeta overflow-hidden">
          {cargando && ventas.length === 0 ? (
            <div className="flex justify-center p-8"><Loader2 className="size-7 animate-spin text-slate-400" /></div>
          ) : visibles.length === 0 ? (
            <p className="p-6 text-center font-semibold text-slate-500">{q ? 'Sin resultados.' : 'No hay ventas este día.'}</p>
          ) : (
            <ul>
              {visibles.map((v) => {
                const yape = v.metodo_pago === 'YAPE'
                return (
                  <li
                    key={v.id}
                    className={`flex items-start gap-3 border-b border-slate-100 px-3.5 py-3 last:border-0 ${yape ? 'bg-resaltador' : ''}`}
                  >
                    <span className="w-12 shrink-0 pt-0.5 text-base font-extrabold tabular-nums">{horaHHMM(v.fecha_hora)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-base leading-snug font-semibold">{describirItems(v)}</span>
                      <span className="mt-1 flex items-center gap-1.5">
                        <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-black text-white ${yape ? 'bg-yape' : 'bg-efectivo'}`}>
                          {v.metodo_pago}
                        </span>
                        {v.pendiente && (
                          <span className="flex items-center gap-1 text-[11px] font-bold text-amber-700">
                            <CloudUpload className="size-3.5" /> por subir
                          </span>
                        )}
                      </span>
                    </span>
                    <span className="shrink-0 pt-0.5 text-lg font-black tabular-nums">{money(v.total)}</span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Hoja oculta que se convierte en imagen */}
      <div aria-hidden style={{ position: 'fixed', left: -10000, top: 0, pointerEvents: 'none' }}>
        <ReporteHoja ref={hojaRef} fecha={fecha} ventas={ventas} />
      </div>

      <Sheet abierto={imagen !== null} onCerrar={() => setImagen(null)} titulo="Reporte listo">
        {imagen && (
          <div className="space-y-3">
            <div className="max-h-[50dvh] overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50 p-2">
              <img src={imagen.url} alt="Vista previa del reporte" className="w-full rounded-lg shadow" />
            </div>
            <button
              onClick={compartir}
              className="flex h-16 w-full items-center justify-center gap-2.5 rounded-2xl bg-[#25D366] text-lg font-black text-white shadow-md active:scale-[0.98]"
            >
              <Share2 className="size-6" /> Compartir por WhatsApp
            </button>
            <button
              onClick={descargar}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-slate-200 bg-white text-base font-extrabold active:scale-[0.98]"
            >
              <Download className="size-5" /> Descargar PNG
            </button>
          </div>
        )}
      </Sheet>
    </div>
  )
}
