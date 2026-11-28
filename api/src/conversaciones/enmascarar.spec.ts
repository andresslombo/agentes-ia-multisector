import { enmascarar } from './conversaciones.service.js';

describe('enmascarar', () => {
  it('deja solo los últimos cuatro dígitos', () => {
    expect(enmascarar('+57 300 555 1234')).toBe('******1234');
  });

  it('no revela nada de un contacto demasiado corto', () => {
    expect(enmascarar('123')).toBe('****');
  });
});
