import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

// Conecta Fibra: proveedor de internet ficticio.

@Entity('isp_planes')
export class Plan {
  @PrimaryGeneratedColumn() id: number;
  @Column() nombre: string;
  @Column() velocidadMbps: number;
  @Column() precioMensual: number;
  @Column({ default: false }) incluyeTv: boolean;
}

@Entity('isp_cobertura')
export class Cobertura {
  @PrimaryGeneratedColumn() id: number;
  @Column() municipio: string;
  @Column() barrio: string;
  /** "fibra" donde hay red propia, "radio" donde llega por enlace inalámbrico. */
  @Column() tecnologia: string;
}

@Entity('isp_clientes')
export class ClienteIsp {
  @PrimaryGeneratedColumn() id: number;
  @Column({ unique: true }) documento: string;
  @Column() nombre: string;
  @Column() telefono: string;
  @Column() municipio: string;
  @Column() direccion: string;
  /** activo | suspendido | retirado */
  @Column() estado: string;
  @ManyToOne(() => Plan, { eager: true }) plan: Plan;
}

@Entity('isp_facturas')
export class Factura {
  @PrimaryGeneratedColumn() id: number;
  @ManyToOne(() => ClienteIsp, { onDelete: 'CASCADE' }) cliente: ClienteIsp;
  /** Mes facturado, "2026-10". */
  @Column() periodo: string;
  @Column() valor: number;
  @Column() fechaVencimiento: string;
  /** pagada | pendiente | vencida | en_verificacion */
  @Column() estado: string;
  /** Referencia del comprobante que reportó el cliente, si la hay. */
  @Column({ type: 'varchar', nullable: true }) referenciaPago: string | null;
}

@Entity('isp_tickets')
export class Ticket {
  @PrimaryGeneratedColumn() id: number;
  @ManyToOne(() => ClienteIsp, { onDelete: 'CASCADE', eager: true }) cliente: ClienteIsp;
  /** sin_servicio | lentitud | intermitencia | cambio_clave | traslado | otro */
  @Column() tipo: string;
  @Column({ type: 'text' }) descripcion: string;
  /** abierto | en_proceso | resuelto */
  @Column({ default: 'abierto' }) estado: string;
  @CreateDateColumn() creadoEn: Date;
}

export const ENTIDADES_ISP = [Plan, Cobertura, ClienteIsp, Factura, Ticket];
