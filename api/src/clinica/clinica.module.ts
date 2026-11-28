import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClinicaController } from './clinica.controller.js';
import { ClinicaService } from './clinica.service.js';
import { ENTIDADES_CLINICA } from './entidades.js';

@Module({
  imports: [TypeOrmModule.forFeature(ENTIDADES_CLINICA)],
  controllers: [ClinicaController],
  providers: [ClinicaService],
})
export class ClinicaModule {}
