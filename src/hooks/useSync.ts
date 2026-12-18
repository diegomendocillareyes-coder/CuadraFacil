import { useEffect, useState } from 'react'
import { db } from '../lib/db'
import { refrescarProductos } from '../lib/repo'
import { sincronizar, suscribirSync, type EstadoSync } from '../lib/sync'
import { useLiveQuery } from './useLiveQuery'

export function useOnline(): boolean {
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  return online
}

/** Orquesta la sincronización: al iniciar, al volver la red, al volver a la app y cada 30 s. */
export function useSync(userId: string) {
  const online = useOnline()
  const [estado, setEstado] = useState<EstadoSync>({ sincronizando: false, ultimoError: null, ultimaSync: null })
  useEffect(() => suscribirSync(setEstado), [])

  const pendientes = useLiveQuery(
    async () =>
      (await db.ventasPendientes.where('user_id').equals(userId).count()) +
      (await db.productoOps.where('user_id').equals(userId).count()),
    [userId],
    0,
  )

  useEffect(() => {
    if (!online) return
    const correr = () => sincronizar(userId).then(() => refrescarProductos(userId))
    void correr()
    const visible = () => document.visibilityState === 'visible' && void correr()
    document.addEventListener('visibilitychange', visible)
    const t = window.setInterval(() => void sincronizar(userId), 30_000)
    return () => {
      document.removeEventListener('visibilitychange', visible)
      window.clearInterval(t)
    }
  }, [online, userId])

  return { online, pendientes, ...estado, reintentar: () => sincronizar(userId) }
}
