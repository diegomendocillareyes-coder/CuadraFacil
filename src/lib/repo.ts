import { db, type ProductoLocal } from './db'
import { supabase } from './supabase'
import { sincronizar } from './sync'
import { isoLocal, rangoDia, round2, uuid } from './format'
import type { ItemCarrito, MetodoPago, Producto, VentaConDetalle } from '../types'

const online = () => typeof navigator === 'undefined' || navigator.onLine

/* ---------------------------- PRODUCTOS ---------------------------- */

/** Descarga el catálogo y lo guarda en IndexedDB (sin pisar cambios pendientes). */
export async function refrescarProductos(userId: string): Promise<void> {
  if (!online()) return
  const { data, error } = await supabase
    .from('productos')
    .select('id, user_id, nombre, precio, fijado, created_at')
    .eq('user_id', userId)
  if (error || !data) return
  const remotos = (data as Producto[]).map((p) => ({ ...p, precio: Number(p.precio) }))
  await db.transaction('rw', db.productos, db.productoOps, async () => {
    const conOps = new Set((await db.productoOps.where('user_id').equals(userId).toArray()).map((o) => o.producto_id))
    const idsRemotos = new Set(remotos.map((p) => p.id))
    const locales = await db.productos.where('user_id').equals(userId).toArray()
    const borrar = locales.filter((l) => !idsRemotos.has(l.id) && !conOps.has(l.id)).map((l) => l.id)
    await db.productos.bulkDelete(borrar)
    await db.productos.bulkPut(
      remotos.filter((p) => !conOps.has(p.id)).map((p): ProductoLocal => ({ ...p, pendiente: 0 })),
    )
  })
}

export async function guardarProducto(
  userId: string,
  datos: { id?: string; nombre: string; precio: number; fijado: boolean },
): Promise<ProductoLocal> {
  const previo = datos.id ? await db.productos.get(datos.id) : undefined
  const prod: ProductoLocal = {
    id: datos.id ?? uuid(),
    user_id: userId,
    nombre: datos.nombre.trim(),
    precio: round2(datos.precio),
    fijado: datos.fijado,
    created_at: previo?.created_at ?? new Date().toISOString(),
    pendiente: 1,
  }
  await db.transaction('rw', db.productos, db.productoOps, async () => {
    await db.productos.put(prod)
    await db.productoOps.add({
      user_id: userId,
      tipo: 'upsert',
      producto_id: prod.id,
      data: { id: prod.id, user_id: userId, nombre: prod.nombre, precio: prod.precio, fijado: prod.fijado },
      creado: Date.now(),
    })
  })
  void sincronizar(userId)
  return prod
}

export async function eliminarProducto(userId: string, id: string): Promise<void> {
  await db.transaction('rw', db.productos, db.productoOps, async () => {
    await db.productos.delete(id)
    await db.productoOps.add({ user_id: userId, tipo: 'delete', producto_id: id, creado: Date.now() })
  })
  void sincronizar(userId)
}

/* ------------------------------ VENTAS ----------------------------- */

/** Registra la venta en IndexedDB al instante y luego intenta subirla. */
export async function registrarVenta(userId: string, carrito: ItemCarrito[], metodo: MetodoPago) {
  const ventaId = uuid()
  const items = carrito
    .filter((i) => i.cantidad > 0)
    .map((i) => ({
      id: uuid(),
      venta_id: ventaId,
      producto_id: i.producto_id,
      nombre_item: i.nombre_item.trim() || 'Venta libre',
      cantidad: Math.max(1, Math.round(i.cantidad)),
      precio_unitario: round2(Math.max(0, i.precio_unitario)),
    }))
  const total = round2(items.reduce((s, i) => s + i.cantidad * i.precio_unitario, 0))
  const venta = { id: ventaId, user_id: userId, total, metodo_pago: metodo, fecha_hora: isoLocal() }
  await db.ventasPendientes.add({
    local_id: ventaId,
    user_id: userId,
    venta,
    items,
    cabecera_ok: false,
    intentos: 0,
    creado: Date.now(),
  })
  void sincronizar(userId)
  return venta
}

/**
 * Ventas de un día: las del servidor (o su copia en caché si no hay red)
 * + las pendientes locales que aún no suben.
 */
export async function ventasDelDia(
  userId: string,
  fecha: string,
): Promise<{ ventas: VentaConDetalle[]; desdeCache: boolean }> {
  const { desde, hasta } = rangoDia(fecha)
  const key = `${userId}|${fecha}`
  let remotas: VentaConDetalle[] = []
  let desdeCache = false

  let ok = false
  if (online()) {
    const { data, error } = await supabase
      .from('ventas')
      .select('id, user_id, total, metodo_pago, fecha_hora, detalle_venta(id, venta_id, producto_id, nombre_item, cantidad, precio_unitario)')
      .eq('user_id', userId)
      .gte('fecha_hora', desde)
      .lt('fecha_hora', hasta)
      .order('fecha_hora', { ascending: true })
    if (!error && data) {
      ok = true
      remotas = data.map((v) => ({
        id: v.id,
        user_id: v.user_id,
        total: Number(v.total),
        metodo_pago: v.metodo_pago,
        fecha_hora: v.fecha_hora,
        items: (v.detalle_venta ?? []).map((d) => ({
          ...d,
          cantidad: Number(d.cantidad),
          precio_unitario: Number(d.precio_unitario),
        })),
      })) as VentaConDetalle[]
      await db.reportes.put({ key, ventas: remotas, actualizado: Date.now() })
    }
  }
  if (!ok) {
    remotas = (await db.reportes.get(key))?.ventas ?? []
    desdeCache = true
  }

  const ini = new Date(desde).getTime()
  const fin = new Date(hasta).getTime()
  const idsRemotos = new Set(remotas.map((v) => v.id))
  const pendientes: VentaConDetalle[] = (await db.ventasPendientes.where('user_id').equals(userId).toArray())
    .filter((p) => {
      const t = new Date(p.venta.fecha_hora).getTime()
      return t >= ini && t < fin && !idsRemotos.has(p.venta.id)
    })
    .map((p) => ({ ...p.venta, items: p.items, pendiente: true }))

  const ventas = [...remotas, ...pendientes].sort(
    (a, b) => new Date(a.fecha_hora).getTime() - new Date(b.fecha_hora).getTime(),
  )
  return { ventas, desdeCache }
}
