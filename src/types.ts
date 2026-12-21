export type Specialty =
  | 'Redes'
  | 'Hardware'
  | 'Software'
  | 'Seguridad'
  | 'Base de Datos'
  | 'Soporte General';

export type TechLevel = 'N1' | 'N2' | 'N3';

export type TicketCategory =
  | 'Redes'
  | 'Hardware'
  | 'Software'
  | 'Seguridad'
  | 'Base de Datos'
  | 'Acceso';

export type TicketPriority = 'critica' | 'alta' | 'media' | 'baja';

export type TicketStatus =
  | 'abierto'
  | 'en_progreso'
  | 'en_espera'
  | 'resuelto'
  | 'cerrado';

export interface Technician {
  id: number;
  ownerId: number;
  employeeCode: string;
  fullName: string;
  email: string;
  phone: string;
  specialty: Specialty;
  level: TechLevel;
  isAvailable: boolean;
  assignedTicketsCount: number;
  openTicketsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Ticket {
  id: number;
  ownerId: number;
  technicianId: number | null;
  ticketCode: string;
  title: string;
  description: string;
  requesterName: string;
  requesterEmail: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  resolutionNotes: string;
  dueDate: string | null;
  technicianName: string | null;
  technicianCode: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardData {
  totals: {
    tickets: number;
    open: number;
    resolved: number;
    unassigned: number;
    critical: number;
    technicians: number;
    availableTechnicians: number;
    resolutionRate: number;
  };
  byStatus: Record<TicketStatus, number>;
  byPriority: Record<TicketPriority, number>;
  byCategory: Record<string, number>;
  workloadByTechnician: Array<{
    id: number;
    employeeCode: string;
    fullName: string;
    specialty: Specialty;
    level: TechLevel;
    isAvailable: boolean;
    assignedTicketsCount: number;
    openTicketsCount: number;
  }>;
  recentTickets: Ticket[];
}

export type AppView =
  | 'dashboard'
  | 'tickets'
  | 'ticket-form'
  | 'technicians'
  | 'mer-sql'
  | 'api-docs';

export interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
    details?: Array<{ field?: string; message: string }>;
  };
  statusCode?: number;
}
