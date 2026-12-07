"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore, type ShopOrder } from "@/lib/banking-store"
import { useLiveMarket } from "@/hooks/use-live-market"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ShoppingBag, ShoppingCart, Star, Plus, Minus, Trash2, CheckCircle2, Package } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function ShopView() {
  const state = useBankingStore()
  const { isAuthenticated } = useAuth()
  const { market } = useLiveMarket()
  const { toast } = useToast()
  const [cartOpen, setCartOpen] = useState(false)
  const [successOrder, setSuccessOrder] = useState<ShopOrder | null>(null)
  const [showConfetti, setShowConfetti] = useState(false)

  // Use the same live oracle rate as the header ticker. Never fall back to a
  // hardcoded price; show a dash when the oracle is unavailable.
  // Orders are account data. Never show a persisted order list to a logged-out
  // visitor, even if an older local snapshot contains seeded records.
  const visibleOrders = isAuthenticated ? state.v3.shopOrders : []

  const rate = market?.piUsd ?? null
  const usdEquivalent = (pi: number) =>
    rate === null
      ? "—"
      : `$${(pi * rate).toLocaleString(undefined, {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
  const cartCount = state.v3.shopCart.reduce((s, c) => s + c.qty, 0)
  const cartItemsDetailed = state.v3.shopCart
    .map((ci) => {
      const p = state.v3.shopProducts.find((prod) => prod.id === ci.productId)
      return p ? { ...p, qty: ci.qty } : null
    })
    .filter(Boolean) as Array<(typeof state.v3.shopProducts)[0] & { qty: number }>

  const cartTotalPi = cartItemsDetailed.reduce((s, item) => s + item.pricePi * item.qty, 0)

  const handleBuyNow = (productId: string) => {
    try {
      const order = bankingStore.buyShopProductNow(productId)
      setSuccessOrder(order)
      setShowConfetti(true)
      toast({ title: "Order Confirmed!", description: `Order ${order.id} placed with Pi Wallet.` })
    } catch (err: any) {
      toast({ title: "Purchase Failed", description: err.message, variant: "destructive" })
    }
  }

  const handleCheckoutCart = () => {
    try {
      const order = bankingStore.checkoutShopCart()
      setCartOpen(false)
      setSuccessOrder(order)
      setShowConfetti(true)
      toast({ title: "Cart Checked Out with Pi Wallet!", description: `Tracking: ${order.trackingNumber}` })
    } catch (err: any) {
      toast({ title: "Checkout Failed", description: err.message, variant: "destructive" })
    }
  }

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <ShoppingBag className="w-6 h-6 text-accent" />
                TEOS Shop — Pay Exclusively with Pi
              </h1>
              <Badge className="bg-emerald-600 text-white">{state.v3.shopProducts.length} Verified Items</Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Global Pioneer Marketplace · Instant Escrow Settlement · Zero Credit Cards Needed
            </p>
          </div>

          <Sheet open={cartOpen} onOpenChange={setCartOpen}>
            <SheetTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90 text-primary-foreground">
                <ShoppingCart className="w-4 h-4 mr-2" />
                Cart ({cartCount}) · {cartTotalPi} π
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-full sm:max-w-md flex flex-col">
              <SheetHeader>
                <SheetTitle>Your Pi Shopping Cart ({cartCount})</SheetTitle>
              </SheetHeader>
              <div className="flex-1 overflow-y-auto py-4 space-y-3">
                {cartItemsDetailed.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-12">Your cart is empty.</p>
                ) : (
                  cartItemsDetailed.map((item) => (
                    <div key={item.id} className="rounded-lg border p-3 flex items-center gap-3">
                      <img src={item.imageUrl} alt={item.name} referrerPolicy="no-referrer" className="w-14 h-14 rounded object-cover" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold truncate">{item.name}</p>
                        <p className="text-xs font-bold text-accent">{item.pricePi} π</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => bankingStore.updateCartQty(item.id, item.qty - 1)}>
                          <Minus className="w-3 h-3" />
                        </Button>
                        <span className="w-6 text-center text-xs font-bold">{item.qty}</span>
                        <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => bankingStore.updateCartQty(item.id, item.qty + 1)}>
                          <Plus className="w-3 h-3" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => bankingStore.updateCartQty(item.id, 0)}>
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="border-t pt-4 space-y-3">
                <div className="flex items-center justify-between text-sm font-bold">
                  <span>Total Due</span>
                  <span className="text-accent">
                    {cartTotalPi.toLocaleString()} π · {usdEquivalent(cartTotalPi)}
                  </span>
                </div>
                <Button className="w-full min-h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold" disabled={cartItemsDetailed.length === 0} onClick={handleCheckoutCart}>
                  Checkout with Pi Wallet
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {state.v3.shopProducts.map((p) => (
            <Card key={p.id} className="overflow-hidden flex flex-col border-accent/20">
              <div className="h-52 w-full bg-slate-900 overflow-hidden">
                <img
                  src={p.imageUrl}
                  alt={p.name}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.src = p.fallbackUrl
                  }}
                  className="w-full h-full object-cover"
                />
              </div>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{p.category}</span>
                  <span className="flex items-center gap-0.5 text-amber-500 font-semibold">
                    <Star className="w-3.5 h-3.5 fill-amber-500" /> {p.rating}
                  </span>
                </div>
                <CardTitle className="text-base">{p.name}</CardTitle>
                <CardDescription className="text-xs">Sold by {p.merchant}</CardDescription>
              </CardHeader>
              <CardContent className="pt-0 mt-auto space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xl font-bold text-accent tabular-nums">{p.pricePi.toLocaleString()} π</span>
                  <span className="text-xs text-muted-foreground">
                    {rate === null ? "—" : `${usdEquivalent(p.pricePi)} USD`}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      bankingStore.addToCart(p.id, 1)
                      toast({ title: "Added to Cart", description: p.name })
                    }}
                  >
                    Add to Cart
                  </Button>
                  <Button size="sm" className="bg-primary hover:bg-primary/90 text-primary-foreground" onClick={() => handleBuyNow(p.id)}>
                    Buy Now with Pi
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Recent Shop Orders */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Package className="w-4 h-4 text-accent" />
              Your Recent Pi Orders ({visibleOrders.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {visibleOrders.length === 0 && (
              <p className="text-xs text-muted-foreground">
                No Pi orders yet. Orders appear here after you buy with Pi.
              </p>
            )}
            {visibleOrders.map((o) => (
              <div key={o.id} className="rounded-lg border p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm">{o.id} · {o.items.map((i) => `${i.qty}x ${i.name}`).join(", ")}</p>
                  <p className="font-mono text-muted-foreground">Tracking: {o.trackingNumber}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold">{o.totalPi} π</span>
                  <Badge className="bg-emerald-600 text-white">{o.status}</Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Dialog open={Boolean(successOrder)} onOpenChange={(o) => !o && setSuccessOrder(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-600">
              <CheckCircle2 className="w-5 h-5" />
              TEOS Shop Order Confirmed!
            </DialogTitle>
            <DialogDescription>Paid instantly using Pi Wallet settlement.</DialogDescription>
          </DialogHeader>
          {successOrder && (
            <div className="space-y-2 rounded-lg border bg-muted/40 p-4 text-xs">
              <p><strong>Order ID:</strong> {successOrder.id}</p>
              <p><strong>Tracking Number:</strong> <span className="font-mono">{successOrder.trackingNumber}</span></p>
              <p><strong>Total Paid:</strong> {successOrder.totalPi.toLocaleString()} π</p>
              <p><strong>Items:</strong> {successOrder.items.map((i) => `${i.qty}x ${i.name}`).join(", ")}</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </TeosPageShell>
  )
}
