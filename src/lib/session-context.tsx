"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { authClient } from "@/lib/auth-client"
import type { Session } from "@/lib/auth-client"

type SessionContextType = {
  session: Session | null
  isLoading: boolean
}

const SessionContext = createContext<SessionContextType>({
  session: null,
  isLoading: true,
})

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    const fetchSession = async () => {
      try {
        const { data } = await authClient.getSession()
        if (mounted) {
          setSession(data)
          setIsLoading(false)
        }
      } catch {
        if (mounted) {
          setSession(null)
          setIsLoading(false)
        }
      }
    }

    fetchSession()

    const interval = setInterval(fetchSession, 5 * 60 * 1000)

    return () => {
      mounted = false
      clearInterval(interval)
    }
  }, [])

  return (
    <SessionContext.Provider value={{ session, isLoading }}>
      {children}
    </SessionContext.Provider>
  )
}

export function useSession() {
  const context = useContext(SessionContext)
  if (!context) {
    throw new Error("useSession must be used within a SessionProvider")
  }
  return context
}
