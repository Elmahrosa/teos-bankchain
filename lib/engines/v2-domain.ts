export type RemitCountryCode = "ID" | "EG" | "NG" | "PH" | "VN" | "AE" | "US"
export type RemitLocalCurrency = "IDR" | "EGP" | "NGN" | "PHP" | "VND" | "AED" | "USD"

export interface SmartVaultItem {
  id: string
  label: string
  amountPi: number
  durationDays: 30 | 90 | 180 | 365
  apyPct: number
  lockedAt: string
  unlockAt: string
  status: "active" | "unlocked" | "early_unlocked"
  earnedPi?: number
}

export interface VaultLeaderboardEntry {
  rank: number
  piUsername: string
  maskedWallet: string
  lockedPi: number
  tier: string
}

export interface AutoSaveGoal {
  title: string
  targetPi: number
  currentSavedPi: number
  splitPct: {
    spending: number
    saving: number
    charity: number
  }
}

export interface GlobalRemittanceRecord {
  id: string
  txId: string
  country: "Indonesia" | "Egypt" | "Nigeria" | "Philippines" | "Vietnam" | "UAE" | "USA"
  localCurrency: RemitLocalCurrency
  receiver: string
  amountPi: number
  localAmount: number
  fxRate: number
  feeUsd: number
  durationMs: number
  status: "completed" | "pending" | "failed"
  createdAt: string
}

export type CardV2Tier = "gold" | "travel" | "student"

export interface VirtualCardV2 {
  id: string
  name: string
  tier: CardV2Tier
  subtitle: string
  maskedNumber: string
  fullNumber: string
  expiry: string
  cvv: string
  balancePi: number
  dailyLimitPi: number
  monthlyLimitPi?: number
  status: "active" | "frozen"
  blockInternational: boolean
  blockOnline: boolean
  fxFeePct: number
  parentControlEnabled?: boolean
}

export interface CardV2Transaction {
  id: string
  cardTier: CardV2Tier
  merchant: string
  badgeCode: string
  category: string
  amountPi: number
  amountIdr: number
  location: string
  createdAt: string
}

export interface TrustedDeviceItem {
  id: string
  name: string
  location: string
  lastLogin: string
  current: boolean
}

export interface ShieldSecurityState {
  biometricLogin: boolean
  alertThresholdPi: 10 | 50 | 100
  inAppAlerts: boolean
  piPushAlerts: boolean
  emergencyFrozenUntil: string | null
  trustedDevices: TrustedDeviceItem[]
  fraudFeed: Array<{ id: string; message: string; timestamp: string; severity: "info" | "blocked" }>
}

export interface BusinessPaymentLink {
  id: string
  code: string
  title: string
  amountPi: number
  url: string
  paidCount: number
  createdAt: string
}

export interface BusinessInvoice {
  id: string
  invoiceNumber: string
  clientPiUsername: string
  description: string
  amountPi: number
  dueDate: string
  status: "Paid" | "Pending" | "Overdue"
  createdAt: string
}

export interface BusinessPayrollBatch {
  id: string
  employeeCount: number
  totalPi: number
  recipients: Array<{ piUsername: string; amountPi: number }>
  createdAt: string
}

export interface BusinessSuiteState {
  storeName: string
  merchantPiUsername: string
  storeWalletAddress: string
  createdAt: string
  todaySalesPi: number
  monthSalesPi: number
  topProduct: string
  customerCount: number
  paymentLinks: BusinessPaymentLink[]
  invoices: BusinessInvoice[]
  payrollBatches: BusinessPayrollBatch[]
}

export interface SplitBillItem {
  id: string
  title: string
  totalPi: number
  splitMode: "equal" | "custom"
  participants: Array<{ piUsername: string; sharePi: number; paid: boolean }>
  createdAt: string
}

export interface ArisanGroup {
  id: string
  name: string
  memberCount: number
  monthlyContributionPi: number
  currentRound: number
  nextWinner: string
  nextDrawAt: string
  members: string[]
  userJoined: boolean
}

export interface PiGiftItem {
  id: string
  recipient: string
  amountPi: number
  theme: "Birthday" | "Eid" | "Christmas" | "Wedding"
  message: string
  createdAt: string
}

export interface SocialBankingState {
  splitBills: SplitBillItem[]
  arisanGroups: ArisanGroup[]
  piGifts: PiGiftItem[]
}

export interface PlatformAnnouncement {
  id: string
  message: string
  author: string
  createdAt: string
}

export interface PlatformControlsState {
  paymentsPaused: boolean
  maintenanceMode: boolean
  pauseReason: string
  announcements: PlatformAnnouncement[]
}

export const VAULT_APY_BY_DAYS: Record<30 | 90 | 180 | 365, number> = {
  30: 4,
  90: 8,
  180: 12,
  365: 18,
}

export const REMITTANCE_CORRIDORS: Array<{
  country: GlobalRemittanceRecord["country"]
  currency: RemitLocalCurrency
  defaultRate: number
  pairKey: string
  flagLabel: string
}> = [
  { country: "Indonesia", currency: "IDR", defaultRate: 314159, pairKey: "PI/IDR", flagLabel: "ID" },
  { country: "Egypt", currency: "EGP", defaultRate: 1545, pairKey: "PI/EGP", flagLabel: "EG" },
  { country: "UAE", currency: "AED", defaultRate: 75.28, pairKey: "PI/AED", flagLabel: "AE" },
  { country: "USA", currency: "USD", defaultRate: 20.5, pairKey: "PI/USD", flagLabel: "US" },
  { country: "Nigeria", currency: "NGN", defaultRate: 78500, pairKey: "PI/NGN", flagLabel: "NG" },
  { country: "Philippines", currency: "PHP", defaultRate: 2890, pairKey: "PI/PHP", flagLabel: "PH" },
  { country: "Vietnam", currency: "VND", defaultRate: 1265000, pairKey: "PI/VND", flagLabel: "VN" },
]

export function computeSecurityScore(params: {
  twoFactorEnabled: boolean
  biometricLogin: boolean
  hasActiveVault: boolean
  alertsEnabled: boolean
  deviceCount: number
}): number {
  let score = 35
  if (params.twoFactorEnabled) score += 20
  if (params.biometricLogin) score += 20
  if (params.hasActiveVault) score += 15
  if (params.alertsEnabled) score += 10
  if (params.deviceCount > 4) score -= 5
  return Math.max(0, Math.min(100, score))
}

export function createV2InitialState() {
  const now = Date.now()
  return {
    smartVaults: [
      {
        id: "vault_001",
        label: "Pioneer Mainnet Staking Vault",
        amountPi: 250,
        durationDays: 180 as const,
        apyPct: 12,
        lockedAt: new Date(now - 14 * 86400000).toISOString(),
        unlockAt: new Date(now + 166 * 86400000).toISOString(),
        status: "active" as const,
      },
      {
        id: "vault_002",
        label: "Hajj & Family Treasury Lock",
        amountPi: 100,
        durationDays: 365 as const,
        apyPct: 18,
        lockedAt: new Date(now - 30 * 86400000).toISOString(),
        unlockAt: new Date(now + 335 * 86400000).toISOString(),
        status: "active" as const,
      },
    ] as SmartVaultItem[],

    vaultLeaderboard: [
      { rank: 1, piUsername: "@founder_pi", maskedWallet: "GDIW...YD6F", lockedPi: 42500, tier: "Diamond Sovereign" },
      { rank: 2, piUsername: "@jakarta_whale", maskedWallet: "GB8X...K92M", lockedPi: 18400, tier: "Platinum Vault" },
      { rank: 3, piUsername: "@cairo_pioneer", maskedWallet: "GA7P...Q14L", lockedPi: 12950, tier: "Platinum Vault" },
      { rank: 4, piUsername: "@riyadh_treasury", maskedWallet: "GD3N...V88T", lockedPi: 9640, tier: "Gold Pioneer" },
      { rank: 5, piUsername: "@lagos_builder", maskedWallet: "GC9W...M41Z", lockedPi: 7320, tier: "Gold Pioneer" },
      { rank: 6, piUsername: "@manila_merchant", maskedWallet: "GA2K...P55R", lockedPi: 5890, tier: "Gold Pioneer" },
      { rank: 7, piUsername: "@bandung_farm", maskedWallet: "GB6Y...H19X", lockedPi: 4410, tier: "Silver Vault" },
      { rank: 8, piUsername: "@alexandria_dev", maskedWallet: "GD1C...R04N", lockedPi: 3750, tier: "Silver Vault" },
      { rank: 9, piUsername: "@hanoi_node", maskedWallet: "GC4M...T72W", lockedPi: 2980, tier: "Silver Vault" },
      { rank: 10, piUsername: "@surabaya_store", maskedWallet: "GA8L...J63B", lockedPi: 2150, tier: "Pioneer Staker" },
    ] as VaultLeaderboardEntry[],

    autoSaveGoal: {
      title: "Save 100 Pi for Hajj / Umrah / School",
      targetPi: 100,
      currentSavedPi: 42.5,
      splitPct: {
        spending: 70,
        saving: 20,
        charity: 10,
      },
    } as AutoSaveGoal,

    remittancesV2: [
      {
        id: "rem_v2_01",
        txId: "TEOS-RM-994120",
        country: "Egypt" as const,
        localCurrency: "EGP" as const,
        receiver: "@cairo_pioneer",
        amountPi: 25,
        localAmount: 38625,
        fxRate: 1545,
        feeUsd: 0.01,
        durationMs: 1820,
        status: "completed" as const,
        createdAt: new Date(now - 3600000 * 4).toISOString(),
      },
      {
        id: "rem_v2_02",
        txId: "TEOS-RM-881034",
        country: "Nigeria" as const,
        localCurrency: "NGN" as const,
        receiver: "+234 803 555 0192",
        amountPi: 15,
        localAmount: 1177500,
        fxRate: 78500,
        feeUsd: 0.01,
        durationMs: 2110,
        status: "completed" as const,
        createdAt: new Date(now - 86400000).toISOString(),
      },
      {
        id: "rem_v2_03",
        txId: "TEOS-RM-772108",
        country: "Philippines" as const,
        localCurrency: "PHP" as const,
        receiver: "@manila_merchant",
        amountPi: 12,
        localAmount: 34680,
        fxRate: 2890,
        feeUsd: 0.01,
        durationMs: 1940,
        status: "completed" as const,
        createdAt: new Date(now - 86400000 * 2).toISOString(),
      },
      {
        id: "rem_v2_04",
        txId: "TEOS-RM-661942",
        country: "Vietnam" as const,
        localCurrency: "VND" as const,
        receiver: "@hanoi_node",
        amountPi: 8,
        localAmount: 10120000,
        fxRate: 1265000,
        feeUsd: 0.01,
        durationMs: 2290,
        status: "pending" as const,
        createdAt: new Date(now - 86400000 * 3).toISOString(),
      },
    ] as GlobalRemittanceRecord[],

    virtualCardsV2: [
      {
        id: "card_v2_gold",
        name: "TEOS Gold Card",
        tier: "gold" as const,
        subtitle: "Priority Shopping & RWA Cashback",
        maskedNumber: "4532 •••• •••• 8247",
        fullNumber: "4532 7190 4412 8247",
        expiry: "09/29",
        cvv: "418",
        balancePi: 420.5,
        dailyLimitPi: 150,
        status: "active" as const,
        blockInternational: false,
        blockOnline: false,
        fxFeePct: 0.5,
      },
      {
        id: "card_v2_travel",
        name: "TEOS Travel Card",
        tier: "travel" as const,
        subtitle: "0% Global FX Fee · Airport Lounges",
        maskedNumber: "4532 •••• •••• 3901",
        fullNumber: "4532 8821 0944 3901",
        expiry: "11/28",
        cvv: "732",
        balancePi: 215.0,
        dailyLimitPi: 250,
        status: "active" as const,
        blockInternational: false,
        blockOnline: false,
        fxFeePct: 0,
      },
      {
        id: "card_v2_student",
        name: "TEOS Student Card",
        tier: "student" as const,
        subtitle: "50 Pi/month Cap · Parent Controls Active",
        maskedNumber: "4532 •••• •••• 6108",
        fullNumber: "4532 3304 9120 6108",
        expiry: "06/28",
        cvv: "295",
        balancePi: 45.0,
        dailyLimitPi: 15,
        monthlyLimitPi: 50,
        status: "active" as const,
        blockInternational: true,
        blockOnline: false,
        fxFeePct: 0.2,
        parentControlEnabled: true,
      },
    ] as VirtualCardV2[],

    cardTransactionsV2: [
      {
        id: "ct_01",
        cardTier: "gold" as const,
        merchant: "Cairo Nile Supermarket",
        badgeCode: "CN",
        category: "Groceries",
        amountPi: 4.2,
        amountIdr: 1319468,
        location: "Maadi, Cairo, EG",
        createdAt: new Date(now - 3600000 * 3).toISOString(),
      },
      {
        id: "ct_02",
        cardTier: "travel" as const,
        merchant: "Garuda Indonesia Booking",
        badgeCode: "GA",
        category: "Travel & Flights",
        amountPi: 18.5,
        amountIdr: 5811941,
        location: "Soekarno-Hatta Airport, ID",
        createdAt: new Date(now - 86400000).toISOString(),
      },
      {
        id: "ct_03",
        cardTier: "student" as const,
        merchant: "Pi University Bookstore",
        badgeCode: "PU",
        category: "Education",
        amountPi: 2.8,
        amountIdr: 879645,
        location: "Cairo University District, EG",
        createdAt: new Date(now - 86400000 * 2).toISOString(),
      },
      {
        id: "ct_04",
        cardTier: "gold" as const,
        merchant: "Riyadh Oasis Coffee",
        badgeCode: "RO",
        category: "Food & Dining",
        amountPi: 1.4,
        amountIdr: 439822,
        location: "Olaya District, Riyadh, SA",
        createdAt: new Date(now - 86400000 * 4).toISOString(),
      },
    ] as CardV2Transaction[],

    shieldSecurity: {
      biometricLogin: true,
      alertThresholdPi: 50 as const,
      inAppAlerts: true,
      piPushAlerts: true,
      emergencyFrozenUntil: null,
      trustedDevices: [
        {
          id: "dev_01",
          name: "Pi Browser · iPhone 16 Pro",
          location: "Cairo, Egypt",
          lastLogin: "Active Demo Session",
          current: true,
        },
        {
          id: "dev_02",
          name: "TEOS Web Console · MacBook Air",
          location: "Dubai, UAE",
          lastLogin: "2 hours ago",
          current: false,
        },
        {
          id: "dev_03",
          name: "Pi Browser · Samsung S25 Ultra",
          location: "Riyadh, Saudi Arabia",
          lastLogin: "3 days ago",
          current: false,
        },
      ],
      fraudFeed: [
        {
          id: "ff_01",
          message: "Blocked 12 suspicious logins today across proxy ASN nodes",
          timestamp: "2 mins ago",
          severity: "blocked" as const,
        },
        {
          id: "ff_02",
          message: "AI scanned 1,428 transactions, 0 fraud anomalies slipped",
          timestamp: "11 mins ago",
          severity: "info" as const,
        },
        {
          id: "ff_03",
          message: "ML-KEM-768 session key rotated cleanly for Pi Browser session",
          timestamp: "42 mins ago",
          severity: "info" as const,
        },
      ],
    } as ShieldSecurityState,

    businessSuite: {
      storeName: "TEOS Global Pi Mart",
      merchantPiUsername: "@myshop",
      storeWalletAddress: "GDIW2DXDR3DU4CYTRHDS3WYDGHMUQZG7E5FJWWW6XSADOC5VHMYRYD6F",
      createdAt: new Date(now - 20 * 86400000).toISOString(),
      todaySalesPi: 245.0,
      monthSalesPi: 3420.75,
      topProduct: "Coffee Beans 1kg Reserve",
      customerCount: 89,
      paymentLinks: [
        {
          id: "plink_01",
          code: "teos88x1",
          title: "TEOS Merchant Checkout",
          amountPi: 5,
          url: "https://teos.bank/pay/@myshop",
          paidCount: 128,
          createdAt: new Date(now - 86400000 * 5).toISOString(),
        },
      ],
      invoices: [
        {
          id: "inv_01",
          invoiceNumber: "INV-2026-104",
          clientPiUsername: "@cairo_importer",
          description: "Export Batch #14 Agricultural Supply",
          amountPi: 85,
          dueDate: "2026-12-10",
          status: "Paid" as const,
          createdAt: new Date(now - 86400000 * 4).toISOString(),
        },
        {
          id: "inv_02",
          invoiceNumber: "INV-2026-105",
          clientPiUsername: "@riyadh_retailer",
          description: "Wholesale Coffee & Tea Shipment",
          amountPi: 120,
          dueDate: "2026-12-18",
          status: "Pending" as const,
          createdAt: new Date(now - 86400000).toISOString(),
        },
      ],
      payrollBatches: [
        {
          id: "pay_01",
          employeeCount: 4,
          totalPi: 160,
          recipients: [
            { piUsername: "@sari_ops", amountPi: 40 },
            { piUsername: "@hassan_courier", amountPi: 40 },
            { piUsername: "@dewi_finance", amountPi: 40 },
            { piUsername: "@omar_tech", amountPi: 40 },
          ],
          createdAt: new Date(now - 86400000 * 7).toISOString(),
        },
      ],
    } as BusinessSuiteState,

    socialBanking: {
      splitBills: [
        {
          id: "sb_01",
          title: "Iftar & Pioneer Meetup Dinner",
          totalPi: 20,
          splitMode: "equal" as const,
          participants: [
            { piUsername: "@teos_pioneer", sharePi: 5, paid: true },
            { piUsername: "@cairo_pioneer", sharePi: 5, paid: true },
            { piUsername: "@nadia_pi", sharePi: 5, paid: false },
            { piUsername: "@ahmad_pi", sharePi: 5, paid: false },
          ],
          createdAt: new Date(now - 3600000 * 6).toISOString(),
        },
      ],
      arisanGroups: [
        {
          id: "arisan_01",
          name: "Global Pioneers Arisan Pi #01",
          memberCount: 10,
          monthlyContributionPi: 10,
          currentRound: 4,
          nextWinner: "@ahmad_pi",
          nextDrawAt: new Date(now + 6 * 86400000 + 4 * 3600000).toISOString(),
          members: [
            "@teos_pioneer",
            "@ahmad_pi",
            "@cairo_pioneer",
            "@nadia_pi",
            "@jakarta_whale",
            "@manila_merchant",
            "@lagos_builder",
            "@riyadh_merchant",
            "@hanoi_node",
            "@alexandria_dev",
          ],
          userJoined: true,
        },
      ],
      piGifts: [
        {
          id: "gift_01",
          recipient: "@nadia_pi",
          amountPi: 5,
          theme: "Eid" as const,
          message: "Eid Mubarak! Wishing prosperity across Egypt & Pi Mainnet.",
          createdAt: new Date(now - 86400000 * 3).toISOString(),
        },
      ],
    } as SocialBankingState,

    platformControls: {
      paymentsPaused: false,
      maintenanceMode: false,
      pauseReason: "",
      announcements: [
        {
          id: "ann_01",
          message: "TEOS Super Advanced V2 Live: Smart Vault up to 18% APY + <2.4s Global Remittance!",
          author: "@founder_pi",
          createdAt: new Date(now - 3600000 * 2).toISOString(),
        },
      ],
    } as PlatformControlsState,
  }
}
