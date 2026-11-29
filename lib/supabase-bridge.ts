// Lightweight Supabase REST persistence bridge.
// When NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY (or ANON_KEY) are set,
// records mirror directly to Supabase tables defined in /supabase/migrations/20261129_phase2_phase3.sql.

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  )
}

export async function insertSupabaseRow(
  table: string,
  row: Record<string, unknown>,
): Promise<{ synced: boolean; status: number; mode: "supabase" | "local" }> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) {
    return { synced: false, status: 0, mode: "local" }
  }

  try {
    const endpoint = `${url.replace(/\/$/, "")}/rest/v1/${encodeURIComponent(table)}`
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: key,
        Authorization: `Bearer ${key}`,
        Prefer: "return=minimal",
      },
      body: JSON.stringify(row),
    })
    return { synced: res.ok, status: res.status, mode: "supabase" }
  } catch {
    return { synced: false, status: 500, mode: "local" }
  }
}

export async function fetchSupabaseRows<T = Record<string, unknown>>(
  table: string,
  limit = 50,
): Promise<{ rows: T[]; mode: "supabase" | "local" }> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) {
    return { rows: [], mode: "local" }
  }
  try {
    const endpoint = `${url.replace(/\/$/, "")}/rest/v1/${encodeURIComponent(table)}?select=*&limit=${limit}`
    const res = await fetch(endpoint, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
      cache: "no-store",
    })
    if (!res.ok) return { rows: [], mode: "local" }
    const rows = (await res.json()) as T[]
    return { rows, mode: "supabase" }
  } catch {
    return { rows: [], mode: "local" }
  }
}
