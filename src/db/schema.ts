import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name').notNull().default('Usuario'),
  role: text('role').notNull().default('agent'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const technicians = pgTable(
  'technicians',
  {
    id: serial('id').primaryKey(),
    ownerId: integer('owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    employeeCode: text('employee_code').notNull().unique(),
    fullName: text('full_name').notNull(),
    email: text('email').notNull(),
    phone: text('phone').notNull().default(''),
    specialty: text('specialty').notNull().default('Soporte General'),
    level: text('level').notNull().default('N2'),
    isAvailable: boolean('is_available').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_technicians_owner_id').on(table.ownerId),
    index('idx_technicians_specialty').on(table.specialty),
  ],
);

export const tickets = pgTable(
  'tickets',
  {
    id: serial('id').primaryKey(),
    ownerId: integer('owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    technicianId: integer('technician_id').references(() => technicians.id, {
      onDelete: 'set null',
    }),
    ticketCode: text('ticket_code').notNull().unique(),
    title: text('title').notNull(),
    description: text('description').notNull(),
    requesterName: text('requester_name').notNull(),
    requesterEmail: text('requester_email').notNull(),
    category: text('category').notNull().default('Software'),
    priority: text('priority').notNull().default('media'),
    status: text('status').notNull().default('abierto'),
    resolutionNotes: text('resolution_notes').notNull().default(''),
    dueDate: text('due_date'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_tickets_owner_id').on(table.ownerId),
    index('idx_tickets_technician_id').on(table.technicianId),
    index('idx_tickets_status').on(table.status),
    index('idx_tickets_priority').on(table.priority),
  ],
);

export const usersRelations = relations(users, ({ many }) => ({
  technicians: many(technicians),
  tickets: many(tickets),
}));

export const techniciansRelations = relations(technicians, ({ one, many }) => ({
  owner: one(users, {
    fields: [technicians.ownerId],
    references: [users.id],
  }),
  tickets: many(tickets),
}));

export const ticketsRelations = relations(tickets, ({ one }) => ({
  owner: one(users, {
    fields: [tickets.ownerId],
    references: [users.id],
  }),
  technician: one(technicians, {
    fields: [tickets.technicianId],
    references: [technicians.id],
  }),
}));

export type UserRecord = typeof users.$inferSelect;
export type TechnicianRecord = typeof technicians.$inferSelect;
export type TicketRecord = typeof tickets.$inferSelect;
