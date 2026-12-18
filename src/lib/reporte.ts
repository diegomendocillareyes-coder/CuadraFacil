import { fechaCorta, horaHHMM, money, round2 } from './format'
import type { VentaConDetalle } from '../types'

export interface Resumen {
  efectivo: number
  yape: number
  total: number
  nEfectivo: number
  nYape: number
}

export function resumir(ventas: VentaConDetalle[]): Resumen {
  const r: Resumen = { efectivo: 0, yape: 0, total: 0, nEfectivo: 0, nYape: 0 }
  for (const v of ventas) {
    if (v.metodo_pago === 'YAPE') {
      r.yape += v.total
      r.nYape++
    } else {
      r.efectivo += v.total
      r.nEfectivo++
    }
  }
  r.efectivo = round2(r.efectivo)
  r.yape = round2(r.yape)
  r.total = round2(r.efectivo + r.yape)
  return r
}

/** "2× Labial rojo, Base" */
export function describirItems(v: VentaConDetalle): string {
  if (v.items.length === 0) return 'Venta'
  return v.items.map((i) => (i.cantidad > 1 ? `${i.cantidad}× ${i.nombre_item}` : i.nombre_item)).join(', ')
}

/** Reporte en texto plano (formato WhatsApp) con TODAS las ventas. */
export function textoReporte(fecha: string, ventas: VentaConDetalle[]): string {
  const r = resumir(ventas)
  const lineas = [
    `*REPORTE DE VENTAS – ${fechaCorta(fecha)}*`,
    '',
    ...ventas.map(
      (v) => `${horaHHMM(v.fecha_hora)} | ${describirItems(v)} | ${money(v.total)}${v.metodo_pago === 'YAPE' ? ' (YAPE)' : ' (EFECTIVO)'}`,
    ),
    '',
    `Subtotal Efectivo (${r.nEfectivo}): ${money(r.efectivo)}`,
    `Subtotal Yape (${r.nYape}): ${money(r.yape)}`,
    `*TOTAL DEL DÍA: ${money(r.total)}*`,
  ]
  if (ventas.length === 0) lineas.splice(2, 0, '(Sin ventas registradas)')
  return lineas.join('\n')
}

export async function copiarTexto(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto)
    return true
  } catch {
    const ta = document.createElement('textarea')
    ta.value = texto
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  }
}
