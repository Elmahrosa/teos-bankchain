import { type NextRequest, NextResponse } from "next/server"
import { createPiSessionCookie, PI_SESSION_COOKIE, PI_SESSION_MAX_AGE } from "@/lib/pi-auth-session"
import { upsertPiProfile } from "@/lib/pi-profiles"
import { insertSupabaseRow } from "@/lib/supabase-bridge"

const PI_API_URL = "https://api.minepi.com"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Strict Pi Core Team compliance: reject any email/password/google auth attempts
    if (body?.email || body?.password || body?.provider === "google") {
      return NextResponse.json(
        { error: "Email login is not allowed in Pi Ecosystem. Please login with Pi Wallet." },
        { status: 400 },
      )
    }

    const accessToken = typeof body?.accessToken === "string" ? body.accessToken.trim() : ""
    const clientWalletAddress =
      typeof body?.walletAddress === "string" ? body.walletAddress.trim() : ""

    if (!accessToken) {
      return NextResponse.json(
        { error: "Pi Network access token is required. Please connect with Pi Wallet." },
        { status: 400 },
      )
    }

    let piUid = ""
    let piUsername = ""
    let piWalletAddress = clientWalletAddress
    let kycStatus: "verified" | "pending" | "unverified" = "verified"

    // Verify Access Token with Pi Platform API: GET https://api.minepi.com/v2/me
    // Client-triggerable unverified identity is never allowed in a production build.
    const isSandboxMode =
      process.env.NODE_ENV !== "production" &&
      process.env.NEXT_PUBLIC_PI_SANDBOX === "true" &&
      Boolean(body?.sandboxTest)
    if (!isSandboxMode) {
      const meResponse = await fetch(`${PI_API_URL}/v2/me`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      })

      if (!meResponse.ok) {
        return NextResponse.json(
          { error: "Invalid or expired Pi Network access token." },
          { status: 401 },
        )
      }

      const meData = await meResponse.json()
      piUid = String(meData?.uid || "").trim()
      piUsername = String(meData?.username || "").trim()
      piWalletAddress = String(
        meData?.wallet_address || meData?.credentials?.wallet_address || clientWalletAddress || "",
      ).trim()
      if (meData?.kyc_verified === false) {
        kycStatus = "unverified"
      } else if (meData?.kyc_verified === true) {
        kycStatus = "verified"
      }
    } else {
      piUid = typeof body?.uid === "string" ? body.uid.trim() : ""
      piUsername = typeof body?.username === "string" ? body.username.trim() : ""
      kycStatus = body?.kycStatus === "unverified" ? "unverified" : "verified"
    }

    if (!piUid || !piUsername) {
      return NextResponse.json(
        { error: "Pi Network identity payload missing uid or username." },
        { status: 400 },
      )
    }

    if (!piWalletAddress) {
      piWalletAddress = `PI_${piUid.slice(0, 8).toUpperCase()}_${piUsername.toUpperCase()}`
    }

    // Auto-create or update profile in Supabase `profiles` table (no email, no password)
    const { profile, isNew } = await upsertPiProfile({
      pi_uid: piUid,
      pi_username: piUsername,
      pi_wallet_address: piWalletAddress,
      kyc_status: kycStatus,
    })

    const sessionCookie = await createPiSessionCookie({
      uid: profile.pi_uid,
      username: profile.pi_username,
      walletAddress: profile.pi_wallet_address,
      role: profile.role,
      kycStatus: profile.kyc_status,
      piAccessToken: accessToken,
    })

    await insertSupabaseRow("audit_trail", {
      actor_id: profile.pi_uid,
      actor_role: profile.role,
      event_type: isNew ? "pi_profile_auto_created" : "pi_user_login",
      resource_id: profile.pi_uid,
      action_summary: `@${profile.pi_username} authenticated via Pi SDK`,
      prev_hash: "0".repeat(64),
      entry_hash: `${Date.now().toString(16)}_${profile.pi_uid}`.padEnd(64, "0").slice(0, 64),
    })

    const redirectUrl = profile.role === "founder" ? "/founder-login" : "/client-dashboard"

    const res = NextResponse.json({
      success: true,
      isNew,
      user: {
        pi_uid: profile.pi_uid,
        pi_username: profile.pi_username,
        pi_wallet_address: profile.pi_wallet_address,
        role: profile.role,
        kyc_status: profile.kyc_status,
      },
      redirectUrl,
    })

    res.cookies.set(PI_SESSION_COOKIE, sessionCookie, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      path: "/",
      maxAge: PI_SESSION_MAX_AGE,
    })

    return res
  } catch (err) {
    console.error("Pi auth route error:", err)
    return NextResponse.json({ error: "Pi authentication failed" }, { status: 500 })
  }
}
