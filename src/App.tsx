import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  BookOpen,
  Database,
  FilePlus2,
  LayoutDashboard,
  ListChecks,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { auth, authFetch, logOut, signInWithGoogle } from './lib/firebase.ts';
import type {
  ApiErrorPayload,
  AppView,
  DashboardData,
  Technician,
  Ticket,
  TicketStatus,
} from './types.ts';
import { DashboardView } from './components/DashboardView.tsx';
import { TicketsListView } from './components/TicketsListView.tsx';
import { TicketFormView, type TicketFormPayload } from './components/TicketFormView.tsx';
import { TechniciansView, type TechnicianFormPayload } from './components/TechniciansView.tsx';
import { MerSqlView } from './components/MerSqlView.tsx';
import { ApiDocsView } from './components/ApiDocsView.tsx';

interface ToastMessage {
  kind: 'success' | 'error';
  text: string;
}

const VIEW_LABELS: Record<AppView, string> = {
  dashboard: 'Dashboard',
  tickets: 'Listado de Tickets',
  'ticket-form': 'Registro / Edición',
  technicians: 'Gestión de Técnicos',
  'mer-sql': 'Modelo ER y SQL',
  'api-docs': 'Documentación API',
};

function parseErrorPayload(payload: ApiErrorPayload | null): {
  message: string;
  fields: Record<string, string>;
} {
  const fields: Record<string, string> = {};
  if (payload?.error?.details) {
    for (const item of payload.error.details) {
      if (item.field) fields[item.field] = item.message;
    }
  }
  const message =
    payload?.error?.message ?? 'No se pudo completar la operación. Verifica tus datos.';
  return { message, fields };
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [view, setView] = useState<AppView>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dark, setDark] = useState(false);

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [editingTicket, setEditingTicket] = useState<Ticket | null>(null);
  const [ticketFormErrors, setTicketFormErrors] = useState<Record<string, string>>({});
  const [ticketFormError, setTicketFormError] = useState<string | null>(null);
  const [savingTicket, setSavingTicket] = useState(false);

  const [techFormErrors, setTechFormErrors] = useState<Record<string, string>>({});
  const [techFormError, setTechFormError] = useState<string | null>(null);
  const [savingTech, setSavingTech] = useState(false);

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((kind: ToastMessage['kind'], text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [dark]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const refreshAllData = useCallback(async () => {
    if (!auth.currentUser) return;
    setLoadingData(true);
    try {
      const [dashRes, techRes, ticketRes] = await Promise.all([
        authFetch('/api/v1/dashboard'),
        authFetch('/api/v1/technicians'),
        authFetch('/api/v1/tickets'),
      ]);

      if (!dashRes.ok || !techRes.ok || !ticketRes.ok) {
        const failed = !dashRes.ok ? dashRes : !techRes.ok ? techRes : ticketRes;
        const payload = (await failed.json().catch(() => null)) as ApiErrorPayload | null;
        showToast('error', parseErrorPayload(payload).message);
        return;
      }

      const [dashJson, techJson, ticketJson] = await Promise.all([
        dashRes.json(),
        techRes.json(),
        ticketRes.json(),
      ]);

      setDashboard(dashJson.data as DashboardData);
      setTechnicians(techJson.data as Technician[]);
      setTickets(ticketJson.data as Ticket[]);
    } catch {
      showToast('error', 'No se pudo cargar la información desde el servidor.');
    } finally {
      setLoadingData(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (user) {
      void refreshAllData();
    } else {
      setDashboard(null);
      setTechnicians([]);
      setTickets([]);
    }
  }, [user, refreshAllData]);

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch {
      showToast('error', 'No se pudo completar el inicio de sesión con Google.');
    }
  };

  const handleSignOut = async () => {
    try {
      await logOut();
      showToast('success', 'Sesión cerrada correctamente.');
    } catch {
      showToast('error', 'No se pudo cerrar la sesión.');
    }
  };

  const navigate = (nextView: AppView) => {
    setView(nextView);
    setMobileMenuOpen(false);
    if (nextView !== 'ticket-form') {
      setTicketFormErrors({});
      setTicketFormError(null);
    }
  };

  const openNewTicket = () => {
    setEditingTicket(null);
    setTicketFormErrors({});
    setTicketFormError(null);
    navigate('ticket-form');
  };

  const openEditTicket = (ticket: Ticket) => {
    setEditingTicket(ticket);
    setTicketFormErrors({});
    setTicketFormError(null);
    navigate('ticket-form');
  };

  const handleSaveTicket = async (payload: TicketFormPayload, editingId?: number) => {
    setSavingTicket(true);
    setTicketFormErrors({});
    setTicketFormError(null);
    try {
      const res = await authFetch(
        editingId ? `/api/v1/tickets/${editingId}` : '/api/v1/tickets',
        {
          method: editingId ? 'PUT' : 'POST',
          body: JSON.stringify(payload),
        },
      );
      if (!res.ok) {
        const errPayload = (await res.json().catch(() => null)) as ApiErrorPayload | null;
        const parsed = parseErrorPayload(errPayload);
        setTicketFormErrors(parsed.fields);
        setTicketFormError(parsed.message);
        return;
      }
      showToast(
        'success',
        editingId ? 'Ticket actualizado correctamente.' : 'Ticket registrado correctamente.',
      );
      await refreshAllData();
      setEditingTicket(null);
      navigate('tickets');
    } catch {
      setTicketFormError('Error de conexión al guardar el ticket.');
    } finally {
      setSavingTicket(false);
    }
  };

  const handleDeleteTicket = async (ticket: Ticket) => {
    const res = await authFetch(`/api/v1/tickets/${ticket.id}`, { method: 'DELETE' });
    if (!res.ok) {
      const errPayload = (await res.json().catch(() => null)) as ApiErrorPayload | null;
      showToast('error', parseErrorPayload(errPayload).message);
      return;
    }
    showToast('success', `Ticket ${ticket.ticketCode} eliminado.`);
    await refreshAllData();
  };

  const handleQuickStatusChange = async (ticket: Ticket, status: TicketStatus) => {
    const res = await authFetch(`/api/v1/tickets/${ticket.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      const errPayload = (await res.json().catch(() => null)) as ApiErrorPayload | null;
      showToast('error', parseErrorPayload(errPayload).message);
      return;
    }
    showToast('success', `Estado de ${ticket.ticketCode} actualizado.`);
    await refreshAllData();
  };

  const handleSaveTechnician = async (
    payload: TechnicianFormPayload,
    editingId?: number,
  ): Promise<boolean> => {
    setSavingTech(true);
    setTechFormErrors({});
    setTechFormError(null);
    try {
      const res = await authFetch(
        editingId ? `/api/v1/technicians/${editingId}` : '/api/v1/technicians',
        {
          method: editingId ? 'PUT' : 'POST',
          body: JSON.stringify(payload),
        },
      );
      if (!res.ok) {
        const errPayload = (await res.json().catch(() => null)) as ApiErrorPayload | null;
        const parsed = parseErrorPayload(errPayload);
        setTechFormErrors(parsed.fields);
        setTechFormError(parsed.message);
        return false;
      }
      showToast(
        'success',
        editingId ? 'Técnico actualizado correctamente.' : 'Técnico registrado correctamente.',
      );
      await refreshAllData();
      return true;
    } catch {
      setTechFormError('Error de conexión al guardar el técnico.');
      return false;
    } finally {
      setSavingTech(false);
    }
  };

  const handleDeleteTechnician = async (tech: Technician) => {
    const res = await authFetch(`/api/v1/technicians/${tech.id}`, { method: 'DELETE' });
    if (!res.ok) {
      const errPayload = (await res.json().catch(() => null)) as ApiErrorPayload | null;
      showToast('error', parseErrorPayload(errPayload).message);
      return;
    }
    showToast('success', `Técnico ${tech.fullName} eliminado.`);
    await refreshAllData();
  };

  const handleToggleTechnician = async (tech: Technician) => {
    const res = await authFetch(`/api/v1/technicians/${tech.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isAvailable: !tech.isAvailable }),
    });
    if (!res.ok) {
      const errPayload = (await res.json().catch(() => null)) as ApiErrorPayload | null;
      showToast('error', parseErrorPayload(errPayload).message);
      return;
    }
    await refreshAllData();
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await authFetch('/api/v1/seed', { method: 'POST' });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        showToast('error', parseErrorPayload(json as ApiErrorPayload | null).message);
        return;
      }
      showToast('success', json?.data?.message ?? 'Datos de ejemplo cargados.');
      await refreshAllData();
    } catch {
      showToast('error', 'No se pudieron cargar los datos de ejemplo.');
    } finally {
      setSeeding(false);
    }
  };

  const primaryNav = [
    { id: 'dashboard' as AppView, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'tickets' as AppView, label: 'Listado de Tickets', icon: ListChecks },
    { id: 'ticket-form' as AppView, label: 'Registro / Edición', icon: FilePlus2 },
    { id: 'technicians' as AppView, label: 'Gestión de Técnicos', icon: Users },
  ];

  const technicalNav = [
    { id: 'mer-sql' as AppView, label: 'Modelo ER y SQL', icon: Database },
    { id: 'api-docs' as AppView, label: 'Documentación API', icon: BookOpen },
  ];

  const requiresAuth =
    view === 'dashboard' ||
    view === 'tickets' ||
    view === 'ticket-form' ||
    view === 'technicians';

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="h-16 px-6 flex items-center border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap"
          >
            NexoAPI
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-6">
          <div>
            <p className="px-3 mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              Mesa de Ayuda
            </p>
            <div className="space-y-1">
              {primaryNav.map((item) => {
                const Icon = item.icon;
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => (item.id === 'ticket-form' ? openNewTicket() : navigate(item.id))}
                    className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="px-3 mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              Backend y Base de Datos
            </p>
            <div className="space-y-1">
              {technicalNav.map((item) => {
                const Icon = item.icon;
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          Express · PostgreSQL · OpenAPI 3.0
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full flex flex-col border-r border-slate-200 dark:border-slate-800">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <span className="text-lg font-bold text-slate-900 dark:text-slate-100">
                NexoAPI
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
                aria-label="Cerrar menú"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-6 overflow-y-auto">
              <div className="space-y-1">
                {primaryNav.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        item.id === 'ticket-form' ? openNewTicket() : navigate(item.id)
                      }
                      className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg ${
                        view === item.id
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
              <div className="space-y-1 pt-4 border-t border-slate-200 dark:border-slate-800">
                {technicalNav.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg ${
                        view === item.id
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 sm:px-6 lg:px-8 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              aria-label="Abrir menú"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 truncate">
              <span className="text-slate-500 dark:text-slate-400 hidden sm:inline">
                Mesa de Ayuda
              </span>
              <span className="text-slate-300 dark:text-slate-600 hidden sm:inline">/</span>
              <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                {VIEW_LABELS[view]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setDark((prev) => !prev)}
              className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              aria-label={dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {authReady &&
              (user ? (
                <div className="flex items-center gap-3">
                  <span className="hidden md:inline text-xs text-slate-600 dark:text-slate-400 max-w-[180px] truncate">
                    {user.email}
                  </span>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Salir
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Iniciar sesión
                </button>
              ))}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto">
          {toast && (
            <div
              role="status"
              className={`mb-6 rounded-lg border px-4 py-3 text-sm flex items-center justify-between gap-4 ${
                toast.kind === 'success'
                  ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                  : 'border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300'
              }`}
            >
              <span>{toast.text}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="text-xs font-medium hover:underline shrink-0"
              >
                Cerrar
              </button>
            </div>
          )}

          {!authReady ? (
            <div className="h-48 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse" />
          ) : requiresAuth && !user ? (
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 sm:p-10 max-w-2xl mx-auto mt-6">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                Sistema de Tickets de Soporte Técnico
              </h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Inicia sesión con tu cuenta de Google para gestionar los técnicos y tickets en
                PostgreSQL a través de la API REST protegida con autenticación Bearer (HTTP 401/403).
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap"
                >
                  <LogIn className="w-4 h-4" />
                  Iniciar sesión con Google
                </button>
                <button
                  type="button"
                  onClick={() => navigate('mer-sql')}
                  className="px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  Ver Modelo ER y SQL
                </button>
                <button
                  type="button"
                  onClick={() => navigate('api-docs')}
                  className="px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  Ver Documentación API
                </button>
              </div>
              <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-600 dark:text-slate-400">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    Entidades relacionadas
                  </p>
                  <p className="mt-1">
                    Técnicos (<span className="font-mono">technicians</span>) y Tickets (
                    <span className="font-mono">tickets</span>) con relación 1:N en PostgreSQL.
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    Estándares y documentación
                  </p>
                  <p className="mt-1">
                    Validación Zod, CORS restringido, códigos HTTP 200–500 y especificación OpenAPI
                    3.0.3 interactiva.
                  </p>
                </div>
              </div>
            </div>
          ) : view === 'dashboard' ? (
            <DashboardView
              data={dashboard}
              loading={loadingData}
              onNewTicket={openNewTicket}
              onViewTickets={() => navigate('tickets')}
              onViewTechnicians={() => navigate('technicians')}
              onEditTicket={openEditTicket}
              onSeedSampleData={() => void handleSeed()}
              seeding={seeding}
            />
          ) : view === 'tickets' ? (
            <TicketsListView
              tickets={tickets}
              technicians={technicians}
              loading={loadingData}
              onNewTicket={openNewTicket}
              onEditTicket={openEditTicket}
              onDeleteTicket={handleDeleteTicket}
              onQuickStatusChange={handleQuickStatusChange}
            />
          ) : view === 'ticket-form' ? (
            <TicketFormView
              editingTicket={editingTicket}
              technicians={technicians}
              onSubmit={handleSaveTicket}
              onCancel={() => navigate('tickets')}
              fieldErrors={ticketFormErrors}
              formError={ticketFormError}
              saving={savingTicket}
            />
          ) : view === 'technicians' ? (
            <TechniciansView
              technicians={technicians}
              loading={loadingData}
              onSave={handleSaveTechnician}
              onDelete={handleDeleteTechnician}
              onToggleAvailability={handleToggleTechnician}
              fieldErrors={techFormErrors}
              formError={techFormError}
              saving={savingTech}
              clearErrors={() => {
                setTechFormErrors({});
                setTechFormError(null);
              }}
            />
          ) : view === 'mer-sql' ? (
            <MerSqlView />
          ) : (
            <ApiDocsView isAuthenticated={Boolean(user)} />
          )}
        </main>
      </div>
    </div>
  );
}
