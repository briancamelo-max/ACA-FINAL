import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { POSTGRES_DDL_SCRIPT } from '../db/sqlScript.ts';

export function MerSqlView() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(POSTGRES_DDL_SCRIPT);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([POSTGRES_DDL_SCRIPT], { type: 'text/sql;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'mesa_de_ayuda_schema.sql';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Modelo Entidad-Relación (MER) y SQL
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Diseño relacional normalizado en PostgreSQL (3FN) para las entidades Técnicos, Tickets
            y cuentas de acceso.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copiado' : 'Copiar SQL'}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Descargar schema.sql
          </button>
        </div>
      </div>

      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 overflow-x-auto">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-1">
          Diagrama relacional (notación pata de gallo)
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
          Relaciones 1:N con integridad referencial e índices B-Tree sobre claves foráneas y
          columnas de filtrado.
        </p>

        <svg
          viewBox="0 0 980 420"
          className="w-full min-w-[780px] h-auto"
          role="img"
          aria-label="Diagrama Entidad Relación entre users, technicians y tickets"
        >
          {/* Connector: users (1) -> (N) technicians */}
          <path
            d="M 240 120 L 330 120"
            stroke="currentColor"
            strokeWidth="1.5"
            fill="none"
            className="text-slate-400 dark:text-slate-500"
          />
          <line x1="252" y1="112" x2="252" y2="128" stroke="currentColor" strokeWidth="1.5" className="text-blue-600 dark:text-blue-400" />
          <path d="M 318 112 L 330 120 L 318 128" stroke="currentColor" strokeWidth="1.5" fill="none" className="text-blue-600 dark:text-blue-400" />
          <text x="285" y="108" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[11px] font-mono">
            1 : N
          </text>

          {/* Connector: technicians (1) -> (N) tickets */}
          <path
            d="M 600 130 L 680 130"
            stroke="currentColor"
            strokeWidth="1.5"
            fill="none"
            className="text-slate-400 dark:text-slate-500"
          />
          <line x1="612" y1="122" x2="612" y2="138" stroke="currentColor" strokeWidth="1.5" className="text-blue-600 dark:text-blue-400" />
          <circle cx="622" cy="130" r="4" className="fill-white dark:fill-slate-900 stroke-blue-600 dark:stroke-blue-400" strokeWidth="1.5" />
          <path d="M 668 122 L 680 130 L 668 138" stroke="currentColor" strokeWidth="1.5" fill="none" className="text-blue-600 dark:text-blue-400" />
          <text x="640" y="112" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[11px] font-mono">
            0..1 : N
          </text>
          <text x="640" y="150" textAnchor="middle" className="fill-slate-400 dark:fill-slate-500 text-[9.5px] font-mono">
            SET NULL
          </text>

          {/* Connector: users (1) -> (N) tickets */}
          <path
            d="M 130 235 L 130 390 L 820 390 L 820 365"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="5 4"
            fill="none"
            className="text-slate-400 dark:text-slate-500"
          />
          <text x="475" y="382" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10.5px] font-mono">
            users.id → tickets.owner_id (1 : N · ON DELETE CASCADE)
          </text>

          {/* Table 1: users */}
          <g transform="translate(20, 40)">
            <rect width="220" height="195" rx="8" className="fill-slate-50 dark:fill-slate-800/70 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
            <rect width="220" height="36" rx="8" className="fill-slate-900 dark:fill-slate-700" />
            <rect y="28" width="220" height="8" className="fill-slate-900 dark:fill-slate-700" />
            <text x="14" y="23" className="fill-white text-[13px] font-semibold font-mono">users</text>
            <text x="206" y="22" textAnchor="end" className="fill-slate-300 text-[10px] font-sans">Seguridad</text>

            <text x="14" y="60" className="fill-blue-700 dark:fill-blue-400 text-[11px] font-mono font-semibold">PK</text>
            <text x="40" y="60" className="fill-slate-900 dark:fill-slate-100 text-[11px] font-mono">id</text>
            <text x="206" y="60" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">serial</text>

            <text x="14" y="84" className="fill-amber-700 dark:fill-amber-400 text-[10px] font-mono">UQ</text>
            <text x="40" y="84" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">uid</text>
            <text x="206" y="84" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">text</text>

            <text x="40" y="108" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">email</text>
            <text x="206" y="108" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">text</text>

            <text x="40" y="132" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">name</text>
            <text x="206" y="132" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">text</text>

            <text x="40" y="156" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">role</text>
            <text x="206" y="156" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">text</text>

            <text x="40" y="180" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">created_at</text>
            <text x="206" y="180" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">timestamp</text>
          </g>

          {/* Table 2: technicians */}
          <g transform="translate(330, 30)">
            <rect width="270" height="295" rx="8" className="fill-slate-50 dark:fill-slate-800/70 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
            <rect width="270" height="36" rx="8" className="fill-blue-600" />
            <rect y="28" width="270" height="8" className="fill-blue-600" />
            <text x="14" y="23" className="fill-white text-[13px] font-semibold font-mono">technicians</text>
            <text x="256" y="22" textAnchor="end" className="fill-blue-100 text-[10px] font-sans">Técnicos</text>

            <text x="14" y="60" className="fill-blue-700 dark:fill-blue-400 text-[11px] font-mono font-semibold">PK</text>
            <text x="40" y="60" className="fill-slate-900 dark:fill-slate-100 text-[11px] font-mono">id</text>
            <text x="256" y="60" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">serial</text>

            <text x="14" y="84" className="fill-emerald-700 dark:fill-emerald-400 text-[11px] font-mono font-semibold">FK</text>
            <text x="40" y="84" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">owner_id</text>
            <text x="256" y="84" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">integer</text>

            <text x="14" y="108" className="fill-amber-700 dark:fill-amber-400 text-[10px] font-mono">UQ</text>
            <text x="40" y="108" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">employee_code</text>
            <text x="256" y="108" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">text</text>

            <text x="40" y="132" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">full_name</text>
            <text x="256" y="132" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">text</text>

            <text x="40" y="156" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">email</text>
            <text x="256" y="156" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">text</text>

            <text x="40" y="180" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">phone</text>
            <text x="256" y="180" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">text</text>

            <text x="40" y="204" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">specialty</text>
            <text x="256" y="204" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">text (check)</text>

            <text x="40" y="228" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">level</text>
            <text x="256" y="228" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">N1 | N2 | N3</text>

            <text x="40" y="252" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">is_available</text>
            <text x="256" y="252" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">boolean</text>

            <text x="40" y="276" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">created_at / updated_at</text>
            <text x="256" y="276" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">timestamp</text>
          </g>

          {/* Table 3: tickets */}
          <g transform="translate(680, 20)">
            <rect width="280" height="345" rx="8" className="fill-slate-50 dark:fill-slate-800/70 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
            <rect width="280" height="36" rx="8" className="fill-blue-600" />
            <rect y="28" width="280" height="8" className="fill-blue-600" />
            <text x="14" y="23" className="fill-white text-[13px] font-semibold font-mono">tickets</text>
            <text x="266" y="22" textAnchor="end" className="fill-blue-100 text-[10px] font-sans">Tickets</text>

            <text x="14" y="60" className="fill-blue-700 dark:fill-blue-400 text-[11px] font-mono font-semibold">PK</text>
            <text x="40" y="60" className="fill-slate-900 dark:fill-slate-100 text-[11px] font-mono">id</text>
            <text x="266" y="60" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">serial</text>

            <text x="14" y="84" className="fill-emerald-700 dark:fill-emerald-400 text-[11px] font-mono font-semibold">FK</text>
            <text x="40" y="84" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">owner_id</text>
            <text x="266" y="84" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">integer</text>

            <text x="14" y="108" className="fill-emerald-700 dark:fill-emerald-400 text-[11px] font-mono font-semibold">FK</text>
            <text x="40" y="108" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">technician_id</text>
            <text x="266" y="108" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">integer (null)</text>

            <text x="14" y="132" className="fill-amber-700 dark:fill-amber-400 text-[10px] font-mono">UQ</text>
            <text x="40" y="132" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">ticket_code</text>
            <text x="266" y="132" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">text</text>

            <text x="40" y="156" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">title / description</text>
            <text x="266" y="156" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">text</text>

            <text x="40" y="180" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">requester_name</text>
            <text x="266" y="180" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">text</text>

            <text x="40" y="204" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">requester_email</text>
            <text x="266" y="204" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">text</text>

            <text x="40" y="228" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">category</text>
            <text x="266" y="228" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">text (check)</text>

            <text x="40" y="252" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">priority</text>
            <text x="266" y="252" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">critica..baja</text>

            <text x="40" y="276" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">status</text>
            <text x="266" y="276" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">abierto..cerrado</text>

            <text x="40" y="300" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">resolution_notes</text>
            <text x="266" y="300" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">text</text>

            <text x="40" y="324" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono">due_date / timestamps</text>
            <text x="266" y="324" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">text / ts</text>
          </g>
        </svg>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4 pt-5 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
          <div>
            <p className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
              Relación principal (1:N)
            </p>
            <p>
              Un técnico puede atender cero, uno o muchos tickets. Cada ticket referencia de forma
              opcional a un único técnico mediante <span className="font-mono">technician_id</span>.
            </p>
          </div>
          <div>
            <p className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
              Integridad referencial
            </p>
            <p>
              Al borrar un técnico se ejecuta <span className="font-mono">ON DELETE SET NULL</span>{' '}
              para conservar el historial de incidentes sin referencias huérfanas.
            </p>
          </div>
          <div>
            <p className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
              Restricciones y rendimiento
            </p>
            <p>
              Códigos únicos (<span className="font-mono">employee_code</span>,{' '}
              <span className="font-mono">ticket_code</span>), validaciones{' '}
              <span className="font-mono">CHECK</span> e índices B-Tree sobre claves foráneas.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Script DDL PostgreSQL (<span className="font-mono text-xs">sql/schema.sql</span>)
          </span>
          <a
            href="/api/v1/schema-sql"
            target="_blank"
            rel="noreferrer"
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            Abrir en texto plano
          </a>
        </div>
        <pre className="p-6 text-xs font-mono leading-relaxed text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-950 overflow-x-auto">
          {POSTGRES_DDL_SCRIPT}
        </pre>
      </section>
    </div>
  );
}
