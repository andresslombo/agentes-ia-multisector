import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { IspService } from './isp.service.js';
import {
  coberturaQuery,
  type CoberturaQuery,
  crearTicket,
  type CrearTicket,
  documentoQuery,
  type DocumentoQuery,
  reportarPago,
  type ReportarPago,
} from './esquemas.js';

// Cada ruta es una herramienta que usan los agentes de n8n.
@Controller('isp')
export class IspController {
  constructor(private readonly isp: IspService) {}

  @Get('planes')
  planes() {
    return this.isp.listarPlanes();
  }

  @Get('cobertura')
  cobertura(@Query({ schema: coberturaQuery }) q: CoberturaQuery) {
    return this.isp.consultarCobertura(q);
  }

  @Get('clientes')
  cliente(@Query({ schema: documentoQuery }) q: DocumentoQuery) {
    return this.isp.buscarCliente(q.documento);
  }

  @Get('estado-cuenta')
  estadoCuenta(@Query({ schema: documentoQuery }) q: DocumentoQuery) {
    return this.isp.estadoDeCuenta(q.documento);
  }

  @Post('pagos')
  pago(@Body({ schema: reportarPago }) body: ReportarPago) {
    return this.isp.reportarPago(body);
  }

  @Post('tickets')
  ticket(@Body({ schema: crearTicket }) body: CrearTicket) {
    return this.isp.crearTicket(body);
  }

  @Get('tickets')
  tickets() {
    return this.isp.listarTickets();
  }
}
