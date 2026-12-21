import type {
  Specialty,
  TechLevel,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from '../types.ts';

export const SPECIALTY_OPTIONS: Specialty[] = [
  'Redes',
  'Hardware',
  'Software',
  'Seguridad',
  'Base de Datos',
  'Soporte General',
];

export const TECH_LEVEL_OPTIONS: TechLevel[] = ['N1', 'N2', 'N3'];

export const CATEGORY_OPTIONS: TicketCategory[] = [
  'Redes',
  'Hardware',
  'Software',
  'Seguridad',
  'Base de Datos',
  'Acceso',
];

export const PRIORITY_OPTIONS: TicketPriority[] = ['critica', 'alta', 'media', 'baja'];

export const STATUS_OPTIONS: TicketStatus[] = [
  'abierto',
  'en_progreso',
  'en_espera',
  'resuelto',
  'cerrado',
];

export const STATUS_LABELS: Record<TicketStatus, string> = {
  abierto: 'Abierto',
  en_progreso: 'En progreso',
  en_espera: 'En espera',
  resuelto: 'Resuelto',
  cerrado: 'Cerrado',
};

export const STATUS_TEXT_CLASS: Record<TicketStatus, string> = {
  abierto: 'text-blue-700 dark:text-blue-400',
  en_progreso: 'text-amber-700 dark:text-amber-400',
  en_espera: 'text-slate-600 dark:text-slate-400',
  resuelto: 'text-emerald-700 dark:text-emerald-400',
  cerrado: 'text-slate-500 dark:text-slate-500',
};

export const STATUS_BAR_CLASS: Record<TicketStatus, string> = {
  abierto: 'bg-blue-600 dark:bg-blue-500',
  en_progreso: 'bg-amber-500 dark:bg-amber-400',
  en_espera: 'bg-slate-400 dark:bg-slate-500',
  resuelto: 'bg-emerald-600 dark:bg-emerald-500',
  cerrado: 'bg-slate-600 dark:bg-slate-400',
};

export const PRIORITY_LABELS: Record<TicketPriority, string> = {
  critica: 'Crítica',
  alta: 'Alta',
  media: 'Media',
  baja: 'Baja',
};

export const PRIORITY_TEXT_CLASS: Record<TicketPriority, string> = {
  critica: 'text-red-700 dark:text-red-400 font-semibold',
  alta: 'text-amber-700 dark:text-amber-400 font-medium',
  media: 'text-slate-700 dark:text-slate-300',
  baja: 'text-slate-500 dark:text-slate-400',
};

export const PRIORITY_BAR_CLASS: Record<TicketPriority, string> = {
  critica: 'bg-red-600 dark:bg-red-500',
  alta: 'bg-amber-500 dark:bg-amber-400',
  media: 'bg-blue-600 dark:bg-blue-500',
  baja: 'bg-slate-400 dark:bg-slate-500',
};

export function formatShortDate(value: string | null | undefined): string {
  if (!value) return '—';
  const parsed = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function generateCode(prefix: string): string {
  const num = Math.floor(100 + Math.random() * 900);
  const year = new Date().getFullYear();
  return prefix === 'TKT' ? `TKT-${year}-${num}` : `TEC-${num}`;
}
