"use client"

import { useEffect, useState } from "react"
import type { Currency, Wallet, WalletType } from "@/lib/wallet"
import type { ComplianceAlert } from "@/lib/compliance"
import { AuditService } from "@/lib/audit"
import { NotificationService } from "@/lib/notifications"
import { determineApprovalTier, type ApprovalTier } from "@/lib/wallet-types"
import {
  computeChainHash,
  encryptQuantumField,
  maskCardLast4,
  signOfflinePiTransfer,
  type QuantumEncryptedEnvelope,
  type SignedOfflinePiPayload,
} from "@/lib/quantum-crypto"
import {
  detectAmlStructuring,
  evaluateFraudRisk,
  evaluateGodLock,
  type GodLockEvaluation,
} from "@/lib/engines/fraud-ai"
import { analyzeTreasuryPools, type TreasuryPoolSnapshot } from "@/lib/engines/treasury-ai"
import {
  createV2InitialState,
  REMITTANCE_CORRIDORS,
  VAULT_APY_BY_DAYS,
  type ArisanGroup,
  type AutoSaveGoal,
  type BusinessInvoice,
  type BusinessPaymentLink,
  type BusinessPayrollBatch,
  type BusinessSuiteState,
  type CardV2Transaction,
  type GlobalRemittanceRecord,
  type PiGiftItem,
  type PlatformControlsState,
  type RemitLocalCurrency,
  type ShieldSecurityState,
  type SmartVaultItem,
  type SocialBankingState,
  type SplitBillItem,
  type VaultLeaderboardEntry,
  type VirtualCardV2,
} from "@/lib/engines/v2-domain"
import {
  createV3ToV10InitialState,
  FOREIGN_RWA_ASSETS,
  type V3ToV10State,
} from "@/lib/engines/v3-v10-domain"

export * from "@/lib/engines/v2-domain"
export * from "@/lib/engines/v3-v10-domain"

export interface UnifiedTransaction {
  id: string
  walletId: string
  type: "deposit" | "withdrawal" | "transfer" | "fx_swap"
  amount: number
  currency: Currency
  status: "pending" | "processing" | "completed" | "rejected" | "failed" | "frozen_biometric"
  approvalTier: ApprovalTier
  requiredTierNumber: number
  approvals: { tier: number; approved: boolean; approverRole: string; timestamp: string }[]
  riskScore: number
  flags: string[]
  description: string
  reference: string
  counterparty?: string
  iso20022Ref: string
  godLock?: GodLockEvaluation
  createdAt: string
  completedAt?: string
}

export interface DoubleEntryLedgerItem {
  id: string
  userId: string
  debitAccount: string
  creditAccount: string
  currencyFrom: Currency
  currencyTo: Currency
  amountFrom: number
  amountTo: number
  fxRate: number
  fee: number
  type: string
  status: string
  prevHash: string
  hash: string
  createdAt: string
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

export interface CrossBorderRemittance {
  id: string
  corridor: "EGP->PI->SAR"
  amountEgp: number
  bridgedPi: number
  deliveredSar: number
  feeUsd: number
  recipient: string
  step: "initiated" | "converted_to_pi" | "bridged" | "delivered"
  durationMs: number
  txHash: string
  createdAt: string
}

export interface TokenizedVirtualCard {
  id: string
  maskedNumber: string
  last4: string
  expiry: string
  cvv: string
  holderName: string
  status: "active" | "frozen" | "consumed"
  type: "main" | "one-time"
  currency: "EGP" | "USD"
  dailyLimit: number
  weeklyLimit: number
  spentToday: number
  spentThisWeek: number
  allowedCategories: string[]
  pqcEnvelope?: QuantumEncryptedEnvelope
}

// Keep legacy interface alias for Phase 1 card compatibility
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

export interface TreasuryLogEntry {
  id: string
  healthScore: number
  egpSharePct: number
  piSharePct: number
  actionTaken: string
  recommendation: string
  autoExecuted: boolean
  createdAt: string
}

export interface OfflineTransferItem extends SignedOfflinePiPayload {
  synced: boolean
  retryCount: number
  syncedAt?: string
}

export interface ZkKycProof {
  verified: boolean
  ageOver18: boolean
  country: "Egypt" | "Saudi" | "Indonesia"
  commitmentHash: string
  algorithm: "ZK-SNARK-POSEIDON-V1"
  issuedAt: string
}

export interface AmlReportItem {
  id: string
  patternType: string
  riskScore: number
  autoHeld: boolean
  summary: string
  status: "open" | "investigating" | "cleared" | "sar_filed"
  createdAt: string
}

export interface PiMicroLoan {
  id: string
  borrowerName: string
  amountPi: number
  termMonths: number
  aiScore: number
  aiRationale: string
  purpose: string
  status: "pending" | "approved" | "rejected" | "repaid"
  repaymentSchedule: { month: number; duePi: number; status: "scheduled" | "paid" }[]
  createdAt: string
}

export interface RwaAsset {
  id: string
  slug: string
  title: string
  location: string
  category: string
  totalTokens: number
  soldTokens: number
  userTokensOwned: number
  pricePerTokenPi: number
  annualYieldPct: number
  imagePromptTag: string
  imageUrl?: string
  fallbackUrl?: string
  alt?: string
}

export interface AcademyCourseProgress {
  slug: string
  title: string
  completed: boolean
  quizScore: number
  piReward: number
  certificateHash?: string
  completedAt?: string
}

export interface AuditChainEntry {
  id: string
  actorRole: string
  eventType: string
  actionSummary: string
  prevHash: string
  entryHash: string
  createdAt: string
}

export interface RecurringPaymentContract {
  id: string
  title: string
  recipient: string
  amount: number
  currency: Currency
  dayOfMonth: number
  active: boolean
  lastExecutedAt?: string
}

export interface ImpactDonation {
  id: string
  donor: string
  campaign: string
  amountPi: number
  mealsFunded: number
  heartsHelped: number
  txHash: string
  createdAt: string
}

export interface DeveloperApiKey {
  id: string
  appName: string
  keyMasked: string
  environment: "sandbox" | "mainnet"
  callsUsed: number
  monthlyLimit: number
  createdAt: string
}

export interface UserPreferences {
  pushNotifications: boolean
  piPushNotifications: boolean
  transactionAlerts: boolean
  twoFactorEnabled: boolean
  biometricEnabled: boolean
}

export interface BankingState {
  wallets: Wallet[]
  transactions: UnifiedTransaction[]
  ledgerEntries: DoubleEntryLedgerItem[]
  alerts: ComplianceAlert[]
  settlements: SettlementRecord[]
  crossBorderSettlements: CrossBorderRemittance[]
  virtualCard: VirtualCardState
  virtualCards: TokenizedVirtualCard[]
  manualFxOverrides: Record<string, number>
  treasuryLogs: TreasuryLogEntry[]
  offlineQueue: OfflineTransferItem[]
  zkKyc: ZkKycProof
  amlReports: AmlReportItem[]
  piLoans: PiMicroLoan[]
  rwaAssets: RwaAsset[]
  academyCourses: AcademyCourseProgress[]
  auditTrail: AuditChainEntry[]
  recurringContracts: RecurringPaymentContract[]
  impactDonations: ImpactDonation[]
  developerKeys: DeveloperApiKey[]
  liquidityPool: {
    totalPiLocked: number
    availablePi: number
    merchantsServed: number
    settlementsToday: number
    apyPct: number
  }
  carbonStats: {
    co2SavedKg: number
    carbonScore: number
    greenPiTxCount: number
  }
  trustedDeviceFingerprint: string
  newDeviceAlertActive: boolean
  preferences: UserPreferences
  smartVaults: SmartVaultItem[]
  vaultLeaderboard: VaultLeaderboardEntry[]
  autoSaveGoal: AutoSaveGoal
  remittancesV2: GlobalRemittanceRecord[]
  virtualCardsV2: VirtualCardV2[]
  cardTransactionsV2: CardV2Transaction[]
  shieldSecurity: ShieldSecurityState
  businessSuite: BusinessSuiteState
  socialBanking: SocialBankingState
  platformControls: PlatformControlsState
  v3: V3ToV10State
}

export const FX_RATES: Record<string, number> = {
  "EGP/USD": 0.0324,
  "USD/EGP": 30.9,
  "EGP/SAR": 0.1215,
  "SAR/EGP": 8.23,
  "USD/SAR": 3.75,
  "SAR/USD": 0.2667,
  "PI/USD": 20.5,
  "USD/PI": 0.04878,
  "PI/EGP": 633.45,
  "EGP/PI": 0.001578,
  "PI/SAR": 76.87,
  "SAR/PI": 0.013,
  "PI/IDR": 314159,
  "PI/AED": 75.28,
  "PI/NGN": 78500,
  "PI/PHP": 2890,
  "PI/VND": 1265000,
}

const STORAGE_KEY = "teos_bankchain_state_v3"

function deterministicSyncHash(input: string): string {
  let h1 = 0x811c9dc5
  let h2 = 0x9e3779b9
  for (let i = 0; i < input.length; i++) {
    h1 ^= input.charCodeAt(i)
    h1 = Math.imul(h1, 0x01000193)
    h2 ^= input.charCodeAt(i) + i * 7
    h2 = Math.imul(h2, 0x85ebca6b)
  }
  const part = `${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0).toString(16).padStart(8, "0")}`
  return `${part}${part}${part}${part}`
}

function createInitialState(): BankingState {
  const now = Date.now()
  const genesisHash = deterministicSyncHash("TEOS_GENESIS_2026_PI_BANKCHAIN")
  const l1Hash = deterministicSyncHash(`${genesisHash}|DEP-2026-8841|45000|EGP`)
  const l2Hash = deterministicSyncHash(`${l1Hash}|FX-2026-4410|85.5|PI`)

  const a1Hash = deterministicSyncHash(`${genesisHash}|boot|TEOS Quantum Ledger Initialized`)
  const a2Hash = deterministicSyncHash(`${a1Hash}|zk_kyc|Zero-Knowledge Identity Commitment Anchored`)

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
        createdAt: new Date(now - 95 * 86400000),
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
        createdAt: new Date(now - 95 * 86400000),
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
        createdAt: new Date(now - 95 * 86400000),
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
        createdAt: new Date(now - 95 * 86400000),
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
        approvals: [
          {
            tier: 1,
            approved: true,
            approverRole: "operations",
            timestamp: new Date(now - 2 * 86400000).toISOString(),
          },
        ],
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
        approvals: [
          {
            tier: 1,
            approved: true,
            approverRole: "operations",
            timestamp: new Date(now - 3600000).toISOString(),
          },
        ],
        riskScore: 68,
        flags: ["high_value", "unusual_time", "god_lock_checking"],
        description: "Supplier Wire — National Bank of Egypt",
        reference: "WDR-2026-9012",
        counterparty: "NBE ****3456",
        iso20022Ref: "pacs.009.001.08/TEOS-9012",
        godLock: {
          triggered: true,
          status: "CHECKING",
          approvals: { userConfirmed: true, aiFraudClear: false, authorityOrTrustedAccount: true },
          thresholdReason: "Exceeds 50,000 EGP (250,000 EGP)",
        },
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
          {
            tier: 1,
            approved: true,
            approverRole: "operations",
            timestamp: new Date(now - 7200000).toISOString(),
          },
          {
            tier: 2,
            approved: true,
            approverRole: "compliance_officer",
            timestamp: new Date(now - 5400000).toISOString(),
          },
        ],
        riskScore: 84,
        flags: ["cross_border", "large_amount", "auto_freeze_biometric"],
        description: "MENA Treasury Inflow — Al Rajhi Bank",
        reference: "DEP-2026-7732",
        counterparty: "Al Rajhi ****7890",
        iso20022Ref: "camt.054.001.08/TEOS-7732",
        godLock: {
          triggered: true,
          status: "LOCKED",
          approvals: { userConfirmed: true, aiFraudClear: false, authorityOrTrustedAccount: false },
          thresholdReason: "Exceeds 50,000 EGP (1,234,500 EGP eq.)",
        },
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
    ledgerEntries: [
      {
        id: "ldg_002",
        userId: "primary",
        debitAccount: "wallet_pi_001",
        creditAccount: "wallet_egp_001",
        currencyFrom: "PI",
        currencyTo: "EGP",
        amountFrom: 85.5,
        amountTo: 131833.3,
        fxRate: 1545,
        fee: 264.2,
        type: "fx_swap",
        status: "completed",
        prevHash: l1Hash,
        hash: l2Hash,
        createdAt: new Date(now - 3 * 86400000).toISOString(),
      },
      {
        id: "ldg_001",
        userId: "primary",
        debitAccount: "nostro_cbe_egp",
        creditAccount: "wallet_egp_001",
        currencyFrom: "EGP",
        currencyTo: "EGP",
        amountFrom: 45000,
        amountTo: 45000,
        fxRate: 1,
        fee: 0,
        type: "deposit",
        status: "completed",
        prevHash: genesisHash,
        hash: l1Hash,
        createdAt: new Date(now - 2 * 86400000).toISOString(),
      },
    ],
    alerts: [
      {
        id: "alert_001",
        type: "high_value",
        severity: "high",
        title: "High Value Wire Exceeds Tier-2 & GOD LOCK Threshold",
        description: "Outbound NBE wire of 250,000 EGP requires Compliance Officer + GOD LOCK clearance.",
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
        title: "Fraud AI Score 84/100: Cross-Border SAR Velocity",
        description: "Auto-held under Fraud AI (>80) & GOD LOCK; requires biometric challenge.",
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
    crossBorderSettlements: [
      {
        id: "cbs_demo_001",
        corridor: "EGP->PI->SAR",
        amountEgp: 12000,
        bridgedPi: 7.767,
        deliveredSar: 1458,
        feeUsd: 0.008,
        recipient: "SA4420000001234567891011",
        step: "delivered",
        durationMs: 2140,
        txHash: "0x91a7c4...pi_bridge_sar",
        createdAt: new Date(now - 3600000 * 5).toISOString(),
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
    virtualCards: [
      {
        id: "card_teos_001",
        maskedNumber: "4532 •••• •••• 8247",
        last4: "8247",
        expiry: "09/29",
        cvv: "418",
        holderName: "TEOS ACCOUNT HOLDER",
        status: "active",
        type: "main",
        currency: "EGP",
        dailyLimit: 50000,
        weeklyLimit: 200000,
        spentToday: 3250,
        spentThisWeek: 11400,
        allowedCategories: ["ecommerce", "retail", "utilities", "travel"],
      },
    ],
    manualFxOverrides: {},
    treasuryLogs: [
      {
        id: "tlog_001",
        healthScore: 91,
        egpSharePct: 5.5,
        piSharePct: 84.8,
        actionTaken: "Monitored Pi reserve ratio (>40%) & flagged EGP liquidity boost",
        recommendation: "Swap 210 PI to EGP/USD now to diversify Mainnet reserve.",
        autoExecuted: false,
        createdAt: new Date(now - 60000 * 12).toISOString(),
      },
    ],
    offlineQueue: [
      {
        id: "off_demo_001",
        sender: "@teos_cairo_user",
        receiver: "@merchant_riyadh",
        amountPi: 12.5,
        timestamp: new Date(now - 1800000).toISOString(),
        nonce: "a49c01ef",
        channel: "QR",
        signature: deterministicSyncHash("off_demo_001"),
        pqcTag: "mldsa65_8a9f10c2",
        synced: true,
        retryCount: 0,
        syncedAt: new Date(now - 1700000).toISOString(),
      },
    ],
    zkKyc: {
      verified: true,
      ageOver18: true,
      country: "Egypt",
      commitmentHash: `zkp_${deterministicSyncHash("EGP-ZK-KYC-COMMITMENT-V1").slice(0, 32)}`,
      algorithm: "ZK-SNARK-POSEIDON-V1",
      issuedAt: new Date(now - 45 * 86400000).toISOString(),
    },
    amlReports: [
      {
        id: "aml_001",
        patternType: "cross_border_velocity",
        riskScore: 84,
        autoHeld: true,
        summary: "SAR 150,000 inflow flagged for Enhanced Due Diligence + biometric release.",
        status: "investigating",
        createdAt: new Date(now - 7200000).toISOString(),
      },
      {
        id: "aml_002",
        patternType: "daily_aml_scan",
        riskScore: 14,
        autoHeld: false,
        summary: "Automated AML Bot swept 4,812 daily transactions — 99.8% clean clearance.",
        status: "cleared",
        createdAt: new Date(now - 3600000 * 10).toISOString(),
      },
    ],
    piLoans: [
      {
        id: "loan_001",
        borrowerName: "Nadia Mansour (@nadia_pi)",
        amountPi: 120,
        termMonths: 6,
        aiScore: 88,
        aiRationale: "14 months consistent Pi savings, 0 missed settlements, ZK-KYC verified (Egypt).",
        purpose: "Solar Cold-Storage Expansion",
        status: "pending",
        repaymentSchedule: [
          { month: 1, duePi: 20.5, status: "scheduled" },
          { month: 2, duePi: 20.5, status: "scheduled" },
          { month: 3, duePi: 20.5, status: "scheduled" },
          { month: 4, duePi: 20.5, status: "scheduled" },
          { month: 5, duePi: 20.5, status: "scheduled" },
          { month: 6, duePi: 20.5, status: "scheduled" },
        ],
        createdAt: new Date(now - 86400000).toISOString(),
      },
      {
        id: "loan_002",
        borrowerName: "Ahmad Mansour (@ahmad_pi)",
        amountPi: 75,
        termMonths: 3,
        aiScore: 92,
        aiRationale: "Top-tier Pi Merchant velocity + 320 Pi average vault balance.",
        purpose: "Solar Cold-Storage Capital",
        status: "approved",
        repaymentSchedule: [
          { month: 1, duePi: 25.4, status: "paid" },
          { month: 2, duePi: 25.4, status: "scheduled" },
          { month: 3, duePi: 25.4, status: "scheduled" },
        ],
        createdAt: new Date(now - 15 * 86400000).toISOString(),
      },
    ],
    rwaAssets: FOREIGN_RWA_ASSETS.map((a) => ({ ...a })),
    academyCourses: [
      {
        slug: "what-is-pi",
        title: "What is Pi Network & Stellar Consensus?",
        completed: true,
        quizScore: 100,
        piReward: 2,
        certificateHash: `cert_${deterministicSyncHash("what-is-pi").slice(0, 16)}`,
        completedAt: new Date(now - 10 * 86400000).toISOString(),
      },
      {
        slug: "use-pi-safely",
        title: "How to Use Pi Safely (ZK-KYC & Quantum Vaults)",
        completed: false,
        quizScore: 0,
        piReward: 3,
      },
      {
        slug: "become-merchant",
        title: "How to Become a Global Pi Merchant",
        completed: false,
        quizScore: 0,
        piReward: 5,
      },
    ],
    auditTrail: [
      {
        id: "aud_001",
        actorRole: "system",
        eventType: "genesis_anchor",
        actionSummary: "TEOS Quantum Ledger & ML-KEM-768 Envelope Engine Initialized",
        prevHash: genesisHash,
        entryHash: a1Hash,
        createdAt: new Date(now - 7 * 86400000).toISOString(),
      },
      {
        id: "aud_002",
        actorRole: "zk_kyc_verifier",
        eventType: "zk_kyc_anchored",
        actionSummary: "Zero-Knowledge Identity Proof verified (Age > 18, Egypt) without raw ID storage",
        prevHash: a1Hash,
        entryHash: a2Hash,
        createdAt: new Date(now - 2 * 86400000).toISOString(),
      },
    ],
    recurringContracts: [
      {
        id: "rec_001",
        title: "Cairo Apartment Rent Auto-Settlement",
        recipient: "Maadi Properties (@maadi_landlord)",
        amount: 8500,
        currency: "EGP",
        dayOfMonth: 1,
        active: true,
        lastExecutedAt: new Date(now - 28 * 86400000).toISOString(),
      },
      {
        id: "rec_002",
        title: "OMNI PI Monthly Humanitarian Tithe",
        recipient: "OMNI PI Global Relief Pool",
        amount: 5,
        currency: "PI",
        dayOfMonth: 15,
        active: true,
      },
    ],
    impactDonations: [
      {
        id: "imp_001",
        donor: "@cairo_pioneer",
        campaign: "OMNI PI Egypt & Indonesia Food Relief",
        amountPi: 25,
        mealsFunded: 250,
        heartsHelped: 42,
        txHash: "0x7c18a9f2d4b0e129f3a8e19001",
        createdAt: new Date(now - 86400000 * 3).toISOString(),
      },
      {
        id: "imp_002",
        donor: "@riyadh_merchant",
        campaign: "Clean Water & Solar Clinics (MENA)",
        amountPi: 40,
        mealsFunded: 400,
        heartsHelped: 75,
        txHash: "0x4e8b22c19af77d81203ca92104",
        createdAt: new Date(now - 86400000).toISOString(),
      },
    ],
    developerKeys: [
      {
        id: "dkey_001",
        appName: "NileMart Merchant Checkout",
        keyMasked: "teos_sbx_••••••••9a4f",
        environment: "sandbox",
        callsUsed: 1248,
        monthlyLimit: 10000,
        createdAt: new Date(now - 12 * 86400000).toISOString(),
      },
    ],
    liquidityPool: {
      totalPiLocked: 482950,
      availablePi: 318420,
      merchantsServed: 1428,
      settlementsToday: 3892,
      apyPct: 6.4,
    },
    carbonStats: {
      co2SavedKg: 148.6,
      carbonScore: 96,
      greenPiTxCount: 84,
    },
    trustedDeviceFingerprint: "dev_initial_trusted",
    newDeviceAlertActive: false,
    preferences: {
      pushNotifications: true,
      piPushNotifications: true,
      transactionAlerts: true,
      twoFactorEnabled: true,
      biometricEnabled: true,
    },
    ...createV2InitialState(),
    v3: createV3ToV10InitialState(),
  }
}

export function getEffectiveRate(
  from: Currency,
  to: Currency,
  overrides: Record<string, number> = {},
): { rate: number; isManualOverride: boolean } {
  if (from === to) return { rate: 1, isManualOverride: false }
  const pair = `${from}/${to}`
  if (typeof overrides[pair] === "number" && overrides[pair] > 0) {
    return { rate: overrides[pair], isManualOverride: true }
  }
  return { rate: FX_RATES[pair] || 1, isManualOverride: false }
}

export function convertToEGP(
  amount: number,
  currency: Currency,
  overrides: Record<string, number> = {},
): number {
  if (currency === "EGP") return amount
  const { rate } = getEffectiveRate(currency, "EGP", overrides)
  return amount * rate
}

export function computeRiskScore(
  type: UnifiedTransaction["type"],
  amountEGP: number,
  currency: Currency,
): {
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
        const base = createInitialState()
        this.state = {
          ...base,
          ...parsed,
          wallets: (parsed.wallets || base.wallets).map((w: any) => ({
            ...w,
            createdAt: new Date(w.createdAt),
            updatedAt: new Date(w.updatedAt),
          })),
          alerts: (parsed.alerts || base.alerts).map((a: any) => ({
            ...a,
            timestamp: new Date(a.timestamp),
          })),
          smartVaults: parsed.smartVaults || base.smartVaults,
          vaultLeaderboard: parsed.vaultLeaderboard || base.vaultLeaderboard,
          autoSaveGoal: parsed.autoSaveGoal || base.autoSaveGoal,
          remittancesV2: parsed.remittancesV2 || base.remittancesV2,
          virtualCardsV2: parsed.virtualCardsV2 || base.virtualCardsV2,
          cardTransactionsV2: parsed.cardTransactionsV2 || base.cardTransactionsV2,
          shieldSecurity: { ...base.shieldSecurity, ...(parsed.shieldSecurity || {}) },
          businessSuite: { ...base.businessSuite, ...(parsed.businessSuite || {}) },
          socialBanking: { ...base.socialBanking, ...(parsed.socialBanking || {}) },
          platformControls: { ...base.platformControls, ...(parsed.platformControls || {}) },
          rwaAssets:
            !Array.isArray(parsed.rwaAssets) ||
            parsed.rwaAssets.length < 4 ||
            parsed.rwaAssets.some(
              (a: any) =>
                !a.imageUrl ||
                String(a.imageUrl).includes("unsplash.com") ||
                String(a.imageUrl).includes("picsum.photos") ||
                String(a.slug || "").toLowerCase().includes("luragung") ||
                String(a.title || "").toLowerCase().includes("luragung") ||
                String(a.location || "").toLowerCase().includes("indonesia"),
            )
              ? base.rwaAssets
              : parsed.rwaAssets,
          v3: {
            ...base.v3,
            ...(parsed.v3 || {}),
            shopProducts:
              Array.isArray(parsed.v3?.shopProducts) &&
              !parsed.v3.shopProducts.some((p: any) => String(p.imageUrl || "").includes("unsplash.com"))
                ? parsed.v3.shopProducts
                : base.v3.shopProducts,
            nfts:
              Array.isArray(parsed.v3?.nfts) &&
              !parsed.v3.nfts.some((n: any) => String(n.imageUrl || "").includes("unsplash.com"))
                ? parsed.v3.nfts
                : base.v3.nfts,
            realEstateProperties:
              Array.isArray(parsed.v3?.realEstateProperties) &&
              !parsed.v3.realEstateProperties.some((r: any) => String(r.imageUrl || "").includes("unsplash.com"))
                ? parsed.v3.realEstateProperties
                : base.v3.realEstateProperties,
            goldVault: { ...base.v3.goldVault, ...(parsed.v3?.goldVault || {}) },
            piScore: { ...base.v3.piScore, ...(parsed.v3?.piScore || {}) },
            metaverse: { ...base.v3.metaverse, ...(parsed.v3?.metaverse || {}) },
            ipoState: { ...base.v3.ipoState, ...(parsed.v3?.ipoState || {}) },
            charity2Pool: { ...base.v3.charity2Pool, ...(parsed.v3?.charity2Pool || {}) },
            gameState: { ...base.v3.gameState, ...(parsed.v3?.gameState || {}) },
            proMembership: { ...base.v3.proMembership, ...(parsed.v3?.proMembership || {}) },
            referralStats: { ...base.v3.referralStats, ...(parsed.v3?.referralStats || {}) },
            preferencesV10: { ...base.v3.preferencesV10, ...(parsed.v3?.preferencesV10 || {}) },
          },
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

  private appendAuditEntry(actorRole: string, eventType: string, actionSummary: string) {
    const latestHash = this.state.auditTrail[0]?.entryHash || deterministicSyncHash("TEOS_GENESIS")
    const createdAt = new Date().toISOString()
    const entryHash = deterministicSyncHash(`${latestHash}|${actorRole}|${eventType}|${actionSummary}|${createdAt}`)
    const entry: AuditChainEntry = {
      id: `aud_${Date.now().toString(36)}`,
      actorRole,
      eventType,
      actionSummary,
      prevHash: latestHash,
      entryHash,
      createdAt,
    }
    this.state = {
      ...this.state,
      auditTrail: [entry, ...this.state.auditTrail],
    }
  }

  private appendLedgerEntry(params: {
    userId: string
    debitAccount: string
    creditAccount: string
    currencyFrom: Currency
    currencyTo: Currency
    amountFrom: number
    amountTo: number
    fxRate: number
    fee: number
    type: string
    status: string
  }) {
    const prevHash = this.state.ledgerEntries[0]?.hash || deterministicSyncHash("TEOS_LEDGER_GENESIS")
    const createdAt = new Date().toISOString()
    const hash = deterministicSyncHash(
      `${prevHash}|${params.debitAccount}|${params.creditAccount}|${params.amountFrom}|${params.amountTo}|${createdAt}`,
    )
    const entry: DoubleEntryLedgerItem = {
      id: `ldg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      ...params,
      prevHash,
      hash,
      createdAt,
    }
    this.state = {
      ...this.state,
      ledgerEntries: [entry, ...this.state.ledgerEntries],
    }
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

  getConsolidatedTotals(): Record<Currency, number> {
    this.ensureLoaded()
    const totalEGP = this.state.wallets.reduce(
      (sum, w) => sum + convertToEGP(w.balance, w.currency, this.state.manualFxOverrides),
      0,
    )
    return {
      EGP: Number(totalEGP.toFixed(2)),
      USD: Number((totalEGP * getEffectiveRate("EGP", "USD", this.state.manualFxOverrides).rate).toFixed(2)),
      SAR: Number((totalEGP * getEffectiveRate("EGP", "SAR", this.state.manualFxOverrides).rate).toFixed(2)),
      PI: Number((totalEGP * getEffectiveRate("EGP", "PI", this.state.manualFxOverrides).rate).toFixed(4)),
    }
  }

  setManualFxRate(pair: string, rate: number): void {
    this.ensureLoaded()
    if (!Number.isFinite(rate) || rate <= 0) return
    this.state = {
      ...this.state,
      manualFxOverrides: { ...this.state.manualFxOverrides, [pair]: rate },
    }
    this.appendAuditEntry("founder", "fx_override", `Founder set manual FX rate ${pair} = ${rate}`)
    this.persist()
  }

  clearManualFxOverrides(): void {
    this.ensureLoaded()
    this.state = { ...this.state, manualFxOverrides: {} }
    this.appendAuditEntry("founder", "fx_override_reset", "Restored live FX API oracle feeds")
    this.persist()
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
    this.appendAuditEntry("user", "wallet_created", `Created ${wallet.currency} ${wallet.type} wallet (${wallet.name})`)
    this.persist()
    AuditService.logEvent({
      eventType: "wallet_created",
      userId,
      piUsername: "@pioneer",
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
    piUsername?: string
    userRole?: string
  }): UnifiedTransaction {
    this.ensureLoaded()
    const targetWallet =
      this.state.wallets.find((w) => w.id === params.walletId) ||
      this.state.wallets.find((w) => w.currency === params.currency) ||
      this.state.wallets[0]

    const amountEGP = convertToEGP(params.amount, params.currency, this.state.manualFxOverrides)
    const amountPI = params.currency === "PI" ? params.amount : amountEGP * FX_RATES["EGP/PI"]
    const fraudEval = evaluateFraudRisk({
      amountEGP,
      amountPI,
      userAvgEGP: 15000,
      currency: params.currency,
      type: params.type,
      newDevice: this.state.newDeviceAlertActive,
      velocityLastHour: this.state.transactions.filter(
        (t) => Date.now() - new Date(t.createdAt).getTime() < 3600000,
      ).length,
    })

    const godLock = evaluateGodLock({
      amountEGP,
      amountPI,
      fraudScore: fraudEval.score,
      userConfirmed: true,
      staffApproved: params.userRole === "founder" || params.userRole === "bank_admin",
      accountAgeDays: 95,
    })

    const approvalTier = determineApprovalTier(amountEGP)
    const requiredTierNumber =
      approvalTier === "auto" ? 0 : approvalTier === "tier_1" ? 1 : approvalTier === "tier_2" ? 2 : 3
    const baseRisk = computeRiskScore(params.type, amountEGP, params.currency)
    const finalScore = Math.max(baseRisk.riskScore, fraudEval.score)
    const flags = Array.from(new Set([...baseRisk.flags, ...(godLock.triggered ? ["god_lock"] : [])]))

    const autoFreeze = fraudEval.action === "auto_freeze"
    const isAuto = approvalTier === "auto" && !autoFreeze && !godLock.triggered
    const nowIso = new Date().toISOString()

    if ((params.type === "withdrawal" || params.type === "transfer") && targetWallet.availableBalance < params.amount) {
      throw new Error(
        `Insufficient ${targetWallet.currency} balance (${targetWallet.availableBalance.toLocaleString()} available).`,
      )
    }

    const txn: UnifiedTransaction = {
      id: `txn_${Date.now().toString(36)}`,
      walletId: targetWallet.id,
      type: params.type,
      amount: params.amount,
      currency: params.currency,
      status: autoFreeze ? "frozen_biometric" : isAuto ? "completed" : "pending",
      approvalTier,
      requiredTierNumber: godLock.triggered ? Math.max(2, requiredTierNumber) : requiredTierNumber,
      approvals: [],
      riskScore: finalScore,
      flags,
      description: params.description,
      reference: `${params.type.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-6)}`,
      counterparty: params.counterparty,
      iso20022Ref: `pacs.008.001.08/TEOS-${Date.now().toString().slice(-5)}`,
      godLock,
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
    if (finalScore >= 70 || autoFreeze) {
      newAlerts.unshift({
        id: `alert_${Date.now().toString(36)}`,
        type: autoFreeze ? "suspicious_pattern" : "high_value",
        severity: autoFreeze || finalScore >= 85 ? "critical" : "high",
        title: autoFreeze
          ? `AUTO-FREEZE Fraud AI ${finalScore}/100: Biometric Required`
          : `Risk Score ${finalScore}/100: ${params.type.toUpperCase()}`,
        description: `${params.amount.toLocaleString()} ${params.currency} (${params.description}) — ${fraudEval.reasons.join("; ") || "flagged for review"}.`,
        transactionId: txn.id,
        userId: params.userId,
        amount: params.amount,
        currency: params.currency,
        timestamp: new Date(),
        status: "open",
      })
    }

    // AML Bot check for structuring
    const recentEgp = [
      amountEGP,
      ...this.state.transactions.slice(0, 6).map((t) => convertToEGP(t.amount, t.currency)),
    ]
    const amlCheck = detectAmlStructuring(recentEgp)
    const nextAmlReports = [...this.state.amlReports]
    if (amlCheck.flagged || autoFreeze) {
      nextAmlReports.unshift({
        id: `aml_${Date.now().toString(36)}`,
        patternType: autoFreeze ? "fraud_ai_auto_hold" : amlCheck.pattern,
        riskScore: finalScore,
        autoHeld: autoFreeze,
        summary: autoFreeze ? `Auto-froze ${txn.reference}: ${fraudEval.reasons.join(", ")}` : amlCheck.summary,
        status: "open",
        createdAt: nowIso,
      })
    }

    // Carbon credit bonus for Pi transactions (0.42 kg CO2 saved vs legacy SWIFT)
    const isPi = params.currency === "PI" || params.rail === "pi_network"
    const nextCarbon = isPi
      ? {
          co2SavedKg: Number((this.state.carbonStats.co2SavedKg + 0.42).toFixed(2)),
          carbonScore: Math.min(100, this.state.carbonStats.carbonScore + 1),
          greenPiTxCount: this.state.carbonStats.greenPiTxCount + 1,
        }
      : this.state.carbonStats

    this.state = {
      ...this.state,
      wallets: updatedWallets,
      transactions: [txn, ...this.state.transactions],
      settlements: [newSettlement, ...this.state.settlements],
      alerts: newAlerts,
      amlReports: nextAmlReports,
      carbonStats: nextCarbon,
    }

    this.appendLedgerEntry({
      userId: params.userId || "primary",
      debitAccount: params.type === "deposit" ? "external_clearing" : targetWallet.id,
      creditAccount: params.type === "deposit" ? targetWallet.id : params.counterparty || "external_clearing",
      currencyFrom: params.currency,
      currencyTo: params.currency,
      amountFrom: params.amount,
      amountTo: params.amount,
      fxRate: 1,
      fee: 0,
      type: params.type,
      status: txn.status,
    })

    this.appendAuditEntry(
      params.userRole || "user",
      "transaction_submitted",
      `${params.type} ${params.amount} ${params.currency} (${txn.status}) [Fraud:${finalScore}]`,
    )

    this.persist()

    AuditService.logEvent({
      eventType: "transaction_created",
      userId: params.userId || "user",
      piUsername: params.piUsername || "@pioneer",
      userRole: params.userRole || "user",
      resourceId: txn.id,
      resourceType: "transaction",
      action: `${params.type} of ${params.amount} ${params.currency} (${txn.status})`,
    })

    NotificationService.notifyTransaction(
      `${params.type.toUpperCase()} ${params.amount.toLocaleString()} ${params.currency} — ${txn.status}`,
      isAuto ? "low" : "high",
    )

    return txn
  }

  releaseBiometricFrozenTx(transactionId: string): void {
    this.ensureLoaded()
    const tx = this.state.transactions.find((t) => t.id === transactionId)
    if (!tx || tx.status !== "frozen_biometric") return
    this.approveTransaction(transactionId, "biometric_verified_founder", "@founder_pi")
  }

  executeFXSwap(params: {
    fromWalletId: string
    toWalletId: string
    amount: number
    userId?: string
    piUsername?: string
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

    const { rate } = getEffectiveRate(fromWallet.currency, toWallet.currency, this.state.manualFxOverrides)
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

    this.appendLedgerEntry({
      userId: params.userId || "primary",
      debitAccount: fromWallet.id,
      creditAccount: toWallet.id,
      currencyFrom: fromWallet.currency,
      currencyTo: toWallet.currency,
      amountFrom: params.amount,
      amountTo: convertedNet,
      fxRate: rate,
      fee: Number(fee.toFixed(4)),
      type: "fx_swap",
      status: "completed",
    })

    this.appendAuditEntry(params.userRole || "user", "fx_swap", txn.description)
    this.persist()

    AuditService.logEvent({
      eventType: "transaction_created",
      userId: params.userId || "user",
      piUsername: params.piUsername || "@pioneer",
      userRole: params.userRole || "user",
      resourceId: txn.id,
      resourceType: "fx_swap",
      action: txn.description,
    })

    NotificationService.notifyTransaction(txn.description, "low")
    return { txn, convertedNet, rate, fee }
  }

  runTreasuryAutopilot(autoExecute = false): TreasuryPoolSnapshot {
    this.ensureLoaded()
    const snapshot = analyzeTreasuryPools(this.state.wallets, this.state.manualFxOverrides)
    let actionTaken = "Monitored currency ratios (within normal limits)"
    let executed = false

    if (autoExecute && snapshot.suggestedSwap) {
      const fromW = this.state.wallets.find((w) => w.currency === snapshot.suggestedSwap!.fromCurrency)
      const toW = this.state.wallets.find((w) => w.currency === snapshot.suggestedSwap!.toCurrency)
      if (fromW && toW && fromW.availableBalance >= 1) {
        const swapAmt = Math.min(snapshot.suggestedSwap.amount, Number((fromW.availableBalance * 0.2).toFixed(2)))
        if (swapAmt > 0) {
          this.executeFXSwap({
            fromWalletId: fromW.id,
            toWalletId: toW.id,
            amount: swapAmt,
            userId: "treasury_ai",
            userRole: "treasury_ai",
          })
          actionTaken = `Auto-swapped ${swapAmt} ${fromW.currency} → ${toW.currency}`
          executed = true
        }
      }
    }

    const log: TreasuryLogEntry = {
      id: `tlog_${Date.now().toString(36)}`,
      healthScore: snapshot.healthScore,
      egpSharePct: snapshot.shares.EGP,
      piSharePct: snapshot.shares.PI,
      actionTaken,
      recommendation: snapshot.recommendation,
      autoExecuted: executed,
      createdAt: new Date().toISOString(),
    }

    this.state = {
      ...this.state,
      treasuryLogs: [log, ...this.state.treasuryLogs.slice(0, 24)],
    }
    this.persist()
    return snapshot
  }

  recordCrossBorderRemittance(remittance: CrossBorderRemittance): void {
    this.ensureLoaded()
    const egpWallet = this.state.wallets.find((w) => w.currency === "EGP")
    const updatedWallets = this.state.wallets.map((w) =>
      w.id === egpWallet?.id
        ? {
            ...w,
            balance: Math.max(0, Number((w.balance - remittance.amountEgp).toFixed(2))),
            availableBalance: Math.max(0, Number((w.availableBalance - remittance.amountEgp).toFixed(2))),
            updatedAt: new Date(),
          }
        : w,
    )

    this.state = {
      ...this.state,
      wallets: updatedWallets,
      crossBorderSettlements: [remittance, ...this.state.crossBorderSettlements],
      liquidityPool: {
        ...this.state.liquidityPool,
        settlementsToday: this.state.liquidityPool.settlementsToday + 1,
      },
      carbonStats: {
        co2SavedKg: Number((this.state.carbonStats.co2SavedKg + 0.55).toFixed(2)),
        carbonScore: Math.min(100, this.state.carbonStats.carbonScore + 1),
        greenPiTxCount: this.state.carbonStats.greenPiTxCount + 1,
      },
    }

    this.appendLedgerEntry({
      userId: "primary",
      debitAccount: egpWallet?.id || "wallet_egp_001",
      creditAccount: `sar_corridor:${remittance.recipient}`,
      currencyFrom: "EGP",
      currencyTo: "SAR",
      amountFrom: remittance.amountEgp,
      amountTo: remittance.deliveredSar,
      fxRate: FX_RATES["EGP/SAR"],
      fee: remittance.feeUsd,
      type: "cross_border_pi_bridge",
      status: "delivered",
    })
    this.appendAuditEntry(
      "pi_bridge",
      "cross_border_settlement",
      `EGP ${remittance.amountEgp} -> ${remittance.bridgedPi} π -> SAR ${remittance.deliveredSar} in ${remittance.durationMs}ms`,
    )
    this.persist()
  }

  async createOneTimeVirtualCard(dailyLimit = 5000, allowedCategories = ["ecommerce"]): Promise<TokenizedVirtualCard> {
    this.ensureLoaded()
    const randomMiddle1 = Math.floor(1000 + Math.random() * 9000).toString()
    const randomMiddle2 = Math.floor(1000 + Math.random() * 9000).toString()
    const last4 = Math.floor(1000 + Math.random() * 9000).toString()
    const rawPan = `4532${randomMiddle1}${randomMiddle2}${last4}`
    const { masked } = maskCardLast4(rawPan)
    const pqcEnvelope = await encryptQuantumField(`${rawPan}|${Math.floor(100 + Math.random() * 900)}`)

    const newCard: TokenizedVirtualCard = {
      id: `card_ot_${Date.now().toString(36)}`,
      maskedNumber: masked,
      last4,
      expiry: "12/27",
      cvv: Math.floor(100 + Math.random() * 900).toString(),
      holderName: "TEOS ONE-TIME TOKEN",
      status: "active",
      type: "one-time",
      currency: "EGP",
      dailyLimit,
      weeklyLimit: dailyLimit,
      spentToday: 0,
      spentThisWeek: 0,
      allowedCategories,
      pqcEnvelope,
    }

    this.state = {
      ...this.state,
      virtualCards: [newCard, ...this.state.virtualCards],
    }
    this.appendAuditEntry("user", "one_time_card_issued", `Issued ML-KEM-768 tokenized one-time card ****${last4}`)
    this.persist()
    return newCard
  }

  updateCardControls(cardId: string, patch: Partial<Pick<TokenizedVirtualCard, "dailyLimit" | "weeklyLimit" | "allowedCategories" | "status">>): void {
    this.ensureLoaded()
    const updatedCards = this.state.virtualCards.map((c) => (c.id === cardId ? { ...c, ...patch } : c))
    const primary = updatedCards.find((c) => c.type === "main")
    this.state = {
      ...this.state,
      virtualCards: updatedCards,
      virtualCard: primary
        ? {
            ...this.state.virtualCard,
            status: primary.status === "frozen" ? "frozen" : "active",
            dailyLimit: primary.dailyLimit,
          }
        : this.state.virtualCard,
    }
    this.appendAuditEntry("user", "card_controls_updated", `Updated controls for card ${cardId}`)
    this.persist()
  }

  async createOfflineTransfer(receiver: string, amountPi: number, channel: "QR" | "NFC" | "SATELLITE"): Promise<OfflineTransferItem> {
    this.ensureLoaded()
    const signed = await signOfflinePiTransfer({
      sender: "@teos_primary",
      receiver,
      amountPi,
      channel,
    })
    const item: OfflineTransferItem = {
      ...signed,
      synced: false,
      retryCount: 0,
    }
    this.state = {
      ...this.state,
      offlineQueue: [item, ...this.state.offlineQueue],
    }
    this.appendAuditEntry("user", "offline_transfer_signed", `Signed offline ${channel} transfer of ${amountPi} π to ${receiver}`)
    this.persist()
    return item
  }

  syncOfflineQueue(): { syncedCount: number } {
    this.ensureLoaded()
    const nowIso = new Date().toISOString()
    let count = 0
    const nextQueue = this.state.offlineQueue.map((item) => {
      if (!item.synced) {
        count += 1
        return { ...item, synced: true, syncedAt: nowIso }
      }
      return item
    })
    if (count > 0) {
      this.state = {
        ...this.state,
        offlineQueue: nextQueue,
      }
      this.appendAuditEntry("satellite_sync", "offline_queue_synced", `Synced ${count} offline QR/NFC Pi transfer(s) to Mainnet`)
      this.persist()
    }
    return { syncedCount: count }
  }

  retryOfflineItem(id: string): void {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      offlineQueue: this.state.offlineQueue.map((item) =>
        item.id === id ? { ...item, retryCount: item.retryCount + 1, synced: true, syncedAt: new Date().toISOString() } : item,
      ),
    }
    this.persist()
  }

  regenerateZkKyc(country: "Egypt" | "Saudi" | "Indonesia"): ZkKycProof {
    this.ensureLoaded()
    const proof: ZkKycProof = {
      verified: true,
      ageOver18: true,
      country,
      commitmentHash: `zkp_${deterministicSyncHash(`${country}|AGE>18|${Date.now()}`).slice(0, 32)}`,
      algorithm: "ZK-SNARK-POSEIDON-V1",
      issuedAt: new Date().toISOString(),
    }
    this.state = { ...this.state, zkKyc: proof }
    this.appendAuditEntry("zk_kyc", "zk_proof_regenerated", `ZK-KYC commitment updated (${country}, Age > 18)`)
    this.persist()
    return proof
  }

  applyForPiLoan(params: { borrowerName: string; amountPi: number; termMonths: number; purpose: string }): PiMicroLoan {
    this.ensureLoaded()
    const txScoreBoost = Math.min(20, this.state.transactions.length * 3)
    const piWallet = this.state.wallets.find((w) => w.currency === "PI")
    const balanceBoost = piWallet && piWallet.balance > 200 ? 18 : 8
    const zkBoost = this.state.zkKyc.verified ? 15 : 0
    const aiScore = Math.min(97, 45 + txScoreBoost + balanceBoost + zkBoost - (params.amountPi > 500 ? 12 : 0))

    const monthlyDue = Number(((params.amountPi * 1.03) / params.termMonths).toFixed(2))
    const schedule = Array.from({ length: params.termMonths }, (_, idx) => ({
      month: idx + 1,
      duePi: monthlyDue,
      status: "scheduled" as const,
    }))

    const loan: PiMicroLoan = {
      id: `loan_${Date.now().toString(36)}`,
      borrowerName: params.borrowerName,
      amountPi: params.amountPi,
      termMonths: params.termMonths,
      aiScore,
      aiRationale: `AI Credit ${aiScore}/100: ${this.state.transactions.length} ledger events, ${piWallet?.balance.toFixed(1) || 0} π reserve, ZK-KYC verified.`,
      purpose: params.purpose,
      status: "pending",
      repaymentSchedule: schedule,
      createdAt: new Date().toISOString(),
    }

    this.state = { ...this.state, piLoans: [loan, ...this.state.piLoans] }
    this.appendAuditEntry("loan_ai", "pi_loan_requested", `Micro-loan request ${params.amountPi} π (AI Score ${aiScore}/100)`)
    this.persist()
    return loan
  }

  decidePiLoan(loanId: string, decision: "approved" | "rejected"): void {
    this.ensureLoaded()
    const loan = this.state.piLoans.find((l) => l.id === loanId)
    if (!loan || loan.status !== "pending") return

    let nextWallets = this.state.wallets
    if (decision === "approved") {
      nextWallets = this.state.wallets.map((w) =>
        w.currency === "PI"
          ? {
              ...w,
              balance: Number((w.balance + loan.amountPi).toFixed(4)),
              availableBalance: Number((w.availableBalance + loan.amountPi).toFixed(4)),
            }
          : w,
      )
    }

    this.state = {
      ...this.state,
      wallets: nextWallets,
      piLoans: this.state.piLoans.map((l) => (l.id === loanId ? { ...l, status: decision } : l)),
    }
    this.appendAuditEntry("founder", `pi_loan_${decision}`, `${decision.toUpperCase()} Pi micro-loan ${loan.id} (${loan.amountPi} π)`)
    this.persist()
  }

  buyRwaTokens(assetId: string, tokenCount: number): RwaAsset {
    this.ensureLoaded()
    const asset = this.state.rwaAssets.find((a) => a.id === assetId)
    if (!asset) throw new Error("Asset not found")
    if (tokenCount <= 0 || asset.soldTokens + tokenCount > asset.totalTokens) {
      throw new Error("Insufficient remaining RWA tokens")
    }
    const piWallet = this.state.wallets.find((w) => w.currency === "PI")
    const totalCost = tokenCount * asset.pricePerTokenPi
    if (!piWallet || piWallet.availableBalance < totalCost) {
      throw new Error("Insufficient PI balance to purchase RWA tokens.")
    }

    const updatedAsset: RwaAsset = {
      ...asset,
      soldTokens: asset.soldTokens + tokenCount,
      userTokensOwned: asset.userTokensOwned + tokenCount,
    }

    this.state = {
      ...this.state,
      wallets: this.state.wallets.map((w) =>
        w.id === piWallet.id
          ? {
              ...w,
              balance: Number((w.balance - totalCost).toFixed(4)),
              availableBalance: Number((w.availableBalance - totalCost).toFixed(4)),
            }
          : w,
      ),
      rwaAssets: this.state.rwaAssets.map((a) => (a.id === assetId ? updatedAsset : a)),
    }

    this.appendLedgerEntry({
      userId: "primary",
      debitAccount: piWallet.id,
      creditAccount: `rwa_vault:${asset.slug}`,
      currencyFrom: "PI",
      currencyTo: "PI",
      amountFrom: totalCost,
      amountTo: totalCost,
      fxRate: 1,
      fee: 0,
      type: "rwa_token_purchase",
      status: "completed",
    })
    this.appendAuditEntry("user", "rwa_purchase", `Purchased ${tokenCount} tokens (${(tokenCount * 0.1).toFixed(1)}%) of ${asset.title}`)
    this.persist()
    return updatedAsset
  }

  completeAcademyCourse(slug: string, quizScore: number): AcademyCourseProgress | null {
    this.ensureLoaded()
    const target = this.state.academyCourses.find((c) => c.slug === slug)
    if (!target) return null
    const wasCompleted = target.completed
    const certHash = target.certificateHash || `cert_${deterministicSyncHash(`${slug}|${Date.now()}`).slice(0, 16)}`
    const updated: AcademyCourseProgress = {
      ...target,
      completed: true,
      quizScore,
      certificateHash: certHash,
      completedAt: new Date().toISOString(),
    }

    const nextWallets = wasCompleted
      ? this.state.wallets
      : this.state.wallets.map((w) =>
          w.currency === "PI"
            ? {
                ...w,
                balance: Number((w.balance + target.piReward).toFixed(4)),
                availableBalance: Number((w.availableBalance + target.piReward).toFixed(4)),
              }
            : w,
        )

    this.state = {
      ...this.state,
      wallets: nextWallets,
      academyCourses: this.state.academyCourses.map((c) => (c.slug === slug ? updated : c)),
    }
    this.appendAuditEntry("academy", "course_completed", `Completed "${target.title}" (${quizScore}%) & minted NFT ${certHash}`)
    this.persist()
    return updated
  }

  donatePiImpact(campaign: string, amountPi: number): ImpactDonation {
    this.ensureLoaded()
    const piWallet = this.state.wallets.find((w) => w.currency === "PI")
    if (!piWallet || piWallet.availableBalance < amountPi) {
      throw new Error("Insufficient PI balance for donation.")
    }
    const donation: ImpactDonation = {
      id: `imp_${Date.now().toString(36)}`,
      donor: "@teos_pioneer",
      campaign,
      amountPi,
      mealsFunded: Math.round(amountPi * 10),
      heartsHelped: Math.max(1, Math.round(amountPi * 1.8)),
      txHash: `0x${deterministicSyncHash(`${campaign}|${amountPi}|${Date.now()}`).slice(0, 26)}`,
      createdAt: new Date().toISOString(),
    }

    this.state = {
      ...this.state,
      wallets: this.state.wallets.map((w) =>
        w.id === piWallet.id
          ? {
              ...w,
              balance: Number((w.balance - amountPi).toFixed(4)),
              availableBalance: Number((w.availableBalance - amountPi).toFixed(4)),
            }
          : w,
      ),
      impactDonations: [donation, ...this.state.impactDonations],
    }
    this.appendAuditEntry("impact", "omni_pi_donation", `Donated ${amountPi} π to ${campaign} (${donation.txHash})`)
    this.persist()
    return donation
  }

  createDeveloperKey(appName: string, environment: "sandbox" | "mainnet"): { key: DeveloperApiKey; rawSecret: string } {
    this.ensureLoaded()
    const suffix = Math.random().toString(36).slice(2, 10)
    const prefix = environment === "mainnet" ? "teos_live_" : "teos_sbx_"
    const rawSecret = `${prefix}${suffix}${Date.now().toString(36).slice(-4)}`
    const key: DeveloperApiKey = {
      id: `dkey_${Date.now().toString(36)}`,
      appName: appName.trim() || "Pi App Integration",
      keyMasked: `${prefix}••••••••${rawSecret.slice(-4)}`,
      environment,
      callsUsed: 0,
      monthlyLimit: 10000,
      createdAt: new Date().toISOString(),
    }
    this.state = {
      ...this.state,
      developerKeys: [key, ...this.state.developerKeys],
    }
    this.appendAuditEntry("developer", "api_key_created", `Provisioned ${environment} API key for ${key.appName}`)
    this.persist()
    return { key, rawSecret }
  }

  addRecurringContract(params: { title: string; recipient: string; amount: number; currency: Currency; dayOfMonth: number }): void {
    this.ensureLoaded()
    const contract: RecurringPaymentContract = {
      id: `rec_${Date.now().toString(36)}`,
      ...params,
      active: true,
    }
    this.state = {
      ...this.state,
      recurringContracts: [contract, ...this.state.recurringContracts],
    }
    this.appendAuditEntry("smart_contract", "recurring_contract_created", `${params.title}: ${params.amount} ${params.currency} day ${params.dayOfMonth}`)
    this.persist()
  }

  executeRecurringContract(contractId: string): void {
    this.ensureLoaded()
    const target = this.state.recurringContracts.find((c) => c.id === contractId)
    if (!target || !target.active) return
    this.submitTransaction({
      type: "transfer",
      amount: target.amount,
      currency: target.currency,
      description: `[Smart Contract] ${target.title}`,
      counterparty: target.recipient,
      rail: target.currency === "PI" ? "pi_network" : "bank_transfer",
    })
    this.state = {
      ...this.state,
      recurringContracts: this.state.recurringContracts.map((c) =>
        c.id === contractId ? { ...c, lastExecutedAt: new Date().toISOString() } : c,
      ),
    }
    this.persist()
  }

  verifyAuditChain(): { valid: boolean; checkedCount: number; brokenId?: string } {
    this.ensureLoaded()
    const entries = [...this.state.auditTrail].reverse() // chronological oldest -> newest
    for (let i = 1; i < entries.length; i++) {
      if (entries[i].prevHash !== entries[i - 1].entryHash) {
        return { valid: false, checkedCount: entries.length, brokenId: entries[i].id }
      }
    }
    return { valid: true, checkedCount: entries.length }
  }

  approveTransaction(transactionId: string, approverRole: string, approverHandle = "@teos_admin"): void {
    this.ensureLoaded()
    const target = this.state.transactions.find((t) => t.id === transactionId)
    if (!target || (target.status !== "pending" && target.status !== "frozen_biometric")) return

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

    const nextGodLock = target.godLock
      ? {
          ...target.godLock,
          status: "INTACT" as const,
          approvals: { ...target.godLock.approvals, authorityOrTrustedAccount: true, aiFraudClear: true },
        }
      : undefined

    this.state = {
      ...this.state,
      wallets: updatedWallets,
      transactions: this.state.transactions.map((t) =>
        t.id === transactionId
          ? { ...t, status: "completed", approvals: updatedApprovals, godLock: nextGodLock, completedAt: nowIso }
          : t,
      ),
      settlements: this.state.settlements.map((s) =>
        s.transactionId === transactionId
          ? { ...s, status: "completed", reconciliationStatus: "matched", completedDate: nowIso }
          : s,
      ),
    }
    this.appendAuditEntry(approverRole, "transaction_approved", `Approved ${target.type} ${target.amount} ${target.currency} (${target.reference})`)
    this.persist()

    AuditService.logEvent({
      eventType: "transaction_approved",
      userId: approverRole,
      piUsername: approverHandle,
      userRole: approverRole,
      resourceId: transactionId,
      resourceType: "transaction",
      action: `Approved ${target.type} ${target.amount} ${target.currency}`,
    })
  }

  rejectTransaction(transactionId: string, approverRole: string, approverHandle = "@teos_admin"): void {
    this.ensureLoaded()
    const target = this.state.transactions.find((t) => t.id === transactionId)
    if (!target || (target.status !== "pending" && target.status !== "frozen_biometric")) return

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
    this.appendAuditEntry(approverRole, "transaction_rejected", `Rejected ${target.type} ${target.amount} ${target.currency}`)
    this.persist()

    AuditService.logEvent({
      eventType: "transaction_rejected",
      userId: approverRole,
      piUsername: approverHandle,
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
    const nextStatus = this.state.virtualCard.status === "active" ? "frozen" : "active"
    this.state = {
      ...this.state,
      virtualCard: {
        ...this.state.virtualCard,
        status: nextStatus,
      },
      virtualCards: this.state.virtualCards.map((c) =>
        c.id === this.state.virtualCard.id ? { ...c, status: nextStatus } : c,
      ),
    }
    this.appendAuditEntry("user", "card_status_toggled", `Main virtual card set to ${nextStatus}`)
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

  setDeviceStatus(fingerprint: string, isNew: boolean): void {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      trustedDeviceFingerprint: fingerprint,
      newDeviceAlertActive: isNew,
    }
    if (isNew) {
      this.appendAuditEntry("security", "new_device_detected", `Unrecognized device ${fingerprint} triggered 2FA verification`)
    }
    this.persist()
  }

  // ==================== V2 SUPER ADVANCED MUTATORS ====================

  private assertNotEmergencyLocked() {
    if (this.state.shieldSecurity?.emergencyFrozenUntil) {
      const until = new Date(this.state.shieldSecurity.emergencyFrozenUntil).getTime()
      if (until > Date.now()) {
        throw new Error("Emergency Freeze is active! Unfreeze inside TEOS Shield Security Center.")
      }
    }
    if (this.state.platformControls?.paymentsPaused) {
      throw new Error(
        `Payments temporarily paused by Founder: ${this.state.platformControls.pauseReason || "Security check"}`,
      )
    }
  }

  getRemittanceRate(localCurrency: RemitLocalCurrency): number {
    this.ensureLoaded()
    const pair = `PI/${localCurrency}`
    const override = this.state.manualFxOverrides[pair]
    if (typeof override === "number" && override > 0) return override
    const corridor = REMITTANCE_CORRIDORS.find((c) => c.currency === localCurrency)
    return corridor?.defaultRate || FX_RATES[pair] || 1
  }

  lockPiInVault(amountPi: number, durationDays: 30 | 90 | 180 | 365, label?: string): SmartVaultItem {
    this.ensureLoaded()
    this.assertNotEmergencyLocked()
    if (!Number.isFinite(amountPi) || amountPi <= 0) throw new Error("Enter a valid Pi amount to lock.")
    const piWallet = this.state.wallets.find((w) => w.currency === "PI")
    if (!piWallet || piWallet.availableBalance < amountPi) {
      throw new Error(`Insufficient Pi balance (${piWallet?.availableBalance.toFixed(2) || 0} π available).`)
    }
    const apyPct = VAULT_APY_BY_DAYS[durationDays]
    const now = Date.now()
    const vault: SmartVaultItem = {
      id: `vault_${now.toString(36)}`,
      label: label?.trim() || `${durationDays}-Day Smart Vault (${apyPct}% APY)`,
      amountPi: Number(amountPi.toFixed(4)),
      durationDays,
      apyPct,
      lockedAt: new Date(now).toISOString(),
      unlockAt: new Date(now + durationDays * 86400000).toISOString(),
      status: "active",
    }

    this.state = {
      ...this.state,
      wallets: this.state.wallets.map((w) =>
        w.id === piWallet.id
          ? {
              ...w,
              balance: Number((w.balance - amountPi).toFixed(4)),
              availableBalance: Number((w.availableBalance - amountPi).toFixed(4)),
              reservedBalance: Number((w.reservedBalance + amountPi).toFixed(4)),
            }
          : w,
      ),
      smartVaults: [vault, ...this.state.smartVaults],
      liquidityPool: {
        ...this.state.liquidityPool,
        totalPiLocked: Number((this.state.liquidityPool.totalPiLocked + amountPi).toFixed(2)),
      },
    }
    this.appendAuditEntry("user", "smart_vault_locked", `Locked ${amountPi} π in ${durationDays}d Smart Vault (${apyPct}% APY)`)
    this.persist()
    return vault
  }

  unlockSmartVault(vaultId: string, forceEarly = false): { netPi: number; penaltyPi: number } {
    this.ensureLoaded()
    if (this.state.shieldSecurity?.emergencyFrozenUntil) {
      throw new Error("Vaults are locked during Emergency Freeze. Unfreeze in TEOS Shield first.")
    }
    const vault = this.state.smartVaults.find((v) => v.id === vaultId)
    if (!vault || vault.status !== "active") throw new Error("Vault already unlocked or not found.")

    const isEarly = Date.now() < new Date(vault.unlockAt).getTime()
    if (isEarly && !forceEarly) {
      throw new Error("Vault lock duration not finished; confirm 10% early unlock fee.")
    }

    const daysElapsed = Math.max(1 / 24, (Date.now() - new Date(vault.lockedAt).getTime()) / 86400000)
    const earned = Number((vault.amountPi * (vault.apyPct / 100) * (daysElapsed / 365)).toFixed(4))
    const penaltyPi = isEarly ? Number((vault.amountPi * 0.1).toFixed(4)) : 0
    const netPi = Number((vault.amountPi + earned - penaltyPi).toFixed(4))

    this.state = {
      ...this.state,
      wallets: this.state.wallets.map((w) =>
        w.currency === "PI"
          ? {
              ...w,
              balance: Number((w.balance + netPi).toFixed(4)),
              availableBalance: Number((w.availableBalance + netPi).toFixed(4)),
              reservedBalance: Math.max(0, Number((w.reservedBalance - vault.amountPi).toFixed(4))),
            }
          : w,
      ),
      smartVaults: this.state.smartVaults.map((v) =>
        v.id === vaultId
          ? { ...v, status: isEarly ? "early_unlocked" : "unlocked", earnedPi: earned }
          : v,
      ),
    }
    this.appendAuditEntry(
      "user",
      "smart_vault_unlocked",
      `Unlocked vault ${vault.id}: net ${netPi} π (penalty ${penaltyPi} π)`,
    )
    this.persist()
    return { netPi, penaltyPi }
  }

  updateAutoSaveGoal(title: string, targetPi: number): void {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      autoSaveGoal: {
        ...this.state.autoSaveGoal,
        title: title.trim() || this.state.autoSaveGoal.title,
        targetPi: Math.max(5, Number(targetPi) || 100),
      },
    }
    this.persist()
  }

  applyAutoSaveIncomingPi(incomingPi: number): { spendingPi: number; savingPi: number; charityPi: number } {
    this.ensureLoaded()
    const amount = Math.max(0.1, incomingPi)
    const { spending, saving, charity } = this.state.autoSaveGoal.splitPct
    const spendingPi = Number(((amount * spending) / 100).toFixed(3))
    const savingPi = Number(((amount * saving) / 100).toFixed(3))
    const charityPi = Number(((amount * charity) / 100).toFixed(3))

    this.state = {
      ...this.state,
      wallets: this.state.wallets.map((w) =>
        w.currency === "PI"
          ? {
              ...w,
              balance: Number((w.balance + spendingPi + savingPi).toFixed(4)),
              availableBalance: Number((w.availableBalance + spendingPi + savingPi).toFixed(4)),
            }
          : w,
      ),
      autoSaveGoal: {
        ...this.state.autoSaveGoal,
        currentSavedPi: Number((this.state.autoSaveGoal.currentSavedPi + savingPi).toFixed(3)),
      },
    }
    this.appendAuditEntry("teos_brain", "auto_save_split", `Auto-split +${amount} π → ${spendingPi} Spend / ${savingPi} Save / ${charityPi} Charity`)
    this.persist()
    return { spendingPi, savingPi, charityPi }
  }

  sendGlobalRemittance(params: {
    country: GlobalRemittanceRecord["country"]
    localCurrency: RemitLocalCurrency
    receiver: string
    amountPi: number
  }): GlobalRemittanceRecord {
    this.ensureLoaded()
    this.assertNotEmergencyLocked()
    if (!Number.isFinite(params.amountPi) || params.amountPi <= 0) {
      throw new Error("Enter a valid Pi amount.")
    }
    const piWallet = this.state.wallets.find((w) => w.currency === "PI")
    if (!piWallet || piWallet.availableBalance < params.amountPi) {
      throw new Error("Insufficient Pi balance for global remittance.")
    }
    const fxRate = this.getRemittanceRate(params.localCurrency)
    const localAmount = Number((params.amountPi * fxRate).toFixed(2))
    const durationMs = 1480 + Math.floor(Math.random() * 780) // < 2.4s
    const record: GlobalRemittanceRecord = {
      id: `rem_${Date.now().toString(36)}`,
      txId: `TEOS-RM-${Math.floor(100000 + Math.random() * 900000)}`,
      country: params.country,
      localCurrency: params.localCurrency,
      receiver: params.receiver.trim(),
      amountPi: Number(params.amountPi.toFixed(4)),
      localAmount,
      fxRate,
      feeUsd: 0.01,
      durationMs,
      status: "completed",
      createdAt: new Date().toISOString(),
    }

    this.state = {
      ...this.state,
      wallets: this.state.wallets.map((w) =>
        w.id === piWallet.id
          ? {
              ...w,
              balance: Number((w.balance - params.amountPi).toFixed(4)),
              availableBalance: Number((w.availableBalance - params.amountPi).toFixed(4)),
            }
          : w,
      ),
      remittancesV2: [record, ...this.state.remittancesV2],
      liquidityPool: {
        ...this.state.liquidityPool,
        settlementsToday: this.state.liquidityPool.settlementsToday + 1,
      },
    }

    this.appendLedgerEntry({
      userId: "primary",
      debitAccount: piWallet.id,
      creditAccount: `remit:${params.country}:${params.receiver}`,
      currencyFrom: "PI",
      currencyTo: "USD",
      amountFrom: params.amountPi,
      amountTo: Number((params.amountPi * 50).toFixed(2)),
      fxRate,
      fee: 0.01,
      type: "global_remittance",
      status: "completed",
    })
    this.appendAuditEntry(
      "user",
      "global_remittance",
      `Sent ${params.amountPi} π to ${params.receiver} (${params.country} / ${localAmount.toLocaleString()} ${params.localCurrency}) in ${(durationMs / 1000).toFixed(2)}s`,
    )
    this.persist()
    NotificationService.notifyTransaction(
      `Global Remittance ${record.txId}: ${params.amountPi} π → ${localAmount.toLocaleString()} ${params.localCurrency}`,
      "medium",
    )
    return record
  }

  updateCardV2(
    cardId: string,
    patch: Partial<Pick<VirtualCardV2, "status" | "dailyLimitPi" | "monthlyLimitPi" | "blockInternational" | "blockOnline" | "parentControlEnabled">>,
  ): void {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      virtualCardsV2: this.state.virtualCardsV2.map((c) => (c.id === cardId ? { ...c, ...patch } : c)),
    }
    this.appendAuditEntry("user", "virtual_card_v2_updated", `Updated Card 2.0 controls for ${cardId}`)
    this.persist()
  }

  updateShieldSecurity(
    patch: Partial<Pick<ShieldSecurityState, "biometricLogin" | "alertThresholdPi" | "inAppAlerts" | "piPushAlerts">>,
  ): void {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      shieldSecurity: { ...this.state.shieldSecurity, ...patch },
    }
    this.appendAuditEntry("security", "shield_settings_updated", "Updated TEOS Shield security preferences")
    this.persist()
  }

  revokeTrustedDevice(deviceId: string): void {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      shieldSecurity: {
        ...this.state.shieldSecurity,
        trustedDevices: this.state.shieldSecurity.trustedDevices.filter((d) => d.id !== deviceId),
        fraudFeed: [
          {
            id: `ff_${Date.now().toString(36)}`,
            message: `Revoked session token for device ${deviceId}`,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }),
            severity: "blocked",
          },
          ...this.state.shieldSecurity.fraudFeed,
        ],
      },
    }
    this.appendAuditEntry("security", "device_revoked", `Revoked trusted device ${deviceId}`)
    this.persist()
  }

  triggerEmergencyFreezeAll(): void {
    this.ensureLoaded()
    const until = new Date(Date.now() + 24 * 3600000).toISOString()
    this.state = {
      ...this.state,
      virtualCard: { ...this.state.virtualCard, status: "frozen" },
      virtualCards: this.state.virtualCards.map((c) => ({ ...c, status: "frozen" })),
      virtualCardsV2: this.state.virtualCardsV2.map((c) => ({ ...c, status: "frozen" })),
      shieldSecurity: {
        ...this.state.shieldSecurity,
        emergencyFrozenUntil: until,
        fraudFeed: [
          {
            id: `ff_${Date.now().toString(36)}`,
            message: "EMERGENCY LOCKDOWN ACTIVATED: All cards frozen, vaults locked, transfers paused for 24h",
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }),
            severity: "blocked",
          },
          ...this.state.shieldSecurity.fraudFeed,
        ],
      },
    }
    this.appendAuditEntry("security", "emergency_freeze_all", "User triggered 24h Emergency Freeze All My Pi")
    this.persist()
    NotificationService.addNotification({
      type: "security",
      priority: "critical",
      title: "Emergency Lockdown Active",
      message: "All Pi cards, vaults, and outbound transfers frozen for 24 hours.",
      actionUrl: "/security",
    })
  }

  unfreezeEmergencyWithPin(founderPin: string): void {
    this.ensureLoaded()
    if (!founderPin || founderPin.trim().length < 4) {
      throw new Error("Valid Founder PIN + Pi Wallet confirmation required to unfreeze.")
    }
    this.state = {
      ...this.state,
      virtualCard: { ...this.state.virtualCard, status: "active" },
      virtualCards: this.state.virtualCards.map((c) => ({ ...c, status: "active" })),
      virtualCardsV2: this.state.virtualCardsV2.map((c) => ({ ...c, status: "active" })),
      shieldSecurity: {
        ...this.state.shieldSecurity,
        emergencyFrozenUntil: null,
      },
    }
    this.appendAuditEntry("security", "emergency_unfrozen", "Emergency Lockdown lifted after Pi + PIN confirmation")
    this.persist()
  }

  setupMerchantStore(storeName: string, merchantPiUsername: string): void {
    this.ensureLoaded()
    const cleanUser = `@${merchantPiUsername.replace(/^@/, "").trim() || "pioneer_store"}`
    this.state = {
      ...this.state,
      businessSuite: {
        ...this.state.businessSuite,
        storeName: storeName.trim() || "TEOS Pi Store",
        merchantPiUsername: cleanUser,
        createdAt: new Date().toISOString(),
      },
    }
    this.appendAuditEntry("business", "merchant_store_updated", `Configured Pi merchant store "${storeName}" (${cleanUser})`)
    this.persist()
  }

  createPaymentLink(title: string, amountPi: number): BusinessPaymentLink {
    this.ensureLoaded()
    const code = `teos${Math.random().toString(36).slice(2, 7)}`
    const link: BusinessPaymentLink = {
      id: `plink_${Date.now().toString(36)}`,
      code,
      title: title.trim() || "Pi Instant Payment",
      amountPi: Number(amountPi),
      url: `https://teos.bank/pay/${code}`,
      paidCount: 0,
      createdAt: new Date().toISOString(),
    }
    this.state = {
      ...this.state,
      businessSuite: {
        ...this.state.businessSuite,
        paymentLinks: [link, ...this.state.businessSuite.paymentLinks],
      },
    }
    this.appendAuditEntry("business", "payment_link_created", `Created payment link ${link.url} (${amountPi} π)`)
    this.persist()
    return link
  }

  createBusinessInvoice(params: {
    clientPiUsername: string
    description: string
    amountPi: number
    dueDate: string
  }): BusinessInvoice {
    this.ensureLoaded()
    const inv: BusinessInvoice = {
      id: `inv_${Date.now().toString(36)}`,
      invoiceNumber: `INV-2026-${Math.floor(200 + Math.random() * 799)}`,
      clientPiUsername: `@${params.clientPiUsername.replace(/^@/, "").trim()}`,
      description: params.description.trim(),
      amountPi: Number(params.amountPi),
      dueDate: params.dueDate,
      status: "Pending",
      createdAt: new Date().toISOString(),
    }
    this.state = {
      ...this.state,
      businessSuite: {
        ...this.state.businessSuite,
        invoices: [inv, ...this.state.businessSuite.invoices],
      },
    }
    this.appendAuditEntry("business", "invoice_created", `Created ${inv.invoiceNumber} for ${inv.clientPiUsername} (${inv.amountPi} π)`)
    this.persist()
    return inv
  }

  updateInvoiceStatus(invoiceId: string, status: BusinessInvoice["status"]): void {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      businessSuite: {
        ...this.state.businessSuite,
        invoices: this.state.businessSuite.invoices.map((inv) => (inv.id === invoiceId ? { ...inv, status } : inv)),
      },
    }
    this.persist()
  }

  executeBatchPayroll(recipients: Array<{ piUsername: string; amountPi: number }>): BusinessPayrollBatch {
    this.ensureLoaded()
    this.assertNotEmergencyLocked()
    const valid = recipients.filter((r) => r.piUsername.trim() && r.amountPi > 0).slice(0, 10)
    if (valid.length === 0) throw new Error("Add at least one employee with a valid Pi amount.")
    const totalPi = Number(valid.reduce((s, r) => s + r.amountPi, 0).toFixed(4))
    const piWallet = this.state.wallets.find((w) => w.currency === "PI")
    if (!piWallet || piWallet.availableBalance < totalPi) {
      throw new Error(`Insufficient Pi balance (${totalPi} π needed for payroll).`)
    }
    const batch: BusinessPayrollBatch = {
      id: `pay_${Date.now().toString(36)}`,
      employeeCount: valid.length,
      totalPi,
      recipients: valid.map((r) => ({ piUsername: `@${r.piUsername.replace(/^@/, "")}`, amountPi: r.amountPi })),
      createdAt: new Date().toISOString(),
    }
    this.state = {
      ...this.state,
      wallets: this.state.wallets.map((w) =>
        w.id === piWallet.id
          ? {
              ...w,
              balance: Number((w.balance - totalPi).toFixed(4)),
              availableBalance: Number((w.availableBalance - totalPi).toFixed(4)),
            }
          : w,
      ),
      businessSuite: {
        ...this.state.businessSuite,
        payrollBatches: [batch, ...this.state.businessSuite.payrollBatches],
      },
    }
    this.appendAuditEntry("business", "payroll_executed", `1-Click Payroll paid ${valid.length} employees (${totalPi} π total)`)
    this.persist()
    return batch
  }

  createSplitBill(
    title: string,
    totalPi: number,
    participants: Array<{ piUsername: string; sharePi?: number }>,
    splitMode: "equal" | "custom",
  ): SplitBillItem {
    this.ensureLoaded()
    const clean = participants.filter((p) => p.piUsername.trim())
    const equalShare = clean.length > 0 ? Number((totalPi / clean.length).toFixed(2)) : totalPi
    const bill: SplitBillItem = {
      id: `sb_${Date.now().toString(36)}`,
      title: title.trim() || "Group Pi Split",
      totalPi,
      splitMode,
      participants: clean.map((p, idx) => ({
        piUsername: `@${p.piUsername.replace(/^@/, "")}`,
        sharePi: splitMode === "custom" && p.sharePi ? Number(p.sharePi) : equalShare,
        paid: idx === 0,
      })),
      createdAt: new Date().toISOString(),
    }
    this.state = {
      ...this.state,
      socialBanking: {
        ...this.state.socialBanking,
        splitBills: [bill, ...this.state.socialBanking.splitBills],
      },
    }
    this.appendAuditEntry("social", "split_bill_created", `Created Split Bill "${bill.title}" (${totalPi} π across ${clean.length} Pioneers)`)
    this.persist()
    return bill
  }

  markSplitParticipantPaid(billId: string, piUsername: string): void {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      socialBanking: {
        ...this.state.socialBanking,
        splitBills: this.state.socialBanking.splitBills.map((sb) =>
          sb.id === billId
            ? {
                ...sb,
                participants: sb.participants.map((p) =>
                  p.piUsername === piUsername ? { ...p, paid: true } : p,
                ),
              }
            : sb,
        ),
      },
    }
    this.persist()
  }

  contributeArisanRound(groupId: string): void {
    this.ensureLoaded()
    this.assertNotEmergencyLocked()
    const grp = this.state.socialBanking.arisanGroups.find((g) => g.id === groupId)
    if (!grp) return
    const piWallet = this.state.wallets.find((w) => w.currency === "PI")
    if (!piWallet || piWallet.availableBalance < grp.monthlyContributionPi) {
      throw new Error("Insufficient Pi balance for Arisan contribution.")
    }
    const nextRound = (grp.currentRound % grp.memberCount) + 1
    const nextWinner = grp.members[nextRound % grp.members.length] || "@teos_pioneer"
    this.state = {
      ...this.state,
      wallets: this.state.wallets.map((w) =>
        w.id === piWallet.id
          ? {
              ...w,
              balance: Number((w.balance - grp.monthlyContributionPi).toFixed(4)),
              availableBalance: Number((w.availableBalance - grp.monthlyContributionPi).toFixed(4)),
            }
          : w,
      ),
      socialBanking: {
        ...this.state.socialBanking,
        arisanGroups: this.state.socialBanking.arisanGroups.map((g) =>
          g.id === groupId ? { ...g, currentRound: nextRound, nextWinner, userJoined: true } : g,
        ),
      },
    }
    this.appendAuditEntry("social", "arisan_contribution", `Contributed ${grp.monthlyContributionPi} π to ${grp.name} (Round ${nextRound})`)
    this.persist()
  }

  sendPiGift(recipient: string, amountPi: number, theme: PiGiftItem["theme"], message: string): PiGiftItem {
    this.ensureLoaded()
    this.assertNotEmergencyLocked()
    const piWallet = this.state.wallets.find((w) => w.currency === "PI")
    if (!piWallet || piWallet.availableBalance < amountPi) {
      throw new Error("Insufficient Pi balance to send Gift Pi.")
    }
    const gift: PiGiftItem = {
      id: `gift_${Date.now().toString(36)}`,
      recipient: `@${recipient.replace(/^@/, "").trim() || "pioneer"}`,
      amountPi,
      theme,
      message: message.trim() || `${theme} Greetings from TEOS BankChain!`,
      createdAt: new Date().toISOString(),
    }
    this.state = {
      ...this.state,
      wallets: this.state.wallets.map((w) =>
        w.id === piWallet.id
          ? {
              ...w,
              balance: Number((w.balance - amountPi).toFixed(4)),
              availableBalance: Number((w.availableBalance - amountPi).toFixed(4)),
            }
          : w,
      ),
      socialBanking: {
        ...this.state.socialBanking,
        piGifts: [gift, ...this.state.socialBanking.piGifts],
      },
    }
    this.appendAuditEntry("social", "pi_gift_sent", `Sent ${amountPi} π (${theme} theme) to ${gift.recipient}`)
    this.persist()
    return gift
  }

  broadcastAnnouncement(message: string): void {
    this.ensureLoaded()
    const trimmed = message.trim()
    if (!trimmed) return
    const ann = {
      id: `ann_${Date.now().toString(36)}`,
      message: trimmed,
      author: "@founder_pi",
      createdAt: new Date().toISOString(),
    }
    this.state = {
      ...this.state,
      platformControls: {
        ...this.state.platformControls,
        announcements: [ann, ...this.state.platformControls.announcements],
      },
    }
    NotificationService.addNotification({
      type: "compliance",
      priority: "high",
      title: "Founder Broadcast",
      message: trimmed,
      actionUrl: "/client-dashboard",
    })
    this.appendAuditEntry("founder", "announcement_broadcast", `Broadcast announcement: ${trimmed}`)
    this.persist()
  }

  setEmergencyControls(patch: Partial<Pick<PlatformControlsState, "paymentsPaused" | "maintenanceMode" | "pauseReason">>): void {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      platformControls: { ...this.state.platformControls, ...patch },
    }
    this.appendAuditEntry(
      "founder",
      "emergency_platform_controls",
      `Paused=${this.state.platformControls.paymentsPaused}, Maintenance=${this.state.platformControls.maintenanceMode} (${this.state.platformControls.pauseReason || "N/A"})`,
    )
    this.persist()
  }

  // ==================== TEOS V3 - V10 ACTIONS ====================

  private adjustPiBalance(deltaPi: number) {
    const piWallet = this.state.wallets.find((w) => w.currency === "PI")
    if (!piWallet) throw new Error("Pi Wallet not found.")
    if (deltaPi < 0 && piWallet.availableBalance < Math.abs(deltaPi)) {
      throw new Error(`Insufficient Pi balance (${Math.abs(deltaPi).toFixed(2)} π needed).`)
    }
    this.state = {
      ...this.state,
      wallets: this.state.wallets.map((w) =>
        w.id === piWallet.id
          ? {
              ...w,
              balance: Number((w.balance + deltaPi).toFixed(4)),
              availableBalance: Number((w.availableBalance + deltaPi).toFixed(4)),
              updatedAt: new Date(),
            }
          : w,
      ),
      v3: {
        ...this.state.v3,
        multiCoins: this.state.v3.multiCoins.map((c) =>
          c.symbol === "PI" ? { ...c, balance: Number((c.balance + deltaPi).toFixed(4)) } : c,
        ),
      },
    }
  }

  addXp(points: number): void {
    this.ensureLoaded()
    const nextXp = this.state.v3.preferencesV10.xp + points
    const nextLevel = Math.min(10, Math.max(1, Math.floor(nextXp / 150) + 1))
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        preferencesV10: { ...this.state.v3.preferencesV10, xp: nextXp, level: nextLevel },
      },
    }
    this.persist()
  }

  executeExchangeSwap(fromSymbol: string, toSymbol: string, fromAmount: number) {
    this.ensureLoaded()
    if (this.state.v3.preferencesV10.exchangePaused) throw new Error("Exchange swaps are temporarily paused by Founder.")
    if (fromAmount <= 0) throw new Error("Enter a valid amount.")
    const usdRate = this.state.v3.preferencesV10.piUsdRate || 20.5
    const pricePerCoinUsd: Record<string, number> = {
      PI: usdRate,
      USDT: 1,
      USD: 1,
      EUR: 1.09,
      BTC: 92250,
      ETH: 3280,
    }
    const fromUsd = fromAmount * (pricePerCoinUsd[fromSymbol] || usdRate)
    const feePct = this.state.v3.proMembership.isPro ? 0.0005 : 0.001
    const feeUsd = fromUsd * feePct
    const toAmount = Number(((fromUsd - feeUsd) / (pricePerCoinUsd[toSymbol] || 1)).toFixed(toSymbol === "BTC" || toSymbol === "ETH" ? 5 : 2))
    const rate = Number(((pricePerCoinUsd[fromSymbol] || usdRate) / (pricePerCoinUsd[toSymbol] || 1)).toFixed(6))
    const feePi = Number((feeUsd / usdRate).toFixed(4))

    if (fromSymbol === "PI") {
      this.adjustPiBalance(-fromAmount)
    } else if (toSymbol === "PI") {
      this.adjustPiBalance(toAmount)
    }

    const record = {
      id: `sw_${Date.now().toString(36)}`,
      fromSymbol,
      toSymbol,
      fromAmount,
      toAmount,
      rate,
      feePi,
      status: "Completed" as const,
      createdAt: new Date().toISOString(),
    }
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        exchangeSwaps: [record, ...this.state.v3.exchangeSwaps].slice(0, 12),
      },
    }
    this.addXp(10)
    this.appendAuditEntry("exchange", "pi_swap", `Swapped ${fromAmount} ${fromSymbol} -> ${toAmount} ${toSymbol}`)
    this.persist()
    return record
  }

  addToCart(productId: string, qty = 1): void {
    this.ensureLoaded()
    const existing = this.state.v3.shopCart.find((i) => i.productId === productId)
    const nextCart = existing
      ? this.state.v3.shopCart.map((i) => (i.productId === productId ? { ...i, qty: i.qty + qty } : i))
      : [...this.state.v3.shopCart, { productId, qty }]
    this.state = { ...this.state, v3: { ...this.state.v3, shopCart: nextCart } }
    this.persist()
  }

  updateCartQty(productId: string, qty: number): void {
    this.ensureLoaded()
    const nextCart =
      qty <= 0
        ? this.state.v3.shopCart.filter((i) => i.productId !== productId)
        : this.state.v3.shopCart.map((i) => (i.productId === productId ? { ...i, qty } : i))
    this.state = { ...this.state, v3: { ...this.state.v3, shopCart: nextCart } }
    this.persist()
  }

  checkoutShopCart() {
    this.ensureLoaded()
    if (this.state.v3.shopCart.length === 0) throw new Error("Your cart is empty.")
    const items = this.state.v3.shopCart
      .map((ci) => {
        const prod = this.state.v3.shopProducts.find((p) => p.id === ci.productId)
        return prod ? { productId: prod.id, name: prod.name, qty: ci.qty, pricePi: prod.pricePi } : null
      })
      .filter(Boolean) as Array<{ productId: string; name: string; qty: number; pricePi: number }>
    const totalPi = items.reduce((s, i) => s + i.pricePi * i.qty, 0)
    this.adjustPiBalance(-totalPi)
    const order = {
      id: `ORD-${Math.floor(10000 + Math.random() * 89999)}`,
      trackingNumber: `TEOS-TRK-${Math.floor(100000 + Math.random() * 899999)}`,
      items,
      totalPi,
      status: "Processing" as const,
      createdAt: new Date().toISOString(),
    }
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        shopCart: [],
        shopOrders: [order, ...this.state.v3.shopOrders],
      },
    }
    this.addXp(15)
    this.appendAuditEntry("shop", "shop_order", `TEOS Shop Order ${order.id} (${totalPi} π)`)
    this.persist()
    return order
  }

  buyShopProductNow(productId: string) {
    this.ensureLoaded()
    const prod = this.state.v3.shopProducts.find((p) => p.id === productId)
    if (!prod) throw new Error("Product not found.")
    this.adjustPiBalance(-prod.pricePi)
    const order = {
      id: `ORD-${Math.floor(10000 + Math.random() * 89999)}`,
      trackingNumber: `TEOS-TRK-${Math.floor(100000 + Math.random() * 899999)}`,
      items: [{ productId: prod.id, name: prod.name, qty: 1, pricePi: prod.pricePi }],
      totalPi: prod.pricePi,
      status: "Processing" as const,
      createdAt: new Date().toISOString(),
    }
    this.state = {
      ...this.state,
      v3: { ...this.state.v3, shopOrders: [order, ...this.state.v3.shopOrders] },
    }
    this.addXp(12)
    this.persist()
    return order
  }

  addMerchantShopProduct(name: string, pricePi: number, imageUrl: string) {
    this.ensureLoaded()
    const prod = {
      id: `prod_${Date.now().toString(36)}`,
      name: name.trim() || "Merchant Pi Item",
      pricePi: Math.max(0.1, Number(pricePi) || 5),
      rating: 4.9,
      category: "Merchant Store",
      imageUrl: imageUrl.trim() || "/images/shop-merchant-default.svg",
      fallbackUrl: "/images/shop-merchant-default.svg",
      merchant: this.state.businessSuite.merchantPiUsername || "@myshop",
      stock: 50,
    }
    this.state = {
      ...this.state,
      v3: { ...this.state.v3, shopProducts: [prod, ...this.state.v3.shopProducts] },
    }
    this.persist()
    return prod
  }

  bookTravel(type: "flight" | "hotel", title: string, routeOrCity: string, date: string, basePi: number, withInsurance: boolean) {
    this.ensureLoaded()
    const totalPi = basePi + (withInsurance ? 2 : 0)
    this.adjustPiBalance(-totalPi)
    const booking = {
      id: `trv_${Date.now().toString(36)}`,
      type,
      title,
      routeOrCity,
      date,
      totalPi,
      withInsurance,
      bookingRef: `TEOS-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      createdAt: new Date().toISOString(),
    }
    this.state = {
      ...this.state,
      v3: { ...this.state.v3, travelBookings: [booking, ...this.state.v3.travelBookings] },
    }
    this.addXp(15)
    this.persist()
    return booking
  }

  createStake(poolId: "flexible" | "lock90" | "lock365", amountPi: number) {
    this.ensureLoaded()
    const apyPct = poolId === "flexible" ? 6 : poolId === "lock90" ? 12 : 22
    const poolName = poolId === "flexible" ? "Flexible Stake" : poolId === "lock90" ? "90-Day Lock Vault" : "365-Day Founder Lock"
    const lockDays = poolId === "flexible" ? 0 : poolId === "lock90" ? 90 : 365
    this.adjustPiBalance(-amountPi)
    const stake = {
      id: `stk_${Date.now().toString(36)}`,
      poolId,
      poolName,
      apyPct,
      amountPi,
      estimatedAnnualPi: Number(((amountPi * apyPct) / 100).toFixed(2)),
      startedAt: new Date().toISOString(),
      unlockAt: new Date(Date.now() + lockDays * 86400000).toISOString(),
      status: "active" as const,
    }
    this.state = {
      ...this.state,
      v3: { ...this.state.v3, stakingPositions: [stake, ...this.state.v3.stakingPositions] },
    }
    this.addXp(15)
    this.persist()
    return stake
  }

  unstakePosition(stakeId: string) {
    this.ensureLoaded()
    const target = this.state.v3.stakingPositions.find((s) => s.id === stakeId)
    if (!target || target.status !== "active") return
    this.adjustPiBalance(target.amountPi + 0.25)
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        stakingPositions: this.state.v3.stakingPositions.map((s) =>
          s.id === stakeId ? { ...s, status: "unstaked" as const } : s,
        ),
      },
    }
    this.persist()
  }

  completeAcademyPathCourse(slug: string, rewardPi: number) {
    this.ensureLoaded()
    if (!this.state.v3.completedAcademySlugs.includes(slug)) {
      this.adjustPiBalance(rewardPi)
      this.state = {
        ...this.state,
        v3: {
          ...this.state.v3,
          completedAcademySlugs: [...this.state.v3.completedAcademySlugs, slug],
        },
      }
      this.addXp(25)
      this.persist()
    }
  }

  updateKidControls(kidId: string, dailyLimitPi: number, blockShopSpending: boolean) {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        familyKids: this.state.v3.familyKids.map((k) =>
          k.id === kidId ? { ...k, dailyLimitPi, blockShopSpending } : k,
        ),
      },
    }
    this.persist()
  }

  sendKidAllowance(kidId: string, amountPi: number) {
    this.ensureLoaded()
    this.adjustPiBalance(-amountPi)
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        familyKids: this.state.v3.familyKids.map((k) =>
          k.id === kidId
            ? {
                ...k,
                balancePi: Number((k.balancePi + amountPi).toFixed(2)),
                transactions: [
                  { id: `kt_${Date.now().toString(36)}`, label: "Parent Allowance Credit", amountPi, createdAt: new Date().toISOString() },
                  ...k.transactions,
                ],
              }
            : k,
        ),
      },
    }
    this.persist()
  }

  requestMorePiFromKid(kidId: string, item: string, amountPi: number) {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        familyKids: this.state.v3.familyKids.map((k) =>
          k.id === kidId
            ? {
                ...k,
                pendingRequests: [
                  { id: `kreq_${Date.now().toString(36)}`, item, amountPi, status: "pending" as const },
                  ...k.pendingRequests,
                ],
              }
            : k,
        ),
      },
    }
    NotificationService.addNotification({
      type: "transaction",
      priority: "medium",
      title: "Family Pi Request",
      message: `Kid requested +${amountPi} Pi for ${item}`,
      actionUrl: "/family",
    })
    this.persist()
  }

  decideKidRequest(kidId: string, requestId: string, approve: boolean) {
    this.ensureLoaded()
    const kid = this.state.v3.familyKids.find((k) => k.id === kidId)
    const req = kid?.pendingRequests.find((r) => r.id === requestId)
    if (approve && req && req.status === "pending") {
      this.adjustPiBalance(-req.amountPi)
    }
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        familyKids: this.state.v3.familyKids.map((k) =>
          k.id === kidId
            ? {
                ...k,
                balancePi: approve && req ? Number((k.balancePi + req.amountPi).toFixed(2)) : k.balancePi,
                pendingRequests: k.pendingRequests.map((r) =>
                  r.id === requestId ? { ...r, status: approve ? ("approved" as const) : ("declined" as const) } : r,
                ),
              }
            : k,
        ),
      },
    }
    this.persist()
  }

  completeKidMission(kidId: string, missionId: string) {
    this.ensureLoaded()
    const kid = this.state.v3.familyKids.find((k) => k.id === kidId)
    const mission = kid?.missions.find((m) => m.id === missionId)
    if (!mission || mission.completed) return
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        familyKids: this.state.v3.familyKids.map((k) =>
          k.id === kidId
            ? {
                ...k,
                balancePi: Number((k.balancePi + mission.rewardPi).toFixed(2)),
                missions: k.missions.map((m) => (m.id === missionId ? { ...m, completed: true } : m)),
                transactions: [
                  { id: `kt_${Date.now().toString(36)}`, label: `Mission Reward: ${mission.title}`, amountPi: mission.rewardPi, createdAt: new Date().toISOString() },
                  ...k.transactions,
                ],
              }
            : k,
        ),
      },
    }
    this.persist()
  }

  createSavingsGoal(title: string, targetPi: number, category = "Savings") {
    this.ensureLoaded()
    const goal = {
      id: `goal_${Date.now().toString(36)}`,
      title: title.trim() || "New Pi Goal",
      targetPi: Math.max(1, targetPi),
      savedPi: 0,
      category,
    }
    this.state = {
      ...this.state,
      v3: { ...this.state.v3, savingsGoals: [...this.state.v3.savingsGoals, goal] },
    }
    this.persist()
    return goal
  }

  contributeSavingsGoal(goalId: string, amountPi: number) {
    this.ensureLoaded()
    this.adjustPiBalance(-amountPi)
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        savingsGoals: this.state.v3.savingsGoals.map((g) =>
          g.id === goalId ? { ...g, savedPi: Number((g.savedPi + amountPi).toFixed(2)) } : g,
        ),
      },
    }
    this.addXp(10)
    this.persist()
  }

  editSavingsGoal(goalId: string, title: string, targetPi: number) {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        savingsGoals: this.state.v3.savingsGoals.map((g) =>
          g.id === goalId ? { ...g, title: title.trim() || g.title, targetPi: Math.max(1, targetPi) } : g,
        ),
      },
    }
    this.persist()
  }

  takeLoanV5(tierName: string, amountPi: number, feePct: number, termDays: number) {
    this.ensureLoaded()
    const totalDuePi = Number((amountPi * (1 + feePct / 100)).toFixed(2))
    this.adjustPiBalance(amountPi)
    const loan = {
      id: `ln_${Date.now().toString(36)}`,
      tierName,
      amountPi,
      feePct,
      termDays,
      totalDuePi,
      paidPi: 0,
      status: "Active" as const,
      createdAt: new Date().toISOString(),
    }
    this.state = {
      ...this.state,
      v3: { ...this.state.v3, activeLoans: [loan, ...this.state.v3.activeLoans] },
    }
    this.persist()
    return loan
  }

  repayLoanV5(loanId: string, amountPi: number) {
    this.ensureLoaded()
    this.adjustPiBalance(-amountPi)
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        activeLoans: this.state.v3.activeLoans.map((l) => {
          if (l.id !== loanId) return l
          const nextPaid = Number((l.paidPi + amountPi).toFixed(2))
          return { ...l, paidPi: nextPaid, status: nextPaid >= l.totalDuePi ? ("Repaid" as const) : ("Active" as const) }
        }),
      },
    }
    this.persist()
  }

  payBillV5(category: string, provider: string, accountNumber: string, amountPi: number) {
    this.ensureLoaded()
    const feePi = 0.5
    this.adjustPiBalance(-(amountPi + feePi))
    const receipt = {
      id: `rcpt_${Date.now().toString(36)}`,
      provider,
      category,
      accountNumber,
      amountPi,
      feePi,
      receiptCode: `TEOS-BILL-${Math.floor(1000 + Math.random() * 8999)}`,
      createdAt: new Date().toISOString(),
    }
    this.state = {
      ...this.state,
      v3: { ...this.state.v3, billReceipts: [receipt, ...this.state.v3.billReceipts] },
    }
    this.addXp(8)
    this.persist()
    return receipt
  }

  buyInsurancePolicy(productName: string, premiumPi: number, coverageSummary: string) {
    this.ensureLoaded()
    this.adjustPiBalance(-premiumPi)
    const pol = {
      id: `pol_${Date.now().toString(36)}`,
      productName,
      premiumPi,
      coverageSummary,
      expiryDate: new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10),
      status: "Active" as const,
    }
    this.state = {
      ...this.state,
      v3: { ...this.state.v3, insurancePolicies: [pol, ...this.state.v3.insurancePolicies] },
    }
    this.addXp(10)
    this.persist()
    return pol
  }

  submitInsuranceClaim(policyId: string, description: string, photoName: string) {
    this.ensureLoaded()
    const pol = this.state.v3.insurancePolicies.find((p) => p.id === policyId)
    const claim = {
      id: `clm_${Date.now().toString(36)}`,
      policyId,
      policyName: pol?.productName || "TEOS Insurance",
      description,
      photoName: photoName || "evidence-photo.jpg",
      status: "Pending Review" as const,
      createdAt: new Date().toISOString(),
    }
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        insuranceClaims: [claim, ...this.state.v3.insuranceClaims],
        insurancePolicies: this.state.v3.insurancePolicies.map((p) =>
          p.id === policyId ? { ...p, status: "Claim Under Review" as const } : p,
        ),
      },
    }
    this.persist()
    return claim
  }

  resolveInsuranceClaim(claimId: string, status: "Approved" | "Rejected") {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        insuranceClaims: this.state.v3.insuranceClaims.map((c) => (c.id === claimId ? { ...c, status } : c)),
      },
    }
    this.persist()
  }

  addMultiCoin(symbol: string, name: string, network: string) {
    this.ensureLoaded()
    const upper = symbol.trim().toUpperCase()
    if (!upper || this.state.v3.multiCoins.some((c) => c.symbol === upper)) return
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        multiCoins: [
          ...this.state.v3.multiCoins,
          { symbol: upper, name: name.trim() || upper, balance: 0, priceInPi: 1, network: network || "Multi-Chain", address: `TEOS...${upper}88` },
        ],
      },
    }
    this.persist()
  }

  transferMultiCoin(symbol: string, amount: number, recipient: string) {
    this.ensureLoaded()
    const coin = this.state.v3.multiCoins.find((c) => c.symbol === symbol)
    if (!coin || coin.balance < amount) throw new Error(`Insufficient ${symbol} balance.`)
    if (symbol === "PI") {
      this.adjustPiBalance(-amount)
    } else {
      this.state = {
        ...this.state,
        v3: {
          ...this.state.v3,
          multiCoins: this.state.v3.multiCoins.map((c) =>
            c.symbol === symbol ? { ...c, balance: Number((c.balance - amount).toFixed(6)) } : c,
          ),
        },
      }
    }
    this.appendAuditEntry("crypto_wallet", "coin_transfer", `Sent ${amount} ${symbol} to ${recipient}`)
    this.persist()
  }

  createCommunityPost(content: string, hashtags: string[]) {
    this.ensureLoaded()
    const post = {
      id: `post_${Date.now().toString(36)}`,
      author: "Demo Pioneer",
      handle: "@demo_user",
      avatarSeed: "DP",
      content: content.trim(),
      hashtags,
      likes: 1,
      likedByMe: true,
      comments: [],
      createdAt: new Date().toISOString(),
    }
    this.state = {
      ...this.state,
      v3: { ...this.state.v3, communityPosts: [post, ...this.state.v3.communityPosts] },
    }
    this.addXp(5)
    this.persist()
    return post
  }

  toggleLikePost(postId: string) {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        communityPosts: this.state.v3.communityPosts.map((p) =>
          p.id === postId
            ? { ...p, likedByMe: !p.likedByMe, likes: p.likedByMe ? p.likes - 1 : p.likes + 1 }
            : p,
        ),
      },
    }
    this.persist()
  }

  addPostComment(postId: string, text: string) {
    this.ensureLoaded()
    if (!text.trim()) return
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        communityPosts: this.state.v3.communityPosts.map((p) =>
          p.id === postId
            ? {
                ...p,
                comments: [
                  ...p.comments,
                  {
                    id: `c_${Date.now()}`,
                    author: "@demo_user",
                    text: text.trim(),
                    createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }),
                  },
                ],
              }
            : p,
        ),
      },
    }
    this.persist()
  }

  toggleFollowHandle(handle: string) {
    this.ensureLoaded()
    const exists = this.state.v3.followedHandles.includes(handle)
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        followedHandles: exists
          ? this.state.v3.followedHandles.filter((h) => h !== handle)
          : [...this.state.v3.followedHandles, handle],
      },
    }
    this.persist()
  }

  registerTeosEvent(eventId: string) {
    this.ensureLoaded()
    const evt = this.state.v3.teosEvents.find((e) => e.id === eventId)
    if (!evt || evt.registered) return
    if (evt.pricePi > 0) this.adjustPiBalance(-evt.pricePi)
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        teosEvents: this.state.v3.teosEvents.map((e) =>
          e.id === eventId
            ? { ...e, registered: true, ticketQrCode: `TEOS-TKT-${Math.floor(10000 + Math.random() * 89999)}` }
            : e,
        ),
      },
    }
    this.addXp(10)
    this.persist()
  }

  submitSupportMessage(sender: string, subject: string, message: string) {
    this.ensureLoaded()
    const msg = {
      id: `sup_${Date.now().toString(36)}`,
      sender: sender || "@demo_user",
      subject: subject.trim() || "Pioneer Support Inquiry",
      message: message.trim(),
      status: "Open" as const,
      createdAt: new Date().toISOString(),
    }
    this.state = {
      ...this.state,
      v3: { ...this.state.v3, supportMessages: [msg, ...this.state.v3.supportMessages] },
    }
    this.persist()
    return msg
  }

  resolveSupportMessage(id: string) {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        supportMessages: this.state.v3.supportMessages.map((m) => (m.id === id ? { ...m, status: "Resolved" as const } : m)),
      },
    }
    this.persist()
  }

  buyNft(nftId: string) {
    this.ensureLoaded()
    const nft = this.state.v3.nfts.find((n) => n.id === nftId)
    if (!nft || nft.owned) return
    this.adjustPiBalance(-nft.pricePi)
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        nfts: this.state.v3.nfts.map((n) => (n.id === nftId ? { ...n, owned: true, listedForSale: false } : n)),
      },
    }
    this.addXp(20)
    this.persist()
  }

  toggleListNftForSale(nftId: string) {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        nfts: this.state.v3.nfts.map((n) => (n.id === nftId ? { ...n, listedForSale: !n.listedForSale } : n)),
      },
    }
    this.persist()
  }

  recordGameClick() {
    this.ensureLoaded()
    const reward = 0.01
    this.adjustPiBalance(reward)
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        gameState: {
          ...this.state.v3.gameState,
          clickCount: this.state.v3.gameState.clickCount + 1,
          clickPiEarned: Number((this.state.v3.gameState.clickPiEarned + reward).toFixed(2)),
        },
      },
    }
    this.persist()
  }

  buyTycoonUnit() {
    this.ensureLoaded()
    this.adjustPiBalance(-5)
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        gameState: { ...this.state.v3.gameState, tycoonUnits: this.state.v3.gameState.tycoonUnits + 1 },
      },
    }
    this.persist()
  }

  collectTycoonYield() {
    this.ensureLoaded()
    const yieldPi = Number((this.state.v3.gameState.tycoonUnits * 0.15).toFixed(2))
    this.adjustPiBalance(yieldPi)
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        gameState: {
          ...this.state.v3.gameState,
          tycoonCollectedPi: Number((this.state.v3.gameState.tycoonCollectedPi + yieldPi).toFixed(2)),
        },
      },
    }
    this.persist()
    return yieldPi
  }

  spinWheelReward(): { label: string; rewardPi: number } {
    this.ensureLoaded()
    const prizes = [
      { label: "0.1 Pi Bonus", rewardPi: 0.1 },
      { label: "0.5 Pi Bonus", rewardPi: 0.5 },
      { label: "1 Pi Jackpot", rewardPi: 1 },
      { label: "5 Pi Mega Spin", rewardPi: 5 },
      { label: "Try Again (+0.05 Pi)", rewardPi: 0.05 },
    ]
    const won = prizes[Math.floor(Math.random() * prizes.length)]
    this.adjustPiBalance(won.rewardPi)
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        gameState: { ...this.state.v3.gameState, lastSpinAt: new Date().toISOString(), lastSpinReward: won.label },
      },
    }
    this.addXp(10)
    this.persist()
    return won
  }

  upgradeToPro() {
    this.ensureLoaded()
    this.adjustPiBalance(-10)
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        proMembership: {
          isPro: true,
          monthlyPricePi: 10,
          renewDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
        },
      },
    }
    this.addXp(30)
    this.persist()
  }

  tickMarketPrices() {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        stocks: this.state.v3.stocks.map((st) => {
          const delta = Number(((Math.random() - 0.48) * 3.5).toFixed(2))
          const nextPrice = Math.max(50, Number((st.pricePi + delta).toFixed(2)))
          const nextChange = Number((st.changePct + (delta / st.pricePi) * 100).toFixed(2))
          return { ...st, pricePi: nextPrice, changePct: nextChange, sparkline: [...st.sparkline.slice(1), nextPrice] }
        }),
      },
    }
    this.persist()
  }

  buyStock(symbol: string, amountPi: number) {
    this.ensureLoaded()
    const stock = this.state.v3.stocks.find((s) => s.symbol === symbol)
    if (!stock) throw new Error("Stock not found.")
    const feePi = 0.2
    this.adjustPiBalance(-(amountPi + feePi))
    const sharesBought = Number((amountPi / stock.pricePi).toFixed(4))
    const existing = this.state.v3.stockHoldings.find((h) => h.symbol === symbol)
    const nextHoldings = existing
      ? this.state.v3.stockHoldings.map((h) =>
          h.symbol === symbol ? { ...h, shares: Number((h.shares + sharesBought).toFixed(4)) } : h,
        )
      : [...this.state.v3.stockHoldings, { symbol, shares: sharesBought, avgBuyPi: stock.pricePi }]
    this.state = { ...this.state, v3: { ...this.state.v3, stockHoldings: nextHoldings } }
    this.addXp(10)
    this.persist()
  }

  sellStock(symbol: string, shares: number) {
    this.ensureLoaded()
    const stock = this.state.v3.stocks.find((s) => s.symbol === symbol)
    const holding = this.state.v3.stockHoldings.find((h) => h.symbol === symbol)
    if (!stock || !holding || holding.shares < shares) throw new Error("Insufficient shares.")
    const proceedPi = Number((shares * stock.pricePi - 0.2).toFixed(2))
    this.adjustPiBalance(Math.max(0, proceedPi))
    const rem = Number((holding.shares - shares).toFixed(4))
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        stockHoldings:
          rem <= 0.0001
            ? this.state.v3.stockHoldings.filter((h) => h.symbol !== symbol)
            : this.state.v3.stockHoldings.map((h) => (h.symbol === symbol ? { ...h, shares: rem } : h)),
      },
    }
    this.persist()
  }

  buyRealEstate(propertyId: string, mode: "full" | "fractional", tokens = 1) {
    this.ensureLoaded()
    const prop = this.state.v3.realEstateProperties.find((p) => p.id === propertyId)
    if (!prop) throw new Error("Property not found.")
    const cost = mode === "full" ? prop.fullPricePi : prop.fractionalTokenPi * tokens
    this.adjustPiBalance(-cost)
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        realEstateProperties: this.state.v3.realEstateProperties.map((p) =>
          p.id === propertyId
            ? {
                ...p,
                ownedFull: mode === "full" ? true : p.ownedFull,
                fractionalTokensOwned: mode === "fractional" ? p.fractionalTokensOwned + tokens : p.fractionalTokensOwned,
              }
            : p,
        ),
      },
    }
    this.addXp(20)
    this.persist()
  }

  buyGoldGrams(grams: number) {
    this.ensureLoaded()
    const piCost = Number((grams * this.state.v3.goldVault.pricePerGramPi).toFixed(2))
    this.adjustPiBalance(-piCost)
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        goldVault: {
          ...this.state.v3.goldVault,
          gramsOwned: Number((this.state.v3.goldVault.gramsOwned + grams).toFixed(2)),
          history: [
            { id: `gh_${Date.now().toString(36)}`, action: "Bought", grams, piValue: piCost, createdAt: new Date().toISOString() },
            ...this.state.v3.goldVault.history,
          ],
        },
      },
    }
    this.addXp(12)
    this.persist()
  }

  sellGoldGrams(grams: number) {
    this.ensureLoaded()
    if (this.state.v3.goldVault.gramsOwned < grams) throw new Error("Insufficient gold grams in vault.")
    const piCredit = Number((grams * this.state.v3.goldVault.pricePerGramPi).toFixed(2))
    this.adjustPiBalance(piCredit)
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        goldVault: {
          ...this.state.v3.goldVault,
          gramsOwned: Number((this.state.v3.goldVault.gramsOwned - grams).toFixed(2)),
          history: [
            { id: `gh_${Date.now().toString(36)}`, action: "Sold", grams, piValue: piCredit, createdAt: new Date().toISOString() },
            ...this.state.v3.goldVault.history,
          ],
        },
      },
    }
    this.persist()
  }

  requestGoldDelivery(grams: number, address: string) {
    this.ensureLoaded()
    if (this.state.v3.goldVault.gramsOwned < grams) throw new Error("Insufficient gold grams in vault.")
    this.adjustPiBalance(-5)
    const del = {
      id: `gdel_${Date.now().toString(36)}`,
      grams,
      address: address.trim(),
      status: "Scheduled (7-day insured courier)",
      createdAt: new Date().toISOString(),
    }
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        goldVault: {
          ...this.state.v3.goldVault,
          gramsOwned: Number((this.state.v3.goldVault.gramsOwned - grams).toFixed(2)),
          deliveries: [del, ...this.state.v3.goldVault.deliveries],
          history: [
            { id: `gh_${Date.now().toString(36)}`, action: "Delivery", grams, piValue: 5, createdAt: new Date().toISOString() },
            ...this.state.v3.goldVault.history,
          ],
        },
      },
    }
    this.persist()
    return del
  }

  donateCharityBank(campaignId: string, amountPi: number) {
    this.ensureLoaded()
    this.adjustPiBalance(-amountPi)
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        charityBankCampaigns: this.state.v3.charityBankCampaigns.map((c) =>
          c.id === campaignId
            ? { ...c, raisedPi: Number((c.raisedPi + amountPi).toFixed(2)), helpedCount: c.helpedCount + Math.max(1, Math.round(amountPi * 2)) }
            : c,
        ),
      },
    }
    this.addXp(15)
    this.persist()
  }

  donateCharity2(targetId: string, amountPi = 1) {
    this.ensureLoaded()
    this.adjustPiBalance(-amountPi)
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        charity2Pool: {
          totalRaisedPi: Number((this.state.v3.charity2Pool.totalRaisedPi + amountPi).toFixed(2)),
          targets: this.state.v3.charity2Pool.targets.map((t) =>
            t.id === targetId ? { ...t, raisedPi: Number((t.raisedPi + amountPi).toFixed(2)) } : t,
          ),
        },
      },
    }
    this.addXp(10)
    this.persist()
  }

  setMetaverseState(patch: Partial<V3ToV10State["metaverse"]>) {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      v3: { ...this.state.v3, metaverse: { ...this.state.v3.metaverse, ...patch } },
    }
    this.persist()
  }

  activateTradingBot(botId: string, amountPi: number) {
    this.ensureLoaded()
    if (amountPi < 50) throw new Error("Minimum 50 Pi required to activate AI Trading Bot.")
    this.adjustPiBalance(-amountPi)
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        aiTradingBots: this.state.v3.aiTradingBots.map((b) =>
          b.id === botId ? { ...b, active: true, allocatedPi: b.allocatedPi + amountPi } : b,
        ),
      },
    }
    this.addXp(15)
    this.persist()
  }

  stopAndWithdrawBot(botId: string) {
    this.ensureLoaded()
    const bot = this.state.v3.aiTradingBots.find((b) => b.id === botId)
    if (!bot || !bot.active) return 0
    const payout = Number((bot.allocatedPi + bot.earnedProfitPi).toFixed(4))
    this.adjustPiBalance(payout)
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        aiTradingBots: this.state.v3.aiTradingBots.map((b) =>
          b.id === botId ? { ...b, active: false, allocatedPi: 0, earnedProfitPi: 0 } : b,
        ),
      },
    }
    this.persist()
    return payout
  }

  tickTradingBots() {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        aiTradingBots: this.state.v3.aiTradingBots.map((b) =>
          b.active ? { ...b, earnedProfitPi: Number((b.earnedProfitPi + (b.allocatedPi * b.monthlyYieldPct) / 10000).toFixed(4)) } : b,
        ),
      },
    }
    this.persist()
  }

  toggleCopyTrader(traderId: string, amountPi = 50) {
    this.ensureLoaded()
    const target = this.state.v3.copyTraders.find((t) => t.id === traderId)
    if (!target) return
    if (target.copying) {
      this.adjustPiBalance(target.allocatedPi + target.pnlPi)
    } else {
      this.adjustPiBalance(-amountPi)
    }
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        copyTraders: this.state.v3.copyTraders.map((t) =>
          t.id === traderId
            ? {
                ...t,
                copying: !t.copying,
                allocatedPi: t.copying ? 0 : amountPi,
                pnlPi: t.copying ? 0 : Number((amountPi * 0.04).toFixed(2)),
              }
            : t,
        ),
      },
    }
    this.persist()
  }

  updateLoginHistoryStatus(entryId: string, status: "Verified" | "Blocked") {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        loginHistory: this.state.v3.loginHistory.map((e) => (e.id === entryId ? { ...e, status } : e)),
      },
    }
    this.persist()
  }

  buyIpoTeosCoins(piAmount: number) {
    this.ensureLoaded()
    this.adjustPiBalance(-piAmount)
    const coins = piAmount * this.state.v3.ipoState.teosPricePerPi
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        ipoState: {
          ...this.state.v3.ipoState,
          soldSupply: Math.min(this.state.v3.ipoState.totalSupply, this.state.v3.ipoState.soldSupply + coins),
          userTeosCoins: this.state.v3.ipoState.userTeosCoins + coins,
        },
      },
    }
    this.addXp(20)
    this.persist()
    return coins
  }

  stakeTeosCoins(coins: number) {
    this.ensureLoaded()
    if (this.state.v3.ipoState.userTeosCoins < coins) throw new Error("Insufficient TEOS Coins.")
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        ipoState: {
          ...this.state.v3.ipoState,
          userTeosCoins: this.state.v3.ipoState.userTeosCoins - coins,
          stakedTeosCoins: this.state.v3.ipoState.stakedTeosCoins + coins,
        },
      },
    }
    this.persist()
  }

  submitCentralBankInquiry(country: string, institutionName: string, contact: string) {
    this.ensureLoaded()
    const entry = {
      id: `cb_${Date.now().toString(36)}`,
      country,
      institutionName,
      contact,
      createdAt: new Date().toISOString(),
    }
    this.state = {
      ...this.state,
      v3: { ...this.state.v3, centralBankInquiries: [entry, ...this.state.v3.centralBankInquiries] },
    }
    this.persist()
    return entry
  }

  voteDaoProposal(proposalId: string, vote: "YES" | "NO") {
    this.ensureLoaded()
    if (this.state.v3.ipoState.userTeosCoins + this.state.v3.ipoState.stakedTeosCoins <= 0) {
      throw new Error("Hold at least 1 TEOS Coin to vote on DAO proposals.")
    }
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        daoProposals: this.state.v3.daoProposals.map((p) =>
          p.id === proposalId
            ? {
                ...p,
                yesVotes: vote === "YES" ? Math.min(99, p.yesVotes + 1) : p.yesVotes,
                noVotes: vote === "NO" ? Math.min(99, p.noVotes + 1) : p.noVotes,
                userVoted: vote,
              }
            : p,
        ),
      },
    }
    this.addXp(5)
    this.persist()
  }

  createDaoProposal(title: string, description: string) {
    this.ensureLoaded()
    if (this.state.v3.ipoState.userTeosCoins < 10) throw new Error("Creating a DAO proposal requires 10 TEOS Coins.")
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        ipoState: { ...this.state.v3.ipoState, userTeosCoins: this.state.v3.ipoState.userTeosCoins - 10 },
        daoProposals: [
          { id: `dao_${Date.now().toString(36)}`, title, description, yesVotes: 1, noVotes: 0, status: "Active" },
          ...this.state.v3.daoProposals,
        ],
      },
    }
    this.persist()
  }

  investLaunchpad(projectId: string, amountPi: number) {
    this.ensureLoaded()
    this.adjustPiBalance(-amountPi)
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        launchpadProjects: this.state.v3.launchpadProjects.map((p) =>
          p.id === projectId
            ? { ...p, raisedPi: p.raisedPi + amountPi, userInvestedPi: p.userInvestedPi + amountPi }
            : p,
        ),
      },
    }
    this.addXp(15)
    this.persist()
  }

  claimDailyReward(): number {
    this.ensureLoaded()
    const today = new Date().toISOString().slice(0, 10)
    if (this.state.v3.preferencesV10.lastDailyRewardDate === today) return 0
    this.adjustPiBalance(1)
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        preferencesV10: { ...this.state.v3.preferencesV10, lastDailyRewardDate: today },
      },
    }
    this.addXp(10)
    this.persist()
    return 1
  }

  claimWelcomeBackBonus(): number {
    this.ensureLoaded()
    if (this.state.v3.preferencesV10.welcomeBackClaimed) return 0
    this.adjustPiBalance(0.5)
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        preferencesV10: { ...this.state.v3.preferencesV10, welcomeBackClaimed: true },
      },
    }
    this.persist()
    return 0.5
  }

  updatePreferencesV10(patch: Partial<V3ToV10State["preferencesV10"]>) {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        preferencesV10: { ...this.state.v3.preferencesV10, ...patch },
      },
    }
    this.persist()
  }

  addForeignRwaAsset(asset: { title: string; location: string; category: string; annualYieldPct: number; imageUrl: string }) {
    this.ensureLoaded()
    const nextAsset: RwaAsset = {
      id: `rwa_${Date.now().toString(36)}`,
      slug: asset.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      title: asset.title,
      location: asset.location,
      category: asset.category,
      totalTokens: 1000,
      soldTokens: 120,
      userTokensOwned: 0,
      pricePerTokenPi: 1,
      annualYieldPct: asset.annualYieldPct || 10.5,
      imagePromptTag: "foreign-rwa",
      imageUrl: asset.imageUrl || "/images/metaverse-bank-lobby.jpg",
      fallbackUrl: "/images/metaverse-bank-lobby.jpg",
      alt: asset.title,
    }
    this.state = {
      ...this.state,
      rwaAssets: [nextAsset, ...this.state.rwaAssets],
    }
    this.persist()
    return nextAsset
  }

  airdropTeosCoins(coins: number) {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        ipoState: { ...this.state.v3.ipoState, userTeosCoins: this.state.v3.ipoState.userTeosCoins + coins },
      },
    }
    this.persist()
  }

  toggleMerchantApproval(merchantId: string) {
    this.ensureLoaded()
    this.state = {
      ...this.state,
      v3: {
        ...this.state.v3,
        preferencesV10: {
          ...this.state.v3.preferencesV10,
          founderMerchants: this.state.v3.preferencesV10.founderMerchants.map((m) =>
            m.id === merchantId ? { ...m, approved: !m.approved } : m,
          ),
        },
      },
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
