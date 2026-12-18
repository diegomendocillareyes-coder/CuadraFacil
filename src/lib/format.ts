const soles = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const money = (n: number): string => `S/ ${soles.format(round2(n))}`
export const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100

const pad = (n: number) => String(n).padStart(2, '0')

/** Fecha local en formato YYYY-MM-DD (para el selector de fecha). */
export function hoyISO(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Timestamp ISO con el desfase horario LOCAL (ej: 2026-12-18T09:41:00-05:00). */
export function isoLocal(d: Date = new Date()): string {
  const off = -d.getTimezoneOffset()
  const sign = off >= 0 ? '+' : '-'
  const abs = Math.abs(off)
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}` +
    `${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`
  )
}

/** Rango [inicio, fin) del día local indicado, en ISO con desfase. */
export function rangoDia(fecha: string): { desde: string; hasta: string } {
  const [y, m, d] = fecha.split('-').map(Number)
  const ini = new Date(y, m - 1, d, 0, 0, 0)
  const fin = new Date(y, m - 1, d + 1, 0, 0, 0)
  return { desde: isoLocal(ini), hasta: isoLocal(fin) }
}

export function horaHHMM(iso: string): string {
  const d = new Date(iso)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function fechaLarga(fecha: string): string {
  const [y, m, d] = fecha.split('-').map(Number)
  const txt = new Date(y, m - 1, d).toLocaleDateString('es-PE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  return txt.charAt(0).toUpperCase() + txt.slice(1)
}

export function fechaCorta(fecha: string): string {
  const [y, m, d] = fecha.split('-')
  return `${d}/${m}/${y}`
}

export function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  // Respaldo para navegadores antiguos
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

/** Convierte texto como "12,50" o "12.5" a número. */
export function parseMonto(txt: string): number {
  const n = Number(txt.replace(',', '.').replace(/[^\d.]/g, ''))
  return Number.isFinite(n) ? round2(n) : 0
}

export function normalizar(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}
