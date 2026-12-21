export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'NexoAPI — Sistema de Tickets de Soporte Técnico (Mesa de Ayuda)',
    version: '1.0.0',
    description:
      'API RESTful construida con Node.js, Express y PostgreSQL (Drizzle ORM). Administra las entidades relacionadas Técnicos (1) y Tickets (N), con validación de esquemas Zod, autenticación Bearer (Firebase Auth), control de propiedad (403), CORS restringido y manejo estructurado de errores HTTP.',
  },
  servers: [
    {
      url: '/api/v1',
      description: 'Servidor principal (API v1)',
    },
  ],
  tags: [
    { name: 'Sistema', description: 'Estado público, esquema SQL y perfil de sesión' },
    { name: 'Dashboard', description: 'Indicadores y resúmenes agregados desde PostgreSQL' },
    { name: 'Técnicos', description: 'CRUD completo de la entidad Técnicos' },
    { name: 'Tickets', description: 'CRUD completo de la entidad Tickets relacionada a Técnicos' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Firebase ID Token enviado en la cabecera Authorization: Bearer <token>',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'VALIDATION_ERROR' },
              message: { type: 'string', example: 'Los datos enviados no son válidos.' },
              details: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    field: { type: 'string', example: 'email' },
                    message: { type: 'string', example: 'Ingresa un correo electrónico válido.' },
                  },
                },
              },
            },
          },
          statusCode: { type: 'integer', example: 400 },
          timestamp: { type: 'string', format: 'date-time' },
          path: { type: 'string', example: '/api/v1/tickets' },
        },
      },
      TechnicianInput: {
        type: 'object',
        required: ['employeeCode', 'fullName', 'email'],
        properties: {
          employeeCode: { type: 'string', example: 'TEC-010' },
          fullName: { type: 'string', example: 'Carlos Mendoza' },
          email: { type: 'string', format: 'email', example: 'carlos.mendoza@soporte.local' },
          phone: { type: 'string', example: '+57 300 555 0142' },
          specialty: {
            type: 'string',
            enum: ['Redes', 'Hardware', 'Software', 'Seguridad', 'Base de Datos', 'Soporte General'],
            example: 'Redes',
          },
          level: { type: 'string', enum: ['N1', 'N2', 'N3'], example: 'N2' },
          isAvailable: { type: 'boolean', example: true },
        },
      },
      Technician: {
        allOf: [
          { $ref: '#/components/schemas/TechnicianInput' },
          {
            type: 'object',
            properties: {
              id: { type: 'integer', example: 1 },
              ownerId: { type: 'integer', example: 1 },
              assignedTicketsCount: { type: 'integer', example: 3 },
              openTicketsCount: { type: 'integer', example: 2 },
              createdAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' },
            },
          },
        ],
      },
      TicketInput: {
        type: 'object',
        required: ['ticketCode', 'title', 'description', 'requesterName', 'requesterEmail'],
        properties: {
          ticketCode: { type: 'string', example: 'TKT-2026-101' },
          title: { type: 'string', example: 'Sin conectividad VPN en sede norte' },
          description: {
            type: 'string',
            example: 'Los equipos de contabilidad no logran establecer el túnel VPN desde las 08:30.',
          },
          requesterName: { type: 'string', example: 'Laura Jiménez' },
          requesterEmail: { type: 'string', format: 'email', example: 'laura.jimenez@empresa.local' },
          category: {
            type: 'string',
            enum: ['Redes', 'Hardware', 'Software', 'Seguridad', 'Base de Datos', 'Acceso'],
            example: 'Redes',
          },
          priority: {
            type: 'string',
            enum: ['critica', 'alta', 'media', 'baja'],
            example: 'alta',
          },
          status: {
            type: 'string',
            enum: ['abierto', 'en_progreso', 'en_espera', 'resuelto', 'cerrado'],
            example: 'abierto',
          },
          technicianId: { type: 'integer', nullable: true, example: 1 },
          resolutionNotes: { type: 'string', example: '' },
          dueDate: { type: 'string', nullable: true, example: '2026-12-28' },
        },
      },
      Ticket: {
        allOf: [
          { $ref: '#/components/schemas/TicketInput' },
          {
            type: 'object',
            properties: {
              id: { type: 'integer', example: 1 },
              ownerId: { type: 'integer', example: 1 },
              technicianName: { type: 'string', nullable: true, example: 'Carlos Mendoza' },
              technicianCode: { type: 'string', nullable: true, example: 'TEC-010' },
              createdAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' },
            },
          },
        ],
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['Sistema'],
        summary: 'Verificar disponibilidad del servidor',
        security: [],
        responses: {
          '200': { description: 'Servicio operativo' },
        },
      },
    },
    '/schema-sql': {
      get: {
        tags: ['Sistema'],
        summary: 'Obtener script DDL de PostgreSQL (MER)',
        security: [],
        responses: {
          '200': { description: 'Script SQL en texto plano' },
        },
      },
    },
    '/me': {
      get: {
        tags: ['Sistema'],
        summary: 'Obtener perfil del usuario autenticado',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Perfil actual' },
          '401': { description: 'Token faltante o inválido', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },
    '/dashboard': {
      get: {
        tags: ['Dashboard'],
        summary: 'Obtener métricas agregadas de tickets y técnicos',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Resumen cuantitativo real desde PostgreSQL' },
          '401': { description: 'No autorizado' },
          '500': { description: 'Error interno controlado' },
        },
      },
    },
    '/seed': {
      post: {
        tags: ['Sistema'],
        summary: 'Cargar datos de demostración para la cuenta actual',
        security: [{ bearerAuth: [] }],
        responses: {
          '201': { description: 'Técnicos y tickets de ejemplo creados' },
          '401': { description: 'No autorizado' },
          '500': { description: 'Error interno controlado' },
        },
      },
    },
    '/technicians': {
      get: {
        tags: ['Técnicos'],
        summary: 'Listar técnicos con conteo de tickets asignados',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'specialty', in: 'query', schema: { type: 'string' }, description: 'Filtrar por especialidad' },
          { name: 'level', in: 'query', schema: { type: 'string', enum: ['N1', 'N2', 'N3'] } },
          { name: 'available', in: 'query', schema: { type: 'boolean' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          '200': { description: 'Listado de técnicos' },
          '400': { description: 'Parámetros de consulta inválidos' },
          '401': { description: 'No autorizado' },
          '500': { description: 'Error interno controlado' },
        },
      },
      post: {
        tags: ['Técnicos'],
        summary: 'Registrar un nuevo técnico',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/TechnicianInput' } } },
        },
        responses: {
          '201': { description: 'Técnico creado exitosamente' },
          '400': { description: 'Error de validación de esquema (Zod)' },
          '401': { description: 'No autorizado' },
          '409': { description: 'El código de empleado ya existe' },
          '500': { description: 'Error interno controlado' },
        },
      },
    },
    '/technicians/{id}': {
      get: {
        tags: ['Técnicos'],
        summary: 'Consultar un técnico por ID junto a sus tickets asignados',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          '200': { description: 'Detalle del técnico' },
          '400': { description: 'ID inválido' },
          '401': { description: 'No autorizado' },
          '403': { description: 'Acceso denegado a recurso de otro usuario' },
          '404': { description: 'Técnico no encontrado' },
          '500': { description: 'Error interno controlado' },
        },
      },
      put: {
        tags: ['Técnicos'],
        summary: 'Actualizar datos de un técnico (completo)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/TechnicianInput' } } },
        },
        responses: {
          '200': { description: 'Técnico actualizado' },
          '400': { description: 'Error de validación' },
          '401': { description: 'No autorizado' },
          '403': { description: 'Acceso denegado' },
          '404': { description: 'Técnico no encontrado' },
          '409': { description: 'Código duplicado' },
          '500': { description: 'Error interno controlado' },
        },
      },
      patch: {
        tags: ['Técnicos'],
        summary: 'Actualizar parcialmente un técnico (ej. disponibilidad)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object' } } },
        },
        responses: {
          '200': { description: 'Técnico actualizado parcialmente' },
          '400': { description: 'Error de validación' },
          '401': { description: 'No autorizado' },
          '403': { description: 'Acceso denegado' },
          '404': { description: 'Técnico no encontrado' },
          '409': { description: 'Código duplicado' },
          '500': { description: 'Error interno controlado' },
        },
      },
      delete: {
        tags: ['Técnicos'],
        summary: 'Eliminar un técnico (tickets asociados quedan sin asignar)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          '200': { description: 'Técnico eliminado' },
          '400': { description: 'ID inválido' },
          '401': { description: 'No autorizado' },
          '403': { description: 'Acceso denegado' },
          '404': { description: 'Técnico no encontrado' },
          '500': { description: 'Error interno controlado' },
        },
      },
    },
    '/tickets': {
      get: {
        tags: ['Tickets'],
        summary: 'Listar tickets con filtros y técnico asignado',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'priority', in: 'query', schema: { type: 'string' } },
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'technicianId', in: 'query', schema: { type: 'integer' } },
          { name: 'unassigned', in: 'query', schema: { type: 'boolean' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          '200': { description: 'Listado de tickets' },
          '400': { description: 'Filtros inválidos' },
          '401': { description: 'No autorizado' },
          '500': { description: 'Error interno controlado' },
        },
      },
      post: {
        tags: ['Tickets'],
        summary: 'Registrar un nuevo ticket de soporte',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/TicketInput' } } },
        },
        responses: {
          '201': { description: 'Ticket creado exitosamente' },
          '400': { description: 'Error de validación de esquema (Zod)' },
          '401': { description: 'No autorizado' },
          '403': { description: 'El técnico indicado pertenece a otra cuenta' },
          '404': { description: 'El técnico indicado no existe' },
          '409': { description: 'El código de ticket ya existe' },
          '500': { description: 'Error interno controlado' },
        },
      },
    },
    '/tickets/{id}': {
      get: {
        tags: ['Tickets'],
        summary: 'Consultar un ticket por ID',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          '200': { description: 'Detalle del ticket' },
          '400': { description: 'ID inválido' },
          '401': { description: 'No autorizado' },
          '403': { description: 'Acceso denegado' },
          '404': { description: 'Ticket no encontrado' },
          '500': { description: 'Error interno controlado' },
        },
      },
      put: {
        tags: ['Tickets'],
        summary: 'Actualizar un ticket completo',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/TicketInput' } } },
        },
        responses: {
          '200': { description: 'Ticket actualizado' },
          '400': { description: 'Error de validación' },
          '401': { description: 'No autorizado' },
          '403': { description: 'Acceso denegado' },
          '404': { description: 'Ticket o técnico no encontrado' },
          '409': { description: 'Código de ticket duplicado' },
          '500': { description: 'Error interno controlado' },
        },
      },
      patch: {
        tags: ['Tickets'],
        summary: 'Actualizar parcialmente un ticket (estado, prioridad, técnico)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object' } } },
        },
        responses: {
          '200': { description: 'Ticket actualizado parcialmente' },
          '400': { description: 'Error de validación' },
          '401': { description: 'No autorizado' },
          '403': { description: 'Acceso denegado' },
          '404': { description: 'Ticket o técnico no encontrado' },
          '409': { description: 'Código duplicado' },
          '500': { description: 'Error interno controlado' },
        },
      },
      delete: {
        tags: ['Tickets'],
        summary: 'Eliminar un ticket definitivamente',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          '200': { description: 'Ticket eliminado' },
          '400': { description: 'ID inválido' },
          '401': { description: 'No autorizado' },
          '403': { description: 'Acceso denegado' },
          '404': { description: 'Ticket no encontrado' },
          '500': { description: 'Error interno controlado' },
        },
      },
    },
  },
} as const;
