import { and, desc, eq, ilike, isNull, or } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { technicians, tickets, users } from '../db/schema.ts';
import { AppError, extractPgErrorCode } from './errors.ts';

export async function getOrCreateUser(uid: string, email: string, name?: string) {
  try {
    const safeName = name && name.trim() ? name.trim() : email.split('@')[0] || 'Usuario';
    const result = await db
      .insert(users)
      .values({ uid, email, name: safeName, role: 'agent' })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, name: safeName },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'No se pudo sincronizar la cuenta de usuario. Intenta nuevamente.',
      undefined,
      { cause: error },
    );
  }
}

export interface TechnicianFilters {
  specialty?: string;
  level?: string;
  available?: boolean;
  search?: string;
}

export async function listTechnicians(ownerId: number, filters: TechnicianFilters) {
  try {
    const conditions = [eq(technicians.ownerId, ownerId)];
    if (filters.specialty) conditions.push(eq(technicians.specialty, filters.specialty));
    if (filters.level) conditions.push(eq(technicians.level, filters.level));
    if (typeof filters.available === 'boolean') {
      conditions.push(eq(technicians.isAvailable, filters.available));
    }
    if (filters.search) {
      const pattern = `%${filters.search}%`;
      const searchExpr = or(
        ilike(technicians.fullName, pattern),
        ilike(technicians.employeeCode, pattern),
        ilike(technicians.email, pattern),
        ilike(technicians.specialty, pattern),
      );
      if (searchExpr) conditions.push(searchExpr);
    }

    const techRows = await db
      .select()
      .from(technicians)
      .where(and(...conditions))
      .orderBy(desc(technicians.createdAt));

    const userTickets = await db
      .select({
        id: tickets.id,
        technicianId: tickets.technicianId,
        status: tickets.status,
      })
      .from(tickets)
      .where(eq(tickets.ownerId, ownerId));

    const counts = new Map<number, { assigned: number; open: number }>();
    for (const row of userTickets) {
      if (row.technicianId === null) continue;
      const current = counts.get(row.technicianId) ?? { assigned: 0, open: 0 };
      current.assigned += 1;
      if (row.status === 'abierto' || row.status === 'en_progreso' || row.status === 'en_espera') {
        current.open += 1;
      }
      counts.set(row.technicianId, current);
    }

    return techRows.map((t) => {
      const stat = counts.get(t.id) ?? { assigned: 0, open: 0 };
      return {
        ...t,
        assignedTicketsCount: stat.assigned,
        openTicketsCount: stat.open,
      };
    });
  } catch (error) {
    console.error('Failed to list technicians:', error);
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'No se pudo obtener el listado de técnicos.',
      undefined,
      { cause: error },
    );
  }
}

export async function getTechnicianById(id: number, ownerId: number) {
  try {
    const [tech] = await db.select().from(technicians).where(eq(technicians.id, id));
    if (!tech) {
      throw new AppError(404, 'NOT_FOUND', `No se encontró un técnico con ID ${id}.`);
    }
    if (tech.ownerId !== ownerId) {
      throw new AppError(403, 'FORBIDDEN', 'No tienes permiso para acceder a este técnico.');
    }

    const assignedTickets = await db
      .select()
      .from(tickets)
      .where(and(eq(tickets.technicianId, tech.id), eq(tickets.ownerId, ownerId)))
      .orderBy(desc(tickets.createdAt));

    return {
      ...tech,
      assignedTicketsCount: assignedTickets.length,
      openTicketsCount: assignedTickets.filter(
        (t) => t.status === 'abierto' || t.status === 'en_progreso' || t.status === 'en_espera',
      ).length,
      tickets: assignedTickets,
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('Failed to get technician:', error);
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'No se pudo consultar el técnico solicitado.',
      undefined,
      { cause: error },
    );
  }
}

export async function createTechnician(
  ownerId: number,
  data: {
    employeeCode: string;
    fullName: string;
    email: string;
    phone: string;
    specialty: string;
    level: string;
    isAvailable: boolean;
  },
) {
  try {
    const [created] = await db
      .insert(technicians)
      .values({
        ownerId,
        employeeCode: data.employeeCode.toUpperCase(),
        fullName: data.fullName,
        email: data.email.toLowerCase(),
        phone: data.phone,
        specialty: data.specialty,
        level: data.level,
        isAvailable: data.isAvailable,
      })
      .returning();

    return {
      ...created,
      assignedTicketsCount: 0,
      openTicketsCount: 0,
    };
  } catch (error) {
    const pgCode = extractPgErrorCode(error);
    if (pgCode === '23505') {
      throw new AppError(
        409,
        'CONFLICT',
        `Ya existe un técnico registrado con el código ${data.employeeCode.toUpperCase()}.`,
      );
    }
    console.error('Failed to create technician:', error);
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'No se pudo registrar el técnico.',
      undefined,
      { cause: error },
    );
  }
}

export async function updateTechnician(
  id: number,
  ownerId: number,
  data: Partial<{
    employeeCode: string;
    fullName: string;
    email: string;
    phone: string;
    specialty: string;
    level: string;
    isAvailable: boolean;
  }>,
) {
  try {
    const [existing] = await db.select().from(technicians).where(eq(technicians.id, id));
    if (!existing) {
      throw new AppError(404, 'NOT_FOUND', `No se encontró un técnico con ID ${id}.`);
    }
    if (existing.ownerId !== ownerId) {
      throw new AppError(403, 'FORBIDDEN', 'No tienes permiso para modificar este técnico.');
    }

    const patch: Record<string, unknown> = { updatedAt: new Date() };
    if (data.employeeCode !== undefined) patch.employeeCode = data.employeeCode.toUpperCase();
    if (data.fullName !== undefined) patch.fullName = data.fullName;
    if (data.email !== undefined) patch.email = data.email.toLowerCase();
    if (data.phone !== undefined) patch.phone = data.phone;
    if (data.specialty !== undefined) patch.specialty = data.specialty;
    if (data.level !== undefined) patch.level = data.level;
    if (data.isAvailable !== undefined) patch.isAvailable = data.isAvailable;

    const [updated] = await db
      .update(technicians)
      .set(patch)
      .where(and(eq(technicians.id, id), eq(technicians.ownerId, ownerId)))
      .returning();

    return updated;
  } catch (error) {
    if (error instanceof AppError) throw error;
    const pgCode = extractPgErrorCode(error);
    if (pgCode === '23505') {
      throw new AppError(409, 'CONFLICT', 'Ya existe otro técnico con ese código de empleado.');
    }
    console.error('Failed to update technician:', error);
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'No se pudo actualizar el técnico.',
      undefined,
      { cause: error },
    );
  }
}

export async function deleteTechnician(id: number, ownerId: number) {
  try {
    const [existing] = await db.select().from(technicians).where(eq(technicians.id, id));
    if (!existing) {
      throw new AppError(404, 'NOT_FOUND', `No se encontró un técnico con ID ${id}.`);
    }
    if (existing.ownerId !== ownerId) {
      throw new AppError(403, 'FORBIDDEN', 'No tienes permiso para eliminar este técnico.');
    }

    const [deleted] = await db
      .delete(technicians)
      .where(and(eq(technicians.id, id), eq(technicians.ownerId, ownerId)))
      .returning();

    return deleted;
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('Failed to delete technician:', error);
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'No se pudo eliminar el técnico.',
      undefined,
      { cause: error },
    );
  }
}

export interface TicketFilters {
  status?: string;
  priority?: string;
  category?: string;
  technicianId?: number;
  unassigned?: boolean;
  search?: string;
}

export async function listTickets(ownerId: number, filters: TicketFilters) {
  try {
    const conditions = [eq(tickets.ownerId, ownerId)];
    if (filters.status) conditions.push(eq(tickets.status, filters.status));
    if (filters.priority) conditions.push(eq(tickets.priority, filters.priority));
    if (filters.category) conditions.push(eq(tickets.category, filters.category));
    if (filters.unassigned) {
      conditions.push(isNull(tickets.technicianId));
    } else if (filters.technicianId !== undefined) {
      conditions.push(eq(tickets.technicianId, filters.technicianId));
    }
    if (filters.search) {
      const pattern = `%${filters.search}%`;
      const searchExpr = or(
        ilike(tickets.title, pattern),
        ilike(tickets.ticketCode, pattern),
        ilike(tickets.requesterName, pattern),
        ilike(tickets.requesterEmail, pattern),
        ilike(tickets.description, pattern),
      );
      if (searchExpr) conditions.push(searchExpr);
    }

    const rows = await db
      .select({
        id: tickets.id,
        ownerId: tickets.ownerId,
        technicianId: tickets.technicianId,
        ticketCode: tickets.ticketCode,
        title: tickets.title,
        description: tickets.description,
        requesterName: tickets.requesterName,
        requesterEmail: tickets.requesterEmail,
        category: tickets.category,
        priority: tickets.priority,
        status: tickets.status,
        resolutionNotes: tickets.resolutionNotes,
        dueDate: tickets.dueDate,
        createdAt: tickets.createdAt,
        updatedAt: tickets.updatedAt,
        technicianName: technicians.fullName,
        technicianCode: technicians.employeeCode,
      })
      .from(tickets)
      .leftJoin(technicians, eq(tickets.technicianId, technicians.id))
      .where(and(...conditions))
      .orderBy(desc(tickets.createdAt));

    return rows;
  } catch (error) {
    console.error('Failed to list tickets:', error);
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'No se pudo obtener el listado de tickets.',
      undefined,
      { cause: error },
    );
  }
}

export async function getTicketById(id: number, ownerId: number) {
  try {
    const [row] = await db
      .select({
        id: tickets.id,
        ownerId: tickets.ownerId,
        technicianId: tickets.technicianId,
        ticketCode: tickets.ticketCode,
        title: tickets.title,
        description: tickets.description,
        requesterName: tickets.requesterName,
        requesterEmail: tickets.requesterEmail,
        category: tickets.category,
        priority: tickets.priority,
        status: tickets.status,
        resolutionNotes: tickets.resolutionNotes,
        dueDate: tickets.dueDate,
        createdAt: tickets.createdAt,
        updatedAt: tickets.updatedAt,
        technicianName: technicians.fullName,
        technicianCode: technicians.employeeCode,
      })
      .from(tickets)
      .leftJoin(technicians, eq(tickets.technicianId, technicians.id))
      .where(eq(tickets.id, id));

    if (!row) {
      throw new AppError(404, 'NOT_FOUND', `No se encontró un ticket con ID ${id}.`);
    }
    if (row.ownerId !== ownerId) {
      throw new AppError(403, 'FORBIDDEN', 'No tienes permiso para acceder a este ticket.');
    }
    return row;
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('Failed to get ticket:', error);
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'No se pudo consultar el ticket solicitado.',
      undefined,
      { cause: error },
    );
  }
}

async function assertTechnicianOwnership(technicianId: number | null | undefined, ownerId: number) {
  if (technicianId === null || technicianId === undefined) return;
  const [tech] = await db.select().from(technicians).where(eq(technicians.id, technicianId));
  if (!tech) {
    throw new AppError(
      404,
      'TECHNICIAN_NOT_FOUND',
      `El técnico con ID ${technicianId} no existe.`,
    );
  }
  if (tech.ownerId !== ownerId) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'No puedes asignar un ticket a un técnico que pertenece a otra cuenta.',
    );
  }
}

export async function createTicket(
  ownerId: number,
  data: {
    ticketCode: string;
    title: string;
    description: string;
    requesterName: string;
    requesterEmail: string;
    category: string;
    priority: string;
    status: string;
    technicianId?: number | null;
    resolutionNotes: string;
    dueDate?: string | null;
  },
) {
  try {
    await assertTechnicianOwnership(data.technicianId, ownerId);

    const [created] = await db
      .insert(tickets)
      .values({
        ownerId,
        technicianId: data.technicianId ?? null,
        ticketCode: data.ticketCode.toUpperCase(),
        title: data.title,
        description: data.description,
        requesterName: data.requesterName,
        requesterEmail: data.requesterEmail.toLowerCase(),
        category: data.category,
        priority: data.priority,
        status: data.status,
        resolutionNotes: data.resolutionNotes,
        dueDate: data.dueDate ?? null,
      })
      .returning();

    return await getTicketById(created.id, ownerId);
  } catch (error) {
    if (error instanceof AppError) throw error;
    const pgCode = extractPgErrorCode(error);
    if (pgCode === '23505') {
      throw new AppError(
        409,
        'CONFLICT',
        `Ya existe un ticket registrado con el código ${data.ticketCode.toUpperCase()}.`,
      );
    }
    console.error('Failed to create ticket:', error);
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'No se pudo registrar el ticket.',
      undefined,
      { cause: error },
    );
  }
}

export async function updateTicket(
  id: number,
  ownerId: number,
  data: Partial<{
    ticketCode: string;
    title: string;
    description: string;
    requesterName: string;
    requesterEmail: string;
    category: string;
    priority: string;
    status: string;
    technicianId: number | null;
    resolutionNotes: string;
    dueDate: string | null;
  }>,
) {
  try {
    const [existing] = await db.select().from(tickets).where(eq(tickets.id, id));
    if (!existing) {
      throw new AppError(404, 'NOT_FOUND', `No se encontró un ticket con ID ${id}.`);
    }
    if (existing.ownerId !== ownerId) {
      throw new AppError(403, 'FORBIDDEN', 'No tienes permiso para modificar este ticket.');
    }

    if ('technicianId' in data) {
      await assertTechnicianOwnership(data.technicianId, ownerId);
    }

    const patch: Record<string, unknown> = { updatedAt: new Date() };
    if (data.ticketCode !== undefined) patch.ticketCode = data.ticketCode.toUpperCase();
    if (data.title !== undefined) patch.title = data.title;
    if (data.description !== undefined) patch.description = data.description;
    if (data.requesterName !== undefined) patch.requesterName = data.requesterName;
    if (data.requesterEmail !== undefined) patch.requesterEmail = data.requesterEmail.toLowerCase();
    if (data.category !== undefined) patch.category = data.category;
    if (data.priority !== undefined) patch.priority = data.priority;
    if (data.status !== undefined) patch.status = data.status;
    if ('technicianId' in data) patch.technicianId = data.technicianId ?? null;
    if (data.resolutionNotes !== undefined) patch.resolutionNotes = data.resolutionNotes;
    if ('dueDate' in data) patch.dueDate = data.dueDate ?? null;

    await db
      .update(tickets)
      .set(patch)
      .where(and(eq(tickets.id, id), eq(tickets.ownerId, ownerId)));

    return await getTicketById(id, ownerId);
  } catch (error) {
    if (error instanceof AppError) throw error;
    const pgCode = extractPgErrorCode(error);
    if (pgCode === '23505') {
      throw new AppError(409, 'CONFLICT', 'Ya existe otro ticket con ese código.');
    }
    console.error('Failed to update ticket:', error);
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'No se pudo actualizar el ticket.',
      undefined,
      { cause: error },
    );
  }
}

export async function deleteTicket(id: number, ownerId: number) {
  try {
    const [existing] = await db.select().from(tickets).where(eq(tickets.id, id));
    if (!existing) {
      throw new AppError(404, 'NOT_FOUND', `No se encontró un ticket con ID ${id}.`);
    }
    if (existing.ownerId !== ownerId) {
      throw new AppError(403, 'FORBIDDEN', 'No tienes permiso para eliminar este ticket.');
    }

    const [deleted] = await db
      .delete(tickets)
      .where(and(eq(tickets.id, id), eq(tickets.ownerId, ownerId)))
      .returning();

    return deleted;
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('Failed to delete ticket:', error);
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'No se pudo eliminar el ticket.',
      undefined,
      { cause: error },
    );
  }
}

export async function getDashboardSummary(ownerId: number) {
  try {
    const [techRows, ticketRows] = await Promise.all([
      listTechnicians(ownerId, {}),
      listTickets(ownerId, {}),
    ]);

    const statusCounts: Record<string, number> = {
      abierto: 0,
      en_progreso: 0,
      en_espera: 0,
      resuelto: 0,
      cerrado: 0,
    };

    const priorityCounts: Record<string, number> = {
      critica: 0,
      alta: 0,
      media: 0,
      baja: 0,
    };

    const categoryCounts: Record<string, number> = {};

    let unassignedCount = 0;

    for (const t of ticketRows) {
      statusCounts[t.status] = (statusCounts[t.status] ?? 0) + 1;
      priorityCounts[t.priority] = (priorityCounts[t.priority] ?? 0) + 1;
      categoryCounts[t.category] = (categoryCounts[t.category] ?? 0) + 1;
      if (t.technicianId === null) unassignedCount += 1;
    }

    const openTotal =
      statusCounts.abierto + statusCounts.en_progreso + statusCounts.en_espera;
    const resolvedTotal = statusCounts.resuelto + statusCounts.cerrado;
    const resolutionRate =
      ticketRows.length > 0 ? Math.round((resolvedTotal / ticketRows.length) * 100) : 0;

    return {
      totals: {
        tickets: ticketRows.length,
        open: openTotal,
        resolved: resolvedTotal,
        unassigned: unassignedCount,
        critical: priorityCounts.critica,
        technicians: techRows.length,
        availableTechnicians: techRows.filter((t) => t.isAvailable).length,
        resolutionRate,
      },
      byStatus: statusCounts,
      byPriority: priorityCounts,
      byCategory: categoryCounts,
      workloadByTechnician: techRows.map((t) => ({
        id: t.id,
        employeeCode: t.employeeCode,
        fullName: t.fullName,
        specialty: t.specialty,
        level: t.level,
        isAvailable: t.isAvailable,
        assignedTicketsCount: t.assignedTicketsCount,
        openTicketsCount: t.openTicketsCount,
      })),
      recentTickets: ticketRows.slice(0, 6),
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('Failed to build dashboard summary:', error);
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'No se pudo calcular el resumen del tablero.',
      undefined,
      { cause: error },
    );
  }
}

export async function seedSampleDataForUser(ownerId: number) {
  try {
    const existingTechs = await db
      .select({ id: technicians.id })
      .from(technicians)
      .where(eq(technicians.ownerId, ownerId));

    const existingTickets = await db
      .select({ id: tickets.id })
      .from(tickets)
      .where(eq(tickets.ownerId, ownerId));

    if (existingTechs.length > 0 || existingTickets.length > 0) {
      return {
        seeded: false,
        message: 'La cuenta ya contiene registros de técnicos o tickets.',
        techniciansCreated: 0,
        ticketsCreated: 0,
      };
    }

    const suffix = String(ownerId);
    const techDefs = [
      {
        ownerId,
        employeeCode: `TEC-${suffix}-01`,
        fullName: 'Valeria Paredes',
        email: 'valeria.paredes@soporte.local',
        phone: '+57 300 412 8890',
        specialty: 'Redes',
        level: 'N3',
        isAvailable: true,
      },
      {
        ownerId,
        employeeCode: `TEC-${suffix}-02`,
        fullName: 'Andrés Salgado',
        email: 'andres.salgado@soporte.local',
        phone: '+57 315 782 1140',
        specialty: 'Software',
        level: 'N2',
        isAvailable: true,
      },
      {
        ownerId,
        employeeCode: `TEC-${suffix}-03`,
        fullName: 'Camila Herrera',
        email: 'camila.herrera@soporte.local',
        phone: '+57 320 651 9034',
        specialty: 'Base de Datos',
        level: 'N3',
        isAvailable: true,
      },
      {
        ownerId,
        employeeCode: `TEC-${suffix}-04`,
        fullName: 'Mateo Rojas',
        email: 'mateo.rojas@soporte.local',
        phone: '+57 311 209 4471',
        specialty: 'Hardware',
        level: 'N1',
        isAvailable: false,
      },
    ];

    const insertedTechs = await db.insert(technicians).values(techDefs).returning();

    const ticketDefs = [
      {
        ownerId,
        technicianId: insertedTechs[0].id,
        ticketCode: `TKT-${suffix}-101`,
        title: 'Intermitencia en enlace VPN de sede principal',
        description:
          'Los usuarios del área financiera reportan caídas cada 20 minutos al conectarse a la red corporativa mediante VPN.',
        requesterName: 'Laura Jiménez',
        requesterEmail: 'laura.jimenez@empresa.local',
        category: 'Redes',
        priority: 'critica',
        status: 'en_progreso',
        resolutionNotes: 'Se revisan logs del concentrador IPSec y tablas de enrutamiento.',
        dueDate: '2026-12-23',
      },
      {
        ownerId,
        technicianId: insertedTechs[2].id,
        ticketCode: `TKT-${suffix}-102`,
        title: 'Lentitud en consulta de reportes mensuales PostgreSQL',
        description:
          'El informe consolidado de ventas tarda más de 45 segundos en responder durante horario pico.',
        requesterName: 'Diego Castro',
        requesterEmail: 'diego.castro@empresa.local',
        category: 'Base de Datos',
        priority: 'alta',
        status: 'abierto',
        resolutionNotes: '',
        dueDate: '2026-12-26',
      },
      {
        ownerId,
        technicianId: insertedTechs[1].id,
        ticketCode: `TKT-${suffix}-103`,
        title: 'Error 500 al exportar facturación a PDF',
        description:
          'Al seleccionar rangos mayores a 100 facturas el módulo de facturación devuelve un error interno sin mensaje claro.',
        requesterName: 'Sofía Morales',
        requesterEmail: 'sofia.morales@empresa.local',
        category: 'Software',
        priority: 'alta',
        status: 'en_espera',
        resolutionNotes: 'Esperando archivo de ejemplo de contabilidad para reproducir el caso.',
        dueDate: '2026-12-27',
      },
      {
        ownerId,
        technicianId: insertedTechs[3].id,
        ticketCode: `TKT-${suffix}-104`,
        title: 'Reemplazo de fuente de poder en estación de diseño',
        description:
          'El equipo Dell Precision de la sala creativa se apaga repentinamente bajo carga gráfica.',
        requesterName: 'Javier Luna',
        requesterEmail: 'javier.luna@empresa.local',
        category: 'Hardware',
        priority: 'media',
        status: 'resuelto',
        resolutionNotes: 'Se instaló fuente certificada de 750W y se completaron pruebas térmicas.',
        dueDate: '2026-12-20',
      },
      {
        ownerId,
        technicianId: insertedTechs[1].id,
        ticketCode: `TKT-${suffix}-105`,
        title: 'Actualización de certificados SSL en portal interno',
        description:
          'El navegador muestra advertencia de expiración próxima en el subdominio de intranet.',
        requesterName: 'Paula Ortiz',
        requesterEmail: 'paula.ortiz@empresa.local',
        category: 'Seguridad',
        priority: 'alta',
        status: 'cerrado',
        resolutionNotes: 'Certificado renovado y validado con cadena intermedia completa.',
        dueDate: '2026-12-19',
      },
      {
        ownerId,
        technicianId: null,
        ticketCode: `TKT-${suffix}-106`,
        title: 'Solicitud de alta de cuenta y permisos en mesa de ayuda',
        description:
          'Nuevo analista ingresa el lunes y requiere acceso de lectura al historial de incidentes.',
        requesterName: 'Ricardo Vega',
        requesterEmail: 'ricardo.vega@empresa.local',
        category: 'Acceso',
        priority: 'baja',
        status: 'abierto',
        resolutionNotes: '',
        dueDate: '2026-12-30',
      },
    ];

    const insertedTickets = await db.insert(tickets).values(ticketDefs).returning();

    return {
      seeded: true,
      message: 'Se cargaron los técnicos y tickets de demostración correctamente.',
      techniciansCreated: insertedTechs.length,
      ticketsCreated: insertedTickets.length,
    };
  } catch (error) {
    console.error('Failed to seed sample data:', error);
    throw new AppError(
      500,
      'DATABASE_ERROR',
      'No se pudieron cargar los datos de ejemplo.',
      undefined,
      { cause: error },
    );
  }
}
