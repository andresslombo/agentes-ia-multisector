import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { crearAleatorio } from '../common/aleatorio.js';
import { diaSemana } from '../common/agenda.js';
import { CitaClinica, Paciente, Profesional, Servicio } from '../clinica/entidades.js';
import { HORARIO_CLINICA } from '../clinica/clinica.service.js';
import { Conversacion } from '../conversaciones/conversacion.entity.js';
import { ClienteIsp, Cobertura, Factura, Plan, Ticket } from '../isp/entidades.js';
import { Caso, ClienteLegal, Consulta } from '../legal/entidades.js';
import { HORARIO_BUFETE } from '../legal/legal.service.js';

// Todos los nombres, documentos y teléfonos son inventados. Los documentos de
// prueba que conviene usar en una demo están en el README.

const NOMBRES = ['Laura', 'Andrés', 'Camila', 'Julián', 'Valentina', 'Santiago', 'Mariana', 'Felipe',
  'Daniela', 'Sebastián', 'Natalia', 'Mateo', 'Paula', 'Nicolás', 'Sofía', 'Diego', 'Juliana', 'Tomás'];
const APELLIDOS = ['Gómez', 'Rodríguez', 'Martínez', 'López', 'Herrera', 'Castro', 'Vargas', 'Rojas',
  'Moreno', 'Jiménez', 'Torres', 'Ramírez', 'Suárez', 'Ortiz', 'Cárdenas', 'Mejía'];

/** Fecha de hoy en Bogotá, desplazada `dias`, como "AAAA-MM-DD". */
export function fechaBogota(dias = 0): string {
  const ahora = new Date(Date.now() - 5 * 3_600_000 + dias * 86_400_000);
  return ahora.toISOString().slice(0, 10);
}

@Injectable()
export class SemillaService implements OnApplicationBootstrap {
  private readonly log = new Logger('Semilla');

  constructor(private readonly ds: DataSource) {}

  async onApplicationBootstrap() {
    if (process.env.SEMILLA === 'no') return;
    if ((await this.ds.getRepository(Plan).count()) > 0) return;
    await this.sembrar();
    this.log.log('Datos ficticios cargados');
  }

  async sembrar() {
    const r = crearAleatorio(2026);
    const persona = () => `${r.elegir(NOMBRES)} ${r.elegir(APELLIDOS)} ${r.elegir(APELLIDOS)}`;
    const telefono = (i: number) => `300555${String(1000 + i).slice(-4)}`;

    await this.ds.transaction(async (m) => {
      // ---------- Conecta Fibra ----------
      const planes = await m.save(Plan, [
        { nombre: 'Hogar 100', velocidadMbps: 100, precioMensual: 65000, incluyeTv: false },
        { nombre: 'Hogar 300', velocidadMbps: 300, precioMensual: 85000, incluyeTv: false },
        { nombre: 'Hogar 600', velocidadMbps: 600, precioMensual: 110000, incluyeTv: false },
        { nombre: 'Hogar 300 + TV', velocidadMbps: 300, precioMensual: 120000, incluyeTv: true },
      ]);
      const municipios: Record<string, string[]> = {
        'Chía': ['Centro', 'Samaria', 'Fagua'],
        'Cajicá': ['Centro', 'Capellanía', 'Granjitas'],
        'Zipaquirá': ['Centro', 'San Carlos', 'Algarra'],
        'Sopó': ['Centro', 'La Diana'],
      };
      await m.save(Cobertura, Object.entries(municipios).flatMap(([municipio, barrios]) =>
        barrios.map((barrio, i) => ({ municipio, barrio, tecnologia: i === barrios.length - 1 ? 'radio' : 'fibra' }))));

      const clientesIsp: ClienteIsp[] = [];
      for (let i = 0; i < 30; i++) {
        const municipio = r.elegir(Object.keys(municipios));
        clientesIsp.push(m.create(ClienteIsp, {
          documento: String(10_000_000 + i * 7919),
          nombre: persona(),
          telefono: telefono(i),
          municipio,
          direccion: `Calle ${r.entero(1, 40)} # ${r.entero(1, 30)}-${r.entero(10, 90)}`,
          estado: i % 9 === 4 ? 'suspendido' : 'activo',
          plan: r.elegir(planes),
        }));
      }
      await m.save(clientesIsp);

      const facturas: Partial<Factura>[] = [];
      for (const c of clientesIsp) {
        for (let k = 2; k >= 0; k--) {
          const periodo = fechaBogota(-30 * k).slice(0, 7);
          // El último mes queda pendiente en algunos; los suspendidos deben dos.
          const estado = k > 0 ? (c.estado === 'suspendido' && k === 1 ? 'vencida' : 'pagada')
            : r.siguiente() < 0.4 || c.estado === 'suspendido' ? 'pendiente' : 'pagada';
          facturas.push({ cliente: c, periodo, valor: c.plan.precioMensual, fechaVencimiento: `${periodo}-15`, estado, referenciaPago: null });
        }
      }
      await m.save(Factura, facturas);
      await m.save(Ticket, [
        { cliente: clientesIsp[1], tipo: 'lentitud', descripcion: 'La velocidad baja en la noche', estado: 'en_proceso' },
        { cliente: clientesIsp[3], tipo: 'sin_servicio', descripcion: 'Luz LOS roja en el módem', estado: 'abierto' },
        { cliente: clientesIsp[7], tipo: 'cambio_clave', descripcion: 'Solicita cambio de clave del WiFi', estado: 'resuelto' },
        { cliente: clientesIsp[12], tipo: 'traslado', descripcion: 'Traslado a otra dirección en Cajicá', estado: 'abierto' },
      ]);

      // ---------- Clínica Santa Aurora ----------
      const profesionales = await m.save(Profesional, [
        { nombre: 'Dra. Ana Lucía Prieto', especialidad: 'Medicina general' },
        { nombre: 'Dr. Ricardo Salcedo', especialidad: 'Medicina general' },
        { nombre: 'Dra. Marcela Quintero', especialidad: 'Odontología' },
        { nombre: 'Dr. Hernán Becerra', especialidad: 'Pediatría' },
        { nombre: 'Dra. Isabel Montoya', especialidad: 'Dermatología' },
      ]);
      const servicios = await m.save(Servicio, [
        { nombre: 'Consulta de medicina general', especialidad: 'Medicina general', duracionMin: 30, precio: 60000, preparacion: '' },
        { nombre: 'Control de presión arterial', especialidad: 'Medicina general', duracionMin: 30, precio: 45000, preparacion: 'No tomar café dos horas antes.' },
        { nombre: 'Limpieza dental', especialidad: 'Odontología', duracionMin: 30, precio: 90000, preparacion: '' },
        { nombre: 'Valoración odontológica', especialidad: 'Odontología', duracionMin: 30, precio: 50000, preparacion: '' },
        { nombre: 'Control de crecimiento y desarrollo', especialidad: 'Pediatría', duracionMin: 30, precio: 70000, preparacion: 'Traer el carné de vacunas.' },
        { nombre: 'Consulta de dermatología', especialidad: 'Dermatología', duracionMin: 30, precio: 120000, preparacion: 'Venir sin maquillaje ni cremas en la zona a revisar.' },
      ]);
      const pacientes = await m.save(Paciente, Array.from({ length: 25 }, (_, i) => ({
        documento: String(52_000_000 + i * 4111), nombre: persona(), telefono: telefono(100 + i), correo: null,
      })));

      const citas: Partial<CitaClinica>[] = [];
      const tomadas = new Set<string>();
      for (let n = 0; citas.length < 24 && n < 400; n++) {
        const fecha = fechaBogota(r.entero(1, 7));
        const servicio = r.elegir(servicios);
        const profesional = r.elegir(profesionales.filter((p) => p.especialidad === servicio.especialidad));
        const horas = HORARIO_CLINICA.franjas[diaSemana(fecha)] ?? [];
        if (horas.length === 0) continue;
        const hora = r.elegir(horas);
        const clave = `${profesional.id}|${fecha}|${hora}`;
        if (tomadas.has(clave)) continue;
        tomadas.add(clave);
        citas.push({ paciente: r.elegir(pacientes), servicio, profesional, fecha, hora,
          estado: r.siguiente() < 0.3 ? 'confirmada' : 'programada', canal: r.elegir(['whatsapp', 'voz', 'presencial']) });
      }
      await m.save(CitaClinica, citas);

      // ---------- Bufete Rivera & Asociados ----------
      const clientesLegal = await m.save(ClienteLegal, Array.from({ length: 12 }, (_, i) => ({
        documento: String(79_000_000 + i * 3571), nombre: persona(), telefono: telefono(200 + i),
      })));
      const actuaciones: Record<string, [string, string][]> = {
        laboral: [['radicado', 'Se radicó la demanda laboral y estamos esperando que el juzgado la admita.'],
          ['en_audiencia', 'Quedó fijada la audiencia de conciliación; le avisaremos la fecha exacta.']],
        familia: [['en_estudio', 'Estamos revisando los documentos para preparar la solicitud.'],
          ['fallo', 'El juzgado emitió fallo favorable; el abogado lo contactará para explicarle los pasos.']],
        transito: [['radicado', 'Se presentó la reclamación ante la aseguradora del vehículo.'],
          ['cerrado', 'La aseguradora pagó la indemnización y el caso quedó cerrado.']],
        civil: [['en_audiencia', 'La audiencia inicial ya se realizó; esperamos la siguiente citación.']],
      };
      await m.save(Caso, Array.from({ length: 15 }, (_, i) => {
        const area = r.elegir(Object.keys(actuaciones));
        const [estado, ultimaActuacion] = r.elegir(actuaciones[area]);
        return { cliente: clientesLegal[i % clientesLegal.length], radicado: `RA-2026-${String(101 + i).padStart(4, '0')}`,
          area, estado, ultimaActuacion, fechaActuacion: fechaBogota(-r.entero(1, 40)) };
      }));
      const consultas: Partial<Consulta>[] = [];
      for (let n = 0; consultas.length < 10 && n < 200; n++) {
        const fecha = fechaBogota(r.entero(1, 8));
        const horas = HORARIO_BUFETE.franjas[diaSemana(fecha)] ?? [];
        if (horas.length === 0) continue;
        const cliente = r.siguiente() < 0.5 ? r.elegir(clientesLegal) : null;
        consultas.push({ cliente, nombre: cliente?.nombre ?? persona(), telefono: cliente?.telefono ?? telefono(300 + n),
          area: r.elegir(Object.keys(actuaciones)), motivo: 'Consulta inicial sobre su caso', modalidad: r.elegir(['presencial', 'virtual']),
          fecha, hora: r.elegir(horas), estado: 'programada' });
      }
      await m.save(Consulta, consultas);

      // ---------- Historial de conversaciones para el panel ----------
      const categorias: Record<string, string[]> = {
        isp: ['ventas', 'soporte', 'facturacion', 'facturacion', 'soporte'],
        clinica: ['agendamiento', 'agendamiento', 'reprogramacion', 'informacion'],
        legal: ['consulta_caso', 'agendamiento', 'informacion'],
      };
      const resumenes: Record<string, string> = {
        ventas: 'Preguntó por planes y cobertura en su barrio', soporte: 'Reportó fallas en el servicio y se revisó el equipo',
        facturacion: 'Consultó su saldo y envió comprobante de pago', agendamiento: 'Agendó una cita',
        reprogramacion: 'Movió su cita a otro día', informacion: 'Pidió horarios y requisitos',
        consulta_caso: 'Preguntó por el estado de su proceso',
      };
      const conversaciones: Partial<Conversacion>[] = [];
      for (let i = 0; i < 180; i++) {
        const sector = r.elegir(['isp', 'isp', 'clinica', 'clinica', 'legal']);
        const categoria = r.elegir(categorias[sector]);
        const x = r.siguiente();
        conversaciones.push({
          sector, categoria, canal: sector === 'isp' ? 'whatsapp' : r.elegir(['whatsapp', 'whatsapp', 'voz']),
          contacto: `******${String(1000 + i).slice(-4)}`,
          resultado: x < 0.74 ? 'resuelto' : x < 0.93 ? 'transferido' : 'abandonado',
          resumen: resumenes[categoria], mensajes: r.entero(3, 24),
          creadaEn: new Date(Date.now() - r.entero(0, 29) * 86_400_000 - r.entero(0, 600) * 60_000),
        });
      }
      await m.save(Conversacion, conversaciones);
    });
  }
}
