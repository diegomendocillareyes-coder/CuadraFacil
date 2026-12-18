export type MetodoPago = 'EFECTIVO' | 'YAPE'

/** Fila de la tabla `productos` en Supabase. */
export interface Producto {
  id: string
  user_id: string
  nombre: string
  precio: number
  fijado: boolean
  created_at: string
}

/** Fila de la tabla `ventas` en Supabase. */
export interface Venta {
  id: string
  user_id: string
  total: number
  metodo_pago: MetodoPago
  fecha_hora: string
}

/** Fila de la tabla `detalle_venta` en Supabase. */
export interface DetalleVenta {
  id: string
  venta_id: string
  producto_id: string | null
  nombre_item: string
  cantidad: number
  precio_unitario: number
}

/** Ítem dentro del carrito (antes de cobrar). */
export interface ItemCarrito {
  key: string
  producto_id: string | null
  nombre_item: string
  cantidad: number
  precio_unitario: number
}

/** Venta lista para mostrar en reportes (servidor o pendiente local). */
export interface VentaConDetalle extends Venta {
  items: DetalleVenta[]
  pendiente?: boolean
}
