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

const DEMO_MODE_KEY = "teos_demo_mode_active"

const DEMO_USER: User = {
  id: "demo_uid_001",
  piUid: "demo_uid_001",
  piUsername: "demo_user",
  piWalletAddress: "GDEM0TE0S7BANK9CHAIN2PI8NETW0RK4PIONEER99",
  kycStatus: "verified",
  role: "user",
  name: "@demo_user",
  biometricEnabled: true,
  permissions: [
    "view_balance",
    "deposit",
    "withdraw",
    "transfer",
    "view_transactions",
    "manage_wallets",
    "manage_profile",
  ],
}

interface AuthContextType {
  user: User | null
  isAuthenticated: boolean
  isDemoMode: boolean
  isLoading: boolean
  founderUnlocked: boolean
  loginWithPi: (input: PiAuthInput) => Promise<{ user: User; redirectUrl: string; isNew: boolean }>
  enterDemoMode: () => void
  exitDemoMode: () => void
  refreshSession: () => Promise<User | null>
  logout: () => Promise<void>
  hasPermission: (permission: string) => boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isDemoMode, setIsDemoMode] = useState(false)
  const [founderUnlocked, setFounderUnlocked] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  const refreshSession = useCallback(async (): Promise<User | null> => {
    try {
      AuthService.clearLegacyLocalTokens()
      const res = await fetch("/api/pi/session", { cache: "no-store" })
      if (res.ok) {
        const data = await res.json()
        if (data?.authenticated && data?.user) {
          const hydrated = buildUserFromPiProfile(data.user)
          setUser(hydrated)
          setIsDemoMode(false)
          if (typeof window !== "undefined") {
            sessionStorage.removeItem(DEMO_MODE_KEY)
            localStorage.removeItem(DEMO_MODE_KEY)
          }
          setFounderUnlocked(Boolean(data.founderUnlocked))
          return hydrated
        }
      }

      if (typeof window !== "undefined") {
        const demoSaved =
          sessionStorage.getItem(DEMO_MODE_KEY) === "1" || localStorage.getItem(DEMO_MODE_KEY) === "1"
        if (demoSaved) {
          setIsDemoMode(true)
          setUser(DEMO_USER)
          setFounderUnlocked(false)
          return DEMO_USER
        }
      }

      setUser(null)
      setIsDemoMode(false)
      setFounderUnlocked(false)
      return null
    } catch {
      setUser(null)
      setIsDemoMode(false)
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
    if (typeof window !== "undefined") {
      sessionStorage.removeItem(DEMO_MODE_KEY)
      localStorage.removeItem(DEMO_MODE_KEY)
    }
    setIsDemoMode(false)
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

  const enterDemoMode = () => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem(DEMO_MODE_KEY, "1")
      localStorage.setItem(DEMO_MODE_KEY, "1")
    }
    setIsDemoMode(true)
    setFounderUnlocked(false)
    setUser(DEMO_USER)
  }

  const exitDemoMode = () => {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem(DEMO_MODE_KEY)
      localStorage.removeItem(DEMO_MODE_KEY)
    }
    setIsDemoMode(false)
    setUser(null)
    setFounderUnlocked(false)
  }

  const logout = async () => {
    if (isDemoMode) {
      exitDemoMode()
      return
    }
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
    setIsDemoMode(false)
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
        isDemoMode,
        isLoading,
        founderUnlocked,
        loginWithPi,
        enterDemoMode,
        exitDemoMode,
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
