// Pi-Only Authentication & RBAC Utilities (100% Pi Core Team Compliant)
// No Email, No Password, No Google Auth. Pi Network Auth Only.
import { isPiBrowser, piLogin } from "@/src/pi"

export type UserRole =
  | "founder"
  | "bank_admin"
  | "compliance_officer"
  | "operations"
  | "business"
  | "individual"
  | "agent"
  | "user"

export interface User {
  id: string // pi_uid
  piUid: string
  piUsername: string
  piWalletAddress: string
  kycStatus: "verified" | "pending" | "unverified"
  name: string // @piUsername display
  role: UserRole
  permissions: string[]
  organizationId?: string
  walletId?: string
  walletIds?: string[]
  primaryWalletId?: string
  approvalTier?: number
  mfaConfig?: MFAConfig
  biometricEnabled?: boolean
}

export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  founder: ["*"],
  bank_admin: [
    "view_all_transactions",
    "approve_high_value",
    "manage_users",
    "configure_settlement",
    "view_audit_logs",
    "export_reports",
    "manage_wallets",
  ],
  compliance_officer: [
    "view_all_transactions",
    "approve_compliance",
    "view_audit_logs",
    "export_reports",
    "flag_suspicious",
    "generate_regulator_reports",
  ],
  operations: ["view_transactions", "process_deposits", "process_withdrawals", "approve_low_value", "manage_agents"],
  business: ["view_own_transactions", "initiate_transfers", "view_wallet", "request_withdrawals", "view_reports"],
  individual: ["view_own_transactions", "initiate_transfers", "view_wallet", "request_withdrawals"],
  user: ["view_own_transactions", "initiate_transfers", "view_wallet", "request_withdrawals"],
  agent: ["process_cash_in", "process_cash_out", "view_assigned_transactions", "verify_identity"],
}

export const APPROVAL_TIERS: Record<UserRole, number> = {
  founder: 3,
  bank_admin: 3,
  compliance_officer: 3,
  operations: 2,
  business: 1,
  individual: 0,
  user: 0,
  agent: 1,
}

export const TRANSACTION_LIMITS: Record<UserRole, { single: number; daily: number }> = {
  founder: { single: Number.POSITIVE_INFINITY, daily: Number.POSITIVE_INFINITY },
  bank_admin: { single: Number.POSITIVE_INFINITY, daily: Number.POSITIVE_INFINITY },
  compliance_officer: { single: Number.POSITIVE_INFINITY, daily: Number.POSITIVE_INFINITY },
  operations: { single: 1000000, daily: 5000000 },
  business: { single: 500000, daily: 2000000 },
  individual: { single: 100000, daily: 500000 },
  user: { single: 100000, daily: 500000 },
  agent: { single: 50000, daily: 200000 },
}

export interface PiBrowserInfo {
  isPiBrowser: boolean
  piSDKAvailable: boolean
  piUser?: {
    uid: string
    username: string
  }
}

export interface MFAConfig {
  enabled: boolean
  method: "pi_tx" | "founder_pin"
  verified: boolean
}

export function buildUserFromPiProfile(profile: {
  pi_uid: string
  pi_username: string
  pi_wallet_address: string
  role?: string
  kyc_status?: "verified" | "pending" | "unverified"
}): User {
  const rawRole = (profile.role || "user") as UserRole
  const role: UserRole = ROLE_PERMISSIONS[rawRole] ? rawRole : "user"
  const cleanHandle = profile.pi_username.replace(/^@/, "")
  return {
    id: profile.pi_uid,
    piUid: profile.pi_uid,
    piUsername: cleanHandle,
    piWalletAddress: profile.pi_wallet_address,
    kycStatus: profile.kyc_status || "verified",
    name: `@${cleanHandle}`,
    role,
    permissions: ROLE_PERMISSIONS[role],
    approvalTier: APPROVAL_TIERS[role],
    walletId: "wallet_pi_001",
    walletIds: ["wallet_egp_001", "wallet_usd_001", "wallet_sar_001", "wallet_pi_001"],
    primaryWalletId: "wallet_egp_001",
  }
}

export class AuthService {
  // Never store Pi access tokens in localStorage; sessions live strictly in httpOnly cookies.
  static clearLegacyLocalTokens() {
    if (typeof window !== "undefined") {
      localStorage.removeItem("teos_auth_token")
      localStorage.removeItem("teos_user")
      localStorage.removeItem("pi_user")
    }
  }

  static hasPermission(user: User | null, permission: string): boolean {
    if (!user?.permissions) return false
    return user.permissions.includes("*") || user.permissions.includes(permission)
  }

  static async rejectEmailLoginAttempt(): Promise<never> {
    throw new Error("Email login is not allowed in Pi Ecosystem. Please login with Pi Wallet.")
  }

  static async authenticateWithPiSdk(): Promise<User> {
    if (!isPiBrowser()) {
      throw new Error("Please open TEOS BankChain inside Pi Browser to authenticate.")
    }
    const authResult = await piLogin()
    const res = await fetch("/api/pi/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accessToken: authResult.accessToken,
        uid: authResult.user?.uid,
        username: authResult.user?.username,
        walletAddress: authResult.user?.wallet_address || "",
      }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      throw new Error(data.error || "Pi Wallet authentication failed")
    }
    return buildUserFromPiProfile(data.user)
  }

  static async logout() {
    this.clearLegacyLocalTokens()
    await fetch("/api/pi/logout", { method: "POST" }).catch(() => {})
  }

  static getTransactionLimits(role: UserRole): { single: number; daily: number } {
    return TRANSACTION_LIMITS[role] || { single: 0, daily: 0 }
  }
}

export class PiBrowserService {
  static detectPiBrowser(): PiBrowserInfo {
    if (typeof window === "undefined") {
      return { isPiBrowser: false, piSDKAvailable: false }
    }

    const inPiBrowser = /PiBrowser|Pi Network/i.test(navigator.userAgent)
    const piSDKAvailable = !!isPiBrowser()

    return {
      isPiBrowser: inPiBrowser,
      piSDKAvailable,
      piUser: piSDKAvailable ? (window as any).Pi?.user : undefined,
    }
  }
}
