import type { ReactNode } from 'react'

export function Estado({ cargando, error, recargar, children }: {
  cargando: boolean
  error: string | null
  recargar: () => void
  children: ReactNode
}) {
  if (cargando) return <p className="estado">Cargando…</p>
  if (error) {
    return (
      <div className="estado error" role="alert">
        <p>No se pudo cargar: {error}</p>
        <button onClick={recargar}>Reintentar</button>
      </div>
    )
  }
  return <>{children}</>
}

export function Kpi({ etiqueta, valor, detalle }: { etiqueta: string; valor: string; detalle?: string }) {
  return (
    <div className="kpi">
      <span className="kpi-etiqueta">{etiqueta}</span>
      <strong className="kpi-valor">{valor}</strong>
      {detalle && <span className="kpi-detalle">{detalle}</span>}
    </div>
  )
}

export function Insignia({ valor }: { valor: string }) {
  return <span className={`insignia insignia-${valor}`}>{valor.replace(/_/g, ' ')}</span>
}
