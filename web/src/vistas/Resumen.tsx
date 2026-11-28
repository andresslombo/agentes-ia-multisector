import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { type Metricas, type Sector, SECTORES } from '../api'
import { Estado, Kpi } from '../componentes'
import { numero } from '../formato'
import { useDatos } from '../useDatos'

const aFilas = (r: Record<string, number>) =>
  Object.entries(r)
    .map(([nombre, valor]) => ({ nombre: nombre.replace(/_/g, ' '), valor }))
    .sort((a, b) => b.valor - a.valor)

export function Resumen() {
  const [sector, setSector] = useState<Sector | ''>('')
  const { datos, error, cargando, recargar } = useDatos<Metricas>(`/metricas?dias=30${sector ? `&sector=${sector}` : ''}`)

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
        <span className="sub">Últimos 30 días</span>
      </div>

      <Estado cargando={cargando} error={error} recargar={recargar}>
        {datos && (
          <>
            <div className="kpis">
              <Kpi etiqueta="Conversaciones" valor={numero(datos.total)} />
              <Kpi etiqueta="Resueltas por la IA" valor={datos.tasaResolucion === null ? '—' : `${datos.tasaResolucion.toLocaleString('es-CO')} %`} />
              <Kpi etiqueta="Transferidas a una persona" valor={numero(datos.porResultado.transferido ?? 0)} />
              <Kpi etiqueta="Por voz" valor={numero(datos.porCanal.voz ?? 0)} detalle={`${numero(datos.porCanal.whatsapp ?? 0)} por WhatsApp`} />
            </div>

            <div className="grafico">
              <h2>Conversaciones por día</h2>
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={datos.serie}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="fecha" tickFormatter={(f: string) => f.slice(5)} fontSize={12} />
                  <YAxis allowDecimals={false} fontSize={12} />
                  <Tooltip />
                  <Line type="monotone" dataKey="conversaciones" stroke="var(--acento)" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="grafico">
              <h2>¿Para qué escriben? (decisión del clasificador)</h2>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={aFilas(datos.porCategoria)} layout="vertical" margin={{ left: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} fontSize={12} />
                  <YAxis type="category" dataKey="nombre" width={110} fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="valor" name="Conversaciones" fill="var(--acento)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </Estado>
    </section>
  )
}
