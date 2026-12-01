"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore, type TravelBooking } from "@/lib/banking-store"
import { useLiveMarket } from "@/hooks/use-live-market"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { ConfettiCelebration, QrSvg } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Plane, Hotel, ShieldCheck, CheckCircle2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const FLIGHTS = [
  { id: "fl_egyptair", airline: "EgyptAir MS912", route: "Cairo (CAI) → Dubai (DXB)", time: "08:40 - 13:15", pricePi: 28 },
  { id: "fl_emirates", airline: "Emirates EK924", route: "Cairo (CAI) → Dubai (DXB)", time: "14:20 - 18:55", pricePi: 35 },
  { id: "fl_qatar", airline: "Qatar Airways QR1302", route: "Cairo (CAI) → Doha → Dubai", time: "19:00 - 01:30", pricePi: 31 },
]

const HOTELS = [
  { id: "ht_marina", name: "Marina Crown Luxury Suites", city: "Dubai Marina, UAE", rating: "5★ Waterfront", pricePi: 22 },
  { id: "ht_creek", name: "Dubai Creek Pioneer Grand", city: "Downtown Dubai, UAE", rating: "4.5★ City Center", pricePi: 16 },
  { id: "ht_nile", name: "Cairo Nile Pearl Resort", city: "Zamalek, Cairo, Egypt", rating: "5★ Nile Panorama", pricePi: 14 },
]

export function TravelView() {
  const { isDemoMode } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()
  const { telemetry } = useLiveMarket()
  const travelApiLive = Boolean(telemetry?.integrations?.travelApiConfigured)
  const [fromCity, setFromCity] = useState("Cairo")
  const [toCity, setToCity] = useState("Dubai")
  const [travelDate, setTravelDate] = useState("2026-12-15")
  const [withInsurance, setWithInsurance] = useState(true)
  const [confirmed, setConfirmed] = useState<TravelBooking | null>(null)
  const [showConfetti, setShowConfetti] = useState(false)

  const handleBook = (type: "flight" | "hotel", title: string, routeOrCity: string, basePi: number) => {
    try {
      const booking = bankingStore.bookTravel(type, title, routeOrCity, travelDate, basePi, withInsurance)
      setConfirmed(booking)
      setShowConfetti(true)
      toast({ title: "Travel Booked with Pi!", description: `Ref: ${booking.bookingRef}` })
    } catch (err: any) {
      toast({ title: "Booking Failed", description: err.message, variant: "destructive" })
    }
  }

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Plane className="w-6 h-6 text-[#593B8B]" />
              TEOS Travel — Book Flights &amp; Hotels with Pi
            </h1>
            <Badge className={travelApiLive ? "bg-emerald-600 text-white" : "bg-amber-400 text-[#0B1A3A] font-bold"}>
              {travelApiLive ? "Live Amadeus GDS Connected" : isDemoMode ? "DEMO - NOT REAL MONEY" : "Connect AMADEUS_API_KEY for Live GDS"}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Search global flights and verified hotels · Optional 2 Pi Travel Insurance covers flight delays &amp; luggage.
          </p>
        </div>

        {/* Search Bar */}
        <Card className="border-[#593B8B]/25">
          <CardContent className="pt-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <Label className="text-xs">From</Label>
              <Input value={fromCity} onChange={(e) => setFromCity(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs">To</Label>
              <Input value={toCity} onChange={(e) => setToCity(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs">Departure Date</Label>
              <Input type="date" value={travelDate} onChange={(e) => setTravelDate(e.target.value)} />
            </div>
            <div className="flex items-center gap-2 rounded-lg border px-3 h-10 text-xs">
              <Checkbox id="trv-ins" checked={withInsurance} onCheckedChange={(v) => setWithInsurance(Boolean(v))} />
              <label htmlFor="trv-ins" className="cursor-pointer font-medium">
                +2 π Travel Insurance
              </label>
            </div>
          </CardContent>
        </Card>

        {/* Flights & Hotels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Plane className="w-4 h-4 text-[#593B8B]" />
                Available Flights ({fromCity} → {toCity})
              </CardTitle>
              <CardDescription>Instant e-ticket settlement in Pi</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {FLIGHTS.map((f) => (
                <div key={f.id} className="rounded-lg border p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-sm">{f.airline}</p>
                    <p className="text-xs text-muted-foreground">{fromCity} → {toCity} · {f.time}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="font-bold text-base text-[#593B8B] dark:text-[#c4a7f7]">{f.pricePi + (withInsurance ? 2 : 0)} π</p>
                      {withInsurance && <p className="text-[10px] text-emerald-600">Incl. 2π Insurance</p>}
                    </div>
                    <Button size="sm" onClick={() => handleBook("flight", f.airline, `${fromCity} → ${toCity}`, f.pricePi)}>
                      Book with Pi
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Hotel className="w-4 h-4 text-emerald-600" />
                Partner Hotels ({toCity})
              </CardTitle>
              <CardDescription>Per-night Pioneer rates</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {HOTELS.map((h) => (
                <div key={h.id} className="rounded-lg border p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-sm">{h.name}</p>
                    <p className="text-xs text-muted-foreground">{h.city} · {h.rating}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="font-bold text-base text-[#593B8B] dark:text-[#c4a7f7]">{h.pricePi + (withInsurance ? 2 : 0)} π</p>
                    <Button size="sm" variant="outline" onClick={() => handleBook("hotel", h.name, h.city, h.pricePi)}>
                      Book Stay
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* My Bookings */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">My Travel Reservations ({state.v3.travelBookings.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {state.v3.travelBookings.map((b) => (
              <div key={b.id} className="rounded-lg border p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm">{b.title} · {b.routeOrCity}</p>
                  <p className="font-mono text-muted-foreground">Ref: {b.bookingRef} · Date: {b.date}</p>
                </div>
                <div className="flex items-center gap-2">
                  {b.withInsurance && (
                    <Badge variant="outline" className="text-emerald-600 border-emerald-500/40">
                      <ShieldCheck className="w-3 h-3 mr-1" /> Insured
                    </Badge>
                  )}
                  <Badge className="bg-[#593B8B] text-white">{b.totalPi} π</Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <FinancialDisclaimer />
      </div>

      <Dialog open={Boolean(confirmed)} onOpenChange={(o) => !o && setConfirmed(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-600">
              <CheckCircle2 className="w-5 h-5" />
              E-Ticket &amp; Confirmation Issued
            </DialogTitle>
            <DialogDescription>Present this QR code at airport check-in or hotel reception.</DialogDescription>
          </DialogHeader>
          {confirmed && (
            <div className="flex flex-col items-center gap-3 text-center py-2">
              <QrSvg value={`teos-travel:${confirmed.bookingRef}:${confirmed.routeOrCity}`} size={160} />
              <div className="text-xs space-y-1">
                <p className="font-bold text-sm">{confirmed.title}</p>
                <p>{confirmed.routeOrCity} · {confirmed.date}</p>
                <p className="font-mono">Booking Ref: {confirmed.bookingRef}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </TeosPageShell>
  )
}
