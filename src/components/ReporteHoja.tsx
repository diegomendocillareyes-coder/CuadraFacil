import { forwardRef } from 'react'
import { fechaLarga, horaHHMM, money } from '../lib/format'
import { describirItems, resumir } from '../lib/reporte'
import type { VentaConDetalle } from '../types'

/**
 * Hoja de reporte que se convierte en PNG.
 * Usa estilos en línea (colores HEX) para que html-to-image la dibuje
 * idéntica en cualquier navegador. Letra grande pensada para personas mayores.
 */
export const ReporteHoja = forwardRef<HTMLDivElement, { fecha: string; ventas: VentaConDetalle[] }>(
  function ReporteHoja({ fecha, ventas }, ref) {
    const r = resumir(ventas)
    const celda: React.CSSProperties = { padding: '14px 12px', borderBottom: '2px solid #E2E8F0', verticalAlign: 'top' }

    return (
      <div
        ref={ref}
        style={{
          width: 720,
          background: '#FFFFFF',
          color: '#0F172A',
          fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
          padding: 40,
          boxSizing: 'border-box',
        }}
      >
        <div style={{ borderBottom: '4px solid #0F172A', paddingBottom: 18, marginBottom: 8 }}>
          <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: 2, color: '#64748B', textTransform: 'uppercase' }}>
            Reporte de ventas · CuadraFácil
          </div>
          <div style={{ fontSize: 40, fontWeight: 900, lineHeight: 1.15, marginTop: 6 }}>{fechaLarga(fecha)}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12, fontSize: 20, fontWeight: 700, color: '#475569' }}>
            <span style={{ display: 'inline-block', width: 28, height: 20, background: '#FEF08A', border: '2px solid #EAB308', borderRadius: 4 }} />
            Fila amarilla = pago con YAPE · {ventas.length} venta{ventas.length === 1 ? '' : 's'}
          </div>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 26 }}>
          <thead>
            <tr style={{ fontSize: 18, color: '#64748B', textTransform: 'uppercase', letterSpacing: 1 }}>
              <th style={{ ...celda, textAlign: 'left', width: 96 }}>Hora</th>
              <th style={{ ...celda, textAlign: 'left' }}>Producto(s)</th>
              <th style={{ ...celda, textAlign: 'right', width: 190 }}>Monto</th>
            </tr>
          </thead>
          <tbody>
            {ventas.length === 0 && (
              <tr>
                <td colSpan={3} style={{ ...celda, textAlign: 'center', color: '#64748B', padding: 32 }}>
                  Sin ventas registradas
                </td>
              </tr>
            )}
            {ventas.map((v) => {
              const yape = v.metodo_pago === 'YAPE'
              return (
                <tr key={v.id} style={{ background: yape ? '#FEF08A' : '#FFFFFF' }}>
                  <td style={{ ...celda, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{horaHHMM(v.fecha_hora)}</td>
                  <td style={{ ...celda, fontWeight: 600, lineHeight: 1.25 }}>
                    {describirItems(v)}
                    {yape && (
                      <span style={{ marginLeft: 8, fontSize: 16, fontWeight: 900, color: '#FFFFFF', background: '#7C3AED', borderRadius: 6, padding: '2px 8px', verticalAlign: 'middle' }}>
                        YAPE
                      </span>
                    )}
                  </td>
                  <td style={{ ...celda, textAlign: 'right', fontWeight: 900, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                    {money(v.total)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        <div style={{ marginTop: 28, fontSize: 28 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', fontWeight: 700 }}>
            <span>Subtotal Efectivo ({r.nEfectivo})</span>
            <span style={{ color: '#047857', fontWeight: 900 }}>{money(r.efectivo)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 14px', margin: '0 -14px', fontWeight: 700, background: '#FEF08A', borderRadius: 8 }}>
            <span>Subtotal Yape ({r.nYape})</span>
            <span style={{ color: '#5B21B6', fontWeight: 900 }}>{money(r.yape)}</span>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: 16,
              padding: '20px 24px',
              background: '#0F172A',
              color: '#FFFFFF',
              borderRadius: 14,
              fontSize: 34,
              fontWeight: 900,
            }}
          >
            <span>TOTAL DEL DÍA</span>
            <span>{money(r.total)}</span>
          </div>
        </div>
      </div>
    )
  },
)
