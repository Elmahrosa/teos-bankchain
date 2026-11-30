// TEOS BankChain V3-V10 Domain Models & Initial State Seeders

export interface ForeignRwaAssetSeed {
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
  imageUrl: string
  fallbackUrl: string
  alt: string
}

export const FOREIGN_RWA_ASSETS: ForeignRwaAssetSeed[] = [
  {
    id: "rwa_vineyard_01",
    slug: "napa-valley-vineyard",
    title: "Napa Valley Premium Vineyard Estate",
    location: "Napa Valley, California, USA",
    category: "Agriculture",
    totalTokens: 1000,
    soldTokens: 642,
    userTokensOwned: 5,
    pricePerTokenPi: 1,
    annualYieldPct: 11.4,
    imagePromptTag: "vineyard",
    imageUrl: "https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?auto=format&fit=crop&w=800&q=80",
    fallbackUrl: "https://picsum.photos/seed/rwa-vineyard/800/400",
    alt: "Napa Valley Premium Vineyard Estate",
  },
  {
    id: "rwa_gold_02",
    slug: "egypt-gold-reserve",
    title: "Upper Egypt Certified Gold Bullion Vault",
    location: "Aswan & Cairo Vault, Egypt",
    category: "Commodities",
    totalTokens: 1000,
    soldTokens: 815,
    userTokensOwned: 2,
    pricePerTokenPi: 1,
    annualYieldPct: 7.8,
    imagePromptTag: "gold-vault",
    imageUrl: "https://images.unsplash.com/photo-1518546305927-5a555bb7020d?auto=format&fit=crop&w=800&q=80",
    fallbackUrl: "https://picsum.photos/seed/rwa-gold/800/400",
    alt: "Upper Egypt Certified Gold Bullion Vault",
  },
  {
    id: "rwa_solar_03",
    slug: "nile-solar-microgrid",
    title: "Nile Delta Solar Clean Microgrid",
    location: "Tanta, Egypt",
    category: "Renewable Energy",
    totalTokens: 1000,
    soldTokens: 520,
    userTokensOwned: 3,
    pricePerTokenPi: 1,
    annualYieldPct: 13.2,
    imagePromptTag: "solar-grid",
    imageUrl: "https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=800&q=80",
    fallbackUrl: "https://picsum.photos/seed/rwa-solar/800/400",
    alt: "Nile Delta Solar Clean Microgrid",
  },
  {
    id: "rwa_dubai_04",
    slug: "dubai-marina-fund",
    title: "Dubai Marina Luxury Real Estate Fund",
    location: "Dubai Marina, Dubai, UAE",
    category: "Real Estate",
    totalTokens: 1000,
    soldTokens: 388,
    userTokensOwned: 0,
    pricePerTokenPi: 1,
    annualYieldPct: 9.6,
    imagePromptTag: "dubai-marina",
    imageUrl: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=800&q=80",
    fallbackUrl: "https://picsum.photos/seed/rwa-dubai/800/400",
    alt: "Dubai Marina Luxury Real Estate Fund",
  },
]

export interface ExchangeSwapRecord {
  id: string
  fromSymbol: string
  toSymbol: string
  fromAmount: number
  toAmount: number
  rate: number
  feePi: number
  status: "Completed"
  createdAt: string
}

export interface ShopProduct {
  id: string
  name: string
  pricePi: number
  rating: number
  category: string
  imageUrl: string
  fallbackUrl: string
  merchant: string
  stock: number
}

export interface ShopOrder {
  id: string
  trackingNumber: string
  items: Array<{ productId: string; name: string; qty: number; pricePi: number }>
  totalPi: number
  status: "Processing" | "Shipped" | "Delivered"
  createdAt: string
}

export interface TravelBooking {
  id: string
  type: "flight" | "hotel"
  title: string
  routeOrCity: string
  date: string
  totalPi: number
  withInsurance: boolean
  bookingRef: string
  createdAt: string
}

export interface StakingPosition {
  id: string
  poolId: "flexible" | "lock90" | "lock365"
  poolName: string
  apyPct: number
  amountPi: number
  estimatedAnnualPi: number
  startedAt: string
  unlockAt: string
  status: "active" | "unstaked"
}

export interface FamilyKidProfile {
  id: string
  name: string
  piUsername: string
  balancePi: number
  dailyLimitPi: number
  spentTodayPi: number
  blockShopSpending: boolean
  transactions: Array<{ id: string; label: string; amountPi: number; createdAt: string }>
  pendingRequests: Array<{ id: string; item: string; amountPi: number; status: "pending" | "approved" | "declined" }>
  missions: Array<{ id: string; title: string; rewardPi: number; completed: boolean }>
}

export interface SavingsGoalV5 {
  id: string
  title: string
  targetPi: number
  savedPi: number
  category: string
}

export interface ActiveLoanV5 {
  id: string
  tierName: string
  amountPi: number
  feePct: number
  termDays: number
  totalDuePi: number
  paidPi: number
  status: "Active" | "Repaid"
  createdAt: string
}

export interface SavedBillItem {
  id: string
  category: "Electricity" | "Water" | "Internet" | "Phone Pulsa" | "Netflix" | "Spotify"
  provider: string
  accountNumber: string
  defaultPi: number
}

export interface BillReceipt {
  id: string
  provider: string
  category: string
  accountNumber: string
  amountPi: number
  feePi: number
  receiptCode: string
  createdAt: string
}

export interface InsurancePolicy {
  id: string
  productName: string
  premiumPi: number
  coverageSummary: string
  expiryDate: string
  status: "Active" | "Claim Under Review"
}

export interface InsuranceClaim {
  id: string
  policyId: string
  policyName: string
  description: string
  photoName: string
  status: "Pending Review" | "Approved" | "Rejected"
  createdAt: string
}

export interface MultiCryptoWalletItem {
  symbol: string
  name: string
  balance: number
  priceInPi: number
  network: string
  address: string
}

export interface CommunityPost {
  id: string
  author: string
  handle: string
  avatarSeed: string
  content: string
  hashtags: string[]
  likes: number
  likedByMe: boolean
  comments: Array<{ id: string; author: string; text: string; createdAt: string }>
  createdAt: string
}

export interface TeosEventItem {
  id: string
  title: string
  location: string
  dateLabel: string
  pricePi: number
  description: string
  registered: boolean
  ticketQrCode?: string
}

export interface SupportInboxMessage {
  id: string
  sender: string
  subject: string
  message: string
  status: "Open" | "Resolved"
  createdAt: string
}

export interface TeosNftItem {
  id: string
  name: string
  rarity: "Legendary" | "Epic" | "Mythic" | "Rare"
  pricePi: number
  imageUrl: string
  fallbackUrl: string
  owned: boolean
  listedForSale: boolean
}

export interface StockAsset {
  symbol: string
  name: string
  pricePi: number
  changePct: number
  sparkline: number[]
}

export interface StockHolding {
  symbol: string
  shares: number
  avgBuyPi: number
}

export interface RealEstateProperty {
  id: string
  title: string
  cityCountry: string
  specs: string
  fullPricePi: number
  fractionalTokenPi: number
  imageUrl: string
  fallbackUrl: string
  installmentMonths: number
  ownedFull: boolean
  fractionalTokensOwned: number
}

export interface GoldVaultState {
  gramsOwned: number
  pricePerGramPi: number
  vaultLocation: string
  deliveries: Array<{ id: string; grams: number; address: string; status: string; createdAt: string }>
  history: Array<{ id: string; action: "Bought" | "Sold" | "Delivery"; grams: number; piValue: number; createdAt: string }>
}

export interface CharityBankCampaign {
  id: string
  title: string
  region: string
  raisedPi: number
  goalPi: number
  helpedCount: number
}

export interface AiTradingBot {
  id: string
  name: string
  risk: "Low Risk" | "Medium Risk" | "High Risk"
  monthlyYieldPct: number
  winRatePct: number
  minPi: number
  active: boolean
  allocatedPi: number
  earnedProfitPi: number
}

export interface CopyTraderItem {
  id: string
  handle: string
  roiPct: number
  winRatePct: number
  followers: number
  copying: boolean
  allocatedPi: number
  pnlPi: number
}

export interface LoginHistoryEntry {
  id: string
  device: string
  location: string
  ip: string
  timeLabel: string
  status: "Verified" | "Unconfirmed" | "Blocked"
}

export interface DaoProposal {
  id: string
  title: string
  description: string
  yesVotes: number
  noVotes: number
  status: "Active" | "Passed"
  userVoted?: "YES" | "NO"
}

export interface LaunchpadProject {
  id: string
  name: string
  category: string
  targetPi: number
  raisedPi: number
  userInvestedPi: number
  summary: string
}

export interface V3ToV10State {
  exchangeSwaps: ExchangeSwapRecord[]
  shopProducts: ShopProduct[]
  shopCart: Array<{ productId: string; qty: number }>
  shopOrders: ShopOrder[]
  travelBookings: TravelBooking[]
  stakingPositions: StakingPosition[]
  completedAcademySlugs: string[]
  familyKids: FamilyKidProfile[]
  savingsGoals: SavingsGoalV5[]
  activeLoans: ActiveLoanV5[]
  referralStats: {
    invitedCount: number
    earnedPi: number
    rankLabel: string
    code: string
  }
  savedBills: SavedBillItem[]
  billReceipts: BillReceipt[]
  insurancePolicies: InsurancePolicy[]
  insuranceClaims: InsuranceClaim[]
  multiCoins: MultiCryptoWalletItem[]
  communityPosts: CommunityPost[]
  followedHandles: string[]
  teosEvents: TeosEventItem[]
  supportMessages: SupportInboxMessage[]
  nfts: TeosNftItem[]
  gameState: {
    clickCount: number
    clickPiEarned: number
    tycoonUnits: number
    tycoonCollectedPi: number
    lastSpinAt: string | null
    lastSpinReward: string | null
  }
  proMembership: {
    isPro: boolean
    monthlyPricePi: number
    renewDate: string | null
  }
  stocks: StockAsset[]
  stockHoldings: StockHolding[]
  realEstateProperties: RealEstateProperty[]
  goldVault: GoldVaultState
  charityBankCampaigns: CharityBankCampaign[]
  charity2Pool: {
    totalRaisedPi: number
    targets: Array<{ id: string; title: string; raisedPi: number }>
  }
  piScore: {
    score: number
    tier: string
    history: Array<{ month: string; score: number }>
  }
  metaverse: {
    selectedAvatar: "Pioneer Male" | "Pioneer Female" | "Robot" | "Gold Lion"
    activeRoom: "Main Lobby" | "RWA Gallery" | "Gold Vault Room" | "VIP Lounge"
    liveVisitors: number
  }
  aiTradingBots: AiTradingBot[]
  copyTraders: CopyTraderItem[]
  loginHistory: LoginHistoryEntry[]
  ipoState: {
    teosPricePerPi: number
    totalSupply: number
    soldSupply: number
    userTeosCoins: number
    stakedTeosCoins: number
  }
  centralBankInquiries: Array<{
    id: string
    country: string
    institutionName: string
    contact: string
    createdAt: string
  }>
  daoProposals: DaoProposal[]
  launchpadProjects: LaunchpadProject[]
  preferencesV10: {
    language: "en" | "id" | "ar" | "fr"
    displayCurrency: "PI" | "USD" | "IDR"
    soundEnabled: boolean
    xp: number
    level: number
    onboardingCompleted: boolean
    lastDailyRewardDate: string | null
    welcomeBackClaimed: boolean
    piUsdRate: number
    exchangePaused: boolean
    globalKillSwitch: boolean
    aiBankerGreeting: string
    emergencyBroadcastBanner: string
    founderMerchants: Array<{ id: string; name: string; handle: string; todaySalesPi: number; approved: boolean }>
  }
}

export function createV3ToV10InitialState(): V3ToV10State {
  const now = Date.now()
  return {
    exchangeSwaps: [
      { id: "sw_1", fromSymbol: "PI", toSymbol: "USDT", fromAmount: 10, toAmount: 204.79, rate: 20.5, feePi: 0.01, status: "Completed", createdAt: new Date(now - 1800000).toISOString() },
      { id: "sw_2", fromSymbol: "PI", toSymbol: "USD", fromAmount: 25, toAmount: 511.98, rate: 20.5, feePi: 0.025, status: "Completed", createdAt: new Date(now - 7200000).toISOString() },
      { id: "sw_3", fromSymbol: "BTC", toSymbol: "PI", fromAmount: 0.02, toAmount: 90, rate: 4500, feePi: 0.09, status: "Completed", createdAt: new Date(now - 21600000).toISOString() },
      { id: "sw_4", fromSymbol: "PI", toSymbol: "EUR", fromAmount: 15, toAmount: 281.72, rate: 18.8, feePi: 0.015, status: "Completed", createdAt: new Date(now - 54000000).toISOString() },
      { id: "sw_5", fromSymbol: "PI", toSymbol: "ETH", fromAmount: 50, toAmount: 0.312, rate: 0.00625, feePi: 0.05, status: "Completed", createdAt: new Date(now - 96000000).toISOString() },
    ],
    shopProducts: [
      { id: "prod_iphone", name: "iPhone 16 Pro (256GB)", pricePi: 1200, rating: 4.9, category: "Electronics", imageUrl: "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=800&q=80", fallbackUrl: "https://picsum.photos/seed/iphone16/600/400", merchant: "@apple_pi_hub", stock: 14 },
      { id: "prod_macbook", name: "MacBook Air M3", pricePi: 1850, rating: 5.0, category: "Electronics", imageUrl: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80", fallbackUrl: "https://picsum.photos/seed/macbook/600/400", merchant: "@teos_tech", stock: 9 },
      { id: "prod_nike", name: "Nike Air Runners", pricePi: 85, rating: 4.8, category: "Fashion", imageUrl: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80", fallbackUrl: "https://picsum.photos/seed/nike/600/400", merchant: "@sport_pioneer", stock: 34 },
      { id: "prod_coffee", name: "Coffee Beans 1kg Reserve", pricePi: 5, rating: 4.9, category: "Food & Beverage", imageUrl: "https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=800&q=80", fallbackUrl: "https://picsum.photos/seed/coffee/600/400", merchant: "@myshop", stock: 120 },
      { id: "prod_tshirt", name: "TEOS Merch T-Shirt", pricePi: 12, rating: 4.7, category: "Merch", imageUrl: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80", fallbackUrl: "https://picsum.photos/seed/tshirt/600/400", merchant: "@teos_official", stock: 85 },
      { id: "prod_case", name: "Pi Shield Phone Case", pricePi: 3, rating: 4.8, category: "Accessories", imageUrl: "https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?auto=format&fit=crop&w=800&q=80", fallbackUrl: "https://picsum.photos/seed/phonecase/600/400", merchant: "@teos_official", stock: 210 },
    ],
    shopCart: [],
    shopOrders: [
      { id: "ORD-88412", trackingNumber: "TEOS-TRK-991042", items: [{ productId: "prod_coffee", name: "Coffee Beans 1kg Reserve", qty: 2, pricePi: 5 }], totalPi: 10, status: "Delivered", createdAt: new Date(now - 86400000 * 3).toISOString() },
    ],
    travelBookings: [
      { id: "trv_1", type: "flight", title: "Emirates EK924 (Direct)", routeOrCity: "Cairo (CAI) → Dubai (DXB)", date: "2026-12-15", totalPi: 35, withInsurance: true, bookingRef: "EMR-PI-7721", createdAt: new Date(now - 86400000 * 2).toISOString() },
    ],
    stakingPositions: [
      { id: "stk_1", poolId: "lock90", poolName: "90-Day Lock Vault", apyPct: 12, amountPi: 150, estimatedAnnualPi: 18, startedAt: new Date(now - 86400000 * 14).toISOString(), unlockAt: new Date(now + 86400000 * 76).toISOString(), status: "active" },
    ],
    completedAcademySlugs: ["pi-basics"],
    familyKids: [
      {
        id: "kid_1",
        name: "Yusuf Pioneer Jr.",
        piUsername: "@yusuf_jr",
        balancePi: 18.5,
        dailyLimitPi: 1,
        spentTodayPi: 0.4,
        blockShopSpending: false,
        transactions: [
          { id: "kt_1", label: "School Lunch Canteen", amountPi: 0.4, createdAt: new Date(now - 3600000 * 2).toISOString() },
          { id: "kt_2", label: "Completed Reading Mission", amountPi: 2.0, createdAt: new Date(now - 86400000).toISOString() },
        ],
        pendingRequests: [
          { id: "kreq_1", item: "Buy Pi Coloring & Math Book in Shop", amountPi: 2.5, status: "pending" },
        ],
        missions: [
          { id: "m1", title: "Save 5 Pi this week", rewardPi: 1, completed: false },
          { id: "m2", title: "Help parents with weekend chores", rewardPi: 2, completed: true },
          { id: "m3", title: "Finish Pi Basics quiz lesson", rewardPi: 2, completed: false },
        ],
      },
    ],
    savingsGoals: [
      { id: "goal_umrah", title: "Umrah Trip", targetPi: 2000, savedPi: 1300, category: "Travel" },
      { id: "goal_iphone", title: "New iPhone 16", targetPi: 1200, savedPi: 480, category: "Tech" },
      { id: "goal_house", title: "House Down Payment", targetPi: 10000, savedPi: 1200, category: "Property" },
    ],
    activeLoans: [
      { id: "loan_v5_1", tierName: "Micro Loan", amountPi: 30, feePct: 2, termDays: 30, totalDuePi: 30.6, paidPi: 10, status: "Active", createdAt: new Date(now - 86400000 * 5).toISOString() },
    ],
    referralStats: {
      invitedCount: 24,
      earnedPi: 48,
      rankLabel: "Top 5%",
      code: "@demo_user",
    },
    savedBills: [
      { id: "bill_pln", category: "Electricity", provider: "National Power Grid (PLN / Cairo)", accountNumber: "8841-2209-44", defaultPi: 4.5 },
      { id: "bill_tel", category: "Phone Pulsa", provider: "Global 5G Mobile Top-Up", accountNumber: "+20-100-441-8890", defaultPi: 2.0 },
      { id: "bill_nflx", category: "Netflix", provider: "Netflix Ultra 4K", accountNumber: "PI-STREAM-001", defaultPi: 5.0 },
    ],
    billReceipts: [
      { id: "rcpt_1", provider: "Netflix Ultra 4K", category: "Netflix", accountNumber: "PI-STREAM-001", amountPi: 5.0, feePi: 0.5, receiptCode: "TEOS-BILL-7712", createdAt: new Date(now - 86400000 * 4).toISOString() },
    ],
    insurancePolicies: [
      { id: "pol_1", productName: "Phone Insurance", premiumPi: 3, coverageSummary: "Covers cracked screen & theft protection up to 1,200 Pi", expiryDate: "2027-01-15", status: "Active" },
    ],
    insuranceClaims: [],
    multiCoins: [
      { symbol: "PI", name: "Pi Network", balance: 1250.8, priceInPi: 1, network: "Pi Mainnet", address: "GTEOS...PI88" },
      { symbol: "USDT", name: "Tether USD", balance: 420.0, priceInPi: 0.04878, network: "Stellar / TRC20", address: "TU91...USDT" },
      { symbol: "BTC", name: "Bitcoin", balance: 0.042, priceInPi: 4500, network: "Bitcoin L1", address: "bc1q...9x8k" },
      { symbol: "ETH", name: "Ethereum", balance: 0.85, priceInPi: 160, network: "Ethereum Mainnet", address: "0x71C...88B2" },
    ],
    communityPosts: [
      {
        id: "post_1",
        author: "Cairo Whale",
        handle: "@cairo_whale",
        avatarSeed: "CW",
        content: "Just picked up 10 more tokens of Upper Egypt Certified Gold Bullion Vault on TEOS RWA. 7.8% APY backed by physical vault bars!",
        hashtags: ["#PiToTheMoon", "#TEOSBank", "#RWAInvestor"],
        likes: 148,
        likedByMe: false,
        comments: [{ id: "c1", author: "@dubai_pioneer", text: "Solid yield! Splitting between Gold & Dubai Marina.", createdAt: "1h ago" }],
        createdAt: new Date(now - 3600000 * 2).toISOString(),
      },
      {
        id: "post_2",
        author: "Elena Vance",
        handle: "@elena_pi",
        avatarSeed: "EV",
        content: "Booked Cairo -> Dubai round trip directly inside TEOS Travel with 2 Pi Travel Insurance. Instant Pi settlement in 2 seconds!",
        hashtags: ["#TEOSBank", "#PiTravel"],
        likes: 92,
        likedByMe: true,
        comments: [],
        createdAt: new Date(now - 3600000 * 5).toISOString(),
      },
    ],
    followedHandles: ["@cairo_whale"],
    teosEvents: [
      { id: "evt_dubai", title: "Dubai Pi Global Summit 2026", location: "Museum of the Future, Dubai", dateLabel: "Dec 15, 2026", pricePi: 0, description: "Keynotes on Pi Mainnet banking, RWA liquidity, and MENA merchant rails.", registered: false },
      { id: "evt_rwa", title: "RWA Investing Masterclass", location: "Live Global Stream + Cairo Hub", dateLabel: "Dec 20, 2026", pricePi: 5, description: "Deep dive into Napa Vineyards, Egyptian Gold, Nile Solar & Dubai Real Estate.", registered: false },
      { id: "evt_cairo", title: "Cairo Pioneer Community Meetup", location: "Nile Corniche Innovation Hall", dateLabel: "Dec 25, 2026", pricePi: 0, description: "Networking, QR merchant onboarding, and live Pi Wallet giveaways.", registered: true, ticketQrCode: "TEOS-EVT-CAIRO-992" },
    ],
    supportMessages: [],
    nfts: [
      { id: "nft_1", name: "Early Pioneer Badge", rarity: "Legendary", pricePi: 500, imageUrl: "https://images.unsplash.com/photo-1639762681485-074b7f938ba0?auto=format&fit=crop&w=600&q=80", fallbackUrl: "https://picsum.photos/seed/nft1/500/400", owned: true, listedForSale: false },
      { id: "nft_2", name: "Vault Master Emblem", rarity: "Epic", pricePi: 300, imageUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80", fallbackUrl: "https://picsum.photos/seed/nft2/500/400", owned: false, listedForSale: false },
      { id: "nft_3", name: "RWA Whale Crest", rarity: "Epic", pricePi: 450, imageUrl: "https://images.unsplash.com/photo-1634973357973-f2ed2657db3c?auto=format&fit=crop&w=600&q=80", fallbackUrl: "https://picsum.photos/seed/nft3/500/400", owned: false, listedForSale: false },
      { id: "nft_4", name: "TEOS Founder Genesis", rarity: "Mythic", pricePi: 1000, imageUrl: "https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?auto=format&fit=crop&w=600&q=80", fallbackUrl: "https://picsum.photos/seed/nft4/500/400", owned: false, listedForSale: false },
      { id: "nft_5", name: "Dubai Summit 2026 Pass", rarity: "Rare", pricePi: 200, imageUrl: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=600&q=80", fallbackUrl: "https://picsum.photos/seed/nft5/500/400", owned: true, listedForSale: false },
      { id: "nft_6", name: "Gold Bullion Holder", rarity: "Epic", pricePi: 350, imageUrl: "https://images.unsplash.com/photo-1518546305927-5a555bb7020d?auto=format&fit=crop&w=600&q=80", fallbackUrl: "https://picsum.photos/seed/nft6/500/400", owned: false, listedForSale: false },
    ],
    gameState: {
      clickCount: 14,
      clickPiEarned: 0.14,
      tycoonUnits: 2,
      tycoonCollectedPi: 1.8,
      lastSpinAt: null,
      lastSpinReward: null,
    },
    proMembership: {
      isPro: false,
      monthlyPricePi: 10,
      renewDate: null,
    },
    stocks: [
      { symbol: "AAPL", name: "Apple Inc.", pricePi: 250, changePct: 1.8, sparkline: [242, 244, 246, 245, 248, 250] },
      { symbol: "TSLA", name: "Tesla Motors", pricePi: 180, changePct: -0.9, sparkline: [185, 184, 182, 183, 181, 180] },
      { symbol: "NVDA", name: "NVIDIA Corp.", pricePi: 450, changePct: 4.2, sparkline: [425, 430, 436, 442, 447, 450] },
      { symbol: "AMZN", name: "Amazon.com", pricePi: 200, changePct: 0.7, sparkline: [197, 198, 199, 198, 200, 200] },
      { symbol: "GOOGL", name: "Alphabet Inc.", pricePi: 170, changePct: 1.1, sparkline: [166, 167, 168, 168, 169, 170] },
      { symbol: "MSFT", name: "Microsoft Corp.", pricePi: 320, changePct: 2.3, sparkline: [311, 314, 315, 317, 318, 320] },
    ],
    stockHoldings: [
      { symbol: "NVDA", shares: 1.5, avgBuyPi: 410 },
      { symbol: "AAPL", shares: 2, avgBuyPi: 238 },
    ],
    realEstateProperties: [
      {
        id: "re_dubai",
        title: "Dubai Marina Apartment",
        cityCountry: "Dubai, UAE",
        specs: "2BR · Waterfront Marina Tower · 1,450 sq ft",
        fullPricePi: 50000,
        fractionalTokenPi: 100,
        imageUrl: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=800&q=80",
        fallbackUrl: "https://picsum.photos/seed/redubai/800/450",
        installmentMonths: 12,
        ownedFull: false,
        fractionalTokensOwned: 2,
      },
      {
        id: "re_napa",
        title: "Napa Valley Villa",
        cityCountry: "California, USA",
        specs: "4BR · Vineyard View Estate · 3,200 sq ft",
        fullPricePi: 80000,
        fractionalTokenPi: 100,
        imageUrl: "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80",
        fallbackUrl: "https://picsum.photos/seed/renapa/800/450",
        installmentMonths: 12,
        ownedFull: false,
        fractionalTokensOwned: 1,
      },
      {
        id: "re_cairo",
        title: "Cairo Nile View Apartment",
        cityCountry: "Cairo, Egypt",
        specs: "3BR · Zamalek Nile Panorama · 1,900 sq ft",
        fullPricePi: 25000,
        fractionalTokenPi: 100,
        imageUrl: "https://images.unsplash.com/photo-1572252009286-268acec5ca0a?auto=format&fit=crop&w=800&q=80",
        fallbackUrl: "https://picsum.photos/seed/recairo/800/450",
        installmentMonths: 12,
        ownedFull: false,
        fractionalTokensOwned: 3,
      },
      {
        id: "re_paris",
        title: "Paris Haussmann Loft",
        cityCountry: "Paris, France",
        specs: "1BR · Eiffel District Studio · 780 sq ft",
        fullPricePi: 65000,
        fractionalTokenPi: 100,
        imageUrl: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=800&q=80",
        fallbackUrl: "https://picsum.photos/seed/reparis/800/450",
        installmentMonths: 12,
        ownedFull: false,
        fractionalTokensOwned: 0,
      },
    ],
    goldVault: {
      gramsOwned: 12.5,
      pricePerGramPi: 68,
      vaultLocation: "Aswan, Egypt",
      deliveries: [],
      history: [
        { id: "gh_1", action: "Bought", grams: 12.5, piValue: 850, createdAt: new Date(now - 86400000 * 12).toISOString() },
      ],
    },
    charityBankCampaigns: [
      { id: "cb_gaza", title: "Gaza Medical & Emergency Relief", region: "Gaza", raisedPi: 8400, goalPi: 10000, helpedCount: 4200 },
      { id: "cb_egypt", title: "Upper Egypt Food & Clean Water", region: "Egypt", raisedPi: 6200, goalPi: 8000, helpedCount: 3800 },
      { id: "cb_nigeria", title: "Nigeria Rural Schools & Solar", region: "Nigeria", raisedPi: 5800, goalPi: 7500, helpedCount: 2500 },
      { id: "cb_ph", title: "Philippines Typhoon Resilience", region: "Philippines", raisedPi: 4600, goalPi: 6000, helpedCount: 2000 },
    ],
    charity2Pool: {
      totalRaisedPi: 1250,
      targets: [
        { id: "c2_gaza", title: "Gaza Food Relief", raisedPi: 500 },
        { id: "c2_egypt", title: "Egypt Orphans Support", raisedPi: 400 },
        { id: "c2_nigeria", title: "Nigeria School Fund", raisedPi: 350 },
      ],
    },
    piScore: {
      score: 850,
      tier: "Excellent",
      history: [
        { month: "Jul", score: 780 },
        { month: "Aug", score: 795 },
        { month: "Sep", score: 812 },
        { month: "Oct", score: 828 },
        { month: "Nov", score: 841 },
        { month: "Dec", score: 850 },
      ],
    },
    metaverse: {
      selectedAvatar: "Pioneer Male",
      activeRoom: "Main Lobby",
      liveVisitors: 128,
    },
    aiTradingBots: [
      { id: "bot_cons", name: "Conservative Bot", risk: "Low Risk", monthlyYieldPct: 8, winRatePct: 91, minPi: 50, active: false, allocatedPi: 0, earnedProfitPi: 0 },
      { id: "bot_bal", name: "Balanced Bot", risk: "Medium Risk", monthlyYieldPct: 15, winRatePct: 84, minPi: 50, active: true, allocatedPi: 100, earnedProfitPi: 4.25 },
      { id: "bot_agg", name: "Aggressive Bot", risk: "High Risk", monthlyYieldPct: 30, winRatePct: 73, minPi: 50, active: false, allocatedPi: 0, earnedProfitPi: 0 },
    ],
    copyTraders: [
      { id: "ct_1", handle: "@cairo_whale", roiPct: 245, winRatePct: 89, followers: 1840, copying: true, allocatedPi: 50, pnlPi: 8.4 },
      { id: "ct_2", handle: "@dubai_quant", roiPct: 192, winRatePct: 86, followers: 1320, copying: false, allocatedPi: 0, pnlPi: 0 },
      { id: "ct_3", handle: "@napa_alpha", roiPct: 164, winRatePct: 83, followers: 980, copying: false, allocatedPi: 0, pnlPi: 0 },
      { id: "ct_4", handle: "@alex_pi_pro", roiPct: 138, winRatePct: 81, followers: 745, copying: false, allocatedPi: 0, pnlPi: 0 },
      { id: "ct_5", handle: "@nusantara_fx", roiPct: 118, winRatePct: 79, followers: 612, copying: false, allocatedPi: 0, pnlPi: 0 },
    ],
    loginHistory: [
      { id: "lh_1", device: "Pi Browser · iPhone 16 Pro", location: "Cairo, Egypt", ip: "197.54.12.88", timeLabel: "Just now", status: "Verified" },
      { id: "lh_2", device: "TEOS Web · MacBook Air", location: "Dubai, UAE", ip: "94.200.41.10", timeLabel: "2 hours ago", status: "Verified" },
      { id: "lh_3", device: "Unknown Android Emulator", location: "Frankfurt, DE", ip: "185.220.101.4", timeLabel: "Yesterday", status: "Unconfirmed" },
    ],
    ipoState: {
      teosPricePerPi: 10,
      totalSupply: 100000000,
      soldSupply: 65000000,
      userTeosCoins: 500,
      stakedTeosCoins: 200,
    },
    centralBankInquiries: [],
    daoProposals: [
      { id: "dao_1", title: "Reduce TEOS Swap Fee from 0.1% to 0.05% for PRO Users", description: "Community governance proposal to incentivize high-frequency Pi <-> USDT liquidity.", yesVotes: 78, noVotes: 22, status: "Active" },
      { id: "dao_2", title: "Add Zurich Swiss Franc Vault to Foreign RWA Marketplace", description: "Allocate 1,000 fractional RWA tokens backed by Swiss treasury assets.", yesVotes: 84, noVotes: 16, status: "Active" },
      { id: "dao_3", title: "Increase OMNI PI Quarterly Humanitarian Match by 20%", description: "Auto-match Pioneer charity donations across Gaza, Egypt, and Nigeria.", yesVotes: 91, noVotes: 9, status: "Active" },
      { id: "dao_4", title: "Passed: Enable Instant Cairo -> Dubai Remittance Rail", description: "Implemented in TEOS V9 with 0 Pi first-transfer promo.", yesVotes: 96, noVotes: 4, status: "Passed" },
    ],
    launchpadProjects: [
      { id: "lp_solar", name: "PiSolar", category: "Clean Energy", targetPi: 10000, raisedPi: 7200, userInvestedPi: 0, summary: "Solar microgrids powering rural clinics settled in Pi." },
      { id: "lp_food", name: "PiFood", category: "AgriTech Logistics", targetPi: 8000, raisedPi: 3600, userInvestedPi: 0, summary: "Farm-to-market Pi payments with cold-chain telemetry." },
      { id: "lp_health", name: "PiHealth", category: "Telemedicine", targetPi: 12000, raisedPi: 10560, userInvestedPi: 10, summary: "24/7 digital diagnostics and pharmacy vouchers in Pi." },
    ],
    preferencesV10: {
      language: "en",
      displayCurrency: "PI",
      soundEnabled: true,
      xp: 420,
      level: 3,
      onboardingCompleted: false,
      lastDailyRewardDate: null,
      welcomeBackClaimed: false,
      piUsdRate: 20.5,
      exchangePaused: false,
      globalKillSwitch: false,
      aiBankerGreeting: "Good day Pioneer! Your Pi Vault, Foreign RWA tokens, and Gold holdings are performing strongly.",
      emergencyBroadcastBanner: "",
      founderMerchants: [
        { id: "m_1", name: "TEOS Global Pi Mart", handle: "@myshop", todaySalesPi: 245, approved: true },
        { id: "m_2", name: "Cairo Coffee Roasters", handle: "@cairo_coffee", todaySalesPi: 94, approved: true },
        { id: "m_3", name: "Dubai Tech Souk", handle: "@dubai_tech", todaySalesPi: 312, approved: false },
      ],
    },
  }
}
