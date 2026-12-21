import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { Specialty, TechLevel, Technician } from '../types.ts';
import { SPECIALTY_OPTIONS, TECH_LEVEL_OPTIONS, generateCode } from '../lib/labels.ts';

export interface TechnicianFormPayload {
  employeeCode: string;
  fullName: string;
  email: string;
  phone: string;
  specialty: Specialty;
  level: TechLevel;
  isAvailable: boolean;
}

interface TechniciansViewProps {
  technicians: Technician[];
  loading: boolean;
  onSave: (payload: TechnicianFormPayload, editingId?: number) => Promise<boolean>;
  onDelete: (tech: Technician) => Promise<void>;
  onToggleAvailability: (tech: Technician) => Promise<void>;
  fieldErrors: Record<string, string>;
  formError: string | null;
  saving: boolean;
  clearErrors: () => void;
}

export function TechniciansView({
  technicians,
  loading,
  onSave,
  onDelete,
  onToggleAvailability,
  fieldErrors,
  formError,
  saving,
  clearErrors,
}: TechniciansViewProps) {
  const [search, setSearch] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState<Specialty | ''>('');
  const [levelFilter, setLevelFilter] = useState<TechLevel | ''>('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingTech, setEditingTech] = useState<Technician | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const [employeeCode, setEmployeeCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [specialty, setSpecialty] = useState<Specialty>('Soporte General');
  const [level, setLevel] = useState<TechLevel>('N2');
  const [isAvailable, setIsAvailable] = useState(true);

  const openCreate = () => {
    clearErrors();
    setEditingTech(null);
    setEmployeeCode(generateCode('TEC'));
    setFullName('');
    setEmail('');
    setPhone('');
    setSpecialty('Soporte General');
    setLevel('N2');
    setIsAvailable(true);
    setFormOpen(true);
  };

  const openEdit = (tech: Technician) => {
    clearErrors();
    setEditingTech(tech);
    setEmployeeCode(tech.employeeCode);
    setFullName(tech.fullName);
    setEmail(tech.email);
    setPhone(tech.phone);
    setSpecialty(tech.specialty);
    setLevel(tech.level);
    setIsAvailable(tech.isAvailable);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingTech(null);
    clearErrors();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await onSave(
      {
        employeeCode: employeeCode.trim(),
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        specialty,
        level,
        isAvailable,
      },
      editingTech?.id,
    );
    if (ok) {
      closeForm();
    }
  };

  const handleDelete = async (tech: Technician) => {
    setBusyId(tech.id);
    try {
      await onDelete(tech);
      setConfirmDeleteId(null);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggle = async (tech: Technician) => {
    setBusyId(tech.id);
    try {
      await onToggleAvailability(tech);
    } finally {
      setBusyId(null);
    }
  };

  const filtered = technicians.filter((tech) => {
    if (specialtyFilter && tech.specialty !== specialtyFilter) return false;
    if (levelFilter && tech.level !== levelFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const match =
        tech.fullName.toLowerCase().includes(q) ||
        tech.employeeCode.toLowerCase().includes(q) ||
        tech.email.toLowerCase().includes(q) ||
        tech.specialty.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  const inputClass = (field: string) =>
    `w-full px-3 py-2 text-sm rounded-lg border bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
      fieldErrors[field]
        ? 'border-red-500 dark:border-red-500'
        : 'border-slate-200 dark:border-slate-700'
    }`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Gestión de Técnicos
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Administra los especialistas de soporte técnico, niveles de escalamiento y carga asignada.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Nuevo técnico
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {editingTech
                ? `Editar técnico ${editingTech.employeeCode}`
                : 'Registrar nuevo técnico'}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Cerrar formulario"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Código de empleado *
              </label>
              <input
                type="text"
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value)}
                placeholder="TEC-001"
                className={`${inputClass('employeeCode')} font-mono`}
              />
              {fieldErrors.employeeCode && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {fieldErrors.employeeCode}
                </p>
              )}
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Nombre completo *
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Valeria Paredes"
                className={inputClass('fullName')}
              />
              {fieldErrors.fullName && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {fieldErrors.fullName}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Correo electrónico *
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="valeria@soporte.local"
                className={inputClass('email')}
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.email}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Teléfono
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+57 300 412 8890"
                className={inputClass('phone')}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Especialidad
              </label>
              <select
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value as Specialty)}
                className={inputClass('specialty')}
              >
                {SPECIALTY_OPTIONS.map((spec) => (
                  <option key={spec} value={spec}>
                    {spec}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Nivel de soporte
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as TechLevel)}
                className={inputClass('level')}
              >
                {TECH_LEVEL_OPTIONS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              Disponible para asignación de nuevos tickets
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={closeForm}
                className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors"
              >
                {saving ? 'Guardando...' : editingTech ? 'Actualizar técnico' : 'Guardar técnico'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar técnico..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={specialtyFilter}
            onChange={(e) => setSpecialtyFilter(e.target.value as Specialty | '')}
            className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Todas las especialidades</option>
            {SPECIALTY_OPTIONS.map((spec) => (
              <option key={spec} value={spec}>
                {spec}
              </option>
            ))}
          </select>
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value as TechLevel | '')}
            className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Todos los niveles</option>
            {TECH_LEVEL_OPTIONS.map((lvl) => (
              <option key={lvl} value={lvl}>
                Nivel {lvl}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-left text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-5">Código</th>
                <th className="py-3 px-3">Técnico</th>
                <th className="py-3 px-3">Especialidad / Nivel</th>
                <th className="py-3 px-3">Disponibilidad</th>
                <th className="py-3 px-3 text-right">Activos</th>
                <th className="py-3 px-3 text-right">Total</th>
                <th className="py-3 px-5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading && technicians.length === 0 ? (
                [0, 1, 2].map((row) => (
                  <tr key={row}>
                    <td colSpan={7} className="py-4 px-5">
                      <div className="h-5 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 px-5 text-center">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      No hay técnicos registrados
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Agrega un técnico para poder asignarle tickets de soporte.
                    </p>
                    <button
                      type="button"
                      onClick={openCreate}
                      className="mt-4 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      Nuevo técnico
                    </button>
                  </td>
                </tr>
              ) : (
                filtered.map((tech) => (
                  <tr
                    key={tech.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-5 font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap tabular-nums">
                      {tech.employeeCode}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {tech.fullName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {tech.email}
                        {tech.phone ? ` · ${tech.phone}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {tech.specialty} · <span className="font-mono">{tech.level}</span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        disabled={busyId === tech.id}
                        onClick={() => handleToggle(tech)}
                        className={`text-xs font-medium hover:underline ${
                          tech.isAvailable
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {tech.isAvailable ? 'Disponible' : 'Ocupado'}
                      </button>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {tech.openTicketsCount}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {tech.assignedTicketsCount}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      {confirmDeleteId === tech.id ? (
                        <div className="inline-flex items-center gap-2 text-xs">
                          <button
                            type="button"
                            disabled={busyId === tech.id}
                            onClick={() => handleDelete(tech)}
                            className="text-red-700 dark:text-red-400 font-semibold hover:underline"
                          >
                            Eliminar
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
                            onClick={() => openEdit(tech)}
                            title="Editar técnico"
                            className="p-1.5 text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(tech.id)}
                            title="Eliminar técnico"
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

      <p className="text-xs text-slate-500 dark:text-slate-400">
        Nota de integridad referencial: al eliminar un técnico, PostgreSQL aplica{' '}
        <span className="font-mono">ON DELETE SET NULL</span> sobre sus tickets para preservar el
        historial de soporte sin asignar.
      </p>
    </div>
  );
}
