import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ConversacionesService } from './conversaciones.service.js';
import {
  listarConversaciones,
  type ListarConversaciones,
  metricasQuery,
  type MetricasQuery,
  registrarConversacion,
  type RegistrarConversacion,
} from './esquemas.js';

@Controller()
export class ConversacionesController {
  constructor(private readonly conversaciones: ConversacionesService) {}

  @Post('conversaciones')
  registrar(@Body({ schema: registrarConversacion }) body: RegistrarConversacion) {
    return this.conversaciones.registrar(body);
  }

  @Get('conversaciones')
  listar(@Query({ schema: listarConversaciones }) q: ListarConversaciones) {
    return this.conversaciones.listar(q);
  }

  @Get('metricas')
  metricas(@Query({ schema: metricasQuery }) q: MetricasQuery) {
    return this.conversaciones.metricas(q);
  }
}
