"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Wallet, CheckCircle, AlertCircle, Loader2 } from "lucide-react"
import { isPiBrowser, isPiBrowserEnvironment, piLogin } from "@/src/pi"
import { useAuth } from "@/contexts/auth-context"

export function PiWalletConnector() {
  const { user, loginWithPi, logout } = useAuth()
  const [inPiBrowser, setInPiBrowser] = useState(false)
  const [isConnecting, setIsConnecting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setInPiBrowser(!!(isPiBrowser() && isPiBrowserEnvironment()))
  }, [])

  const handleConnect = async () => {
    setIsConnecting(true)
    setError(null)

    try {
      if (!isPiBrowser() || !isPiBrowserEnvironment()) {
        setError("Open TEOS BankChain inside Pi Browser to connect your Pi Wallet.")
        return
      }

      const auth = await piLogin()
      await loginWithPi({
        accessToken: auth.accessToken,
        uid: auth.user?.uid,
        username: auth.user?.username,
        walletAddress: auth.user?.wallet_address || "",
      })
    } catch (err: any) {
      setError(err?.message || "Failed to connect Pi wallet")
    } finally {
      setIsConnecting(false)
    }
  }

  const handleDisconnect = async () => {
    await logout()
  }

  if (user) {
    return (
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-primary" />
              <CardTitle className="text-base">Pi Wallet Connected</CardTitle>
            </div>
            <Badge className="bg-primary/20 text-primary border-primary/30">Active</Badge>
          </div>
          <CardDescription className="text-xs">Authenticated via httpOnly Pi Network session</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="bg-muted p-3 rounded-lg">
            <p className="text-xs text-muted-foreground mb-1">Pi Username</p>
            <p className="font-semibold">@{user.piUsername}</p>
          </div>
          <div className="bg-muted p-3 rounded-lg">
            <p className="text-xs text-muted-foreground mb-1">Pi Wallet Address</p>
            <p className="font-mono text-xs break-all">{user.piWalletAddress}</p>
          </div>
          <div className="bg-muted p-3 rounded-lg">
            <p className="text-xs text-muted-foreground mb-1">Pi UID</p>
            <p className="font-mono text-xs break-all">{user.piUid}</p>
          </div>
          <Button variant="outline" size="sm" onClick={handleDisconnect} className="w-full bg-transparent">
            Disconnect Pi Wallet
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (!inPiBrowser) {
    return (
      <Card className="border-amber-500/20 bg-amber-500/5">
        <CardHeader>
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-amber-500" />
            <CardTitle className="text-base">Pi Browser Required</CardTitle>
          </div>
          <CardDescription className="text-xs">
            Please open TEOS BankChain in the Pi Browser app to connect your Pi wallet
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Wallet className="w-5 h-5 text-primary" />
          <CardTitle className="text-base">Connect Pi Wallet</CardTitle>
        </div>
        <CardDescription className="text-xs">
          Link your Pi Network account via official Pi SDK authentication
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {error && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3">
            <p className="text-xs text-destructive">{error}</p>
          </div>
        )}
        <Button onClick={handleConnect} disabled={isConnecting} className="w-full">
          {isConnecting ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Connecting...
            </>
          ) : (
            <>
              <Wallet className="w-4 h-4 mr-2" />
              Connect Pi Wallet
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  )
}
