import { NextResponse } from "next/server"
import { logLoginAction, logLogoutAction } from "@/audit/audit.helpers"

type AuditAuthEvent = "LOGIN" | "LOGOUT"

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null)
    const event = body?.event as AuditAuthEvent | undefined
    const success = body?.success as boolean | undefined
    const errorMessage = body?.errorMessage as string | undefined

    if (!event) {
      return NextResponse.json(
        { error: "BadRequest", message: "Event requerido" },
        { status: 400 }
      )
    }

    if (event === "LOGIN") {
      await logLoginAction(success ?? true, errorMessage)
      return NextResponse.json({ ok: true })
    }

    if (event === "LOGOUT") {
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
