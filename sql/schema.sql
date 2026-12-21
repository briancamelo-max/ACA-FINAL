-- ============================================================================
-- Sistema de Tickets de Soporte Técnico (Mesa de Ayuda) — PostgreSQL DDL (3FN)
-- Entidades principales: technicians (Técnicos) y tickets (Tickets)
-- Entidad de seguridad: users (cuentas autenticadas con Firebase Auth)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.users (
  id SERIAL PRIMARY KEY,
  uid TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT 'Usuario',
  role TEXT NOT NULL DEFAULT 'agent'
    CHECK (role IN ('admin', 'agent', 'viewer')),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.technicians (
  id SERIAL PRIMARY KEY,
  owner_id INTEGER NOT NULL
    REFERENCES public.users(id)
    ON DELETE CASCADE,
  employee_code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  specialty TEXT NOT NULL DEFAULT 'Soporte General'
    CHECK (specialty IN ('Redes', 'Hardware', 'Software', 'Seguridad', 'Base de Datos', 'Soporte General')),
  level TEXT NOT NULL DEFAULT 'N2'
    CHECK (level IN ('N1', 'N2', 'N3')),
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_technicians_owner_id ON public.technicians(owner_id);
CREATE INDEX IF NOT EXISTS idx_technicians_specialty ON public.technicians(specialty);

CREATE TABLE IF NOT EXISTS public.tickets (
  id SERIAL PRIMARY KEY,
  owner_id INTEGER NOT NULL
    REFERENCES public.users(id)
    ON DELETE CASCADE,
  technician_id INTEGER
    REFERENCES public.technicians(id)
    ON DELETE SET NULL,
  ticket_code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  requester_name TEXT NOT NULL,
  requester_email TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Software'
    CHECK (category IN ('Redes', 'Hardware', 'Software', 'Seguridad', 'Base de Datos', 'Acceso')),
  priority TEXT NOT NULL DEFAULT 'media'
    CHECK (priority IN ('critica', 'alta', 'media', 'baja')),
  status TEXT NOT NULL DEFAULT 'abierto'
    CHECK (status IN ('abierto', 'en_progreso', 'en_espera', 'resuelto', 'cerrado')),
  resolution_notes TEXT NOT NULL DEFAULT '',
  due_date TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tickets_owner_id ON public.tickets(owner_id);
CREATE INDEX IF NOT EXISTS idx_tickets_technician_id ON public.tickets(technician_id);
CREATE INDEX IF NOT EXISTS idx_tickets_status ON public.tickets(status);
CREATE INDEX IF NOT EXISTS idx_tickets_priority ON public.tickets(priority);

-- ============================================================================
-- Reglas de integridad referencial y cardinalidad:
-- • users (1)       ── (N) technicians   [ON DELETE CASCADE]
-- • users (1)       ── (N) tickets       [ON DELETE CASCADE]
-- • technicians (1) ── (N) tickets       [ON DELETE SET NULL]
--   (Si un técnico se elimina, el historial de tickets se preserva sin asignar)
-- ============================================================================
