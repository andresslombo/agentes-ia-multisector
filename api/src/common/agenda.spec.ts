import { diaSemana, esFechaValida, franjasLibres, rango } from './agenda.js';

describe('agenda', () => {
  it('genera franjas sin incluir la hora de cierre', () => {
    expect(rango('08:00', '10:00', 30)).toEqual(['08:00', '08:30', '09:00', '09:30']);
  });

  it('rechaza fechas que no existen', () => {
    expect(esFechaValida('2026-02-30')).toBe(false);
    expect(esFechaValida('2026-11-20')).toBe(true);
    expect(esFechaValida('20-11-2026')).toBe(false);
  });

  it('calcula el día de la semana sin depender de la zona horaria', () => {
    expect(diaSemana('2026-11-15')).toBe(0); // domingo
    expect(diaSemana('2026-11-16')).toBe(1);
  });

  const horario = { franjas: { 1: ['09:00', '10:00'] }, capacidad: 2 };

  it('descuenta cupos y oculta las franjas llenas', () => {
    expect(franjasLibres('2026-11-16', horario, ['09:00', '09:00', '10:00'])).toEqual([{ hora: '10:00', cupos: 1 }]);
  });

  it('no ofrece nada en días sin atención ni en fechas inválidas', () => {
    expect(franjasLibres('2026-11-15', horario, [])).toEqual([]);
    expect(franjasLibres('2026-13-01', horario, [])).toEqual([]);
  });
});
