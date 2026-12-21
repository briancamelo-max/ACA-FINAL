import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Save } from 'lucide-react';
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
  STATUS_LABELS,
  STATUS_OPTIONS,
  generateCode,
} from '../lib/labels.ts';

export interface TicketFormPayload {
  ticketCode: string;
  title: string;
  description: string;
  requesterName: string;
  requesterEmail: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  technicianId: number | null;
  resolutionNotes: string;
  dueDate: string | null;
}

interface TicketFormViewProps {
  editingTicket: Ticket | null;
  technicians: Technician[];
  onSubmit: (payload: TicketFormPayload, editingId?: number) => Promise<void>;
  onCancel: () => void;
  fieldErrors: Record<string, string>;
  formError: string | null;
  saving: boolean;
}

export function TicketFormView({
  editingTicket,
  technicians,
  onSubmit,
  onCancel,
  fieldErrors,
  formError,
  saving,
}: TicketFormViewProps) {
  const [ticketCode, setTicketCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [requesterName, setRequesterName] = useState('');
  const [requesterEmail, setRequesterEmail] = useState('');
  const [category, setCategory] = useState<TicketCategory>('Software');
  const [priority, setPriority] = useState<TicketPriority>('media');
  const [status, setStatus] = useState<TicketStatus>('abierto');
  const [technicianId, setTechnicianId] = useState<string>('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [dueDate, setDueDate] = useState('');

  useEffect(() => {
    if (editingTicket) {
      setTicketCode(editingTicket.ticketCode);
      setTitle(editingTicket.title);
      setDescription(editingTicket.description);
      setRequesterName(editingTicket.requesterName);
      setRequesterEmail(editingTicket.requesterEmail);
      setCategory(editingTicket.category);
      setPriority(editingTicket.priority);
      setStatus(editingTicket.status);
      setTechnicianId(editingTicket.technicianId ? String(editingTicket.technicianId) : '');
      setResolutionNotes(editingTicket.resolutionNotes ?? '');
      setDueDate(editingTicket.dueDate ?? '');
    } else {
      setTicketCode(generateCode('TKT'));
      setTitle('');
      setDescription('');
      setRequesterName('');
      setRequesterEmail('');
      setCategory('Software');
      setPriority('media');
      setStatus('abierto');
      setTechnicianId('');
      setResolutionNotes('');
      setDueDate('');
    }
  }, [editingTicket]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit(
      {
        ticketCode: ticketCode.trim(),
        title: title.trim(),
        description: description.trim(),
        requesterName: requesterName.trim(),
        requesterEmail: requesterEmail.trim(),
        category,
        priority,
        status,
        technicianId: technicianId ? Number(technicianId) : null,
        resolutionNotes: resolutionNotes.trim(),
        dueDate: dueDate.trim() || null,
      },
      editingTicket?.id,
    );
  };

  const inputClass = (field: string) =>
    `w-full px-3 py-2 text-sm rounded-lg border bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
      fieldErrors[field]
        ? 'border-red-500 dark:border-red-500'
        : 'border-slate-200 dark:border-slate-700'
    }`;

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver al listado
          </button>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {editingTicket
              ? `Editar ticket ${editingTicket.ticketCode}`
              : 'Registrar nuevo ticket'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Los datos se validan con Zod en el servidor antes de persistir en PostgreSQL.
          </p>
        </div>
      </div>

      {formError && (
        <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {formError}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Código del ticket *
            </label>
            <input
              type="text"
              value={ticketCode}
              onChange={(e) => setTicketCode(e.target.value)}
              placeholder="TKT-2026-101"
              className={`${inputClass('ticketCode')} font-mono`}
            />
            {fieldErrors.ticketCode && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {fieldErrors.ticketCode}
              </p>
            )}
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Título o resumen del incidente *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Sin acceso al sistema de facturación"
              className={inputClass('title')}
            />
            {fieldErrors.title && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.title}</p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Descripción detallada *
          </label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe el problema, pasos para reproducir e impacto operativo..."
            className={inputClass('description')}
          />
          {fieldErrors.description && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
              {fieldErrors.description}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Nombre del solicitante *
            </label>
            <input
              type="text"
              value={requesterName}
              onChange={(e) => setRequesterName(e.target.value)}
              placeholder="Laura Jiménez"
              className={inputClass('requesterName')}
            />
            {fieldErrors.requesterName && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {fieldErrors.requesterName}
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Correo del solicitante *
            </label>
            <input
              type="email"
              value={requesterEmail}
              onChange={(e) => setRequesterEmail(e.target.value)}
              placeholder="laura.jimenez@empresa.local"
              className={inputClass('requesterEmail')}
            />
            {fieldErrors.requesterEmail && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {fieldErrors.requesterEmail}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Categoría
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as TicketCategory)}
              className={inputClass('category')}
            >
              {CATEGORY_OPTIONS.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Prioridad
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TicketPriority)}
              className={inputClass('priority')}
            >
              {PRIORITY_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABELS[p]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Estado
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TicketStatus)}
              className={inputClass('status')}
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Fecha límite
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className={inputClass('dueDate')}
            />
            {fieldErrors.dueDate && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.dueDate}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Técnico asignado (FK → technicians.id)
            </label>
            <select
              value={technicianId}
              onChange={(e) => setTechnicianId(e.target.value)}
              className={inputClass('technicianId')}
            >
              <option value="">Sin asignar</option>
              {technicians.map((tech) => (
                <option key={tech.id} value={String(tech.id)}>
                  {tech.fullName} · {tech.specialty} ({tech.level})
                </option>
              ))}
            </select>
            {fieldErrors.technicianId && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {fieldErrors.technicianId}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Notas de resolución
            </label>
            <input
              type="text"
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder="Diagnóstico, acciones tomadas o solución aplicada..."
              className={inputClass('resolutionNotes')}
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors"
          >
            <Save className="w-4 h-4" />
            {saving
              ? 'Guardando...'
              : editingTicket
                ? 'Actualizar ticket'
                : 'Guardar ticket'}
          </button>
        </div>
      </form>
    </div>
  );
}
