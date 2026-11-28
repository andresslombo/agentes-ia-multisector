export type Sector = 'isp' | 'clinica' | 'legal'

export const SECTORES: Record<Sector, string> = {
  isp: 'Conecta Fibra',
  clinica: 'Clínica Santa Aurora',
  legal: 'Bufete Rivera',
}

export interface Metricas {
  dias: number
  total: number
  tasaResolucion: number | null
  porSector: Record<string, number>
  porCategoria: Record<string, number>
  porResultado: Record<string, number>
  porCanal: Record<string, number>
  serie: { fecha: string; conversaciones: number }[]
}

export interface Conversacion {
  id: number
  sector: Sector
  canal: string
  contacto: string
  categoria: string
  resultado: 'resuelto' | 'transferido' | 'abandonado'
  resumen: string
  mensajes: number
  creadaEn: string
}

export interface Ticket {
  id: number
  tipo: string
  descripcion: string
  estado: string
  creadoEn: string
  cliente: { nombre: string; municipio: string }
}

export interface Cita {
  id: number
  fecha: string
  hora: string
  estado: string
  canal: string
  paciente: { nombre: string }
  profesional: { nombre: string }
  servicio: { nombre: string }
}

export interface Consulta {
  id: number
  nombre: string
  area: string
  modalidad: string
  fecha: string
  hora: string
  estado: string
}

export async function obtener<T>(ruta: string): Promise<T> {
  const respuesta = await fetch(`/api${ruta}`)
  if (!respuesta.ok) throw new Error(`La API respondió ${respuesta.status} en ${ruta}`)
  return respuesta.json() as Promise<T>
}
