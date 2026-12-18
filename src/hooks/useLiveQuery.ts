import { liveQuery } from 'dexie'
import { useEffect, useState, type DependencyList } from 'react'

/** Suscribe un componente a una consulta de Dexie: se re-renderiza al cambiar los datos. */
export function useLiveQuery<T>(query: () => Promise<T> | T, deps: DependencyList, inicial: T): T {
  const [valor, setValor] = useState<T>(inicial)
  useEffect(() => {
    const sub = liveQuery(query).subscribe({
      next: (v) => setValor(v),
      error: (e) => console.error('[liveQuery]', e),
    })
    return () => sub.unsubscribe()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return valor
}
