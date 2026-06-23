import { NextResponse } from "next/server"
import { logLoginAction, logLogoutAction } from "@/audit/audit.helpers"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"

type AuditAuthEvent = "LOGIN" | "LOGOUT"

// Allowlisted error codes that the client may report for failed logins.
// Prevents free-form log injection from unauthenticated callers.
const ALLOWED_ERROR_CODES = new Set([
  "INVALID_EMAIL_OR_PASSWORD",
  "EMAIL_NOT_VERIFIED",
  "USER_BANNED",
  "RATE_LIMIT_EXCEEDED",
  "UNEXPECTED_ERROR",
])

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() })

    const body = await request.json().catch(() => null)
    const event = body?.event as AuditAuthEvent | undefined
    const success = body?.success as boolean | undefined
    const rawErrorCode = body?.errorMessage as string | undefined

    if (!event) {
      return NextResponse.json(
        { error: "BadRequest", message: "Event requerido" },
        { status: 400 }
      )
    }

    if (event === "LOGIN") {
      // Successful logins must have a valid session (cookie is set before client POSTs here)
      if (success !== false && !session?.user) {
        return NextResponse.json(
          { error: "Unauthorized", message: "Sesion requerida" },
          { status: 401 }
        )
      }

      // For failed logins, sanitize the error code to an allowlisted value
      const safeErrorCode =
        success === false
          ? ALLOWED_ERROR_CODES.has(rawErrorCode ?? "")
            ? rawErrorCode
            : "UNEXPECTED_ERROR"
          : undefined

      await logLoginAction(success ?? true, safeErrorCode)
      return NextResponse.json({ ok: true })
    }

    if (event === "LOGOUT") {
      if (!session?.user) {
        return NextResponse.json(
          { error: "Unauthorized", message: "Sesion requerida" },
          { status: 401 }
        )
      }
      await logLogoutAction()
      return NextResponse.json({ ok: true })
    }

    return NextResponse.json(
      { error: "BadRequest", message: "Event invalido" },
      { status: 400 }
    )
  } catch (error) {
    console.error("Audit auth log error:", error)
    return NextResponse.json(
      { error: "InternalError", message: "Error al registrar auditoria" },
      { status: 500 }
    )
  }
}
