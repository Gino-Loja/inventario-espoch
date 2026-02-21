import { ApplicationError } from './errors'

export type Result<T, E = ApplicationError> =
  | { ok: true; data: T }
  | { ok: false; error: E }

export function Ok<T>(data: T): Result<T, never> {
  return { ok: true, data }
}

export function Err<E>(error: E): Result<never, E> {
  return { ok: false, error }
}

export function isOk<T, E>(result: Result<T, E>): result is { ok: true; data: T } {
  return result.ok === true
}

export function isErr<T, E>(result: Result<T, E>): result is { ok: false; error: E } {
  return result.ok === false
}

export type ActionResult<T> = Result<T, { message: string; code?: string; details?: Record<string, unknown> }>

export function toActionResult<T>(result: Result<T>): ActionResult<T> {
  if (result.ok) {
    return { ok: true, data: result.data }
  }
  return {
    ok: false,
    error: {
      message: result.error.message,
      code: result.error.code,
      details: result.error.details,
    },
  }
}

export function errorToMessage(error: unknown): string {
  if (error instanceof ApplicationError) {
    return error.message
  }
  if (error instanceof Error) {
    return error.message
  }
  return 'Ocurrio un error inesperado'
}
