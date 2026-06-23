import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"

// Paths that do not require authentication
const PUBLIC_PATHS = new Set([
  "/login",
  "/forgot-password",
  "/reset-password",
])

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Let better-auth handle its own routes
  if (pathname.startsWith("/api/auth")) {
    return NextResponse.next()
  }

  // Allow public pages
  if (PUBLIC_PATHS.has(pathname)) {
    return NextResponse.next()
  }

  // Protect workspace pages and all API routes (except /api/auth already handled)
  if (pathname.startsWith("/dashboard") || pathname.startsWith("/api/")) {
    const session = await auth.api.getSession({ headers: request.headers })
    if (!session?.user) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json(
          { error: "Unauthorized", message: "Debe iniciar sesión" },
          { status: 401 }
        )
      }
      return NextResponse.redirect(new URL("/login", request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|logo.*\\.png).*)",
  ],
}
