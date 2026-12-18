import type { PostgrestError } from '@supabase/supabase-js'
import { db, type VentaPendiente } from './db'
import { supabase } from './supabase'
import type { DetalleVenta } from '../types'

type Listener = (s: EstadoSync) => void
export interface EstadoSync {
  sincronizando: boolean
  ultimoError: string | null
  ultimaSync: number | null
}

let estado: EstadoSync = { sincronizando: false, ultimoError: null, ultimaSync: null }
const listeners = new Set<Listener>()

function emitir(parcial: Partial<EstadoSync>) {
  estado = { ...estado, ...parcial }
  listeners.forEach((l) => l(estado))
}

export function suscribirSync(l: Listener): () => void {
  listeners.add(l)
  l(estado)
  return () => listeners.delete(l)
}

const esDuplicado = (e: PostgrestError | null) => e?.code === '23505'
const esFkFaltante = (e: PostgrestError | null) => e?.code === '23503'

class ErrorRed extends Error {}

function lanzar(e: PostgrestError): never {
  // Errores sin código suelen ser de red (fetch falló)
  if (!e.code) throw new ErrorRed(e.message)
  throw new Error(`${e.code}: ${e.message}`)
}

/** 1) Sube las operaciones de productos en el orden en que se hicieron. */
async function syncProductos(userId: string) {
  const ops = await db.productoOps.where('user_id').equals(userId).sortBy('seq')
  for (const op of ops) {
    let error: PostgrestError | null = null
    if (op.tipo === 'upsert' && op.data) {
      ;({ error } = await supabase.from('productos').upsert(op.data, { onConflict: 'id' }))
    } else if (op.tipo === 'delete') {
      ;({ error } = await supabase.from('productos').delete().eq('id', op.producto_id))
    }
    if (error) {
      if (!error.code) lanzar(error) // sin red: reintentar luego
      // Error permanente (datos inválidos): se descarta para no bloquear la cola.
      emitir({ ultimoError: `Producto no sincronizado: ${error.message}` })
    }
    await db.transaction('rw', db.productoOps, db.productos, async () => {
      await db.productoOps.delete(op.seq!)
      const quedan = await db.productoOps.where('producto_id').equals(op.producto_id).count()
      if (quedan === 0) await db.productos.update(op.producto_id, { pendiente: 0 })
    })
  }
}

/**
 * 2) Sube cada venta pendiente como unidad:
 *    a) inserta la cabecera en `ventas` y ESPERA su id real,
 *    b) recién entonces inserta sus filas en `detalle_venta`.
 *    Los UUID se generan en el teléfono, así que un reintento nunca duplica
 *    (si ya existían, Supabase responde 23505 y lo tomamos como éxito).
 */
async function syncVenta(p: VentaPendiente) {
  let ventaId = p.venta_id_remoto ?? p.venta.id

  if (!p.cabecera_ok) {
    const { error } = await supabase
      .from('ventas')
      .insert({
        id: p.venta.id,
        user_id: p.venta.user_id,
        total: p.venta.total,
        metodo_pago: p.venta.metodo_pago,
        fecha_hora: p.venta.fecha_hora,
      })
    if (error && !esDuplicado(error)) lanzar(error)
    ventaId = p.venta.id
    await db.ventasPendientes.update(p.local_id, { cabecera_ok: true, venta_id_remoto: ventaId })
  }

  const filas = (items: DetalleVenta[]) => items.map((it) => ({ ...it, venta_id: ventaId }))
  let { error } = await supabase.from('detalle_venta').insert(filas(p.items))
  if (esFkFaltante(error)) {
    // El producto fue borrado o aún no existe: guardamos el ítem solo por nombre.
    ;({ error } = await supabase
      .from('detalle_venta')
      .insert(filas(p.items.map((it) => ({ ...it, producto_id: null })))))
  }
  if (error && !esDuplicado(error)) lanzar(error)

  await db.ventasPendientes.delete(p.local_id)
}

async function syncVentas(userId: string) {
  const pendientes = await db.ventasPendientes.where('user_id').equals(userId).sortBy('creado')
  for (const p of pendientes) {
    try {
      await syncVenta(p)
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      await db.ventasPendientes.update(p.local_id, { intentos: p.intentos + 1, ultimo_error: msg })
      if (e instanceof ErrorRed) throw e // sin red: no tiene sentido seguir
    }
  }
}

let enCurso: Promise<void> | null = null

/** Sincroniza todo lo pendiente. Seguro de llamar muchas veces. */
export function sincronizar(userId: string): Promise<void> {
  if (enCurso) return enCurso
  if (typeof navigator !== 'undefined' && !navigator.onLine) return Promise.resolve()

  enCurso = (async () => {
    let huboErrorEnCola = false
    emitir({ sincronizando: true })
    try {
      const { data } = await conTimeout(supabase.auth.getSession(), 8000)
      if (!data.session) throw new Error('Sesión vencida: vuelve a iniciar sesión para sincronizar.')

      await conTimeout(syncProductos(userId), 12000)
      await conTimeout(syncVentas(userId), 15000)

      if (!huboErrorEnCola) {
        emitir({ ultimoError: null, ultimaSync: Date.now() })
      }
    } catch (e) {
      emitir({ ultimoError: e instanceof Error ? e.message : String(e) })
    } finally {
      emitir({ sincronizando: false })
      enCurso = null
    }
  })()
  return enCurso
}

/** Corta una promesa si la red móvil se queda colgada. */
function conTimeout<T>(promesa: Promise<T>, ms = 10000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new ErrorRed('Tiempo de espera agotado (red lenta)')), ms)
    promesa.then(
      (res) => { clearTimeout(timer); resolve(res) },
      (err) => { clearTimeout(timer); reject(err) }
    )
  })
}