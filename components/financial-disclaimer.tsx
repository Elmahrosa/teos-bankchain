import { AlertTriangle } from "lucide-react"

export function FinancialDisclaimer({ extraText }: { extraText?: string }) {
  return (
    <div className="hairline-card flex items-start gap-3 border-accent/40 bg-accent/5 px-4 py-3 text-xs">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
      <div className="space-y-1 leading-relaxed">
        <p className="eyebrow">Risk notice</p>
        <p className="font-medium text-foreground">
          Trading involves risk. Past performance does not guarantee future results. TEOS is not a bank. Pi is not fiat.
        </p>
        {extraText && <p className="text-[11px] text-muted-foreground">{extraText}</p>}
      </div>
    </div>
  )
}
