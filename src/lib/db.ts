import Dexie, { type Table } from 'dexie'
import type { DetalleVenta, Producto, Venta, VentaConDetalle } from '../types'

/** Catálogo local (copia de `productos` + cambios aún no subidos). */
export interface ProductoLocal extends Producto {
  /** 1 si tiene cambios locales pendientes de subir. */
  pendiente: 0 | 1
}

/** Operación sobre productos hecha sin conexión (se aplica en orden). */
export interface ProductoOp {
  seq?: number
  user_id: string
  tipo: 'upsert' | 'delete'
  producto_id: string
  data?: Pick<Producto, 'id' | 'user_id' | 'nombre' | 'precio' | 'fijado'>
  creado: number
}

/**
 * Venta pendiente: se guarda como UNA unidad completa
 * (cabecera + arreglo de items + UUID local).
 */
export interface VentaPendiente {
  local_id: string
  user_id: string
  venta: Venta
  items: DetalleVenta[]
  /** true cuando la fila de `ventas` ya existe en Supabase. */
  cabecera_ok: boolean
  /** id real devuelto por Supabase para la cabecera. */
  venta_id_remoto?: string
  intentos: number
  ultimo_error?: string
  creado: number
}

export interface ReporteCache {
  key: string // `${user_id}|${fecha}`
  ventas: VentaConDetalle[]
  actualizado: number
}

class CuadraFacilDB extends Dexie {
  productos!: Table<ProductoLocal, string>
  productoOps!: Table<ProductoOp, number>
  ventasPendientes!: Table<VentaPendiente, string>
  reportes!: Table<ReporteCache, string>

  constructor() {
    super('cuadrafacil')
    this.version(1).stores({
      productos: 'id, user_id, pendiente',
      productoOps: '++seq, user_id, producto_id',
      ventasPendientes: 'local_id, user_id, creado',
      reportes: 'key',
    })
  }
}

export const db = new CuadraFacilDB()
