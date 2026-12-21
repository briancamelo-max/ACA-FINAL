import { ArrowRight, Plus, Users } from 'lucide-react';
import type { DashboardData, Ticket, TicketPriority, TicketStatus } from '../types.ts';
import {
  PRIORITY_BAR_CLASS,
  PRIORITY_LABELS,
  PRIORITY_OPTIONS,
  PRIORITY_TEXT_CLASS,
  STATUS_BAR_CLASS,
  STATUS_LABELS,
  STATUS_OPTIONS,
  STATUS_TEXT_CLASS,
  formatShortDate,
} from '../lib/labels.ts';

interface DashboardViewProps {
  data: DashboardData | null;
  loading: boolean;
  onNewTicket: () => void;
  onViewTickets: () => void;
  onViewTechnicians: () => void;
  onEditTicket: (ticket: Ticket) => void;
  onSeedSampleData: () => void;
  seeding: boolean;
}

export function DashboardView({
  data,
  loading,
  onNewTicket,
  onViewTickets,
  onViewTechnicians,
  onEditTicket,
  onSeedSampleData,
  seeding,
}: DashboardViewProps) {
  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 animate-pulse"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse" />
          <div className="h-64 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse" />
        </div>
      </div>
    );
  }

  const totals = data?.totals ?? {
    tickets: 0,
    open: 0,
    resolved: 0,
    unassigned: 0,
    critical: 0,
    technicians: 0,
    availableTechnicians: 0,
    resolutionRate: 0,
  };

  const isEmpty = totals.tickets === 0 && totals.technicians === 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Dashboard de Mesa de Ayuda
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Resumen operativo de incidentes y carga de trabajo del equipo técnico.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onViewTechnicians}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Users className="w-4 h-4" />
            Técnicos
          </button>
          <button
            type="button"
            onClick={onNewTicket}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Registrar ticket
          </button>
        </div>
      </div>

      {isEmpty ? (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Tu mesa de ayuda aún no tiene registros
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
            Puedes cargar un conjunto realista de técnicos y tickets en PostgreSQL para explorar
            el tablero y probar la API REST, o registrar los primeros elementos manualmente.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onSeedSampleData}
              disabled={seeding}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {seeding ? 'Cargando...' : 'Cargar datos de ejemplo'}
            </button>
            <button
              type="button"
              onClick={onNewTicket}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              Crear primer ticket
            </button>
          </div>
        </div>
      ) : (
        <>
          <section className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
            <div className="p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total de tickets
              </p>
              <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {totals.tickets}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {totals.unassigned} sin técnico asignado
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Tickets activos
              </p>
              <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {totals.open}
              </p>
              <p className="mt-1 text-xs text-red-700 dark:text-red-400">
                {totals.critical} de prioridad crítica
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Tasa de resolución
              </p>
              <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {totals.resolutionRate}%
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {totals.resolved} resueltos o cerrados
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Equipo técnico
              </p>
              <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {totals.technicians}
              </p>
              <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
                {totals.availableTechnicians} disponibles
              </p>
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Distribución por estado
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Cantidad de tickets registrados según su etapa actual.
              </p>
              <div className="mt-5 space-y-4">
                {STATUS_OPTIONS.map((status: TicketStatus) => {
                  const count = data?.byStatus[status] ?? 0;
                  const pct = totals.tickets > 0 ? Math.round((count / totals.tickets) * 100) : 0;
                  return (
                    <div key={status} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-700 dark:text-slate-300">
                          {STATUS_LABELS[status]}
                        </span>
                        <span className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded transition-all ${STATUS_BAR_CLASS[status]}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Distribución por prioridad
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Clasificación de urgencia para asignación de soporte.
              </p>
              <div className="mt-5 space-y-4">
                {PRIORITY_OPTIONS.map((priority: TicketPriority) => {
                  const count = data?.byPriority[priority] ?? 0;
                  const pct = totals.tickets > 0 ? Math.round((count / totals.tickets) * 100) : 0;
                  return (
                    <div key={priority} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className={PRIORITY_TEXT_CLASS[priority]}>
                          {PRIORITY_LABELS[priority]}
                        </span>
                        <span className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded transition-all ${PRIORITY_BAR_CLASS[priority]}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            <div className="lg:col-span-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Tickets recientes
                </h2>
                <button
                  type="button"
                  onClick={onViewTickets}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                >
                  Ver todos
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 px-6">Código</th>
                      <th className="py-2.5 px-3">Asunto</th>
                      <th className="py-2.5 px-3">Estado</th>
                      <th className="py-2.5 px-3 text-right">Fecha límite</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(data?.recentTickets ?? []).map((ticket) => (
                      <tr
                        key={ticket.id}
                        onClick={() => onEditTicket(ticket)}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-6 font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap tabular-nums">
                          {ticket.ticketCode}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-medium text-slate-900 dark:text-slate-100 line-clamp-1">
                            {ticket.title}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {ticket.requesterName} · {ticket.category}
                          </div>
                        </td>
                        <td
                          className={`py-3 px-3 text-xs font-medium whitespace-nowrap ${STATUS_TEXT_CLASS[ticket.status]}`}
                        >
                          {STATUS_LABELS[ticket.status]}
                        </td>
                        <td className="py-3 px-3 text-right text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                          {formatShortDate(ticket.dueDate)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Carga por técnico
                </h2>
                <button
                  type="button"
                  onClick={onViewTechnicians}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                >
                  Gestionar
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(data?.workloadByTechnician ?? []).length === 0 ? (
                  <p className="p-6 text-sm text-slate-500 dark:text-slate-400">
                    No hay técnicos registrados todavía.
                  </p>
                ) : (
                  (data?.workloadByTechnician ?? []).map((tech) => (
                    <div
                      key={tech.id}
                      className="flex items-center justify-between px-6 py-3.5 gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {tech.fullName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {tech.specialty} · {tech.level} ·{' '}
                          <span
                            className={
                              tech.isAvailable
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-500 dark:text-slate-400'
                            }
                          >
                            {tech.isAvailable ? 'Disponible' : 'Ocupado'}
                          </span>
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                          {tech.openTicketsCount}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          activos / {tech.assignedTicketsCount}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
