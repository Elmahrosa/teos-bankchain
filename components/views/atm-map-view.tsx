"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { useLiveMarket } from "@/hooks/use-live-market"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MapPin, Navigation, Clock, Search, Landmark } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface AtmLocation {
  id: string
  name: string
  city: string
  country: string
  category: "ATM" | "Merchant" | "Exchange"
  hours: string
  address: string
  xPct: number
  yPct: number
}

const LOCATIONS: AtmLocation[] = [
  { id: "loc_1", name: "Cairo Nile TEOS ATM Hub", city: "Cairo", country: "Egypt", category: "ATM", hours: "24/7 Open", address: "Corniche El Nil 42, Zamalek", xPct: 56, yPct: 44 },
  { id: "loc_2", name: "Dubai Marina Pi Lounge & ATM", city: "Dubai", country: "UAE", category: "ATM", hours: "24/7 Open", address: "Marina Walk Tower B", xPct: 62, yPct: 47 },
  { id: "loc_3", name: "Riyadh Olaya Pi Exchange Desk", city: "Riyadh", country: "Saudi Arabia", category: "Exchange", hours: "09:00 - 23:00", address: "King Fahd Rd 108", xPct: 60, yPct: 49 },
  { id: "loc_4", name: "Napa Vineyard Tasting & Merchant", city: "Napa", country: "USA", category: "Merchant", hours: "10:00 - 20:00", address: "Silverado Trail 880, CA", xPct: 18, yPct: 38 },
  { id: "loc_5", name: "London Canary Wharf Pi Kiosk", city: "London", country: "UK", category: "Exchange", hours: "08:00 - 21:00", address: "One Canada Square", xPct: 47, yPct: 28 },
  { id: "loc_6", name: "Lagos Victoria Island Pi ATM", city: "Lagos", country: "Nigeria", category: "ATM", hours: "24/7 Open", address: "Ahmadu Bello Way 19", xPct: 49, yPct: 58 },
  { id: "loc_7", name: "Jakarta Sudirman Pi Merchant", city: "Jakarta", country: "Indonesia", category: "Merchant", hours: "09:00 - 22:00", address: "SCBD Lot 11", xPct: 79, yPct: 62 },
  { id: "loc_8", name: "Manila Makati Pi Exchange", city: "Manila", country: "Philippines", category: "Exchange", hours: "09:00 - 21:00", address: "Ayala Ave 24", xPct: 83, yPct: 52 },
]

export function AtmMapView() {
  const { toast } = useToast()
  const { telemetry } = useLiveMarket()
  const mapsLive = Boolean(telemetry?.integrations?.mapsApiConfigured)
  const [filterCat, setFilterCat] = useState<"All" | "ATM" | "Merchant" | "Exchange">("All")
  const [searchCity, setSearchCity] = useState("")
  const [selected, setSelected] = useState<AtmLocation>(LOCATIONS[0])

  const filtered = LOCATIONS.filter((loc) => {
    const catOk = filterCat === "All" || loc.category === filterCat
    const cityOk =
      loc.city.toLowerCase().includes(searchCity.toLowerCase()) ||
      loc.country.toLowerCase().includes(searchCity.toLowerCase()) ||
      loc.name.toLowerCase().includes(searchCity.toLowerCase())
    return catOk && cityOk
  })

  return (
    <TeosPageShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <MapPin className="w-6 h-6 text-accent" />
                TEOS Global ATM &amp; Partner Locator
              </h1>
              <Badge className={mapsLive ? "bg-emerald-600 text-white" : "bg-amber-400 text-[#0B1A3A] font-bold"}>
                {mapsLive ? "Google Maps Live" : `${LOCATIONS.length} Directory Hubs · Connect GOOGLE_MAPS_API_KEY`}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Locate Pi Cash-Out ATMs, Physical Merchants, and Foreign Exchange desks worldwide.
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
            <Input className="pl-9" placeholder="Search city or country..." value={searchCity} onChange={(e) => setSearchCity(e.target.value)} />
          </div>
          <div className="flex gap-1.5">
            {(["All", "ATM", "Merchant", "Exchange"] as const).map((cat) => (
              <Button
                key={cat}
                size="sm"
                variant={filterCat === cat ? "default" : "outline"}
                className={filterCat === cat ? "bg-primary text-primary-foreground" : ""}
                onClick={() => setFilterCat(cat)}
              >
                {cat}
              </Button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Interactive World Map Canvas */}
          <Card className="lg:col-span-8 overflow-hidden border-accent/30">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Interactive Global Pi Network Grid</CardTitle>
              <CardDescription>Click any glowing pin to inspect branch hours and instant cash-out status</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="relative w-full h-80 rounded-xl bg-gradient-to-br from-[#0B1A3A] via-[#13264F] to-[#1D1844] overflow-hidden border">
                {/* Subtle world latitude/longitude grid */}
                <div
                  className="absolute inset-0 opacity-20"
                  style={{
                    backgroundImage:
                      "linear-gradient(to right, rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.2) 1px, transparent 1px)",
                    backgroundSize: "44px 44px",
                  }}
                />
                {filtered.map((loc) => {
                  const isActive = selected.id === loc.id
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => setSelected(loc)}
                      style={{ left: `${loc.xPct}%`, top: `${loc.yPct}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                        isActive
                          ? "bg-amber-400 text-slate-950 scale-110 shadow-lg z-20"
                          : "bg-emerald-500/90 text-white hover:scale-105 z-10"
                      }`}
                    >
                      <MapPin className="w-3 h-3" />
                      {loc.city}
                    </button>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          {/* Selected Branch Details + List */}
          <div className="lg:col-span-4 space-y-4">
            <Card className="border-amber-500/40 bg-amber-500/5">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <Badge className="bg-primary text-primary-foreground">{selected.category}</Badge>
                  <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {selected.hours}
                  </span>
                </div>
                <CardTitle className="text-base mt-1">{selected.name}</CardTitle>
                <CardDescription className="text-xs">
                  {selected.address} · {selected.city}, {selected.country}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                  onClick={() =>
                    toast({
                      title: `Directions Ready: ${selected.city}`,
                      description: `${selected.address} (${selected.hours})`,
                    })
                  }
                >
                  <Navigation className="w-4 h-4 mr-1.5" /> Get Directions
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-1.5">
                  <Landmark className="w-4 h-4 text-accent" /> Matching Locations ({filtered.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5 max-h-48 overflow-y-auto text-xs">
                {filtered.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setSelected(l)}
                    className={`w-full text-left rounded-lg border p-2.5 flex items-center justify-between ${
                      selected.id === l.id ? "border-accent bg-accent/10" : "hover:bg-muted/40"
                    }`}
                  >
                    <span className="font-semibold">{l.city} · {l.name}</span>
                    <Badge variant="outline" className="text-[10px]">{l.category}</Badge>
                  </button>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </TeosPageShell>
  )
}
