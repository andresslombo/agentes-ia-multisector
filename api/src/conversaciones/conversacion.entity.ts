import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

// Una fila por conversación terminada. La escribe n8n al cierre de cada chat o
// llamada; el panel la usa para las métricas.
@Entity('conversaciones')
export class Conversacion {
  @PrimaryGeneratedColumn() id: number;
  /** isp | clinica | legal */
  @Column() sector: string;
  /** whatsapp | voz | web */
  @Column() canal: string;
  /** Contacto enmascarado: el panel nunca muestra el número completo. */
  @Column() contacto: string;
  /** Lo que decidió el clasificador: ventas, soporte, facturacion, agendamiento... */
  @Column() categoria: string;
  /** resuelto | transferido | abandonado */
  @Column() resultado: string;
  @Column({ type: 'text' }) resumen: string;
  @Column({ default: 0 }) mensajes: number;
  @CreateDateColumn() creadaEn: Date;
}
