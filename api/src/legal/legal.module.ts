import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ENTIDADES_LEGAL } from './entidades.js';
import { LegalController } from './legal.controller.js';
import { LegalService } from './legal.service.js';

@Module({
  imports: [TypeOrmModule.forFeature(ENTIDADES_LEGAL)],
  controllers: [LegalController],
  providers: [LegalService],
})
export class LegalModule {}
