import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Not, Repository } from 'typeorm';
import { franjasLibres, type Horario, rango } from '../common/agenda.js';
import { CitaClinica, Paciente, Profesional, Servicio } from './entidades.js';
import type { ActualizarCita, AgendarCita, DisponibilidadQuery, RegistrarPaciente } from './esquemas.js';

// Lunes a viernes en dos jornadas y sábado en la mañana, citas de 30 minutos.
// Cada profesional atiende a una persona por franja.
export const HORARIO_CLINICA: Horario = {
  franjas: {
    1: [...rango('08:00', '12:00', 30), ...rango('14:00', '17:00', 30)],
    2: [...rango('08:00', '12:00', 30), ...rango('14:00', '17:00', 30)],
    3: [...rango('08:00', '12:00', 30), ...rango('14:00', '17:00', 30)],
    4: [...rango('08:00', '12:00', 30), ...rango('14:00', '17:00', 30)],
    5: [...rango('08:00', '12:00', 30), ...rango('14:00', '17:00', 30)],
    6: rango('08:00', '11:00', 30),
  },
  capacidad: 1,
};

const ACTIVAS = ['programada', 'confirmada'];

@Injectable()
export class ClinicaService {
  constructor(
    @InjectRepository(Paciente) private pacientes: Repository<Paciente>,
    @InjectRepository(Profesional) private profesionales: Repository<Profesional>,
    @InjectRepository(Servicio) private servicios: Repository<Servicio>,
    @InjectRepository(CitaClinica) private citas: Repository<CitaClinica>,
  ) {}

  listarServicios() {
    return this.servicios.find({ order: { especialidad: 'ASC', nombre: 'ASC' } });
  }

  async buscarPaciente(documento: string) {
    const paciente = await this.pacientes.findOne({ where: { documento } });
    if (!paciente) throw new NotFoundException('No hay un paciente con ese documento');
    return paciente;
  }

  async registrarPaciente(datos: RegistrarPaciente) {
    if (await this.pacientes.exists({ where: { documento: datos.documento } })) {
      throw new ConflictException('Ese documento ya está registrado');
    }
    return this.pacientes.save(this.pacientes.create({ ...datos, correo: datos.correo ?? null }));
  }

  private async horasOcupadas(profesionalId: number, fecha: string, excluirCitaId?: number) {
    const citas = await this.citas.find({
      where: {
        profesional: { id: profesionalId },
        fecha,
        estado: In(ACTIVAS),
        ...(excluirCitaId ? { id: Not(excluirCitaId) } : {}),
      },
    });
    return citas.map((c) => c.hora);
  }

  /** Franjas libres por profesional de una especialidad en una fecha. */
  async disponibilidad({ especialidad, fecha }: DisponibilidadQuery) {
    const profesionales = await this.profesionales.find({ where: { especialidad } });
    if (profesionales.length === 0) throw new NotFoundException(`No hay profesionales de ${especialidad}`);
    return Promise.all(
      profesionales.map(async (p) => ({
        profesionalId: p.id,
        profesional: p.nombre,
        horas: franjasLibres(fecha, HORARIO_CLINICA, await this.horasOcupadas(p.id, fecha)).map((f) => f.hora),
      })),
    );
  }

  private async exigirFranjaLibre(profesionalId: number, fecha: string, hora: string, excluirCitaId?: number) {
    const libres = franjasLibres(fecha, HORARIO_CLINICA, await this.horasOcupadas(profesionalId, fecha, excluirCitaId));
    if (!libres.some((f) => f.hora === hora)) {
      throw new ConflictException(`La franja ${fecha} ${hora} no está disponible`);
    }
  }

  async agendar(datos: AgendarCita) {
    const paciente = await this.buscarPaciente(datos.documento);
    const servicio = await this.servicios.findOne({ where: { id: datos.servicioId } });
    if (!servicio) throw new NotFoundException('El servicio no existe');
    const profesional = await this.profesionales.findOne({ where: { id: datos.profesionalId } });
    if (!profesional) throw new NotFoundException('El profesional no existe');
    if (profesional.especialidad !== servicio.especialidad) {
      throw new BadRequestException(`${profesional.nombre} no atiende ${servicio.especialidad}`);
    }
    await this.exigirFranjaLibre(profesional.id, datos.fecha, datos.hora);
    return this.citas.save(
      this.citas.create({ paciente, servicio, profesional, fecha: datos.fecha, hora: datos.hora, canal: datos.canal }),
    );
  }

  async citasDePaciente(documento: string) {
    const paciente = await this.buscarPaciente(documento);
    return this.citas.find({
      where: { paciente: { id: paciente.id }, estado: In(ACTIVAS) },
      order: { fecha: 'ASC', hora: 'ASC' },
    });
  }

  async actualizar(id: number, cambio: ActualizarCita) {
    const cita = await this.citas.findOne({ where: { id } });
    if (!cita) throw new NotFoundException('La cita no existe');
    if (!ACTIVAS.includes(cita.estado)) throw new BadRequestException(`La cita está ${cita.estado}`);

    if (cambio.accion === 'confirmar') cita.estado = 'confirmada';
    if (cambio.accion === 'cancelar') cita.estado = 'cancelada';
    if (cambio.accion === 'reprogramar') {
      await this.exigirFranjaLibre(cita.profesional.id, cambio.fecha, cambio.hora, cita.id);
      Object.assign(cita, { fecha: cambio.fecha, hora: cambio.hora, estado: 'programada' });
    }
    return this.citas.save(cita);
  }

  /** Lista para la campaña saliente de confirmación por voz del día anterior. */
  pendientesDeConfirmar(fecha: string) {
    return this.citas.find({ where: { fecha, estado: 'programada' }, order: { hora: 'ASC' } });
  }

  listarCitas() {
    return this.citas.find({ order: { fecha: 'DESC', hora: 'DESC' }, take: 100 });
  }
}
