"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { AppShell } from "@/components/app-shell"
import { bankingStore, useBankingStore, type BusinessInvoice } from "@/lib/banking-store"
import { downloadBusinessInvoicePdf } from "@/lib/pdf-export"
import { ConfettiCelebration, QrSvg } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Store,
  Link2,
  QrCode,
  Users,
  FileText,
  Printer,
  Share2,
  Copy,
  CheckCircle2,
  Sparkles,
  Plus,
  ShoppingBag,
  Wallet,
  Download,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function BusinessView() {
  const { isAuthenticated, isLoading, isDemoMode, user } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const state = useBankingStore()
  const biz = state.businessSuite

  const [storeName, setStoreName] = useState(biz.storeName)
  const [storeHandle, setStoreHandle] = useState(biz.merchantPiUsername)
  const [linkTitle, setLinkTitle] = useState("Premium Pi Product")
  const [linkAmountPi, setLinkAmountPi] = useState("5")

  // Payroll (up to 10 employees or CSV)
  const [payrollRows, setPayrollRows] = useState<Array<{ piUsername: string; amountPi: string }>>([
    { piUsername: "@sari_ops", amountPi: "12" },
    { piUsername: "@hassan_courier", amountPi: "10" },
    { piUsername: "@dewi_finance", amountPi: "15" },
  ])
  const [csvText, setCsvText] = useState("")

  // Invoice creator
  const [invClient, setInvClient] = useState("@cairo_importer")
  const [invDesc, setInvDesc] = useState("B2B Cross-Border Inventory Supply")
  const [invAmount, setInvAmount] = useState("45")
  const [invDue, setInvDue] = useState("2026-12-20")

  const [showConfetti, setShowConfetti] = useState(false)
  const [prodName, setProdName] = useState("")
  const [prodPrice, setProdPrice] = useState("15")
  const [prodImage, setProdImage] = useState("/images/shop-merchant-default.svg")
  const [payoutHistory, setPayoutHistory] = useState([
    { id: "po_1", amountPi: 100, destination: "@myshop Pi Wallet", timeLabel: "2h ago", status: "Completed" },
    { id: "po_2", amountPi: 145, destination: "@myshop Pi Wallet", timeLabel: "2d ago", status: "Completed" },
  ])
  const [withdrawAmount, setWithdrawAmount] = useState("50")

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login")
    }
  }, [isAuthenticated, isLoading, router])

  const handleSaveStore = (e: React.FormEvent) => {
    e.preventDefault()
    bankingStore.setupMerchantStore(storeName, storeHandle || user?.piUsername || "pioneer_store")
    toast({ title: "Merchant Store Ready (Pi-Only)", description: `${storeName} active in < 30 seconds.` })
  }

  const handleCreateLink = (e: React.FormEvent) => {
    e.preventDefault()
    const amt = Number.parseFloat(linkAmountPi)
    if (!Number.isFinite(amt) || amt <= 0) return
    const created = bankingStore.createPaymentLink(linkTitle, amt)
    toast({ title: "Payment Link Created", description: created.url })
  }

  const handleImportCsv = () => {
    const lines = csvText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 10)
    const parsed = lines
      .map((line) => {
        const [u, a] = line.split(/[,\s;]+/)
        return { piUsername: u || "", amountPi: a || "0" }
      })
      .filter((r) => r.piUsername && Number(r.amountPi) > 0)
    if (parsed.length === 0) {
      toast({ title: "Invalid CSV Format", description: "Use lines like: @employee, 25", variant: "destructive" })
      return
    }
    setPayrollRows(parsed)
    toast({ title: `Loaded ${parsed.length} Employees from CSV` })
  }

  const handlePayAllPayroll = () => {
    try {
      const batch = bankingStore.executeBatchPayroll(
        payrollRows.map((r) => ({ piUsername: r.piUsername, amountPi: Number.parseFloat(r.amountPi) || 0 })),
      )
      setShowConfetti(true)
      toast({
        title: "1-Click Payroll Disbursed!",
        description: `Paid ${batch.employeeCount} employees (${batch.totalPi} π total).`,
      })
    } catch (err: any) {
      toast({ title: "Payroll Failed", description: err.message, variant: "destructive" })
    }
  }

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault()
    const amt = Number.parseFloat(invAmount)
    if (!Number.isFinite(amt) || amt <= 0) return
    const inv = bankingStore.createBusinessInvoice({
      clientPiUsername: invClient,
      description: invDesc,
      amountPi: amt,
      dueDate: invDue,
    })
    toast({ title: `Invoice ${inv.invoiceNumber} Issued`, description: `${inv.amountPi} π to ${inv.clientPiUsername}` })
  }

  const shareWhatsAppText = (text: string) => {
    navigator.clipboard?.writeText(text)
    toast({ title: "Copied for WhatsApp / Instagram", description: text })
  }

  if (isLoading || !isAuthenticated) {
    return (
      <AppShell>
        <div className="space-y-4">
          <Skeleton className="h-12 w-72" />
          <Skeleton className="h-72 w-full" />
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">TEOS Business Suite</h1>
              <Badge className="bg-primary text-primary-foreground">Pi Merchant OS</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              Launch your Pi Store in 30s with Pi Username only — Payment Links, Printable QR Stand, 1-Click Payroll &amp; Invoices.
            </p>
          </div>
          <Badge variant="outline" className="text-xs px-3 py-1.5">
            Active Store: <strong className="ml-1">{biz.storeName}</strong> ({biz.merchantPiUsername})
          </Badge>
        </div>

        {/* Merchant KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs text-muted-foreground">Today&apos;s Sales</p>
              <p className="text-2xl font-bold tabular-nums mt-1 text-accent">
                {biz.todaySalesPi.toLocaleString()} π
              </p>
              <p className="text-xs text-emerald-600 mt-1">Instant Pi Settlement</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs text-muted-foreground">Total Orders</p>
              <p className="text-2xl font-bold tabular-nums mt-1">{128 + state.v3.shopOrders.length}</p>
              <p className="text-xs text-emerald-600 mt-1">{biz.monthSalesPi.toLocaleString()} π this month</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs text-muted-foreground">Total Customers</p>
              <p className="text-2xl font-bold tabular-nums mt-1">{biz.customerCount.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground mt-1">Unique Pi Wallets</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs text-muted-foreground">Top Product</p>
              <p className="text-sm font-bold mt-2 line-clamp-1">{biz.topProduct}</p>
              <p className="text-xs text-muted-foreground mt-1">Verified Merchant SKU</p>
            </CardContent>
          </Card>
        </div>

        {/* 30-Second Merchant Store Setup (Pi Username Only) */}
        <Card className="border-accent/25">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Store className="w-4 h-4 text-accent" />
              Merchant Store Profile (Pi Username Only — No Email Required)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveStore} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <Label className="text-xs">Merchant Store Name</Label>
                <Input className="h-10" value={storeName} onChange={(e) => setStoreName(e.target.value)} required />
              </div>
              <div>
                <Label className="text-xs">Pi Username</Label>
                <Input className="h-10" value={storeHandle} onChange={(e) => setStoreHandle(e.target.value)} required />
              </div>
              <Button type="submit" className="min-h-10 bg-primary hover:bg-primary/90 text-primary-foreground">
                <Sparkles className="w-4 h-4 mr-1.5" />
                Save Merchant Store
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Core Merchant Tools Tabs */}
        <Tabs defaultValue="links">
          <TabsList className="grid w-full grid-cols-3 sm:grid-cols-6 h-auto p-1">
            <TabsTrigger value="links" className="py-2.5 text-xs">
              <Link2 className="w-3.5 h-3.5 mr-1.5" />
              Payment Links
            </TabsTrigger>
            <TabsTrigger value="qrstand" className="py-2.5 text-xs">
              <QrCode className="w-3.5 h-3.5 mr-1.5" />
              Shop QR
            </TabsTrigger>
            <TabsTrigger value="products" className="py-2.5 text-xs">
              <ShoppingBag className="w-3.5 h-3.5 mr-1.5" />
              Products ({state.v3.shopProducts.length})
            </TabsTrigger>
            <TabsTrigger value="payouts" className="py-2.5 text-xs">
              <Wallet className="w-3.5 h-3.5 mr-1.5" />
              Payouts
            </TabsTrigger>
            <TabsTrigger value="payroll" className="py-2.5 text-xs">
              <Users className="w-3.5 h-3.5 mr-1.5" />
              Payroll (10)
            </TabsTrigger>
            <TabsTrigger value="invoices" className="py-2.5 text-xs">
              <FileText className="w-3.5 h-3.5 mr-1.5" />
              Invoices
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: PAYMENT LINKS */}
          <TabsContent value="links" className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle className="text-base">Create Payment Link</CardTitle>
                <CardDescription>Generate https://teos.bank/pay/xxxxx for WhatsApp &amp; Instagram</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateLink} className="space-y-3">
                  <div>
                    <Label className="text-xs">Item / Service Title</Label>
                    <Input value={linkTitle} onChange={(e) => setLinkTitle(e.target.value)} required />
                  </div>
                  <div>
                    <Label className="text-xs">Amount (Pi)</Label>
                    <Input
                      type="number"
                      min="0.1"
                      step="0.1"
                      value={linkAmountPi}
                      onChange={(e) => setLinkAmountPi(e.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full min-h-11 bg-primary hover:bg-primary/90 text-primary-foreground">
                    <Plus className="w-4 h-4 mr-1.5" />
                    Generate Payment Link
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle className="text-base">Active Payment Links ({biz.paymentLinks.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {biz.paymentLinks.map((pl) => (
                  <div key={pl.id} className="rounded-lg border p-3.5 text-xs flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="font-semibold text-sm">{pl.title}</p>
                      <p className="font-mono text-accent">{pl.url}</p>
                      <p className="text-muted-foreground">{pl.amountPi} π · {pl.paidCount} checkouts</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          navigator.clipboard?.writeText(pl.url)
                          toast({ title: "Link Copied", description: pl.url })
                        }}
                      >
                        <Copy className="w-3.5 h-3.5 mr-1" />
                        Copy
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => shareWhatsAppText(`Pay ${pl.amountPi} Pi for ${pl.title} securely via TEOS: ${pl.url}`)}
                      >
                        <Share2 className="w-3.5 h-3.5 mr-1" />
                        WhatsApp / IG
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 2: PRINTABLE & DOWNLOADABLE QR STAND */}
          <TabsContent value="qrstand" className="mt-4">
            <Card className="max-w-lg mx-auto border-2 border-accent/40">
              <CardContent className="pt-8 pb-8 flex flex-col items-center text-center space-y-4">
                <Badge className="bg-primary text-primary-foreground px-3 py-1">TEOS PI ACCEPTED HERE</Badge>
                <div>
                  <h3 className="text-xl font-bold">{biz.storeName}</h3>
                  <p className="text-sm text-muted-foreground font-mono">{biz.merchantPiUsername}</p>
                </div>
                <div id="merchant-qr-container" className="p-3 bg-white rounded-xl border">
                  <QrSvg value={`https://teos.bank/pay/${biz.merchantPiUsername.replace(/^@/, "")}`} size={220} />
                </div>
                <div className="rounded-lg bg-muted/50 px-3 py-2 text-[11px] font-mono break-all max-w-sm">
                  https://teos.bank/pay/{biz.merchantPiUsername}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    className="min-h-11 px-5"
                    onClick={() => {
                      const svg = document.querySelector("#merchant-qr-container svg")
                      if (!svg) return
                      const blob = new Blob([svg.outerHTML], { type: "image/svg+xml" })
                      const url = URL.createObjectURL(blob)
                      const a = document.createElement("a")
                      a.href = url
                      a.download = `${biz.merchantPiUsername.replace(/^@/, "")}-teos-qr.svg`
                      a.click()
                      URL.revokeObjectURL(url)
                      toast({ title: "Shop QR Downloaded", description: "Ready for counter display or social media." })
                    }}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download QR
                  </Button>
                  <Button onClick={() => typeof window !== "undefined" && window.print()} className="min-h-11 px-6 bg-primary text-primary-foreground">
                    <Printer className="w-4 h-4 mr-2" />
                    Print QR Stand
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB: PRODUCT MANAGER (SYNCS DIRECTLY WITH /shop) */}
          <TabsContent value="products" className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle className="text-base">Add Product to TEOS Shop</CardTitle>
                <CardDescription>Items added here appear live in the TEOS Shop marketplace.</CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    const price = Number.parseFloat(prodPrice)
                    if (!prodName.trim() || !Number.isFinite(price) || price <= 0) return
                    const created = bankingStore.addMerchantShopProduct(prodName, price, prodImage)
                    setProdName("")
                    setShowConfetti(true)
                    toast({ title: "Product Published to TEOS Shop!", description: `${created.name} (${created.pricePi} π)` })
                  }}
                  className="space-y-3"
                >
                  <div>
                    <Label className="text-xs">Product Name</Label>
                    <Input placeholder="e.g., Artisan Espresso Machine" value={prodName} onChange={(e) => setProdName(e.target.value)} required />
                  </div>
                  <div>
                    <Label className="text-xs">Price in Pi (π)</Label>
                    <Input type="number" step="0.1" min="0.1" value={prodPrice} onChange={(e) => setProdPrice(e.target.value)} required />
                  </div>
                  <div>
                    <Label className="text-xs">Product Image URL</Label>
                    <Input value={prodImage} onChange={(e) => setProdImage(e.target.value)} required />
                  </div>
                  <Button type="submit" className="w-full min-h-11 bg-primary text-primary-foreground">
                    <Plus className="w-4 h-4 mr-1.5" />
                    Publish to TEOS Shop
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle className="text-base">Live TEOS Shop Catalog ({state.v3.shopProducts.length})</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto">
                {state.v3.shopProducts.map((p) => (
                  <div key={p.id} className="rounded-lg border p-3 flex items-center gap-3">
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-lg object-cover shrink-0 bg-muted"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold truncate">{p.name}</p>
                      <p className="text-xs font-bold text-accent">{p.pricePi} π</p>
                      <p className="text-[11px] text-muted-foreground">{p.merchant}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB: MERCHANT PAYOUTS */}
          <TabsContent value="payouts" className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle className="text-base">Withdraw Merchant Settlement</CardTitle>
                <CardDescription>Instant 0% fee withdrawal to your Mainnet Pi Wallet</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <Label className="text-xs">Amount to Withdraw (Pi)</Label>
                  <Input type="number" min="1" step="1" value={withdrawAmount} onChange={(e) => setWithdrawAmount(e.target.value)} />
                </div>
                <Button
                  className="w-full min-h-11 bg-emerald-600 hover:bg-emerald-700 text-white"
                  onClick={() => {
                    const amt = Number.parseFloat(withdrawAmount) || 50
                    setPayoutHistory((prev) => [
                      {
                        id: `po_${Date.now()}`,
                        amountPi: amt,
                        destination: `${biz.merchantPiUsername} Pi Wallet`,
                        timeLabel: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }),
                        status: "Completed",
                      },
                      ...prev,
                    ])
                    setShowConfetti(true)
                    toast({ title: "Payout Sent to Pi Wallet", description: `${amt} π settled to ${biz.merchantPiUsername}` })
                  }}
                >
                  <Wallet className="w-4 h-4 mr-2" />
                  Withdraw to Pi Wallet
                </Button>
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle className="text-base">Recent Payout History</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {payoutHistory.map((po) => (
                  <div key={po.id} className="rounded-lg border p-3 text-xs flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-sm">{po.amountPi} π withdrawn {po.timeLabel}</p>
                      <p className="text-muted-foreground">{po.destination}</p>
                    </div>
                    <Badge className="bg-emerald-600 text-white">{po.status}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 3: PAYROLL (UP TO 10 EMPLOYEES + CSV) */}
          <TabsContent value="payroll" className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-7">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">Team Payroll (Up to 10 Employees)</CardTitle>
                    <CardDescription>Instant Pi distribution with zero bank delays</CardDescription>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={payrollRows.length >= 10}
                    onClick={() => setPayrollRows((prev) => [...prev, { piUsername: "", amountPi: "10" }])}
                  >
                    + Add Row
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {payrollRows.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <span className="col-span-1 text-xs text-muted-foreground font-mono">#{idx + 1}</span>
                    <Input
                      className="col-span-7 h-9 text-xs"
                      placeholder="@pi_username"
                      value={row.piUsername}
                      onChange={(e) =>
                        setPayrollRows((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, piUsername: e.target.value } : r)),
                        )
                      }
                    />
                    <Input
                      type="number"
                      min="0.1"
                      step="0.1"
                      className="col-span-4 h-9 text-xs"
                      placeholder="Pi"
                      value={row.amountPi}
                      onChange={(e) =>
                        setPayrollRows((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, amountPi: e.target.value } : r)),
                        )
                      }
                    />
                  </div>
                ))}
                <Button
                  onClick={handlePayAllPayroll}
                  className="w-full min-h-12 mt-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                >
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Pay All with 1 Click (
                  {payrollRows.reduce((s, r) => s + (Number.parseFloat(r.amountPi) || 0), 0).toFixed(2)} π)
                </Button>
              </CardContent>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle className="text-base">CSV Batch Import</CardTitle>
                <CardDescription>Paste up to 10 lines (`@username, amountPi`)</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  rows={5}
                  placeholder={"@sari_ops, 25\n@omar_tech, 30\n@hassan_courier, 20"}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  className="text-xs font-mono"
                />
                <Button variant="outline" className="w-full min-h-10" onClick={handleImportCsv}>
                  Load CSV into Payroll
                </Button>
                <div className="pt-2 border-t space-y-1.5 text-xs">
                  <p className="font-semibold">Recent Payroll Batches</p>
                  {biz.payrollBatches.slice(0, 3).map((b) => (
                    <div key={b.id} className="flex items-center justify-between rounded border px-2.5 py-2">
                      <span>{b.employeeCount} employees</span>
                      <span className="font-bold tabular-nums">{b.totalPi} π</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 4: INVOICES */}
          <TabsContent value="invoices" className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle className="text-base">Create Professional Invoice</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateInvoice} className="space-y-3">
                  <div>
                    <Label className="text-xs">Client Pi Username</Label>
                    <Input value={invClient} onChange={(e) => setInvClient(e.target.value)} required />
                  </div>
                  <div>
                    <Label className="text-xs">Description</Label>
                    <Input value={invDesc} onChange={(e) => setInvDesc(e.target.value)} required />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-xs">Amount (Pi)</Label>
                      <Input
                        type="number"
                        min="0.1"
                        step="0.1"
                        value={invAmount}
                        onChange={(e) => setInvAmount(e.target.value)}
                        required
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Due Date</Label>
                      <Input type="date" value={invDue} onChange={(e) => setInvDue(e.target.value)} required />
                    </div>
                  </div>
                  <Button type="submit" className="w-full min-h-11 bg-primary hover:bg-primary/90 text-primary-foreground">
                    Issue Invoice
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle className="text-base">Invoices ({biz.invoices.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {biz.invoices.map((inv) => (
                  <div key={inv.id} className="rounded-lg border p-3.5 text-xs flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="font-semibold text-sm">
                        {inv.invoiceNumber} · {inv.clientPiUsername}
                      </p>
                      <p className="text-muted-foreground">
                        {inv.description} · Due {inv.dueDate}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm tabular-nums">{inv.amountPi} π</span>
                      <Badge
                        className={
                          inv.status === "Paid"
                            ? "bg-emerald-600 text-white"
                            : inv.status === "Pending"
                              ? "bg-amber-500 text-white"
                              : "bg-destructive text-white"
                        }
                      >
                        {inv.status}
                      </Badge>
                      {inv.status !== "Paid" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs"
                          onClick={() => bankingStore.updateInvoiceStatus(inv.id, "Paid" as BusinessInvoice["status"])}
                        >
                          Mark Paid
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs"
                        onClick={() => {
                          downloadBusinessInvoicePdf({
                            invoiceNumber: inv.invoiceNumber,
                            merchantHandle: biz.merchantPiUsername.replace(/^@/, ""),
                            customerHandle: inv.clientPiUsername,
                            description: inv.description,
                            amountPi: inv.amountPi,
                            isDemoMode,
                          })
                          toast({ title: `PDF Invoice ${inv.invoiceNumber} Downloaded` })
                        }}
                      >
                        <Download className="w-3.5 h-3.5 mr-1" />
                        PDF
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 text-xs"
                        onClick={() =>
                          shareWhatsAppText(
                            `TEOS Invoice ${inv.invoiceNumber}: ${inv.amountPi} Pi due ${inv.dueDate} for ${inv.description} -> Pay ${biz.merchantPiUsername}`,
                          )
                        }
                      >
                        <Share2 className="w-3.5 h-3.5 mr-1" />
                        WhatsApp
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  )
}
