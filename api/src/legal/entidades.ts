import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

// Bufete Rivera & Asociados: firma de abogados ficticia.

@Entity('legal_clientes')
export class ClienteLegal {
  @PrimaryGeneratedColumn() id: number;
  @Column({ unique: true }) documento: string;
  @Column() nombre: string;
  @Column() telefono: string;
}

@Entity('legal_casos')
export class Caso {
  @PrimaryGeneratedColumn() id: number;
  @ManyToOne(() => ClienteLegal, { eager: true, onDelete: 'CASCADE' }) cliente: ClienteLegal;
  @Column({ unique: true }) radicado: string;
  /** laboral | familia | transito | civil */
  @Column() area: string;
  /** en_estudio | radicado | en_audiencia | fallo | cerrado */
  @Column() estado: string;
  /** Texto que el agente puede leerle al cliente tal cual, sin lenguaje interno. */
  @Column({ type: 'text' }) ultimaActuacion: string;
  @Column() fechaActuacion: string;
}

@Entity('legal_consultas')
export class Consulta {
  @PrimaryGeneratedColumn() id: number;
  /** Nulo cuando quien agenda todavía no es cliente del bufete. */
  @ManyToOne(() => ClienteLegal, { eager: true, nullable: true, onDelete: 'SET NULL' }) cliente: ClienteLegal | null;
  @Column() nombre: string;
  @Column() telefono: string;
  @Column() area: string;
  @Column({ type: 'text' }) motivo: string;
  /** presencial | virtual */
  @Column() modalidad: string;
  @Column() fecha: string;
  @Column() hora: string;
  /** programada | confirmada | cancelada | atendida */
  @Column({ default: 'programada' }) estado: string;
  @CreateDateColumn() creadaEn: Date;
}

export const ENTIDADES_LEGAL = [ClienteLegal, Caso, Consulta];
