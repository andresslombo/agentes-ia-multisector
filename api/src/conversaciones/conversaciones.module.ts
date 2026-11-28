import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Conversacion } from './conversacion.entity.js';
import { ConversacionesController } from './conversaciones.controller.js';
import { ConversacionesService } from './conversaciones.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Conversacion])],
  controllers: [ConversacionesController],
  providers: [ConversacionesService],
})
export class ConversacionesModule {}
