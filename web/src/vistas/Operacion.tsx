import type { Cita, Consulta, Ticket } from '../api'
import { Estado, Insignia } from '../componentes'
import { useDatos } from '../useDatos'

// Lo que los agentes crean o mueven en los sistemas de cada empresa.

function Tickets() {
  const { datos, error, cargando, recargar } = useDatos<Ticket[]>('/isp/tickets')
  return (
    <div className="bloque">
      <h2>Conecta Fibra · Tickets de soporte</h2>
      <Estado cargando={cargando} error={error} recargar={recargar}>
        <div className="tabla-contenedor">
          <table>
            <thead><tr><th>#</th><th>Cliente</th><th>Municipio</th><th>Tipo</th><th>Descripción</th><th>Estado</th></tr></thead>
            <tbody>
              {datos?.map((t) => (
                <tr key={t.id}>
                  <td>{t.id}</td><td>{t.cliente.nombre}</td><td>{t.cliente.municipio}</td>
                  <td>{t.tipo.replace(/_/g, ' ')}</td><td>{t.descripcion}</td><td><Insignia valor={t.estado} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Estado>
    </div>
  )
}

function Citas() {
  const { datos, error, cargando, recargar } = useDatos<Cita[]>('/clinica/citas')
  return (
    <div className="bloque">
      <h2>Clínica Santa Aurora · Citas</h2>
      <Estado cargando={cargando} error={error} recargar={recargar}>
        <div className="tabla-contenedor">
          <table>
            <thead><tr><th>Fecha</th><th>Hora</th><th>Paciente</th><th>Servicio</th><th>Profesional</th><th>Canal</th><th>Estado</th></tr></thead>
            <tbody>
              {datos?.map((c) => (
                <tr key={c.id}>
                  <td>{c.fecha}</td><td>{c.hora}</td><td>{c.paciente.nombre}</td><td>{c.servicio.nombre}</td>
                  <td>{c.profesional.nombre}</td><td>{c.canal}</td><td><Insignia valor={c.estado} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Estado>
    </div>
  )
}

function Consultas() {
  const { datos, error, cargando, recargar } = useDatos<Consulta[]>('/legal/consultas')
  return (
    <div className="bloque">
      <h2>Bufete Rivera · Consultas agendadas</h2>
      <Estado cargando={cargando} error={error} recargar={recargar}>
        <div className="tabla-contenedor">
          <table>
            <thead><tr><th>Fecha</th><th>Hora</th><th>Nombre</th><th>Área</th><th>Modalidad</th><th>Estado</th></tr></thead>
            <tbody>
              {datos?.map((c) => (
                <tr key={c.id}>
                  <td>{c.fecha}</td><td>{c.hora}</td><td>{c.nombre}</td><td>{c.area}</td><td>{c.modalidad}</td>
                  <td><Insignia valor={c.estado} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Estado>
    </div>
  )
}

export function Operacion() {
  return (
    <section>
      <Tickets />
      <Citas />
      <Consultas />
    </section>
  )
}
