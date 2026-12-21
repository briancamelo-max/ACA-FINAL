import { z } from 'zod';

export const SPECIALTIES = [
  'Redes',
  'Hardware',
  'Software',
  'Seguridad',
  'Base de Datos',
  'Soporte General',
] as const;

export const TECH_LEVELS = ['N1', 'N2', 'N3'] as const;

export const TICKET_CATEGORIES = [
  'Redes',
  'Hardware',
  'Software',
  'Seguridad',
  'Base de Datos',
  'Acceso',
] as const;

export const TICKET_PRIORITIES = ['critica', 'alta', 'media', 'baja'] as const;

export const TICKET_STATUSES = [
  'abierto',
  'en_progreso',
  'en_espera',
  'resuelto',
  'cerrado',
] as const;

export const idParamSchema = z.object({
  id: z.coerce
    .number()
    .int('El identificador debe ser un número entero.')
    .positive('El identificador debe ser mayor que cero.'),
});

const optionalDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener el formato YYYY-MM-DD.')
  .nullable()
  .optional()
  .or(z.literal('').transform(() => null));

export const createTechnicianSchema = z.object({
  employeeCode: z
    .string()
    .trim()
    .min(3, 'El código debe tener al menos 3 caracteres.')
    .max(30, 'El código no puede superar 30 caracteres.')
    .regex(/^[A-Za-z0-9-]+$/, 'El código solo admite letras, números y guiones.'),
  fullName: z
    .string()
    .trim()
    .min(3, 'El nombre completo debe tener al menos 3 caracteres.')
    .max(100, 'El nombre no puede superar 100 caracteres.'),
  email: z
    .string()
    .trim()
    .email('Ingresa un correo electrónico válido.')
    .max(120, 'El correo no puede superar 120 caracteres.'),
  phone: z
    .string()
    .trim()
    .max(30, 'El teléfono no puede superar 30 caracteres.')
    .optional()
    .default(''),
  specialty: z.enum(SPECIALTIES).default('Soporte General'),
  level: z.enum(TECH_LEVELS).default('N2'),
  isAvailable: z.boolean().default(true),
});

export const updateTechnicianSchema = createTechnicianSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'Debes enviar al menos un campo para actualizar.' },
);

export const technicianQuerySchema = z.object({
  specialty: z.enum(SPECIALTIES).optional(),
  level: z.enum(TECH_LEVELS).optional(),
  available: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  search: z.string().trim().max(100).optional(),
});

export const createTicketSchema = z.object({
  ticketCode: z
    .string()
    .trim()
    .min(3, 'El código debe tener al menos 3 caracteres.')
    .max(30, 'El código no puede superar 30 caracteres.')
    .regex(/^[A-Za-z0-9-]+$/, 'El código solo admite letras, números y guiones.'),
  title: z
    .string()
    .trim()
    .min(4, 'El título debe tener al menos 4 caracteres.')
    .max(140, 'El título no puede superar 140 caracteres.'),
  description: z
    .string()
    .trim()
    .min(10, 'La descripción debe tener al menos 10 caracteres.')
    .max(2000, 'La descripción no puede superar 2000 caracteres.'),
  requesterName: z
    .string()
    .trim()
    .min(2, 'El nombre del solicitante debe tener al menos 2 caracteres.')
    .max(100, 'El nombre del solicitante no puede superar 100 caracteres.'),
  requesterEmail: z
    .string()
    .trim()
    .email('Ingresa un correo válido para el solicitante.')
    .max(120, 'El correo no puede superar 120 caracteres.'),
  category: z.enum(TICKET_CATEGORIES).default('Software'),
  priority: z.enum(TICKET_PRIORITIES).default('media'),
  status: z.enum(TICKET_STATUSES).default('abierto'),
  technicianId: z
    .number()
    .int('El ID del técnico debe ser un entero.')
    .positive('El ID del técnico debe ser positivo.')
    .nullable()
    .optional(),
  resolutionNotes: z
    .string()
    .trim()
    .max(2000, 'Las notas de resolución no pueden superar 2000 caracteres.')
    .optional()
    .default(''),
  dueDate: optionalDateSchema,
});

export const updateTicketSchema = createTicketSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'Debes enviar al menos un campo para actualizar.' },
);

export const ticketQuerySchema = z.object({
  status: z.enum(TICKET_STATUSES).optional(),
  priority: z.enum(TICKET_PRIORITIES).optional(),
  category: z.enum(TICKET_CATEGORIES).optional(),
  technicianId: z.coerce.number().int().positive().optional(),
  unassigned: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  search: z.string().trim().max(100).optional(),
});
