import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Not, Repository } from 'typeorm';
import { franjasLibres, type Horario, rango } from '../common/agenda.js';
import { Caso, ClienteLegal, Consulta } from './entidades.js';
import type { ActualizarConsulta, AgendarConsulta } from './esquemas.js';

// Consultas de una hora entre semana y tres franjas cortas el sábado.
// Atienden tres abogados, así que caben tres consultas por franja.
export const HORARIO_BUFETE: Horario = {
  franjas: {
    1: [...rango('09:00', '12:00', 60), ...rango('14:00', '17:00', 60)],
    2: [...rango('09:00', '12:00', 60), ...rango('14:00', '17:00', 60)],
    3: [...rango('09:00', '12:00', 60), ...rango('14:00', '17:00', 60)],
    4: [...rango('09:00', '12:00', 60), ...rango('14:00', '17:00', 60)],
    5: [...rango('09:00', '12:00', 60), ...rango('14:00', '17:00', 60)],
    6: ['11:00', '11:30', '12:00'],
  },
  capacidad: 3,
};

const ACTIVAS = ['programada', 'confirmada'];

@Injectable()
export class LegalService {
  constructor(
    @InjectRepository(ClienteLegal) private clientes: Repository<ClienteLegal>,
    @InjectRepository(Caso) private casos: Repository<Caso>,
    @InjectRepository(Consulta) private consultas: Repository<Consulta>,
  ) {}

  async buscarCliente(documento: string) {
    const cliente = await this.clientes.findOne({ where: { documento } });
    if (!cliente) throw new NotFoundException('No hay un cliente con ese documento');
    return cliente;
  }

  async casosDeCliente(documento: string) {
    const cliente = await this.buscarCliente(documento);
    return this.casos.find({ where: { cliente: { id: cliente.id } }, order: { fechaActuacion: 'DESC' } });
  }

  private async horasOcupadas(fecha: string, excluirId?: number) {
    const consultas = await this.consultas.find({
      where: { fecha, estado: In(ACTIVAS), ...(excluirId ? { id: Not(excluirId) } : {}) },
    });
    return consultas.map((c) => c.hora);
  }

  async disponibilidad(fecha: string) {
    return franjasLibres(fecha, HORARIO_BUFETE, await this.horasOcupadas(fecha));
  }

  private async exigirFranjaLibre(fecha: string, hora: string, excluirId?: number) {
    const libres = franjasLibres(fecha, HORARIO_BUFETE, await this.horasOcupadas(fecha, excluirId));
    if (!libres.some((f) => f.hora === hora)) {
      throw new ConflictException(`No quedan cupos el ${fecha} a las ${hora}`);
    }
  }

  async agendar(datos: AgendarConsulta) {
    await this.exigirFranjaLibre(datos.fecha, datos.hora);
    // Si quien escribe ya es cliente, la consulta queda unida a su historial.
    const cliente = datos.documento
      ? await this.clientes.findOne({ where: { documento: datos.documento } })
      : null;
    const { documento: _documento, ...resto } = datos;
    return this.consultas.save(this.consultas.create({ ...resto, cliente }));
  }

  consultasPorTelefono(telefono?: string) {
    return this.consultas.find({
      where: telefono ? { telefono, estado: In(ACTIVAS) } : {},
      order: { fecha: 'DESC', hora: 'DESC' },
      take: 100,
    });
  }

  async actualizar(id: number, cambio: ActualizarConsulta) {
    const consulta = await this.consultas.findOne({ where: { id } });
    if (!consulta) throw new NotFoundException('La consulta no existe');
    if (!ACTIVAS.includes(consulta.estado)) throw new BadRequestException(`La consulta está ${consulta.estado}`);

    if (cambio.accion === 'confirmar') consulta.estado = 'confirmada';
    if (cambio.accion === 'cancelar') consulta.estado = 'cancelada';
    if (cambio.accion === 'reprogramar') {
      await this.exigirFranjaLibre(cambio.fecha, cambio.hora, consulta.id);
      Object.assign(consulta, { fecha: cambio.fecha, hora: cambio.hora, estado: 'programada' });
    }
    return this.consultas.save(consulta);
  }
}
