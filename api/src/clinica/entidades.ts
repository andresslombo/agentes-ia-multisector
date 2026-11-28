import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

// Clínica Santa Aurora: clínica ficticia de consulta externa.

@Entity('clinica_pacientes')
export class Paciente {
  @PrimaryGeneratedColumn() id: number;
  @Column({ unique: true }) documento: string;
  @Column() nombre: string;
  @Column() telefono: string;
  @Column({ type: 'varchar', nullable: true }) correo: string | null;
}

@Entity('clinica_profesionales')
export class Profesional {
  @PrimaryGeneratedColumn() id: number;
  @Column() nombre: string;
  @Column() especialidad: string;
}

@Entity('clinica_servicios')
export class Servicio {
  @PrimaryGeneratedColumn() id: number;
  @Column() nombre: string;
  @Column() especialidad: string;
  @Column() duracionMin: number;
  @Column() precio: number;
  /** Indicaciones que el agente debe leer al agendar (ayuno, documentos...). */
  @Column({ type: 'text', default: '' }) preparacion: string;
}

@Entity('clinica_citas')
export class CitaClinica {
  @PrimaryGeneratedColumn() id: number;
  @ManyToOne(() => Paciente, { eager: true, onDelete: 'CASCADE' }) paciente: Paciente;
  @ManyToOne(() => Profesional, { eager: true }) profesional: Profesional;
  @ManyToOne(() => Servicio, { eager: true }) servicio: Servicio;
  @Column() fecha: string;
  @Column() hora: string;
  /** programada | confirmada | cancelada | asistio */
  @Column({ default: 'programada' }) estado: string;
  /** whatsapp | voz | presencial */
  @Column({ default: 'whatsapp' }) canal: string;
  @CreateDateColumn() creadaEn: Date;
}

export const ENTIDADES_CLINICA = [Paciente, Profesional, Servicio, CitaClinica];
