import { useState } from 'react';
import { Download, Play } from 'lucide-react';
import { getCurrentIdToken } from '../lib/firebase.ts';

interface EndpointRow {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  auth: boolean;
  summary: string;
  codes: string;
  sampleBody?: string;
}

const ENDPOINTS: EndpointRow[] = [
  {
    method: 'GET',
    path: '/api/v1/health',
    auth: false,
    summary: 'Verifica disponibilidad del servidor Express',
    codes: '200',
  },
  {
    method: 'GET',
    path: '/api/openapi.json',
    auth: false,
    summary: 'Entrega la especificación completa OpenAPI 3.0.3',
    codes: '200',
  },
  {
    method: 'GET',
    path: '/api/v1/schema-sql',
    auth: false,
    summary: 'Retorna el script DDL PostgreSQL en texto plano',
    codes: '200',
  },
  {
    method: 'GET',
    path: '/api/v1/me',
    auth: true,
    summary: 'Perfil del usuario sincronizado en PostgreSQL',
    codes: '200, 401',
  },
  {
    method: 'GET',
    path: '/api/v1/dashboard',
    auth: true,
    summary: 'Indicadores agregados de técnicos y tickets',
    codes: '200, 401, 500',
  },
  {
    method: 'POST',
    path: '/api/v1/seed',
    auth: true,
    summary: 'Carga datos de ejemplo si la cuenta está vacía',
    codes: '200, 201, 401, 500',
  },
  {
    method: 'GET',
    path: '/api/v1/technicians',
    auth: true,
    summary: 'Lista técnicos con filtros y conteo de tickets',
    codes: '200, 400, 401, 500',
  },
  {
    method: 'GET',
    path: '/api/v1/technicians/:id',
    auth: true,
    summary: 'Obtiene un técnico y sus tickets relacionados',
    codes: '200, 400, 401, 403, 404, 500',
  },
  {
    method: 'POST',
    path: '/api/v1/technicians',
    auth: true,
    summary: 'Crea un técnico validado con Zod',
    codes: '201, 400, 401, 409, 500',
    sampleBody: JSON.stringify(
      {
        employeeCode: 'TEC-901',
        fullName: 'Elena Vargas',
        email: 'elena.vargas@soporte.local',
        phone: '+57 300 555 0199',
        specialty: 'Seguridad',
        level: 'N3',
        isAvailable: true,
      },
      null,
      2,
    ),
  },
  {
    method: 'PUT',
    path: '/api/v1/technicians/:id',
    auth: true,
    summary: 'Actualiza todos los datos de un técnico',
    codes: '200, 400, 401, 403, 404, 409, 500',
  },
  {
    method: 'PATCH',
    path: '/api/v1/technicians/:id',
    auth: true,
    summary: 'Actualización parcial (ej. disponibilidad)',
    codes: '200, 400, 401, 403, 404, 409, 500',
    sampleBody: JSON.stringify({ isAvailable: false }, null, 2),
  },
  {
    method: 'DELETE',
    path: '/api/v1/technicians/:id',
    auth: true,
    summary: 'Elimina un técnico (tickets pasan a NULL)',
    codes: '200, 400, 401, 403, 404, 500',
  },
  {
    method: 'GET',
    path: '/api/v1/tickets',
    auth: true,
    summary: 'Lista tickets con filtros (estado, prioridad, técnico)',
    codes: '200, 400, 401, 500',
  },
  {
    method: 'GET',
    path: '/api/v1/tickets/:id',
    auth: true,
    summary: 'Consulta un ticket por ID',
    codes: '200, 400, 401, 403, 404, 500',
  },
  {
    method: 'POST',
    path: '/api/v1/tickets',
    auth: true,
    summary: 'Registra un ticket validado y opcionalmente asignado',
    codes: '201, 400, 401, 403, 404, 409, 500',
    sampleBody: JSON.stringify(
      {
        ticketCode: 'TKT-2026-901',
        title: 'Error de autenticación en portal interno',
        description: 'Los usuarios reciben HTTP 401 tras renovar su contraseña de dominio.',
        requesterName: 'Laura Jiménez',
        requesterEmail: 'laura.jimenez@empresa.local',
        category: 'Acceso',
        priority: 'alta',
        status: 'abierto',
        technicianId: null,
        dueDate: '2026-12-29',
      },
      null,
      2,
    ),
  },
  {
    method: 'PUT',
    path: '/api/v1/tickets/:id',
    auth: true,
    summary: 'Actualización completa de un ticket',
    codes: '200, 400, 401, 403, 404, 409, 500',
  },
  {
    method: 'PATCH',
    path: '/api/v1/tickets/:id',
    auth: true,
    summary: 'Actualización parcial (estado, técnico o notas)',
    codes: '200, 400, 401, 403, 404, 409, 500',
    sampleBody: JSON.stringify({ status: 'en_progreso' }, null, 2),
  },
  {
    method: 'DELETE',
    path: '/api/v1/tickets/:id',
    auth: true,
    summary: 'Elimina un ticket definitivamente',
    codes: '200, 400, 401, 403, 404, 500',
  },
];

const METHOD_TEXT_CLASS: Record<EndpointRow['method'], string> = {
  GET: 'text-emerald-700 dark:text-emerald-400',
  POST: 'text-blue-700 dark:text-blue-400',
  PUT: 'text-amber-700 dark:text-amber-400',
  PATCH: 'text-amber-700 dark:text-amber-400',
  DELETE: 'text-red-700 dark:text-red-400',
};

const HTTP_CODES = [
  { code: '200 OK', desc: 'Lectura, actualización o eliminación ejecutada correctamente.' },
  { code: '201 Created', desc: 'Nuevo técnico o ticket registrado en PostgreSQL.' },
  { code: '400 Bad Request', desc: 'Validación Zod fallida, ID inválido o JSON mal formado.' },
  { code: '401 Unauthorized', desc: 'Cabecera Authorization Bearer ausente, vacía o expirada.' },
  { code: '403 Forbidden', desc: 'Intento de acceder o modificar un recurso de otra cuenta.' },
  { code: '404 Not Found', desc: 'Recurso por ID o endpoint /api/* inexistente.' },
  { code: '409 Conflict', desc: 'Violación de unicidad (employee_code o ticket_code duplicado).' },
  { code: '500 Internal Error', desc: 'Error inesperado sanitizado sin exponer detalles internos.' },
];

interface ApiDocsViewProps {
  isAuthenticated: boolean;
}

export function ApiDocsView({ isAuthenticated }: ApiDocsViewProps) {
  const [tab, setTab] = useState<'endpoints' | 'tester'>('endpoints');
  const [method, setMethod] = useState<EndpointRow['method']>('GET');
  const [path, setPath] = useState('/api/v1/health');
  const [body, setBody] = useState('');
  const [includeAuth, setIncludeAuth] = useState(true);
  const [sending, setSending] = useState(false);
  const [responseStatus, setResponseStatus] = useState<number | null>(null);
  const [responseTime, setResponseTime] = useState<number | null>(null);
  const [responseText, setResponseText] = useState<string>('');

  const handleSend = async (
    overrideMethod?: EndpointRow['method'],
    overridePath?: string,
    overrideBody?: string,
    overrideAuth?: boolean,
  ) => {
    const reqMethod = overrideMethod ?? method;
    const reqPath = (overridePath ?? path).trim();
    const reqBody = overrideBody ?? body;
    const reqAuth = overrideAuth ?? includeAuth;

    if (!reqPath.startsWith('/api/')) {
      setResponseStatus(400);
      setResponseTime(0);
      setResponseText(
        JSON.stringify(
          { error: 'La ruta de prueba debe comenzar con /api/' },
          null,
          2,
        ),
      );
      return;
    }

    setSending(true);
    const start = performance.now();
    try {
      const headers = new Headers();
      if (reqAuth && isAuthenticated) {
        const token = await getCurrentIdToken();
        if (token) headers.set('Authorization', `Bearer ${token}`);
      }
      const init: RequestInit = { method: reqMethod, headers };
      if (['POST', 'PUT', 'PATCH'].includes(reqMethod) && reqBody.trim()) {
        headers.set('Content-Type', 'application/json');
        init.body = reqBody;
      }

      const res = await fetch(reqPath, init);
      const elapsed = Math.round(performance.now() - start);
      const text = await res.text();
      setResponseStatus(res.status);
      setResponseTime(elapsed);
      try {
        setResponseText(JSON.stringify(JSON.parse(text), null, 2));
      } catch {
        setResponseText(text);
      }
    } catch (error) {
      setResponseStatus(0);
      setResponseTime(Math.round(performance.now() - start));
      setResponseText(error instanceof Error ? error.message : 'Error de red');
    } finally {
      setSending(false);
    }
  };

  const applyPreset = (
    presetMethod: EndpointRow['method'],
    presetPath: string,
    presetBody: string,
    presetAuth: boolean,
  ) => {
    setMethod(presetMethod);
    setPath(presetPath);
    setBody(presetBody);
    setIncludeAuth(presetAuth);
    setTab('tester');
    void handleSend(presetMethod, presetPath, presetBody, presetAuth);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Documentación API REST y Pruebas HTTP
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Especificación OpenAPI 3.0.3, tabla descriptiva de endpoints, estándares HTTP y
            cliente de pruebas en vivo.
          </p>
        </div>
        <a
          href="/api/openapi.json"
          download="nexoapi-openapi.json"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          Descargar OpenAPI JSON
        </a>
      </div>

      <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
        <button
          type="button"
          onClick={() => setTab('endpoints')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            tab === 'endpoints'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          Tabla de endpoints
        </button>
        <button
          type="button"
          onClick={() => setTab('tester')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            tab === 'tester'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          Consola de pruebas HTTP
        </button>
      </div>

      {tab === 'endpoints' ? (
        <div className="space-y-6">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-left text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-5">Método</th>
                    <th className="py-3 px-3">Endpoint</th>
                    <th className="py-3 px-3">Descripción</th>
                    <th className="py-3 px-3">Auth</th>
                    <th className="py-3 px-3">Códigos HTTP</th>
                    <th className="py-3 px-5 text-right">Probar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {ENDPOINTS.map((ep) => (
                    <tr
                      key={`${ep.method}-${ep.path}`}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td
                        className={`py-2.5 px-5 font-mono text-xs font-semibold whitespace-nowrap ${METHOD_TEXT_CLASS[ep.method]}`}
                      >
                        {ep.method}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {ep.path}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-300">
                        {ep.summary}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {ep.auth ? 'Bearer' : 'Público'}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                        {ep.codes}
                      </td>
                      <td className="py-2.5 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setMethod(ep.method);
                            setPath(ep.path.replace(':id', '1'));
                            setBody(ep.sampleBody ?? '');
                            setIncludeAuth(ep.auth);
                            setTab('tester');
                          }}
                          className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          Cargar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
              Estándares de códigos de estado HTTP
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {HTTP_CODES.map((item) => (
                <div
                  key={item.code}
                  className="pt-3 border-t border-slate-200 dark:border-slate-800"
                >
                  <p className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {item.code}
                  </p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500 dark:text-slate-400 mr-1">Escenarios rápidos:</span>
              <button
                type="button"
                onClick={() => applyPreset('GET', '/api/v1/health', '', false)}
                className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-mono text-slate-700 dark:text-slate-300"
              >
                200 Health
              </button>
              <button
                type="button"
                onClick={() => applyPreset('GET', '/api/v1/tickets', '', false)}
                className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-mono text-slate-700 dark:text-slate-300"
              >
                401 Sin token
              </button>
              <button
                type="button"
                onClick={() =>
                  applyPreset(
                    'POST',
                    '/api/v1/tickets',
                    JSON.stringify({ title: 'X' }, null, 2),
                    true,
                  )
                }
                className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-mono text-slate-700 dark:text-slate-300"
              >
                400 Zod inválido
              </button>
              <button
                type="button"
                onClick={() => applyPreset('GET', '/api/v1/tickets/999999', '', true)}
                className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-mono text-slate-700 dark:text-slate-300"
              >
                404 No existe
              </button>
              <button
                type="button"
                onClick={() => applyPreset('GET', '/api/v1/ruta-inexistente', '', false)}
                className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-mono text-slate-700 dark:text-slate-300"
              >
                404 Ruta API
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as EndpointRow['method'])}
                className="px-3 py-2 text-sm font-mono font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="PATCH">PATCH</option>
                <option value="DELETE">DELETE</option>
              </select>
              <input
                type="text"
                value={path}
                onChange={(e) => setPath(e.target.value)}
                placeholder="/api/v1/tickets"
                className="flex-1 px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="button"
                disabled={sending}
                onClick={() => void handleSend()}
                className="inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                <Play className="w-4 h-4" />
                {sending ? 'Enviando...' : 'Enviar'}
              </button>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={includeAuth}
                onChange={(e) => setIncludeAuth(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              Incluir cabecera <span className="font-mono">Authorization: Bearer &lt;token&gt;</span>
              {!isAuthenticated && (
                <span className="text-amber-700 dark:text-amber-400">
                  (requiere iniciar sesión)
                </span>
              )}
            </label>

            {['POST', 'PUT', 'PATCH'].includes(method) && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Cuerpo JSON
                </label>
                <textarea
                  rows={8}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder='{"ticketCode": "TKT-2026-999", ...}'
                  className="w-full p-3 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 dark:border-slate-800">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Respuesta del servidor
              </span>
              {responseStatus !== null && (
                <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                  <span
                    className={
                      responseStatus >= 200 && responseStatus < 300
                        ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                        : responseStatus >= 400
                          ? 'text-red-700 dark:text-red-400 font-semibold'
                          : 'text-slate-600 dark:text-slate-400'
                    }
                  >
                    HTTP {responseStatus}
                  </span>
                  {responseTime !== null && (
                    <span className="text-slate-500 dark:text-slate-400">{responseTime} ms</span>
                  )}
                </div>
              )}
            </div>
            <pre className="p-5 text-xs font-mono leading-relaxed text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-950 overflow-x-auto min-h-[160px]">
              {responseText || 'Selecciona un escenario rápido o presiona Enviar para probar un endpoint real.'}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
