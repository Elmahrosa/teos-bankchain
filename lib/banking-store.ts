"use client"

import { useEffect, useState } from "react"
import type { Currency, Wallet, WalletType } from "@/lib/wallet"
import type { ComplianceAlert } from "@/lib/compliance"
import { AuditService } from "@/lib/audit"
import { NotificationService } from "@/lib/notifications"
import { determineApprovalTier, getRequiredApprovers, type ApprovalTier } from "@/lib/wallet-types"

export interface UnifiedTransaction {
  id: string
  walletId: string
  type: "deposit" | "withdrawal" | "transfer" | "fx_swap"
  amount: number
  currency: Currency
  status: "pending" | "processing" | "completed" | "rejected" | "failed"
  approvalTier: ApprovalTier
  requiredTierNumber: number
  approvals: { tier: number; approved: boolean; approverRole: string; timestamp: string }[]
  riskScore: number
  flags: string[]
  description: string
  reference: string
  counterparty?: string
  iso20022Ref: string
  createdAt: string
  completedAt?: string
}

export interface SettlementRecord {
  id: string
  transactionId: string
  rail: "bank_transfer" | "agent_network" | "pi_network" | "card_network"
  amount: number
  currency: Currency
  status: "pending" | "processing" | "completed" | "failed"
  reconciliationStatus: "pending" | "matched" | "discrepancy"
  scheduledDate: string
  completedDate?: string
  referenceNumber: string
}

export interface VirtualCardState {
  id: string
  maskedNumber: string
  fullNumber: string
  expiry: string
  cvv: string
  holderName: string
  status: "active" | "frozen"
  currency: "EGP" | "USD"
  dailyLimit: number
  spentToday: number
}

export interface UserPreferences {
  pushNotifications: boolean
  emailNotifications: boolean
  transactionAlerts: boolean
  twoFactorEnabled: boolean
  biometricEnabled: boolean
}

export interface BankingState {
  wallets: Wallet[]
  transactions: UnifiedTransaction[]
  alerts: ComplianceAlert[]
  settlements: SettlementRecord[]
  virtualCard: VirtualCardState
  preferences: UserPreferences
}

export const FX_RATES: Record<string, number> = {
  "EGP/USD": 0.0324,
  "USD/EGP": 30.9,
  "EGP/SAR": 0.1215,
  "SAR/EGP": 8.23,
  "USD/SAR": 3.75,
  "SAR/USD": 0.2667,
  "PI/USD": 50,
  "USD/PI": 0.02,
  "PI/EGP": 1545,
  "EGP/PI": 0.000647,
  "PI/SAR": 187.5,
  "SAR/PI": 0.00533,
}

const STORAGE_KEY = "teos_bankchain_state_v2"

function createInitialState(): BankingState {
  const now = Date.now()
  return {
    wallets: [
      {
        id: "wallet_egp_001",
        userId: "primary",
        type: "custodial",
        currency: "EGP",
        balance: 125450.5,
        availableBalance: 120450.5,
        reservedBalance: 5000,
        status: "active",
        createdAt: new Date(now - 90 * 86400000),
        updatedAt: new Date(now),
        name: "Primary EGP Account",
        isDefault: true,
      },
      {
        id: "wallet_usd_001",
        userId: "primary",
        type: "custodial",
        currency: "USD",
        balance: 2840.25,
        availableBalance: 2840.25,
        reservedBalance: 0,
        status: "active",
        createdAt: new Date(now - 60 * 86400000),
        updatedAt: new Date(now),
        name: "USD Treasury Savings",
        isDefault: false,
      },
      {
        id: "wallet_sar_001",
        userId: "primary",
        type: "custodial",
        currency: "SAR",
        balance: 15600.0,
        availableBalance: 15600.0,
        reservedBalance: 0,
        status: "active",
        createdAt: new Date(now - 45 * 86400000),
        updatedAt: new Date(now),
        name: "Saudi Riyal Corridor",
        isDefault: false,
      },
      {
        id: "wallet_pi_001",
        userId: "primary",
        type: "non_custodial",
        currency: "PI",
        balance: 1250.8,
        availableBalance: 1250.8,
        reservedBalance: 0,
        status: "active",
        createdAt: new Date(now - 30 * 86400000),
        updatedAt: new Date(now),
        name: "Pi Network Bridge Wallet",
        isDefault: false,
        publicKey: "GDIW2DXDR3DU4CYTRHDS3WYDGHMUQZG7E5FJWWW6XSADOC5VHMYRYD6F",
      },
    ],
    transactions: [
      {
        id: "txn_2026_101",
        walletId: "wallet_egp_001",
        type: "deposit",
        amount: 45000,
        currency: "EGP",
        status: "completed",
        approvalTier: "tier_1",
        requiredTierNumber: 1,
        approvals: [{ tier: 1, approved: true, approverRole: "operations", timestamp: new Date(now - 2 * 86400000).toISOString() }],
        riskScore: 12,
        flags: [],
        description: "Corporate Payroll Settlement",
        reference: "DEP-2026-8841",
        counterparty: "Elmahrosa International",
        iso20022Ref: "pacs.008.001.08/TEOS-8841",
        createdAt: new Date(now - 2 * 86400000).toISOString(),
        completedAt: new Date(now - 2 * 86400000).toISOString(),
      },
      {
        id: "txn_2026_102",
        walletId: "wallet_pi_001",
        type: "fx_swap",
        amount: 85.5,
        currency: "PI",
        status: "completed",
        approvalTier: "auto",
        requiredTierNumber: 0,
        approvals: [],
        riskScore: 8,
        flags: ["pi_bridge"],
        description: "Pi Bridge Swap → EGP Liquidity",
        reference: "FX-2026-4410",
        counterparty: "Pi Oracle Engine",
        iso20022Ref: "fxtr.014.001.04/TEOS-4410",
        createdAt: new Date(now - 3 * 86400000).toISOString(),
        completedAt: new Date(now - 3 * 86400000).toISOString(),
      },
      {
        id: "txn_2026_103",
        walletId: "wallet_egp_001",
        type: "withdrawal",
        amount: 250000,
        currency: "EGP",
        status: "pending",
        approvalTier: "tier_2",
        requiredTierNumber: 2,
        approvals: [{ tier: 1, approved: true, approverRole: "operations", timestamp: new Date(now - 3600000).toISOString() }],
        riskScore: 68,
        flags: ["high_value", "unusual_time"],
        description: "Supplier Wire — National Bank of Egypt",
        reference: "WDR-2026-9012",
        counterparty: "NBE ****3456",
        iso20022Ref: "pacs.009.001.08/TEOS-9012",
        createdAt: new Date(now - 3600000).toISOString(),
      },
      {
        id: "txn_2026_104",
        walletId: "wallet_sar_001",
        type: "deposit",
        amount: 150000,
        currency: "SAR",
        status: "pending",
        approvalTier: "tier_3",
        requiredTierNumber: 3,
        approvals: [
          { tier: 1, approved: true, approverRole: "operations", timestamp: new Date(now - 7200000).toISOString() },
          { tier: 2, approved: true, approverRole: "compliance_officer", timestamp: new Date(now - 5400000).toISOString() },
        ],
        riskScore: 84,
        flags: ["cross_border", "large_amount"],
        description: "MENA Treasury Inflow — Al Rajhi Bank",
        reference: "DEP-2026-7732",
        counterparty: "Al Rajhi ****7890",
        iso20022Ref: "camt.054.001.08/TEOS-7732",
        createdAt: new Date(now - 7200000).toISOString(),
      },
      {
        id: "txn_2026_105",
        walletId: "wallet_usd_001",
        type: "transfer",
        amount: 640,
        currency: "USD",
        status: "completed",
        approvalTier: "auto",
        requiredTierNumber: 0,
        approvals: [],
        riskScore: 14,
        flags: [],
        description: "Cloud Infrastructure Settlement",
        reference: "TRF-2026-3109",
        counterparty: "MENA Cloud Nodes",
        iso20022Ref: "pacs.008.001.08/TEOS-3109",
        createdAt: new Date(now - 5 * 86400000).toISOString(),
        completedAt: new Date(now - 5 * 86400000).toISOString(),
      },
    ],
    alerts: [
      {
        id: "alert_001",
        type: "high_value",
        severity: "high",
        title: "High Value Wire Exceeds Tier-2 Threshold",
        description: "Outbound NBE wire of 250,000 EGP requires Compliance Officer sign-off.",
        transactionId: "txn_2026_103",
        userId: "user_123",
        amount: 250000,
        currency: "EGP",
        timestamp: new Date(now - 300000),
        status: "open",
      },
      {
        id: "alert_002",
        type: "suspicious_pattern",
        severity: "critical",
        title: "Velocity Anomaly on Cross-Border SAR Corridor",
        description: "Rapid successive inflows flagged for enhanced due diligence (EDD).",
        transactionId: "txn_2026_104",
        userId: "user_456",
        amount: 150000,
        currency: "SAR",
        timestamp: new Date(now - 600000),
        status: "investigating",
        assignedTo: "compliance@teosbank.eg",
      },
      {
        id: "alert_003",
        type: "aml_flag",
        severity: "medium",
        title: "Sanctions Fuzzy Name Review (OFAC / EU)",
        description: "Beneficiary alias matched 78% similarity threshold; manual clearance pending.",
        userId: "user_789",
        timestamp: new Date(now - 900000),
        status: "open",
      },
      {
        id: "alert_004",
        type: "cross_border",
        severity: "low",
        title: "Cross-Border Documentation Verified",
        description: "ISO-20022 remittance metadata validated for USD cloud settlement.",
        transactionId: "txn_2026_105",
        amount: 640,
        currency: "USD",
        timestamp: new Date(now - 1200000),
        status: "resolved",
      },
    ],
    settlements: [
      {
        id: "stl_001",
        transactionId: "txn_2026_101",
        rail: "bank_transfer",
        amount: 45000,
        currency: "EGP",
        status: "completed",
        reconciliationStatus: "matched",
        scheduledDate: new Date(now - 2 * 86400000).toISOString(),
        completedDate: new Date(now - 2 * 86400000).toISOString(),
        referenceNumber: "BNK2026001",
      },
      {
        id: "stl_002",
        transactionId: "txn_2026_102",
        rail: "pi_network",
        amount: 85.5,
        currency: "PI",
        status: "completed",
        reconciliationStatus: "matched",
        scheduledDate: new Date(now - 3 * 86400000).toISOString(),
        completedDate: new Date(now - 3 * 86400000).toISOString(),
        referenceNumber: "PI-0x742D35",
      },
      {
        id: "stl_003",
        transactionId: "txn_2026_103",
        rail: "bank_transfer",
        amount: 250000,
        currency: "EGP",
        status: "pending",
        reconciliationStatus: "pending",
        scheduledDate: new Date(now + 86400000).toISOString(),
        referenceNumber: "BNK2026092",
      },
    ],
    virtualCard: {
      id: "card_teos_001",
      maskedNumber: "4532 •••• •••• 8247",
      fullNumber: "4532 7190 4412 8247",
      expiry: "09/29",
      cvv: "418",
      holderName: "TEOS ACCOUNT HOLDER",
      status: "active",
      currency: "EGP",
      dailyLimit: 50000,
      spentToday: 3250,
    },
    preferences: {
      pushNotifications: true,
      emailNotifications: true,
      transactionAlerts: true,
      twoFactorEnabled: true,
      biometricEnabled: false,
    },
  }
}

export function convertToEGP(amount: number, currency: Currency): number {
  if (currency === "EGP") return amount
  const rate = FX_RATES[`${currency}/EGP`] || 1
  return amount * rate
}

export function computeRiskScore(type: UnifiedTransaction["type"], amountEGP: number, currency: Currency): {
  riskScore: number
  flags: string[]
} {
  const flags: string[] = []
  let score = 10
  if (amountEGP >= 100000) {
    score += 40
    flags.push("high_value")
  } else if (amountEGP >= 25000) {
    score += 18
  }
  if (amountEGP >= 1000000) {
    score += 25
    flags.push("large_amount")
  }
  if (currency === "USD" || currency === "SAR") {
    score += 15
    flags.push("cross_border")
  }
  if (currency === "PI" || type === "fx_swap") {
    score += 8
    flags.push("pi_bridge")
  }
  if (type === "withdrawal") {
    score += 10
  }
  return { riskScore: Math.min(98, score), flags }
}

class BankingStoreManager {
  private state: BankingState
  private listeners = new Set<(state: BankingState) => void>()
  private initialized = false

  constructor() {
    this.state = createInitialState()
  }

  private ensureLoaded() {
    if (this.initialized || typeof window === "undefined") return
    this.initialized = true
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        this.state = {
          ...createInitialState(),
          ...parsed,
          wallets: (parsed.wallets || []).map((w: any) => ({
            ...w,
            createdAt: new Date(w.createdAt),
            updatedAt: new Date(w.updatedAt),
          })),
          alerts: (parsed.alerts || []).map((a: any) => ({
            ...a,
            timestamp: new Date(a.timestamp),
          })),
        }
      } else {
        this.persist()
      }
    } catch {
      this.state = createInitialState()
    }
  }

  private persist() {
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state))
    }
    this.listeners.forEach((l) => l(this.state))
  }

  getState(): BankingState {
    this.ensureLoaded()
    return this.state
  }

  subscribe(listener: (state: BankingState) => void): () => void {
    this.ensureLoaded()
    this.listeners.add(listener)
    listener(this.state)
    return () => {
      this.listeners.delete(listener)
    }
  }

  createWallet(userId: string, type: WalletType, currency: Currency, name?: string): Wallet {
    this.ensureLoaded()
    const wallet: Wallet = {
      id: `wallet_${currency.toLowerCase()}_${Date.now().toString(36)}`,
      userId,
      type,
      currency,
      balance: 0,
      availableBalance: 0,
      reservedBalance: 0,
      status: "active",
      createdAt: new Date(),
      updatedAt: new Date(),
      name: name?.trim() || `${currency} ${type === "custodial" ? "Custodial" : "Self-Custody"} Wallet`,
      isDefault: false,
      ...(type === "non_custodial" && {
        publicKey: `G${Math.random().toString(36).substring(2, 14).toUpperCase()}TEOS`,
      }),
    }
    this.state = {
      ...this.state,
      wallets: [...this.state.wallets, wallet],
    }
    this.persist()
    AuditService.logEvent({
      eventType: "wallet_created",
      userId,
      userEmail: "user@teosbank.eg",
      userRole: "user",
      resourceId: wallet.id,
      resourceType: "wallet",
      action: `Created ${wallet.currency} ${wallet.type} wallet (${wallet.name})`,
    })
    return wallet
  }

  submitTransaction(params: {
    walletId?: string
    type: "deposit" | "withdrawal" | "transfer"
    amount: number
    currency: Currency
    description: string
    counterparty?: string
    rail?: SettlementRecord["rail"]
    userId?: string
    userEmail?: string
    userRole?: string
  }): UnifiedTransaction {
    this.ensureLoaded()
    const targetWallet =
      this.state.wallets.find((w) => w.id === params.walletId) ||
      this.state.wallets.find((w) => w.currency === params.currency) ||
      this.state.wallets[0]

    const amountEGP = convertToEGP(params.amount, params.currency)
    const approvalTier = determineApprovalTier(amountEGP)
    const requiredTierNumber =
      approvalTier === "auto" ? 0 : approvalTier === "tier_1" ? 1 : approvalTier === "tier_2" ? 2 : 3
    const { riskScore, flags } = computeRiskScore(params.type, amountEGP, params.currency)
    const isAuto = approvalTier === "auto"
    const nowIso = new Date().toISOString()

    if ((params.type === "withdrawal" || params.type === "transfer") && targetWallet.availableBalance < params.amount) {
      throw new Error(`Insufficient ${targetWallet.currency} balance (${targetWallet.availableBalance.toLocaleString()} available).`)
    }

    const txn: UnifiedTransaction = {
      id: `txn_${Date.now().toString(36)}`,
      walletId: targetWallet.id,
      type: params.type,
      amount: params.amount,
      currency: params.currency,
      status: isAuto ? "completed" : "pending",
      approvalTier,
      requiredTierNumber,
      approvals: [],
      riskScore,
      flags,
      description: params.description,
      reference: `${params.type.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-6)}`,
      counterparty: params.counterparty,
      iso20022Ref: `pacs.008.001.08/TEOS-${Date.now().toString().slice(-5)}`,
      createdAt: nowIso,
      completedAt: isAuto ? nowIso : undefined,
    }

    const updatedWallets = this.state.wallets.map((w) => {
      if (w.id !== targetWallet.id) return w
      if (isAuto) {
        const delta = params.type === "deposit" ? params.amount : -params.amount
        return {
          ...w,
          balance: Number((w.balance + delta).toFixed(4)),
          availableBalance: Number((w.availableBalance + delta).toFixed(4)),
          updatedAt: new Date(),
        }
      } else if (params.type === "withdrawal" || params.type === "transfer") {
        return {
          ...w,
          availableBalance: Number((w.availableBalance - params.amount).toFixed(4)),
          reservedBalance: Number((w.reservedBalance + params.amount).toFixed(4)),
          updatedAt: new Date(),
        }
      }
      return w
    })

    const newSettlement: SettlementRecord = {
      id: `stl_${Date.now().toString(36)}`,
      transactionId: txn.id,
      rail: params.rail || (params.currency === "PI" ? "pi_network" : "bank_transfer"),
      amount: params.amount,
      currency: params.currency,
      status: isAuto ? "completed" : "pending",
      reconciliationStatus: isAuto ? "matched" : "pending",
      scheduledDate: nowIso,
      completedDate: isAuto ? nowIso : undefined,
      referenceNumber: txn.reference,
    }

    const newAlerts = [...this.state.alerts]
    if (riskScore >= 70) {
      newAlerts.unshift({
        id: `alert_${Date.now().toString(36)}`,
        type: "high_value",
        severity: riskScore >= 85 ? "critical" : "high",
        title: `Risk Score ${riskScore}/100: ${params.type.toUpperCase()}`,
        description: `${params.amount.toLocaleString()} ${params.currency} (${params.description}) flagged for review.`,
        transactionId: txn.id,
        userId: params.userId,
        amount: params.amount,
        currency: params.currency,
        timestamp: new Date(),
        status: "open",
      })
    }

    this.state = {
      ...this.state,
      wallets: updatedWallets,
      transactions: [txn, ...this.state.transactions],
      settlements: [newSettlement, ...this.state.settlements],
      alerts: newAlerts,
    }
    this.persist()

    AuditService.logEvent({
      eventType: "transaction_created",
      userId: params.userId || "user",
      userEmail: params.userEmail || "user@teosbank.eg",
      userRole: params.userRole || "individual",
      resourceId: txn.id,
      resourceType: "transaction",
      action: `${params.type} of ${params.amount} ${params.currency} (${txn.status})`,
    })

    NotificationService.notifyTransaction(
      `${params.type.toUpperCase()} ${params.amount.toLocaleString()} ${params.currency} — ${txn.status}`,
      isAuto ? "low" : "medium",
    )

    return txn
  }

  executeFXSwap(params: {
    fromWalletId: string
    toWalletId: string
    amount: number
    userId?: string
    userEmail?: string
    userRole?: string
  }): { txn: UnifiedTransaction; convertedNet: number; rate: number; fee: number } {
    this.ensureLoaded()
    const fromWallet = this.state.wallets.find((w) => w.id === params.fromWalletId)
    const toWallet = this.state.wallets.find((w) => w.id === params.toWalletId)
    if (!fromWallet || !toWallet) throw new Error("Source or destination wallet not found.")
    if (fromWallet.id === toWallet.id) throw new Error("Select two different wallets to convert.")
    if (params.amount <= 0 || params.amount > fromWallet.availableBalance) {
      throw new Error(`Insufficient ${fromWallet.currency} balance.`)
    }

    const rate =
      fromWallet.currency === toWallet.currency
        ? 1
        : FX_RATES[`${fromWallet.currency}/${toWallet.currency}`] || 1
    const gross = params.amount * rate
    const fee = gross * 0.002
    const convertedNet = Number((gross - fee).toFixed(4))
    const nowIso = new Date().toISOString()

    const updatedWallets = this.state.wallets.map((w) => {
      if (w.id === fromWallet.id) {
        return {
          ...w,
          balance: Number((w.balance - params.amount).toFixed(4)),
          availableBalance: Number((w.availableBalance - params.amount).toFixed(4)),
          updatedAt: new Date(),
        }
      }
      if (w.id === toWallet.id) {
        return {
          ...w,
          balance: Number((w.balance + convertedNet).toFixed(4)),
          availableBalance: Number((w.availableBalance + convertedNet).toFixed(4)),
          updatedAt: new Date(),
        }
      }
      return w
    })

    const txn: UnifiedTransaction = {
      id: `txn_fx_${Date.now().toString(36)}`,
      walletId: fromWallet.id,
      type: "fx_swap",
      amount: params.amount,
      currency: fromWallet.currency,
      status: "completed",
      approvalTier: "auto",
      requiredTierNumber: 0,
      approvals: [],
      riskScore: 10,
      flags: ["fx_conversion"],
      description: `FX Swap ${params.amount} ${fromWallet.currency} → ${convertedNet.toLocaleString()} ${toWallet.currency}`,
      reference: `FX-${Date.now().toString().slice(-6)}`,
      counterparty: `${toWallet.name}`,
      iso20022Ref: `fxtr.014.001.04/TEOS-${Date.now().toString().slice(-5)}`,
      createdAt: nowIso,
      completedAt: nowIso,
    }

    this.state = {
      ...this.state,
      wallets: updatedWallets,
      transactions: [txn, ...this.state.transactions],
    }
    this.persist()

    AuditService.logEvent({
      eventType: "transaction_created",
      userId: params.userId || "user",
      userEmail: params.userEmail || "user@teosbank.eg",
      userRole: params.userRole || "individual",
      resourceId: txn.id,
      resourceType: "fx_swap",
      action: txn.description,
    })

    NotificationService.notifyTransaction(txn.description, "low")
    return { txn, convertedNet, rate, fee }
  }

  approveTransaction(transactionId: string, approverRole: string, approverEmail = "admin@teosbank.eg"): void {
    this.ensureLoaded()
    const target = this.state.transactions.find((t) => t.id === transactionId)
    if (!target || target.status !== "pending") return

    const nextTier = target.approvals.length + 1
    const updatedApprovals = [
      ...target.approvals,
      { tier: nextTier, approved: true, approverRole, timestamp: new Date().toISOString() },
    ]
    const nowIso = new Date().toISOString()

    const updatedWallets = this.state.wallets.map((w) => {
      if (w.id !== target.walletId) return w
      if (target.type === "deposit") {
        return {
          ...w,
          balance: Number((w.balance + target.amount).toFixed(4)),
          availableBalance: Number((w.availableBalance + target.amount).toFixed(4)),
          updatedAt: new Date(),
        }
      }
      return {
        ...w,
        balance: Number((w.balance - target.amount).toFixed(4)),
        reservedBalance: Math.max(0, Number((w.reservedBalance - target.amount).toFixed(4))),
        updatedAt: new Date(),
      }
    })

    this.state = {
      ...this.state,
      wallets: updatedWallets,
      transactions: this.state.transactions.map((t) =>
        t.id === transactionId
          ? { ...t, status: "completed", approvals: updatedApprovals, completedAt: nowIso }
          : t,
      ),
      settlements: this.state.settlements.map((s) =>
        s.transactionId === transactionId
          ? { ...s, status: "completed", reconciliationStatus: "matched", completedDate: nowIso }
          : s,
      ),
    }
    this.persist()

    AuditService.logEvent({
      eventType: "transaction_approved",
      userId: approverRole,
      userEmail: approverEmail,
      userRole: approverRole,
      resourceId: transactionId,
      resourceType: "transaction",
      action: `Approved ${target.type} ${target.amount} ${target.currency}`,
    })
  }

  rejectTransaction(transactionId: string, approverRole: string, approverEmail = "admin@teosbank.eg"): void {
    this.ensureLoaded()
    const target = this.state.transactions.find((t) => t.id === transactionId)
    if (!target || target.status !== "pending") return

    const updatedWallets = this.state.wallets.map((w) => {
      if (w.id !== target.walletId) return w
      if (target.type === "withdrawal" || target.type === "transfer") {
        return {
          ...w,
          availableBalance: Number((w.availableBalance + target.amount).toFixed(4)),
          reservedBalance: Math.max(0, Number((w.reservedBalance - target.amount).toFixed(4))),
          updatedAt: new Date(),
        }
      }
      return w
    })

    this.state = {
      ...this.state,
      wallets: updatedWallets,
      transactions: this.state.transactions.map((t) =>
        t.id === transactionId ? { ...t, status: "rejected" } : t,
      ),
      settlements: this.state.settlements.map((s) =>
        s.transactionId === transactionId ? { ...s, status: "failed" } : s,
      ),
    }
    this.persist()

    AuditService.logEvent({
      eventType: "transaction_rejected",
      userId: approverRole,
      userEmail: approverEmail,
      userRole: approverRole,
      resourceId: transactionId,
      resourceType: "transaction",
      action: `Rejected ${target.type} ${target.amount} ${target.currency}`,
    })
  }

  updateAlertStatus(alertId: string, status: ComplianceAlert["status"], notes?: string): void {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      alerts: this.state.alerts.map((a) =>
        a.id === alertId ? { ...a, status, resolutionNotes: notes ?? a.resolutionNotes } : a,
      ),
    }
    this.persist()
  }

  reconcileSettlement(settlementId: string): void {
    this.ensureLoaded()
    const nowIso = new Date().toISOString()
    this.state = {
      ...this.state,
      settlements: this.state.settlements.map((s) =>
        s.id === settlementId
          ? { ...s, status: "completed", reconciliationStatus: "matched", completedDate: nowIso }
          : s,
      ),
    }
    this.persist()
  }

  toggleCardFreeze(): void {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      virtualCard: {
        ...this.state.virtualCard,
        status: this.state.virtualCard.status === "active" ? "frozen" : "active",
      },
    }
    this.persist()
  }

  updatePreferences(partial: Partial<UserPreferences>): void {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      preferences: { ...this.state.preferences, ...partial },
    }
    this.persist()
  }
}

export const bankingStore = new BankingStoreManager()

export function useBankingStore(): BankingState {
  const [state, setState] = useState<BankingState>(() => bankingStore.getState())

  useEffect(() => {
    return bankingStore.subscribe(setState)
  }, [])

  return state
}
