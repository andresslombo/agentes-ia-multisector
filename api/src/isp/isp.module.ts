import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ENTIDADES_ISP } from './entidades.js';
import { IspController } from './isp.controller.js';
import { IspService } from './isp.service.js';

@Module({
  imports: [TypeOrmModule.forFeature(ENTIDADES_ISP)],
  controllers: [IspController],
  providers: [IspService],
})
export class IspModule {}
