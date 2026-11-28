import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThanOrEqual, Repository } from 'typeorm';
import { Conversacion } from './conversacion.entity.js';
import type { ListarConversaciones, MetricasQuery, RegistrarConversacion } from './esquemas.js';

/** Deja visibles solo los últimos 4 dígitos: "+57 300 123 4567" pasa a "******4567". */
export function enmascarar(contacto: string): string {
  const digitos = contacto.replace(/\D/g, '');
  return digitos.length <= 4 ? '****' : `${'*'.repeat(6)}${digitos.slice(-4)}`;
}

const contar = <T>(filas: T[], clave: (f: T) => string) =>
  filas.reduce<Record<string, number>>((acc, f) => {
    acc[clave(f)] = (acc[clave(f)] ?? 0) + 1;
    return acc;
  }, {});

@Injectable()
export class ConversacionesService {
  constructor(@InjectRepository(Conversacion) private repo: Repository<Conversacion>) {}

  registrar(datos: RegistrarConversacion) {
    return this.repo.save(this.repo.create({ ...datos, contacto: enmascarar(datos.contacto) }));
  }

  listar({ sector, limite }: ListarConversaciones) {
    return this.repo.find({
      where: sector ? { sector } : {},
      order: { creadaEn: 'DESC' },
      take: limite,
    });
  }

  /**
   * Métricas de los últimos `dias`. Se calculan en memoria sobre las filas del
   * periodo: el volumen de una demo es pequeño y así la misma lógica sirve igual
   * en PostgreSQL que en la base en memoria de las pruebas.
   */
  async metricas({ dias, sector }: MetricasQuery) {
    const desde = new Date(Date.now() - dias * 86_400_000);
    const filas = await this.repo.find({
      where: { creadaEn: MoreThanOrEqual(desde), ...(sector ? { sector } : {}) },
    });
    const total = filas.length;
    const resueltas = filas.filter((f) => f.resultado === 'resuelto').length;
    const porDia = contar(filas, (f) => new Date(f.creadaEn).toISOString().slice(0, 10));

    return {
      dias,
      total,
      tasaResolucion: total ? Math.round((resueltas / total) * 1000) / 10 : null,
      porSector: contar(filas, (f) => f.sector),
      porCategoria: contar(filas, (f) => f.categoria),
      porResultado: contar(filas, (f) => f.resultado),
      porCanal: contar(filas, (f) => f.canal),
      serie: Object.entries(porDia)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([fecha, conversaciones]) => ({ fecha, conversaciones })),
    };
  }
}
