import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { diaSemana } from '../src/common/agenda.js';
import { AppModule } from '../src/app.module.js';
import { fechaBogota } from '../src/semilla/semilla.service.js';

// Recorre las herramientas tal como las usan los agentes, contra la base en
// memoria con los datos ficticios.

/** Próxima fecha hábil (lunes a viernes) desde mañana. */
function proximoDiaHabil(): string {
  for (let d = 1; ; d++) {
    const f = fechaBogota(d);
    if (diaSemana(f) >= 1 && diaSemana(f) <= 5) return f;
  }
}

describe('Flujos de los agentes (e2e)', () => {
  let app: INestApplication<App>;
  const api = () => request(app.getHttpServer());

  beforeAll(async () => {
    process.env.API_KEY = 'prueba';
    delete process.env.DATABASE_URL;
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = modulo.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('exige la clave de API salvo en /health', async () => {
    await api().get('/health').expect(200);
    await api().get('/isp/planes').expect(401);
    await api().get('/isp/planes').set('x-api-key', 'otra').expect(401);
  });

  describe('Conecta Fibra', () => {
    it('responde cobertura sin importar tildes ni mayúsculas', async () => {
      const { body } = await api().get('/isp/cobertura?municipio=ZIPAQUIRA').set('x-api-key', 'prueba').expect(200);
      expect(body).toMatchObject({ hayCobertura: true, municipio: 'Zipaquirá' });
    });

    it('deja un pago en verificación y no acepta uno menor a la factura', async () => {
      const { body: cuenta } = await api().get('/isp/estado-cuenta?documento=10031676').set('x-api-key', 'prueba').expect(200);
      const pendiente = cuenta.facturas.find((f: { estado: string }) => f.estado !== 'pagada');
      await api().post('/isp/pagos').set('x-api-key', 'prueba')
        .send({ facturaId: pendiente.id, referencia: 'NQ123456', valor: 1000 }).expect(400);
      const { body } = await api().post('/isp/pagos').set('x-api-key', 'prueba')
        .send({ facturaId: pendiente.id, referencia: 'NQ123456', valor: pendiente.valor }).expect(201);
      expect(body.estado).toBe('en_verificacion');
    });

    it('rechaza un ticket con un tipo que no existe', async () => {
      await api().post('/isp/tickets').set('x-api-key', 'prueba')
        .send({ documento: '10000000', tipo: 'magia', descripcion: 'No funciona nada' }).expect(400);
    });
  });

  describe('Clínica Santa Aurora', () => {
    it('agenda, impide el doble agendamiento y reprograma', async () => {
      const fecha = proximoDiaHabil();
      const { body: disp } = await api()
        .get(`/clinica/disponibilidad?especialidad=${encodeURIComponent('Dermatología')}&fecha=${fecha}`)
        .set('x-api-key', 'prueba').expect(200);
      const [primera, segunda] = disp[0].horas;
      const cita = { documento: '52000000', servicioId: 6, profesionalId: disp[0].profesionalId, fecha, hora: primera };

      const { body: creada } = await api().post('/clinica/citas').set('x-api-key', 'prueba').send(cita).expect(201);
      await api().post('/clinica/citas').set('x-api-key', 'prueba').send({ ...cita, documento: '52004111' }).expect(409);

      const { body: movida } = await api().patch(`/clinica/citas/${creada.id}`).set('x-api-key', 'prueba')
        .send({ accion: 'reprogramar', fecha, hora: segunda }).expect(200);
      expect(movida.hora).toBe(segunda);
    });

    it('no agenda un servicio con un profesional de otra especialidad', async () => {
      await api().post('/clinica/citas').set('x-api-key', 'prueba')
        .send({ documento: '52000000', servicioId: 6, profesionalId: 1, fecha: proximoDiaHabil(), hora: '08:00' }).expect(400);
    });
  });

  describe('Bufete Rivera & Asociados', () => {
    it('agenda una consulta para alguien que aún no es cliente', async () => {
      const fecha = proximoDiaHabil();
      const { body: libres } = await api().get(`/legal/disponibilidad?fecha=${fecha}`).set('x-api-key', 'prueba').expect(200);
      const { body } = await api().post('/legal/consultas').set('x-api-key', 'prueba').send({
        documento: '', nombre: 'Persona de Prueba', telefono: '3005559999', area: 'laboral', motivo: 'Despido sin justa causa',
        modalidad: 'virtual', fecha, hora: libres[0].hora,
      }).expect(201);
      expect(body).toMatchObject({ cliente: null, estado: 'programada' });
    });
  });

  it('registra conversaciones enmascarando el contacto y las suma a las métricas', async () => {
    const antes = (await api().get('/metricas').set('x-api-key', 'prueba')).body.total;
    const { body } = await api().post('/conversaciones').set('x-api-key', 'prueba').send({
      sector: 'clinica', canal: 'voz', contacto: '+57 300 555 4321', categoria: 'agendamiento',
      resultado: 'resuelto', resumen: 'Confirmó su cita', mensajes: 6,
    }).expect(201);
    expect(body.contacto).toBe('******4321');
    const despues = (await api().get('/metricas').set('x-api-key', 'prueba')).body.total;
    expect(despues).toBe(antes + 1);
  });
});
