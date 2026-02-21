export type ErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'DUPLICATE_ERROR'
  | 'DATABASE_ERROR'
  | 'INTERNAL_ERROR'

export class ApplicationError extends Error {
  constructor(
    message: string,
    public code: ErrorCode,
    public statusCode: number = 500,
    public details?: Record<string, unknown>
  ) {
    super(message)
    this.name = this.constructor.name
    Error.captureStackTrace(this, this.constructor)
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      statusCode: this.statusCode,
      details: this.details,
    }
  }
}

export class ValidationError extends ApplicationError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 'VALIDATION_ERROR', 400, details)
  }
}

export class NotFoundError extends ApplicationError {
  constructor(resource: string, id?: string | number) {
    super(
      `${resource} no encontrado${id ? ` con ID: ${id}` : ''}`,
      'NOT_FOUND',
      404,
      { resource, id }
    )
  }
}

export class AuthError extends ApplicationError {
  constructor(message: string, code: ErrorCode = 'UNAUTHORIZED') {
    super(message, code, code === 'FORBIDDEN' ? 403 : 401)
  }
}

export class UnauthorizedError extends AuthError {
  constructor(message: string = 'No autorizado. Inicia sesion para continuar.') {
    super(message, 'UNAUTHORIZED')
  }
}

export class ForbiddenError extends AuthError {
  constructor(message: string = 'No tienes permisos para realizar esta accion.') {
    super(message, 'FORBIDDEN')
  }
}

export class DuplicateError extends ApplicationError {
  constructor(resource: string, field: string, value: string) {
    super(
      `Ya existe ${resource} con ${field}: ${value}`,
      'DUPLICATE_ERROR',
      409,
      { resource, field, value }
    )
  }
}

export class DatabaseError extends ApplicationError {
  constructor(message: string, originalError?: unknown) {
    super(message, 'DATABASE_ERROR', 500, { originalError: originalError instanceof Error ? originalError.message : 'Unknown error' })
  }
}
