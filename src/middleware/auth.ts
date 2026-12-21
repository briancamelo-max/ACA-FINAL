import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { formatErrorResponse } from '../server/errors.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res
      .status(401)
      .json(
        formatErrorResponse(
          401,
          'UNAUTHORIZED',
          'Acceso no autorizado. Se requiere un token Bearer válido en la cabecera Authorization.',
          req.originalUrl,
        ),
      );
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res
      .status(401)
      .json(
        formatErrorResponse(
          401,
          'UNAUTHORIZED',
          'Acceso no autorizado. El token Bearer está vacío.',
          req.originalUrl,
        ),
      );
    return;
  }

  try {
    req.user = await adminAuth.verifyIdToken(token);
    next();
  } catch {
    res
      .status(401)
      .json(
        formatErrorResponse(
          401,
          'INVALID_TOKEN',
          'Token de autenticación inválido o expirado. Inicia sesión nuevamente.',
          req.originalUrl,
        ),
      );
  }
};
