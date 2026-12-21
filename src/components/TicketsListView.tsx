import { useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type {
  Technician,
  Ticket,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from '../types.ts';
import {
  CATEGORY_OPTIONS,
  PRIORITY_LABELS,
  PRIORITY_OPTIONS,
  PRIORITY_TEXT_CLASS,
  STATUS_LABELS,
  STATUS_OPTIONS,
  STATUS_TEXT_CLASS,
  formatShortDate,
} from '../lib/labels.ts';

interface TicketsListViewProps {
  tickets: Ticket[];
  technicians: Technician[];
  loading: boolean;
  onNewTicket: () => void;
  onEditTicket: (ticket: Ticket) => void;
  onDeleteTicket: (ticket: Ticket) => Promise<void>;
  onQuickStatusChange: (ticket: Ticket, status: TicketStatus) => Promise<void>;
}

export function TicketsListView({
  tickets,
  technicians,
  loading,
  onNewTicket,
  onEditTicket,
  onDeleteTicket,
  onQuickStatusChange,
}: TicketsListViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TicketStatus | ''>('');
  const [priorityFilter, setPriorityFilter] = useState<TicketPriority | ''>('');
  const [categoryFilter, setCategoryFilter] = useState<TicketCategory | ''>('');
  const [techFilter, setTechFilter] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const filtered = tickets.filter((ticket) => {
    if (statusFilter && ticket.status !== statusFilter) return false;
    if (priorityFilter && ticket.priority !== priorityFilter) return false;
    if (categoryFilter && ticket.category !== categoryFilter) return false;
    if (techFilter === 'unassigned' && ticket.technicianId !== null) return false;
    if (
      techFilter &&
      techFilter !== 'unassigned' &&
      String(ticket.technicianId) !== techFilter
    ) {
      return false;
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const match =
        ticket.ticketCode.toLowerCase().includes(q) ||
        ticket.title.toLowerCase().includes(q) ||
        ticket.requesterName.toLowerCase().includes(q) ||
        ticket.requesterEmail.toLowerCase().includes(q) ||
        (ticket.technicianName ?? '').toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  const handleDelete = async (ticket: Ticket) => {
    setBusyId(ticket.id);
    try {
      await onDeleteTicket(ticket);
      setConfirmDeleteId(null);
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusChange = async (ticket: Ticket, status: TicketStatus) => {
    setBusyId(ticket.id);
    try {
      await onQuickStatusChange(ticket, status);
    } finally {
      setBusyId(null);
    }
  };

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('');
    setPriorityFilter('');
    setCategoryFilter('');
    setTechFilter('');
  };

  const hasFilters = Boolean(
    search || statusFilter || priorityFilter || categoryFilter || techFilter,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Listado de Tickets
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Consulta, filtra, actualiza el estado o elimina tickets de soporte técnico.
          </p>
        </div>
        <button
          type="button"
          onClick={onNewTicket}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Nuevo ticket
        </button>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por código, título, solicitante o técnico..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as TicketStatus | '')}
            className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Todos los estados</option>
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as TicketPriority | '')}
            className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Todas las prioridades</option>
            {PRIORITY_OPTIONS.map((priority) => (
              <option key={priority} value={priority}>
                {PRIORITY_LABELS[priority]}
              </option>
            ))}
          </select>

          <select
            value={techFilter}
            onChange={(e) => setTechFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Todos los técnicos</option>
            <option value="unassigned">Sin asignar</option>
            {technicians.map((tech) => (
              <option key={tech.id} value={String(tech.id)}>
                {tech.fullName}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-3">
            <span className="tabular-nums">
              Mostrando {filtered.length} de {tickets.length} tickets
            </span>
            <span>·</span>
            <label className="inline-flex items-center gap-1.5">
              <span>Categoría:</span>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as TicketCategory | '')}
                className="bg-transparent text-slate-700 dark:text-slate-300 font-medium focus:outline-none cursor-pointer"
              >
                <option value="">Todas</option>
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-left text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-5">Código</th>
                <th className="py-3 px-3">Ticket / Solicitante</th>
                <th className="py-3 px-3">Categoría</th>
                <th className="py-3 px-3">Prioridad</th>
                <th className="py-3 px-3">Técnico</th>
                <th className="py-3 px-3">Estado</th>
                <th className="py-3 px-3 text-right">Límite</th>
                <th className="py-3 px-5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading && tickets.length === 0 ? (
                [0, 1, 2, 3].map((row) => (
                  <tr key={row}>
                    <td colSpan={8} className="py-4 px-5">
                      <div className="h-5 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 px-5 text-center">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      No se encontraron tickets
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {hasFilters
                        ? 'Prueba ajustando los criterios de búsqueda o limpiando los filtros.'
                        : 'Registra tu primer ticket de soporte para comenzar.'}
                    </p>
                    {!hasFilters && (
                      <button
                        type="button"
                        onClick={onNewTicket}
                        className="mt-4 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        Registrar ticket
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filtered.map((ticket) => (
                  <tr
                    key={ticket.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-5 font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap tabular-nums">
                      {ticket.ticketCode}
                    </td>
                    <td className="py-3 px-3 min-w-[220px]">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {ticket.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {ticket.requesterName} · {ticket.requesterEmail}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {ticket.category}
                    </td>
                    <td
                      className={`py-3 px-3 text-xs whitespace-nowrap ${PRIORITY_TEXT_CLASS[ticket.priority]}`}
                    >
                      {PRIORITY_LABELS[ticket.priority]}
                    </td>
                    <td className="py-3 px-3 text-xs whitespace-nowrap">
                      {ticket.technicianName ? (
                        <span className="text-slate-800 dark:text-slate-200">
                          {ticket.technicianName}
                        </span>
                      ) : (
                        <span className="text-slate-400 dark:text-slate-500">Sin asignar</span>
                      )}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <select
                        value={ticket.status}
                        disabled={busyId === ticket.id}
                        aria-label={`Cambiar estado del ticket ${ticket.ticketCode}`}
                        onChange={(e) =>
                          handleStatusChange(ticket, e.target.value as TicketStatus)
                        }
                        className={`text-xs font-medium bg-transparent border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500 ${STATUS_TEXT_CLASS[ticket.status]}`}
                      >
                        {STATUS_OPTIONS.map((status) => (
                          <option
                            key={status}
                            value={status}
                            className="text-slate-900 bg-white dark:bg-slate-900 dark:text-slate-100"
                          >
                            {STATUS_LABELS[status]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-3 text-right text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                      {formatShortDate(ticket.dueDate)}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      {confirmDeleteId === ticket.id ? (
                        <div className="inline-flex items-center gap-2 text-xs">
                          <button
                            type="button"
                            disabled={busyId === ticket.id}
                            onClick={() => handleDelete(ticket)}
                            className="text-red-700 dark:text-red-400 font-semibold hover:underline"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-slate-500 hover:underline"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditTicket(ticket)}
                            title="Editar ticket"
                            className="p-1.5 text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(ticket.id)}
                            title="Eliminar ticket"
                            className="p-1.5 text-slate-500 hover:text-red-600 dark:hover:text-red-400 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
