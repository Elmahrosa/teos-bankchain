import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowRight, Coins } from "lucide-react"

export function PiNetworkCard() {
  return (
    <Card className="hairline-card gap-0 p-5 py-5">
      <div className="mb-4 flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center border border-accent/40 bg-accent/10">
            <Coins className="h-6 w-6 text-accent" />
          </div>
          <div>
            <h3 className="mb-1 font-serif text-xl font-medium text-foreground">Pi Network</h3>
            <p className="font-mono text-[0.6rem] uppercase tracking-[0.12em] text-muted-foreground">Connected Wallet</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-serif text-xl font-medium tabular-nums text-foreground">1,247.58 π</p>
          <p className="font-mono text-[0.6rem] uppercase tracking-[0.12em] text-muted-foreground">≈ $3,742.74</p>
        </div>
      </div>

      <div className="flex items-center gap-2 border-t border-border pt-3">
        <Button className="flex-1 bg-primary font-mono text-[0.65rem] uppercase tracking-[0.12em] text-primary-foreground hover:bg-primary/90">
          Convert to USD
        </Button>
        <Button variant="outline" size="icon" className="h-10 w-10 border-accent/50 text-accent">
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </Card>
  )
}
