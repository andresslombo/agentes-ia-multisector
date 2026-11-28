import { z } from 'zod';

const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Usa el formato AAAA-MM-DD');
const hora = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Usa el formato HH:mm');

export const documentoQuery = z.object({ documento: z.string().trim().min(5).max(15) });
export type DocumentoQuery = z.infer<typeof documentoQuery>;

export const registrarPaciente = z.object({
  documento: z.string().trim().min(5).max(15),
  nombre: z.string().trim().min(3),
  telefono: z.string().trim().min(7),
  correo: z.email().optional(),
});
export type RegistrarPaciente = z.infer<typeof registrarPaciente>;

export const disponibilidadQuery = z.object({ especialidad: z.string().trim().min(3), fecha });
export type DisponibilidadQuery = z.infer<typeof disponibilidadQuery>;

export const agendarCita = z.object({
  documento: z.string().trim().min(5),
  servicioId: z.coerce.number().int().positive(),
  profesionalId: z.coerce.number().int().positive(),
  fecha,
  hora,
  canal: z.enum(['whatsapp', 'voz', 'presencial']).default('whatsapp'),
});
export type AgendarCita = z.infer<typeof agendarCita>;

export const actualizarCita = z.discriminatedUnion('accion', [
  z.object({ accion: z.literal('confirmar') }),
  z.object({ accion: z.literal('cancelar') }),
  z.object({ accion: z.literal('reprogramar'), fecha, hora }),
]);
export type ActualizarCita = z.infer<typeof actualizarCita>;

export const fechaQuery = z.object({ fecha });
export type FechaQuery = z.infer<typeof fechaQuery>;
