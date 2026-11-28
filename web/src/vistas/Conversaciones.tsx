import { useState } from 'react'
import { type Conversacion, type Sector, SECTORES } from '../api'
import { Estado, Insignia } from '../componentes'
import { useDatos } from '../useDatos'

const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Bogota' })

export function Conversaciones() {
  const [sector, setSector] = useState<Sector | ''>('')
  const { datos, error, cargando, recargar } = useDatos<Conversacion[]>(
    `/conversaciones?limite=100${sector ? `&sector=${sector}` : ''}`,
  )

  return (
    <section>
      <div className="filtros">
        <label>
          Empresa{' '}
          <select value={sector} onChange={(e) => setSector(e.target.value as Sector | '')}>
            <option value="">Todas</option>
            {(Object.keys(SECTORES) as Sector[]).map((s) => <option key={s} value={s}>{SECTORES[s]}</option>)}
          </select>
        </label>
        <button onClick={recargar}>Actualizar</button>
      </div>
      <Estado cargando={cargando} error={error} recargar={recargar}>
        <div className="tabla-contenedor">
          <table>
            <thead>
              <tr><th>Fecha</th><th>Empresa</th><th>Canal</th><th>Contacto</th><th>Categoría</th><th>Resultado</th><th>Resumen</th></tr>
            </thead>
            <tbody>
              {datos?.map((c) => (
                <tr key={c.id}>
                  <td>{fechaHora(c.creadaEn)}</td>
                  <td>{SECTORES[c.sector]}</td>
                  <td>{c.canal}</td>
                  <td className="mono">{c.contacto}</td>
                  <td>{c.categoria.replace(/_/g, ' ')}</td>
                  <td><Insignia valor={c.resultado} /></td>
                  <td>{c.resumen}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {datos?.length === 0 && <p className="estado">No hay conversaciones todavía.</p>}
        </div>
      </Estado>
    </section>
  )
}
