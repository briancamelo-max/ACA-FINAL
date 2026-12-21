import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import { POSTGRES_DDL_SCRIPT } from './src/db/sqlScript.ts';
import { openApiSpec } from './src/server/openapi.ts';
import { AppError, formatErrorResponse } from './src/server/errors.ts';
import {
  createTechnicianSchema,
  createTicketSchema,
  idParamSchema,
  technicianQuerySchema,
  ticketQuerySchema,
  updateTechnicianSchema,
  updateTicketSchema,
} from './src/server/validators.ts';
import {
  createTechnician,
  createTicket,
  deleteTechnician,
  deleteTicket,
  getDashboardSummary,
  getOrCreateUser,
  getTechnicianById,
  getTicketById,
  listTechnicians,
  listTickets,
  seedSampleDataForUser,
  updateTechnician,
  updateTicket,
} from './src/server/repository.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env['PORT'] ?? 3000);

app.disable('x-powered-by');
app.set('trust proxy', true);

// Security headers (omitting X-Frame-Options because AI Studio previews render in an iframe)
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  next();
});

// Strict CORS configuration (no wildcard '*' on authenticated endpoints)
const allowedOrigins = new Set<string>(['http://localhost:3000', 'http://127.0.0.1:3000']);
const appUrl = process.env['APP_URL'];
if (appUrl && appUrl.startsWith('http')) {
  try {
    allowedOrigins.add(new URL(appUrl).origin);
  } catch {
    // Ignore malformed APP_URL
  }
}

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }
      if (allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      // Allow same-host dynamic preview origins when matching Host header via middleware below
      callback(null, false);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    credentials: true,
    maxAge: 600,
  }),
);

// Parse JSON body with structured 400 error on malformed syntax
app.use(express.json({ limit: '1mb' }));

function parseOrThrow<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || 'body',
      message: issue.message,
    }));
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Los datos enviados no cumplen el esquema requerido.',
      details,
    );
  }
  return result.data;
}

async function resolveCurrentUser(req: AuthRequest) {
  const decoded = req.user;
  if (!decoded) {
    throw new AppError(401, 'UNAUTHORIZED', 'Sesión no válida.');
  }
  return getOrCreateUser(
    decoded.uid,
    decoded.email ?? `${decoded.uid}@usuario.local`,
    decoded.name,
  );
}

// ============================================================================
// Public endpoints (metadata, OpenAPI spec, DDL SQL script)
// ============================================================================

app.get('/api/v1/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    service: 'NexoAPI — Mesa de Ayuda',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/openapi.json', (_req: Request, res: Response) => {
  res.status(200).json(openApiSpec);
});

app.get('/api/v1/openapi.json', (_req: Request, res: Response) => {
  res.status(200).json(openApiSpec);
});

app.get('/api/v1/schema-sql', (_req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.status(200).send(POSTGRES_DDL_SCRIPT);
});

// ============================================================================
// Protected API v1 routes (Bearer Firebase ID Token required)
// ============================================================================

app.get('/api/v1/me', requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = await resolveCurrentUser(req);
    res.status(200).json({ data: user });
  } catch (error) {
    next(error);
  }
});

app.get(
  '/api/v1/dashboard',
  requireAuth,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const user = await resolveCurrentUser(req);
      const summary = await getDashboardSummary(user.id);
      res.status(200).json({ data: summary });
    } catch (error) {
      next(error);
    }
  },
);

app.post(
  '/api/v1/seed',
  requireAuth,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const user = await resolveCurrentUser(req);
      const result = await seedSampleDataForUser(user.id);
      res.status(result.seeded ? 201 : 200).json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);

// --- CRUD: Técnicos (/api/v1/technicians) ---

app.get(
  '/api/v1/technicians',
  requireAuth,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const user = await resolveCurrentUser(req);
      const filters = parseOrThrow(technicianQuerySchema, req.query);
      const items = await listTechnicians(user.id, filters);
      res.status(200).json({
        data: items,
        meta: { total: items.length },
      });
    } catch (error) {
      next(error);
    }
  },
);

app.get(
  '/api/v1/technicians/:id',
  requireAuth,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const user = await resolveCurrentUser(req);
      const { id } = parseOrThrow(idParamSchema, req.params);
      const item = await getTechnicianById(id, user.id);
      res.status(200).json({ data: item });
    } catch (error) {
      next(error);
    }
  },
);

app.post(
  '/api/v1/technicians',
  requireAuth,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const user = await resolveCurrentUser(req);
      const payload = parseOrThrow(createTechnicianSchema, req.body);
      const created = await createTechnician(user.id, payload);
      res.status(201).json({
        message: 'Técnico registrado correctamente.',
        data: created,
      });
    } catch (error) {
      next(error);
    }
  },
);

app.put(
  '/api/v1/technicians/:id',
  requireAuth,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const user = await resolveCurrentUser(req);
      const { id } = parseOrThrow(idParamSchema, req.params);
      const payload = parseOrThrow(createTechnicianSchema, req.body);
      const updated = await updateTechnician(id, user.id, payload);
      res.status(200).json({
        message: 'Técnico actualizado correctamente.',
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  },
);

app.patch(
  '/api/v1/technicians/:id',
  requireAuth,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const user = await resolveCurrentUser(req);
      const { id } = parseOrThrow(idParamSchema, req.params);
      const payload = parseOrThrow(updateTechnicianSchema, req.body);
      const updated = await updateTechnician(id, user.id, payload);
      res.status(200).json({
        message: 'Técnico actualizado parcialmente.',
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  },
);

app.delete(
  '/api/v1/technicians/:id',
  requireAuth,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const user = await resolveCurrentUser(req);
      const { id } = parseOrThrow(idParamSchema, req.params);
      const deleted = await deleteTechnician(id, user.id);
      res.status(200).json({
        message: 'Técnico eliminado. Los tickets asociados quedaron sin asignar.',
        data: deleted,
      });
    } catch (error) {
      next(error);
    }
  },
);

// --- CRUD: Tickets (/api/v1/tickets) ---

app.get(
  '/api/v1/tickets',
  requireAuth,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const user = await resolveCurrentUser(req);
      const filters = parseOrThrow(ticketQuerySchema, req.query);
      const items = await listTickets(user.id, filters);
      res.status(200).json({
        data: items,
        meta: { total: items.length },
      });
    } catch (error) {
      next(error);
    }
  },
);

app.get(
  '/api/v1/tickets/:id',
  requireAuth,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const user = await resolveCurrentUser(req);
      const { id } = parseOrThrow(idParamSchema, req.params);
      const item = await getTicketById(id, user.id);
      res.status(200).json({ data: item });
    } catch (error) {
      next(error);
    }
  },
);

app.post(
  '/api/v1/tickets',
  requireAuth,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const user = await resolveCurrentUser(req);
      const payload = parseOrThrow(createTicketSchema, req.body);
      const created = await createTicket(user.id, payload);
      res.status(201).json({
        message: 'Ticket registrado correctamente.',
        data: created,
      });
    } catch (error) {
      next(error);
    }
  },
);

app.put(
  '/api/v1/tickets/:id',
  requireAuth,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const user = await resolveCurrentUser(req);
      const { id } = parseOrThrow(idParamSchema, req.params);
      const payload = parseOrThrow(createTicketSchema, req.body);
      const updated = await updateTicket(id, user.id, payload);
      res.status(200).json({
        message: 'Ticket actualizado correctamente.',
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  },
);

app.patch(
  '/api/v1/tickets/:id',
  requireAuth,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const user = await resolveCurrentUser(req);
      const { id } = parseOrThrow(idParamSchema, req.params);
      const payload = parseOrThrow(updateTicketSchema, req.body);
      const updated = await updateTicket(id, user.id, payload);
      res.status(200).json({
        message: 'Ticket actualizado parcialmente.',
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  },
);

app.delete(
  '/api/v1/tickets/:id',
  requireAuth,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const user = await resolveCurrentUser(req);
      const { id } = parseOrThrow(idParamSchema, req.params);
      const deleted = await deleteTicket(id, user.id);
      res.status(200).json({
        message: 'Ticket eliminado correctamente.',
        data: deleted,
      });
    } catch (error) {
      next(error);
    }
  },
);

// 404 handler for unknown /api/* routes
app.all('/api/*', (req: Request, res: Response) => {
  res
    .status(404)
    .json(
      formatErrorResponse(
        404,
        'ENDPOINT_NOT_FOUND',
        `El endpoint ${req.method} ${req.originalUrl} no existe.`,
        req.originalUrl,
      ),
    );
});

// Structured global error handler
app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof SyntaxError && 'body' in err) {
    res
      .status(400)
      .json(
        formatErrorResponse(
          400,
          'INVALID_JSON',
          'El cuerpo de la petición contiene JSON mal formado.',
          req.originalUrl,
        ),
      );
    return;
  }

  if (err instanceof AppError) {
    res
      .status(err.statusCode)
      .json(formatErrorResponse(err.statusCode, err.code, err.message, req.originalUrl, err.details));
    return;
  }

  console.error('Unhandled server error:', err);
  res
    .status(500)
    .json(
      formatErrorResponse(
        500,
        'INTERNAL_SERVER_ERROR',
        'Ocurrió un error interno al procesar la solicitud.',
        req.originalUrl,
      ),
    );
});

// Frontend serving (Vite middleware in dev, static dist/ in production)
async function startServer() {
  const isProd = process.env['NODE_ENV'] === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NexoAPI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
