import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export interface Usuario {
  id: string
  email: string
}

const CLAVE = 'cuadrafacil-ultimo-usuario'

function leerGuardado(): Usuario | null {
  try {
    const raw = localStorage.getItem(CLAVE)
    return raw ? (JSON.parse(raw) as Usuario) : null
  } catch {
    return null
  }
}

/**
 * Sesión persistente. Si el token vence mientras no hay internet,
 * se sigue usando el último usuario para poder vender offline;
 * al volver la conexión Supabase refresca el token solo.
 */
export function useAuth() {
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    let vivo = true
    const aplicar = (u: { id: string; email?: string } | null | undefined, explicitoSalida = false) => {
      if (!vivo) return
      if (u) {
        const usr = { id: u.id, email: u.email ?? '' }
        localStorage.setItem(CLAVE, JSON.stringify(usr))
        setUsuario(usr)
      } else if (!explicitoSalida && !navigator.onLine) {
        setUsuario(leerGuardado())
      } else {
        localStorage.removeItem(CLAVE)
        setUsuario(null)
      }
    }

    supabase.auth
      .getSession()
      .then(({ data }) => aplicar(data.session?.user))
      .catch(() => aplicar(null))
      .finally(() => vivo && setCargando(false))

    const { data } = supabase.auth.onAuthStateChange((evento, session) => {
      if (evento === 'INITIAL_SESSION') return
      aplicar(session?.user, evento === 'SIGNED_OUT')
    })
    return () => {
      vivo = false
      data.subscription.unsubscribe()
    }
  }, [])

  return { usuario, cargando }
}

export async function cerrarSesion() {
  localStorage.removeItem(CLAVE)
  await supabase.auth.signOut()
}
