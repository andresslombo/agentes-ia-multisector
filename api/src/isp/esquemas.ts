import { z } from 'zod';

export const documentoQuery = z.object({ documento: z.string().trim().min(5).max(15) });
export type DocumentoQuery = z.infer<typeof documentoQuery>;

export const coberturaQuery = z.object({
  municipio: z.string().trim().min(2),
  barrio: z.string().trim().optional(),
});
export type CoberturaQuery = z.infer<typeof coberturaQuery>;

export const crearTicket = z.object({
  documento: z.string().trim().min(5),
  tipo: z.enum(['sin_servicio', 'lentitud', 'intermitencia', 'cambio_clave', 'traslado', 'otro']),
  descripcion: z.string().trim().min(5).max(1000),
});
export type CrearTicket = z.infer<typeof crearTicket>;

export const reportarPago = z.object({
  facturaId: z.coerce.number().int().positive(),
  referencia: z.string().trim().min(4).max(40),
  valor: z.coerce.number().positive(),
});
export type ReportarPago = z.infer<typeof reportarPago>;
