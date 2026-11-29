"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect, useCallback } from "react"
import { AuthService, buildUserFromPiProfile, type User } from "@/lib/auth"
import { AuditService } from "@/lib/audit"

interface PiAuthInput {
  accessToken: string
  uid?: string
  username?: string
  walletAddress?: string
  kycStatus?: "verified" | "pending" | "unverified"
  sandboxTest?: boolean
}

interface AuthContextType {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  founderUnlocked: boolean
  loginWithPi: (input: PiAuthInput) => Promise<{ user: User; redirectUrl: string; isNew: boolean }>
  refreshSession: () => Promise<User | null>
  logout: () => Promise<void>
  hasPermission: (permission: string) => boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [founderUnlocked, setFounderUnlocked] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  const refreshSession = useCallback(async (): Promise<User | null> => {
    try {
      AuthService.clearLegacyLocalTokens()
      const res = await fetch("/api/pi/session", { cache: "no-store" })
      if (!res.ok) {
        setUser(null)
        setFounderUnlocked(false)
        return null
      }
      const data = await res.json()
      if (!data?.authenticated || !data?.user) {
        setUser(null)
        setFounderUnlocked(false)
        return null
      }
      const hydrated = buildUserFromPiProfile(data.user)
      setUser(hydrated)
      setFounderUnlocked(Boolean(data.founderUnlocked))
      return hydrated
    } catch {
      setUser(null)
      setFounderUnlocked(false)
      return null
    }
  }, [])

  useEffect(() => {
    refreshSession().finally(() => setIsLoading(false))
  }, [refreshSession])

  const loginWithPi = async (input: PiAuthInput) => {
    const res = await fetch("/api/pi/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    })

    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      throw new Error(data.error || "Pi Wallet authentication failed")
    }

    const hydrated = buildUserFromPiProfile(data.user)
    setUser(hydrated)

    await AuditService.logEvent({
      eventType: "user_login",
      userId: hydrated.piUid,
      piUsername: `@${hydrated.piUsername}`,
      userRole: hydrated.role,
      action: `@${hydrated.piUsername} authenticated via Pi Network SDK`,
      metadata: {
        loginTime: new Date().toISOString(),
        authMethod: "pi_network_sdk",
        isNewProfile: Boolean(data.isNew),
      },
    })

    return {
      user: hydrated,
      redirectUrl: data.redirectUrl || "/client-dashboard",
      isNew: Boolean(data.isNew),
    }
  }

  const logout = async () => {
    if (user) {
      await AuditService.logEvent({
        eventType: "user_logout",
        userId: user.piUid,
        piUsername: `@${user.piUsername}`,
        userRole: user.role,
        action: `@${user.piUsername} disconnected Pi session`,
      })
    }

    await AuthService.logout()
    setUser(null)
    setFounderUnlocked(false)
  }

  const hasPermission = (permission: string) => {
    return AuthService.hasPermission(user, permission)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        founderUnlocked,
        loginWithPi,
        refreshSession,
        logout,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider")
  }
  return context
}
