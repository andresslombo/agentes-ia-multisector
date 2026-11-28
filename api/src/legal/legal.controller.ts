import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { LegalService } from './legal.service.js';
import {
  actualizarConsulta,
  type ActualizarConsulta,
  agendarConsulta,
  type AgendarConsulta,
  documentoQuery,
  type DocumentoQuery,
  fechaQuery,
  type FechaQuery,
  telefonoQuery,
  type TelefonoQuery,
} from './esquemas.js';

@Controller('legal')
export class LegalController {
  constructor(private readonly legal: LegalService) {}

  @Get('clientes')
  cliente(@Query({ schema: documentoQuery }) q: DocumentoQuery) {
    return this.legal.buscarCliente(q.documento);
  }

  @Get('casos')
  casos(@Query({ schema: documentoQuery }) q: DocumentoQuery) {
    return this.legal.casosDeCliente(q.documento);
  }

  @Get('disponibilidad')
  disponibilidad(@Query({ schema: fechaQuery }) q: FechaQuery) {
    return this.legal.disponibilidad(q.fecha);
  }

  @Post('consultas')
  agendar(@Body({ schema: agendarConsulta }) body: AgendarConsulta) {
    return this.legal.agendar(body);
  }

  @Get('consultas')
  consultas(@Query({ schema: telefonoQuery }) q: TelefonoQuery) {
    return this.legal.consultasPorTelefono(q.telefono);
  }

  @Patch('consultas/:id')
  actualizar(@Param('id', ParseIntPipe) id: number, @Body({ schema: actualizarConsulta }) body: ActualizarConsulta) {
    return this.legal.actualizar(id, body);
  }
}
