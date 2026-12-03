"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { bankingStore, useBankingStore, type TeosEventItem } from "@/lib/banking-store"
import { ConfettiCelebration, QrSvg } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Calendar, MapPin, Ticket, CheckCircle2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function EventsView() {
  const state = useBankingStore()
  const { toast } = useToast()
  const [ticketEvent, setTicketEvent] = useState<TeosEventItem | null>(null)
  const [showConfetti, setShowConfetti] = useState(false)

  const handleRegister = (evt: TeosEventItem) => {
    try {
      bankingStore.registerTeosEvent(evt.id)
      setShowConfetti(true)
      toast({ title: "Event Ticket Issued!", description: `Registered for ${evt.title}` })
    } catch (err: any) {
      toast({ title: "Registration Failed", description: err.message, variant: "destructive" })
    }
  }

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Calendar className="w-6 h-6 text-accent" />
              TEOS Events — Global Summits &amp; Meetups
            </h1>
            <Badge className="bg-emerald-600 text-white">NFT QR Passes</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Reserve seats at international Pi conferences, masterclasses, and local Pioneer meetups.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {state.v3.teosEvents.map((evt) => (
            <Card key={evt.id} className="flex flex-col border-accent/20">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge variant="outline">{evt.dateLabel}</Badge>
                  <Badge className={evt.pricePi === 0 ? "bg-emerald-600 text-white" : "bg-primary text-primary-foreground"}>
                    {evt.pricePi === 0 ? "FREE" : `${evt.pricePi} π`}
                  </Badge>
                </div>
                <CardTitle className="text-base mt-2">{evt.title}</CardTitle>
                <CardDescription className="text-xs flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> {evt.location}
                </CardDescription>
              </CardHeader>
              <CardContent className="mt-auto space-y-3">
                <p className="text-xs text-muted-foreground">{evt.description}</p>
                {evt.registered ? (
                  <Button variant="outline" className="w-full text-emerald-700 border-emerald-500/40" onClick={() => setTicketEvent(evt)}>
                    <Ticket className="w-4 h-4 mr-1.5" /> View Ticket QR
                  </Button>
                ) : (
                  <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground" onClick={() => handleRegister(evt)}>
                    Register ({evt.pricePi === 0 ? "Free Pass" : `${evt.pricePi} π`})
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Dialog open={Boolean(ticketEvent)} onOpenChange={(o) => !o && setTicketEvent(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-600">
              <CheckCircle2 className="w-5 h-5" />
              TEOS Event Entry Pass
            </DialogTitle>
            <DialogDescription>{ticketEvent?.title}</DialogDescription>
          </DialogHeader>
          {ticketEvent && (
            <div className="flex flex-col items-center gap-3 text-center py-2">
              <QrSvg value={ticketEvent.ticketQrCode || `TEOS-EVT-${ticketEvent.id}`} size={168} />
              <p className="text-xs font-mono font-bold">{ticketEvent.ticketQrCode || "TEOS-VERIFIED-PASS"}</p>
              <p className="text-xs text-muted-foreground">{ticketEvent.location} · {ticketEvent.dateLabel}</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </TeosPageShell>
  )
}
