import { z } from 'zod';

const sector = z.enum(['isp', 'clinica', 'legal']);

export const registrarConversacion = z.object({
  sector,
  canal: z.enum(['whatsapp', 'voz', 'web']),
  contacto: z.string().trim().min(4),
  categoria: z.string().trim().min(3).max(40),
  resultado: z.enum(['resuelto', 'transferido', 'abandonado']),
  resumen: z.string().trim().min(3).max(2000),
  mensajes: z.coerce.number().int().min(0).default(0),
});
export type RegistrarConversacion = z.infer<typeof registrarConversacion>;

export const listarConversaciones = z.object({
  sector: sector.optional(),
  limite: z.coerce.number().int().min(1).max(500).default(50),
});
export type ListarConversaciones = z.infer<typeof listarConversaciones>;

export const metricasQuery = z.object({
  dias: z.coerce.number().int().min(1).max(365).default(30),
  sector: sector.optional(),
});
export type MetricasQuery = z.infer<typeof metricasQuery>;
