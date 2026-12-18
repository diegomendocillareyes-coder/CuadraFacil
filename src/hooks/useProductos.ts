import { db } from '../lib/db'
import { useLiveQuery } from './useLiveQuery'

/** Catálogo local ordenado: fijados primero, luego alfabético. */
export function useProductos(userId: string) {
  return useLiveQuery(
    async () => {
      const lista = await db.productos.where('user_id').equals(userId).toArray()
      return lista.sort(
        (a, b) => Number(b.fijado) - Number(a.fijado) || a.nombre.localeCompare(b.nombre, 'es'),
      )
    },
    [userId],
    [],
  )
}
