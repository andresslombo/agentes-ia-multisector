import { Controller, Get, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule, type TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ENTIDADES_CLINICA } from './clinica/entidades.js';
import { ClinicaModule } from './clinica/clinica.module.js';
import { ApiKeyGuard } from './common/api-key.guard.js';
import { Conversacion } from './conversaciones/conversacion.entity.js';
import { ConversacionesModule } from './conversaciones/conversaciones.module.js';
import { ENTIDADES_ISP } from './isp/entidades.js';
import { IspModule } from './isp/isp.module.js';
import { ENTIDADES_LEGAL } from './legal/entidades.js';
import { LegalModule } from './legal/legal.module.js';
import { SemillaService } from './semilla/semilla.service.js';

const ENTIDADES = [...ENTIDADES_ISP, ...ENTIDADES_CLINICA, ...ENTIDADES_LEGAL, Conversacion];

/**
 * Con DATABASE_URL usa PostgreSQL (así corre en Docker Compose). Sin ella usa
 * una base en memoria, para arrancar la API o correr las pruebas sin instalar
 * nada. En ambos casos el esquema se crea solo: es una demo que se resiembra.
 */
export function opcionesBaseDatos(): TypeOrmModuleOptions {
  const url = process.env.DATABASE_URL;
  if (url) return { type: 'postgres', url, entities: ENTIDADES, synchronize: true };
  return { type: 'sqljs', entities: ENTIDADES, synchronize: true, autoSave: false };
}

@Controller()
class HealthController {
  @Get('health')
  health() {
    return { ok: true };
  }
}

@Module({
  imports: [
    TypeOrmModule.forRootAsync({ useFactory: opcionesBaseDatos }),
    IspModule,
    ClinicaModule,
    LegalModule,
    ConversacionesModule,
  ],
  controllers: [HealthController],
  providers: [SemillaService, { provide: APP_GUARD, useClass: ApiKeyGuard }],
})
export class AppModule {}
