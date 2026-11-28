// Agenda por franjas: lo comparten la clínica y el bufete.
//
// Las fechas viajan como texto local de Bogotá ("2026-11-20" y "09:30") en vez de
// Date. Un agente conversacional piensa en "el martes a las 9", no en UTC, y así
// la base guarda exactamente lo que el cliente pidió, sin conversiones de zona.

export interface Horario {
  /** Día de la semana (0 = domingo) a lista de horas "HH:mm" de inicio. */
  franjas: Record<number, string[]>;
  /** Cuántas citas caben en una misma franja. */
  capacidad: number;
}

export interface Franja {
  hora: string;
  cupos: number;
}

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

export function esFechaValida(fecha: string): boolean {
  if (!FECHA.test(fecha)) return false;
  const d = new Date(`${fecha}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(fecha);
}

export function diaSemana(fecha: string): number {
  return new Date(`${fecha}T00:00:00Z`).getUTCDay();
}

/** Genera "HH:mm" cada `paso` minutos en [desde, hasta). */
export function rango(desde: string, hasta: string, paso: number): string[] {
  const aMin = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
  const horas: string[] = [];
  for (let m = aMin(desde); m < aMin(hasta); m += paso) {
    horas.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
  }
  return horas;
}

/**
 * Franjas libres de una fecha: las del horario menos las ya ocupadas.
 * `ocupadas` trae una entrada por cita activa, así que una hora repetida
 * descuenta varios cupos.
 */
export function franjasLibres(fecha: string, horario: Horario, ocupadas: string[]): Franja[] {
  if (!esFechaValida(fecha)) return [];
  const conteo = new Map<string, number>();
  for (const h of ocupadas) conteo.set(h, (conteo.get(h) ?? 0) + 1);
  return (horario.franjas[diaSemana(fecha)] ?? [])
    .map((hora) => ({ hora, cupos: horario.capacidad - (conteo.get(hora) ?? 0) }))
    .filter((f) => f.cupos > 0);
}
