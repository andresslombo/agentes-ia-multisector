import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ClinicaService } from './clinica.service.js';
import {
  actualizarCita,
  type ActualizarCita,
  agendarCita,
  type AgendarCita,
  disponibilidadQuery,
  type DisponibilidadQuery,
  documentoQuery,
  type DocumentoQuery,
  fechaQuery,
  type FechaQuery,
  registrarPaciente,
  type RegistrarPaciente,
} from './esquemas.js';

@Controller('clinica')
export class ClinicaController {
  constructor(private readonly clinica: ClinicaService) {}

  @Get('servicios')
  servicios() {
    return this.clinica.listarServicios();
  }

  @Get('pacientes')
  paciente(@Query({ schema: documentoQuery }) q: DocumentoQuery) {
    return this.clinica.buscarPaciente(q.documento);
  }

  @Post('pacientes')
  registrar(@Body({ schema: registrarPaciente }) body: RegistrarPaciente) {
    return this.clinica.registrarPaciente(body);
  }

  @Get('disponibilidad')
  disponibilidad(@Query({ schema: disponibilidadQuery }) q: DisponibilidadQuery) {
    return this.clinica.disponibilidad(q);
  }

  @Post('citas')
  agendar(@Body({ schema: agendarCita }) body: AgendarCita) {
    return this.clinica.agendar(body);
  }

  @Get('citas')
  citas(@Query({ schema: documentoQuery.partial() }) q: Partial<DocumentoQuery>) {
    return q.documento ? this.clinica.citasDePaciente(q.documento) : this.clinica.listarCitas();
  }

  @Get('citas/por-confirmar')
  porConfirmar(@Query({ schema: fechaQuery }) q: FechaQuery) {
    return this.clinica.pendientesDeConfirmar(q.fecha);
  }

  @Patch('citas/:id')
  actualizar(@Param('id', ParseIntPipe) id: number, @Body({ schema: actualizarCita }) body: ActualizarCita) {
    return this.clinica.actualizar(id, body);
  }
}
