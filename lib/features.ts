// Build-time feature flags.
//
// Non-Pi transaction surfaces (the TEOS token sale, crypto/fiat exchange quotes,
// and USD-priced equities) are retained for development but disabled by default.
// They only render when NEXT_PUBLIC_ENABLE_ALT_ASSETS is explicitly set to "true".
export const ALT_ASSETS_ENABLED = process.env.NEXT_PUBLIC_ENABLE_ALT_ASSETS === "true"
