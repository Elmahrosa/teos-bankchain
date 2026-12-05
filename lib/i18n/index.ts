import ar from "./dictionaries/ar.json"
import id from "./dictionaries/id.json"
import arPatterns from "./patterns/ar.json"
import idPatterns from "./patterns/id.json"

export type AppLanguage = "en" | "ar" | "id" | "fr"

export const APP_LANGUAGES: ReadonlyArray<{ code: AppLanguage; label: string; nativeLabel: string }> = [
  { code: "en", label: "English (EN)", nativeLabel: "English" },
  { code: "ar", label: "Arabic (AR)", nativeLabel: "العربية" },
  { code: "id", label: "Indonesia (ID)", nativeLabel: "Bahasa Indonesia" },
  { code: "fr", label: "Français (FR)", nativeLabel: "Français" },
]

type Dictionary = Record<string, string>

const DICTIONARIES: Partial<Record<AppLanguage, Dictionary>> = {
  ar: ar as Dictionary,
  id: id as Dictionary,
}

const PATTERN_DICTIONARIES: Partial<Record<AppLanguage, Dictionary>> = {
  ar: arPatterns as Dictionary,
  id: idPatterns as Dictionary,
}

const ENTITY_MAP: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
}

const PLACEHOLDER_SOURCE = /\[\[\[TEOSX(\d+)\]\]\]/g

type CompiledPattern = {
  regex: RegExp
  anchors: string[]
  template: string
}

type PatternCache = {
  exact: Map<string, string>
  compiled: CompiledPattern[]
}

const PATTERN_CACHE = new Map<AppLanguage, PatternCache>()
const TRANSLATION_CACHE = new Map<string, string>()
const TRANSLATION_CACHE_LIMIT = 6000

export function isAppLanguage(value: unknown): value is AppLanguage {
  return value === "en" || value === "ar" || value === "id" || value === "fr"
}

export function getDirection(language: AppLanguage): "ltr" | "rtl" {
  return language === "ar" ? "rtl" : "ltr"
}

export function normalizeUiText(value: string): string {
  return value
    .replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (entity) => ENTITY_MAP[entity] ?? entity)
    .replace(/\s+/g, " ")
    .trim()
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function restoreInlineBrands(value: string): string {
  // Pattern dictionaries store brand names as ${BRAND_TABLE} placeholders so the
  // machine-translation pass cannot rename them. Restore them before matching.
  return value.replace(/\[\[\[TEOS(B)?(\d+)\]\]\]/g, (match, isBrand, index) => {
    if (!isBrand) return match
    return BRAND_TABLE[Number(index)] ?? ""
  })
}

// Keep in sync with the brand protection list in scripts/i18n/build-patterns.
const BRAND_TABLE: string[] = [
  "$TEOS",
  "TEOS BankChain",
  "TEOS Coin",
  "TEOS Bank",
  "Pi Network",
  "Pi Browser",
  "Pi SDK",
  "Pi Mainnet",
  "Pi Wallet",
  "BankChain",
  "GOD LOCK",
  "ML-KEM-768",
  "ISO-20022",
  "ISO 20022",
  "Solana",
  "Stellar",
  "USDT",
  "PAXG",
  "TEOS",
  "Pi",
  "USD",
  "EGP",
  "IDR",
  "SAR",
  "EUR",
  "GBP",
  "VISA",
  "SWIFT",
  "SEPA",
  "SPL",
]

function toPatternSource(value: string): string {
  return value.replace(PLACEHOLDER_SOURCE, " ")
}

function compilePatterns(language: AppLanguage): PatternCache {
  const cached = PATTERN_CACHE.get(language)
  if (cached) return cached

  const exact = new Map<string, string>()
  const compiled: CompiledPattern[] = []
  const source = PATTERN_DICTIONARIES[language]

  if (source) {
    for (const [key, translation] of Object.entries(source)) {
      if (!translation) continue
      const template = restoreInlineBrands(key)
      const body = template.split(PLACEHOLDER_SOURCE).map((part, index) => {
        if (index % 2 === 1) return "(.*?)"
        return escapeRegExp(part)
      })
      const regex = new RegExp(`^${body.join("")}$`, "iu")
      const anchors = template
        .replace(/\[\[\[TEOSX\d+\]\]\]/g, " ")
        .toLowerCase()
        .match(/[a-z][a-z'-]{2,}/g)
      compiled.push({
        regex,
        anchors: anchors ? [...new Set(anchors)] : [],
        template: restoreInlineBrands(translation),
      })
      exact.set(normalizeUiText(template), restoreInlineBrands(translation))
    }
  }

  compiled.sort((a, b) => b.anchors.length - a.anchors.length)
  const cache: PatternCache = { exact, compiled }
  PATTERN_CACHE.set(language, cache)
  return cache
}

function applyPattern(template: string, values: string[], language: AppLanguage): string {
  const dictionary = DICTIONARIES[language]
  return template.replace(/\[\[\[TEOSX(\d+)\]\]\]/g, (_, index) => {
    const value = values[Number(index)] ?? ""
    if (!value) return value
    return dictionary?.[normalizeUiText(value)] ?? value
  })
}

function translateWithPatterns(value: string, language: AppLanguage): string | null {
  const cache = compilePatterns(language)
  const normalized = normalizeUiText(value)
  if (!normalized) return null

  const exact = cache.exact.get(normalized)
  if (exact) return exact

  const lowered = normalized.toLowerCase()
  for (const pattern of cache.compiled) {
    if (pattern.anchors.length) {
      let hasAnchor = false
      for (const anchor of pattern.anchors) {
        if (lowered.includes(anchor)) {
          hasAnchor = true
          break
        }
      }
      if (!hasAnchor) continue
    }

    const match = normalized.match(pattern.regex)
    if (match) {
      const values = match.slice(1).map((item) => item.trim())
      return applyPattern(pattern.template, values, language)
    }
  }

  return null
}

function preserveWhitespace(original: string, translated: string): string {
  const leading = original.match(/^\s*/)?.[0] ?? ""
  const trailing = original.match(/\s*$/)?.[0] ?? ""
  return `${leading}${translated}${trailing}`
}

export function hasTranslation(value: string, language: AppLanguage): boolean {
  if (language === "en" || language === "fr") return false
  const dictionary = DICTIONARIES[language]
  if (!dictionary) return false
  const normalized = normalizeUiText(value)
  if (!normalized) return false
  if (dictionary[normalized]) return true
  if (/\[\[\[TEOSX\d+\]\]\]/.test(value)) return false
  return translateWithPatterns(value, language) !== null
}

export function translateText(value: string, language: AppLanguage): string {
  if (!value || language === "en" || language === "fr") return value

  const dictionary = DICTIONARIES[language]
  if (!dictionary) return value

  const normalized = normalizeUiText(value)
  if (!normalized) return value

  // Do not translate developer debug strings or raw object dumps.
  if (/\[\[\[TEOSX\d+\]\]\]/.test(value)) return value
  if (!/[A-Za-z]/.test(normalized)) return value

  const cacheKey = `${language}\u0000${normalized}`
  const cached = TRANSLATION_CACHE.get(cacheKey)
  if (cached !== undefined) {
    return cached ? preserveWhitespace(value, cached) : value
  }

  const translated = dictionary[normalized]
    ? restoreInlineBrands(dictionary[normalized])
    : (translateWithPatterns(normalized, language) ?? "")
  if (TRANSLATION_CACHE.size >= TRANSLATION_CACHE_LIMIT) TRANSLATION_CACHE.clear()
  TRANSLATION_CACHE.set(cacheKey, translated)

  return translated ? preserveWhitespace(value, translated) : value
}

export function getDictionary(language: AppLanguage): Dictionary | null {
  return DICTIONARIES[language] ?? null
}

export function getPatternDictionary(language: AppLanguage): Dictionary | null {
  return PATTERN_DICTIONARIES[language] ?? null
}

export function getDictionarySize(language: AppLanguage): number {
  return Object.keys(DICTIONARIES[language] ?? {}).length + Object.keys(PATTERN_DICTIONARIES[language] ?? {}).length
}
