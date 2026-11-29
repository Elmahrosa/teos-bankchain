-- TEOS BankChain Phase 2 + Phase 3 + Pi-Only Auth Complete Schema Migration (Idempotent)
-- Compatible with Supabase PostgreSQL 15+

create extension if not exists "pgcrypto";

-- 0. Pi-Only User Profiles (No email, no password_hash, no google_id)
create table if not exists public.profiles (
  pi_uid text primary key,
  pi_username text not null unique,
  pi_wallet_address text not null,
  role text not null check (role in ('user','agent','founder','bank_admin','compliance_officer','operations')) default 'user',
  kyc_status text not null check (kyc_status in ('verified','pending','unverified')) default 'pending',
  founder_pin_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_profiles_pi_username on public.profiles (pi_username);

-- 1. Multi-Currency Double-Entry Immutable Ledger
create table if not exists public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  debit_account text not null,
  credit_account text not null,
  currency_from text not null check (currency_from in ('EGP','USD','SAR','PI')),
  currency_to text not null check (currency_to in ('EGP','USD','SAR','PI')),
  amount_from numeric(20,6) not null check (amount_from > 0),
  amount_to numeric(20,6) not null check (amount_to > 0),
  fx_rate numeric(20,8) not null,
  fee numeric(20,6) not null default 0,
  type text not null,
  status text not null default 'completed',
  prev_hash text not null,
  hash text not null unique,
  created_at timestamptz not null default now()
);
create index if not exists idx_ledger_user_created on public.ledger_entries (user_id, created_at desc);

-- 2. AI Treasury Autopilot Logs
create table if not exists public.treasury_logs (
  id uuid primary key default gen_random_uuid(),
  health_score integer not null check (health_score between 0 and 100),
  egp_share_pct numeric(6,2) not null,
  pi_share_pct numeric(6,2) not null,
  usd_share_pct numeric(6,2) not null,
  sar_share_pct numeric(6,2) not null,
  action_taken text not null,
  recommendation text not null,
  auto_executed boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3. Virtual & Tokenized One-Time Cards (NEVER store full PAN, only last 4 digits)
create table if not exists public.virtual_cards (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  card_number_masked text not null,
  last4 char(4) not null,
  encrypted_token_envelope jsonb not null,
  expiry text not null,
  spending_limit numeric(18,2) not null default 50000,
  weekly_limit numeric(18,2) not null default 200000,
  spent_today numeric(18,2) not null default 0,
  allowed_categories text[] not null default array['ecommerce','retail','utilities','travel'],
  status text not null check (status in ('active','frozen','consumed')) default 'active',
  type text not null check (type in ('main','one-time')) default 'main',
  created_at timestamptz not null default now()
);

-- 4. Zero-Knowledge Proof KYC Commitments (never stores raw National ID)
create table if not exists public.zk_kyc_proofs (
  id uuid primary key default gen_random_uuid(),
  user_id text not null unique,
  verified boolean not null default true,
  age_over_18 boolean not null default true,
  country text not null check (country in ('Egypt','Saudi','Indonesia')),
  commitment_hash text not null,
  proof_algorithm text not null default 'ZK-SNARK-POSEIDON-V1',
  verified_at timestamptz not null default now()
);

-- 5. Cross-Border < 3s Settlements (EGP -> Pi -> SAR)
create table if not exists public.cross_border_settlements (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  corridor text not null default 'EGP->PI->SAR',
  amount_egp numeric(18,2) not null,
  bridged_pi numeric(18,6) not null,
  delivered_sar numeric(18,2) not null,
  fee_usd numeric(10,4) not null default 0.0080,
  recipient_iban_or_handle text not null,
  step text not null check (step in ('initiated','converted_to_pi','bridged','delivered','failed')),
  duration_ms integer,
  tx_hash text not null,
  created_at timestamptz not null default now()
);

-- 6. AI Anti-Fraud & AML Compliance Reports
create table if not exists public.aml_reports (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  transaction_id text,
  pattern_type text not null,
  risk_score integer not null check (risk_score between 0 and 100),
  auto_held boolean not null default false,
  summary text not null,
  status text not null check (status in ('open','investigating','cleared','sar_filed')) default 'open',
  created_at timestamptz not null default now()
);

-- 7. Pi Micro-Loans & AI Credit Scoring
create table if not exists public.pi_loans (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  borrower_name text not null,
  amount_pi numeric(18,4) not null check (amount_pi > 0),
  term_months integer not null check (term_months between 1 and 24),
  ai_credit_score integer not null check (ai_credit_score between 0 and 100),
  ai_rationale text not null,
  purpose text not null,
  status text not null check (status in ('pending','approved','rejected','repaid')) default 'pending',
  repayment_schedule jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 8. Real-World Asset (RWA) Tokenization
create table if not exists public.rwa_assets (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  location text not null,
  category text not null,
  total_tokens integer not null default 1000,
  sold_tokens integer not null default 0,
  price_per_token_pi numeric(12,4) not null default 1,
  annual_yield_pct numeric(5,2) not null,
  created_at timestamptz not null default now()
);

create table if not exists public.rwa_holdings (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  asset_id uuid references public.rwa_assets(id) on delete cascade,
  tokens_owned integer not null check (tokens_owned > 0),
  tx_hash text not null,
  purchased_at timestamptz not null default now()
);

-- 9. Pi University & Academy Progress
create table if not exists public.academy_progress (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  course_slug text not null,
  quiz_score integer not null check (quiz_score between 0 and 100),
  pi_reward numeric(10,4) not null default 0,
  certificate_hash text,
  completed_at timestamptz not null default now(),
  unique (user_id, course_slug)
);

-- 10. Immutable SHA-256 Hash-Chained Audit Trail
create table if not exists public.audit_trail (
  id uuid primary key default gen_random_uuid(),
  actor_id text not null,
  actor_role text not null,
  event_type text not null,
  resource_id text,
  action_summary text not null,
  prev_hash text not null,
  entry_hash text not null unique,
  created_at timestamptz not null default now()
);

-- 11. Smart Contract Recurring Auto-Settlements
create table if not exists public.recurring_payments (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  title text not null,
  recipient text not null,
  amount numeric(18,4) not null,
  currency text not null check (currency in ('EGP','USD','SAR','PI')),
  day_of_month integer not null check (day_of_month between 1 and 28),
  active boolean not null default true,
  last_executed_at timestamptz,
  created_at timestamptz not null default now()
);

-- 12. Offline QR / NFC Transfers Queue
create table if not exists public.offline_transfers (
  id uuid primary key default gen_random_uuid(),
  sender_id text not null,
  receiver_handle text not null,
  amount_pi numeric(18,6) not null,
  signature text not null,
  channel text not null check (channel in ('QR','NFC','SATELLITE')),
  synced boolean not null default false,
  retry_count integer not null default 0,
  created_at timestamptz not null default now(),
  synced_at timestamptz
);

-- 13. Pi Charity & Social Impact (OMNI PI)
create table if not exists public.impact_donations (
  id uuid primary key default gen_random_uuid(),
  donor_id text not null,
  campaign text not null,
  amount_pi numeric(18,6) not null,
  meals_funded integer not null default 0,
  tx_hash text not null unique,
  created_at timestamptz not null default now()
);

-- 14. Developer Portal API Keys (10,000 free calls/month)
create table if not exists public.developer_keys (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  app_name text not null,
  key_prefix text not null,
  key_hash text not null unique,
  environment text not null check (environment in ('sandbox','mainnet')) default 'sandbox',
  calls_used integer not null default 0,
  monthly_limit integer not null default 10000,
  created_at timestamptz not null default now()
);

-- 15. Trusted Devices & Carbon Credits
create table if not exists public.trusted_devices (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  device_fingerprint text not null,
  device_label text not null,
  trusted boolean not null default false,
  first_seen_at timestamptz not null default now(),
  unique (user_id, device_fingerprint)
);

create table if not exists public.carbon_credits (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  tx_id text not null,
  co2_saved_kg numeric(10,4) not null,
  created_at timestamptz not null default now()
);

-- Seed RWA Showcase Assets
insert into public.rwa_assets (slug, title, location, category, total_tokens, sold_tokens, price_per_token_pi, annual_yield_pct)
values
  ('luragung-rice-field', 'Luragung Organic Rice Field (10 Hectares)', 'Kuningan, West Java, Indonesia', 'Agriculture', 1000, 642, 1, 11.40),
  ('egypt-gold-reserve', 'Upper Egypt Certified Gold Bullion Vault', 'Aswan & Cairo Vault, Egypt', 'Commodities', 1000, 815, 1, 7.80),
  ('nile-solar-microgrid', 'Nile Delta Solar Clean Microgrid', 'Tanta, Egypt', 'Renewable Energy', 1000, 490, 1, 13.20)
on conflict (slug) do nothing;
