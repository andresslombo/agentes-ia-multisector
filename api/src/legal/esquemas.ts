import { z } from 'zod';

const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Usa el formato AAAA-MM-DD');
const hora = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Usa el formato HH:mm');
const area = z.enum(['laboral', 'familia', 'transito', 'civil']);

export const documentoQuery = z.object({ documento: z.string().trim().min(5).max(15) });
export type DocumentoQuery = z.infer<typeof documentoQuery>;

export const fechaQuery = z.object({ fecha });
export type FechaQuery = z.infer<typeof fechaQuery>;

export const agendarConsulta = z.object({
  // El agente manda el documento vacío cuando la persona aún no es cliente.
  documento: z.preprocess((v) => (v === '' ? undefined : v), z.string().trim().min(5).optional()),
  nombre: z.string().trim().min(3),
  telefono: z.string().trim().min(7),
  area,
  motivo: z.string().trim().min(5).max(1000),
  modalidad: z.enum(['presencial', 'virtual']),
  fecha,
  hora,
});
export type AgendarConsulta = z.infer<typeof agendarConsulta>;

export const telefonoQuery = z.object({ telefono: z.string().trim().min(7).optional() });
export type TelefonoQuery = z.infer<typeof telefonoQuery>;

export const actualizarConsulta = z.discriminatedUnion('accion', [
  z.object({ accion: z.literal('confirmar') }),
  z.object({ accion: z.literal('cancelar') }),
  z.object({ accion: z.literal('reprogramar'), fecha, hora }),
]);
export type ActualizarConsulta = z.infer<typeof actualizarConsulta>;
